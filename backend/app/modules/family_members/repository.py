"""Family member repository for database access (Phase 8)."""
from typing import Optional
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.family_members.models import FamilyMemberModel


class FamilyMemberRepository:
    """Database access layer for family_members."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def list_by_family(self, family_id: UUID) -> list[FamilyMemberModel]:
        result = await self.session.execute(
            select(FamilyMemberModel)
            .where(FamilyMemberModel.family_id == family_id)
            .order_by(FamilyMemberModel.joined_at.asc())
        )
        return list(result.scalars().all())

    async def get_member_for_user(
        self, family_id: UUID, user_id: UUID
    ) -> Optional[FamilyMemberModel]:
        result = await self.session.execute(
            select(FamilyMemberModel).where(
                FamilyMemberModel.family_id == family_id,
                FamilyMemberModel.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    async def get_by_id_or_user_in_family(
        self, family_id: UUID, target_id: UUID
    ) -> Optional[FamilyMemberModel]:
        result = await self.session.execute(
            select(FamilyMemberModel).where(
                FamilyMemberModel.family_id == family_id,
                (FamilyMemberModel.id == target_id) | (FamilyMemberModel.user_id == target_id),
            )
        )
        return result.scalar_one_or_none()

    async def count_by_family(self, family_id: UUID) -> int:
        result = await self.session.execute(
            select(func.count(FamilyMemberModel.id)).where(
                FamilyMemberModel.family_id == family_id
            )
        )
        return result.scalar() or 0

    async def add(self, member: FamilyMemberModel) -> FamilyMemberModel:
        self.session.add(member)
        await self.session.flush()
        return member

    async def delete(self, member: FamilyMemberModel) -> None:
        await self.session.delete(member)
        await self.session.flush()
