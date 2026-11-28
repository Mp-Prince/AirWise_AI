"""Family and family_goals repository for database access (Phase 8)."""
from typing import Optional
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.families.models import FamilyGoalModel, FamilyModel
from app.modules.family_members.models import FamilyMemberModel
from app.modules.impact_records.models import ImpactRecordModel
from app.modules.user_actions.models import UserActionModel


class FamilyRepository:
    """Database access layer for families, goals, and opted-in family aggregates."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_id(self, family_id: UUID) -> Optional[FamilyModel]:
        result = await self.session.execute(
            select(FamilyModel).where(FamilyModel.id == family_id)
        )
        return result.scalar_one_or_none()

    async def get_by_invite_hash(self, invite_hash: str) -> Optional[FamilyModel]:
        result = await self.session.execute(
            select(FamilyModel).where(FamilyModel.invite_code_hash == invite_hash)
        )
        return result.scalar_one_or_none()

    async def list_for_user(self, user_id: UUID) -> list[tuple[FamilyModel, FamilyMemberModel]]:
        result = await self.session.execute(
            select(FamilyModel, FamilyMemberModel)
            .join(FamilyMemberModel, FamilyMemberModel.family_id == FamilyModel.id)
            .where(FamilyMemberModel.user_id == user_id)
            .order_by(FamilyModel.created_at.desc())
        )
        return list(result.all())

    async def add_family(self, family: FamilyModel) -> FamilyModel:
        self.session.add(family)
        await self.session.flush()
        return family

    async def list_goals(self, family_id: UUID) -> list[FamilyGoalModel]:
        result = await self.session.execute(
            select(FamilyGoalModel)
            .where(FamilyGoalModel.family_id == family_id)
            .order_by(FamilyGoalModel.created_at.desc())
        )
        return list(result.scalars().all())

    async def add_goal(self, goal: FamilyGoalModel) -> FamilyGoalModel:
        self.session.add(goal)
        await self.session.flush()
        return goal

    async def sum_shared_impact_by_user(self, user_ids: list[UUID]) -> dict[UUID, float]:
        """Aggregate ImpactRecordModel.co2e_kg ONLY for explicitly opted-in user IDs."""
        if not user_ids:
            return {}
        result = await self.session.execute(
            select(ImpactRecordModel.user_id, func.coalesce(func.sum(ImpactRecordModel.co2e_kg), 0))
            .where(ImpactRecordModel.user_id.in_(user_ids))
            .group_by(ImpactRecordModel.user_id)
        )
        return {row[0]: float(row[1]) for row in result.all()}

    async def count_shared_actions_by_user(self, user_ids: list[UUID]) -> dict[UUID, int]:
        """Aggregate UserActionModel counts ONLY for explicitly opted-in user IDs."""
        if not user_ids:
            return {}
        result = await self.session.execute(
            select(UserActionModel.user_id, func.count(UserActionModel.id))
            .where(UserActionModel.user_id.in_(user_ids))
            .group_by(UserActionModel.user_id)
        )
        return {row[0]: int(row[1]) for row in result.all()}
