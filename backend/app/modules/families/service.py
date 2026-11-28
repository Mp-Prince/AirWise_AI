"""Family group, invitation, authorization, and opt-in progress service (Phase 8)."""
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
from typing import Optional
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.modules.families.models import FamilyGoalModel, FamilyModel
from app.modules.families.repository import FamilyRepository
from app.modules.families.schema import (
    DependentMemberCreate,
    FamilyCreateRequest,
    FamilyDetailResponse,
    FamilyGoalCreate,
    FamilyGoalResponse,
    FamilyInvitationResponse,
    FamilyJoinRequest,
    FamilyMemberResponse,
    FamilyProgressResponse,
    FamilySharingUpdate,
    FamilySummaryResponse,
    MemberContribution,
)
from app.modules.family_members.models import FamilyMemberModel, FamilyRole
from app.modules.family_members.repository import FamilyMemberRepository
from app.modules.user_profiles.service import UserProfileService
from app.modules.users.models import UserModel

MAX_FAMILY_MEMBERS = 20
INVITE_TTL_HOURS = 48


class FamilyAuthorizationError(PermissionError):
    """Raised when a user is not authorized for a family action."""


class FamilyNotFoundError(LookupError):
    """Raised when a family or member does not exist."""


def hash_invite_code(code: str) -> str:
    """Hash invitation secret with server SECRET_KEY so plaintext codes are never persisted."""
    secret = get_settings().SECRET_KEY
    normalized = code.strip().upper()
    return hashlib.sha256(f"{secret}:{normalized}".encode("utf-8")).hexdigest()


def can_manage_family(role: str) -> bool:
    return role in {FamilyRole.OWNER, FamilyRole.ADMIN}


def can_remove_target(actor_role: str, actor_user_id: UUID, target: FamilyMemberModel) -> bool:
    if target.user_id == actor_user_id:
        return actor_role != FamilyRole.OWNER
    if actor_role == FamilyRole.OWNER:
        return True
    if actor_role == FamilyRole.ADMIN:
        return target.role == FamilyRole.MEMBER
    return False


class FamilyService:
    """Business logic and strict backend authorization for family groups."""

    def __init__(self, session: AsyncSession):
        self.session = session
        self.repo = FamilyRepository(session)
        self.member_repo = FamilyMemberRepository(session)

    async def _require_family_and_membership(
        self, family_id: UUID, user_id: UUID
    ) -> tuple[FamilyModel, FamilyMemberModel]:
        family = await self.repo.get_by_id(family_id)
        if not family:
            raise FamilyNotFoundError("Family not found")
        membership = await self.member_repo.get_member_for_user(family_id, user_id)
        if not membership:
            raise FamilyAuthorizationError("You do not have access to this family")
        return family, membership

    async def _resolve_user_name(self, user: UserModel, override: Optional[str] = None) -> str:
        if override and override.strip():
            return override.strip()[:100]
        profile = await UserProfileService(self.session).get_by_user_id(user.id)
        if profile and profile.full_name:
            return profile.full_name[:100]
        return user.email.split("@")[0][:100]

    async def create_family(
        self, user: UserModel, payload: FamilyCreateRequest
    ) -> FamilyDetailResponse:
        now = datetime.now(timezone.utc)
        family = FamilyModel(
            owner_id=user.id,
            name=payload.name.strip(),
            created_at=now,
            updated_at=now,
        )
        await self.repo.add_family(family)

        display_name = await self._resolve_user_name(user, payload.owner_display_name)
        owner_member = FamilyMemberModel(
            family_id=family.id,
            user_id=user.id,
            name=display_name,
            relation_type="owner",
            role=FamilyRole.OWNER,
            share_impact=payload.share_impact,
            share_actions=payload.share_actions,
            joined_at=now,
            created_at=now,
            updated_at=now,
        )
        await self.member_repo.add(owner_member)
        return await self.get_family_detail(family.id, user.id)

    async def list_families(self, user_id: UUID) -> list[FamilySummaryResponse]:
        rows = await self.repo.list_for_user(user_id)
        summaries: list[FamilySummaryResponse] = []
        for family, membership in rows:
            count = await self.member_repo.count_by_family(family.id)
            summaries.append(
                FamilySummaryResponse(
                    id=family.id,
                    owner_id=family.owner_id,
                    name=family.name,
                    my_role=membership.role,
                    member_count=count,
                    created_at=family.created_at,
                )
            )
        return summaries

    async def get_family_detail(self, family_id: UUID, user_id: UUID) -> FamilyDetailResponse:
        family, membership = await self._require_family_and_membership(family_id, user_id)
        members = await self.member_repo.list_by_family(family_id)
        goals = await self.repo.list_goals(family_id)
        progress = await self.get_progress(family_id, user_id)

        goal_responses = []
        for g in goals:
            target = float(g.target_co2e_kg)
            pct = min(100.0, round((progress.shared_co2e_avoided_kg / target) * 100.0, 1)) if target > 0 else 0.0
            goal_responses.append(
                FamilyGoalResponse(
                    id=g.id,
                    family_id=g.family_id,
                    created_by=g.created_by,
                    title=g.title,
                    description=g.description,
                    target_co2e_kg=target,
                    target_actions=g.target_actions,
                    deadline=g.deadline,
                    status=g.status,
                    progress_pct=pct,
                    created_at=g.created_at,
                )
            )

        return FamilyDetailResponse(
            id=family.id,
            owner_id=family.owner_id,
            name=family.name,
            my_role=membership.role,
            my_share_impact=membership.share_impact,
            my_share_actions=membership.share_actions,
            members=[FamilyMemberResponse.model_validate(m) for m in members],
            goals=goal_responses,
            created_at=family.created_at,
        )

    async def generate_invitation(
        self, family_id: UUID, user_id: UUID
    ) -> FamilyInvitationResponse:
        family, membership = await self._require_family_and_membership(family_id, user_id)
        if not can_manage_family(membership.role):
            raise FamilyAuthorizationError("Only family owners or admins can create invitations")

        raw_code = f"AW-{secrets.token_hex(4).upper()}"
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(hours=INVITE_TTL_HOURS)
        family.invite_code_hash = hash_invite_code(raw_code)
        family.invite_expires_at = expires_at
        family.updated_at = now
        await self.session.flush()

        return FamilyInvitationResponse(
            family_id=family.id,
            invite_code=raw_code,
            expires_at=expires_at,
        )

    async def join_by_invite(
        self, user: UserModel, payload: FamilyJoinRequest
    ) -> FamilyDetailResponse:
        code_hash = hash_invite_code(payload.invite_code)
        family = await self.repo.get_by_invite_hash(code_hash)
        if not family or not family.invite_code_hash:
            raise ValueError("Invalid invitation code")
        if not hmac.compare_digest(family.invite_code_hash, code_hash):
            raise ValueError("Invalid invitation code")

        now = datetime.now(timezone.utc)
        if family.invite_expires_at:
            exp = (
                family.invite_expires_at
                if family.invite_expires_at.tzinfo
                else family.invite_expires_at.replace(tzinfo=timezone.utc)
            )
            if exp < now:
                raise ValueError("Invitation code has expired")

        existing = await self.member_repo.get_member_for_user(family.id, user.id)
        if existing:
            raise ValueError("You are already a member of this family")

        if await self.member_repo.count_by_family(family.id) >= MAX_FAMILY_MEMBERS:
            raise ValueError(f"Family member limit ({MAX_FAMILY_MEMBERS}) reached")

        display_name = await self._resolve_user_name(user, payload.display_name)
        member = FamilyMemberModel(
            family_id=family.id,
            user_id=user.id,
            name=display_name,
            relation_type=payload.relation_type.strip(),
            role=FamilyRole.MEMBER,
            share_impact=False,  # Opt-in only
            share_actions=False,
            joined_at=now,
            created_at=now,
            updated_at=now,
        )
        await self.member_repo.add(member)
        return await self.get_family_detail(family.id, user.id)

    async def update_my_sharing(
        self, family_id: UUID, user_id: UUID, payload: FamilySharingUpdate
    ) -> FamilyMemberResponse:
        _, membership = await self._require_family_and_membership(family_id, user_id)
        membership.share_impact = payload.share_impact
        membership.share_actions = payload.share_actions
        membership.updated_at = datetime.now(timezone.utc)
        await self.session.flush()
        return FamilyMemberResponse.model_validate(membership)

    async def change_member_role(
        self, family_id: UUID, actor_user_id: UUID, member_id: UUID, new_role: str
    ) -> FamilyMemberResponse:
        _, actor = await self._require_family_and_membership(family_id, actor_user_id)
        if actor.role != FamilyRole.OWNER:
            raise FamilyAuthorizationError("Only the family owner can change member roles")

        target = await self.member_repo.get_by_id_or_user_in_family(family_id, member_id)
        if not target:
            raise FamilyNotFoundError("Family member not found")
        if target.role == FamilyRole.OWNER:
            raise ValueError("Owner role cannot be downgraded here")
        if not target.user_id:
            raise ValueError("Dependents without an account cannot hold admin roles")

        target.role = new_role
        target.updated_at = datetime.now(timezone.utc)
        await self.session.flush()
        return FamilyMemberResponse.model_validate(target)

    async def add_dependent(
        self, family_id: UUID, actor_user_id: UUID, payload: DependentMemberCreate
    ) -> FamilyMemberResponse:
        _, actor = await self._require_family_and_membership(family_id, actor_user_id)
        if not can_manage_family(actor.role):
            raise FamilyAuthorizationError("Only owners or admins can add dependent profiles")

        now = datetime.now(timezone.utc)
        dependent = FamilyMemberModel(
            family_id=family_id,
            user_id=None,
            name=payload.name.strip(),
            relation_type=payload.relation_type.strip(),
            role=FamilyRole.MEMBER,
            share_impact=False,
            share_actions=False,
            health_conditions=payload.health_conditions,
            sensitivities=payload.sensitivities,
            joined_at=now,
            created_at=now,
            updated_at=now,
        )
        await self.member_repo.add(dependent)
        return FamilyMemberResponse.model_validate(dependent)

    async def remove_member(
        self, family_id: UUID, actor_user_id: UUID, target_id: UUID
    ) -> None:
        _, actor = await self._require_family_and_membership(family_id, actor_user_id)
        target = await self.member_repo.get_by_id_or_user_in_family(family_id, target_id)
        if not target:
            raise FamilyNotFoundError("Family member not found")

        if not can_remove_target(actor.role, actor_user_id, target):
            raise FamilyAuthorizationError("You are not authorized to remove this member")

        await self.member_repo.delete(target)

    async def leave_family(self, family_id: UUID, user_id: UUID) -> None:
        _, membership = await self._require_family_and_membership(family_id, user_id)
        if membership.role == FamilyRole.OWNER:
            raise ValueError("Family owner cannot leave without deleting or transferring ownership")
        await self.member_repo.delete(membership)

    async def create_goal(
        self, family_id: UUID, user_id: UUID, payload: FamilyGoalCreate
    ) -> FamilyGoalResponse:
        _, membership = await self._require_family_and_membership(family_id, user_id)
        if not can_manage_family(membership.role):
            raise FamilyAuthorizationError("Only owners or admins can create shared family goals")

        now = datetime.now(timezone.utc)
        goal = FamilyGoalModel(
            family_id=family_id,
            created_by=user_id,
            title=payload.title.strip(),
            description=payload.description,
            target_co2e_kg=payload.target_co2e_kg,
            target_actions=payload.target_actions,
            deadline=payload.deadline,
            status="active",
            created_at=now,
            updated_at=now,
        )
        await self.repo.add_goal(goal)
        return FamilyGoalResponse(
            id=goal.id,
            family_id=goal.family_id,
            created_by=goal.created_by,
            title=goal.title,
            description=goal.description,
            target_co2e_kg=float(goal.target_co2e_kg),
            target_actions=goal.target_actions,
            deadline=goal.deadline,
            status=goal.status,
            progress_pct=0.0,
            created_at=goal.created_at,
        )

    async def get_progress(self, family_id: UUID, user_id: UUID) -> FamilyProgressResponse:
        family, _ = await self._require_family_and_membership(family_id, user_id)
        members = await self.member_repo.list_by_family(family_id)

        impact_user_ids = [m.user_id for m in members if m.user_id and m.share_impact]
        action_user_ids = [m.user_id for m in members if m.user_id and m.share_actions]

        co2e_by_user = await self.repo.sum_shared_impact_by_user(impact_user_ids)
        actions_by_user = await self.repo.count_shared_actions_by_user(action_user_ids)

        contributions: list[MemberContribution] = []
        total_co2e = 0.0
        total_actions = 0

        for m in members:
            if not m.user_id:
                continue
            member_co2e = co2e_by_user.get(m.user_id, 0.0) if m.share_impact else None
            member_actions = actions_by_user.get(m.user_id, 0) if m.share_actions else None
            if member_co2e is not None:
                total_co2e += member_co2e
            if member_actions is not None:
                total_actions += member_actions
            if m.share_impact or m.share_actions:
                contributions.append(
                    MemberContribution(
                        member_name=m.name,
                        co2e_kg=round(member_co2e, 4) if member_co2e is not None else None,
                        actions_count=member_actions,
                    )
                )

        return FamilyProgressResponse(
            family_id=family.id,
            family_name=family.name,
            shared_co2e_avoided_kg=round(total_co2e, 4),
            shared_actions_count=total_actions,
            opted_in_impact_members=len(impact_user_ids),
            opted_in_action_members=len(action_user_ids),
            total_account_members=sum(1 for m in members if m.user_id is not None),
            is_estimated=True,
            privacy_note=(
                "Only metrics and actions from members who explicitly opted in are included. "
                "Personal AI chat history is always private."
            ),
            contributions=contributions,
        )
