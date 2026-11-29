"""Repository layer for indoor plants and plant care reminders (Phase 10)."""
from typing import Optional
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.indoor_plants.models import IndoorPlantModel
from app.modules.plant_reminders.models import PlantReminderModel


class PlantRepository:
    """Database access layer for indoor_plants and plant_reminders."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def count_plants(self) -> int:
        res = await self.session.execute(select(func.count(IndoorPlantModel.id)))
        return res.scalar() or 0

    async def list_plants(self) -> list[IndoorPlantModel]:
        res = await self.session.execute(
            select(IndoorPlantModel)
            .where(IndoorPlantModel.is_active.is_(True))
            .order_by(IndoorPlantModel.common_name.asc())
        )
        return list(res.scalars().all())

    async def get_plant_by_id(self, plant_id: UUID) -> Optional[IndoorPlantModel]:
        res = await self.session.execute(
            select(IndoorPlantModel).where(IndoorPlantModel.id == plant_id)
        )
        return res.scalar_one_or_none()

    async def add_plants(self, plants: list[IndoorPlantModel]) -> None:
        self.session.add_all(plants)
        await self.session.flush()

    async def list_reminders_for_user(
        self, user_id: UUID, active_only: bool = False
    ) -> list[PlantReminderModel]:
        query = select(PlantReminderModel).where(PlantReminderModel.user_id == user_id)
        if active_only:
            query = query.where(PlantReminderModel.is_active.is_(True))
        query = query.order_by(PlantReminderModel.next_due_at.asc(), PlantReminderModel.created_at.desc())
        res = await self.session.execute(query)
        return list(res.scalars().all())

    async def get_reminder_for_user(
        self, reminder_id: UUID, user_id: UUID
    ) -> Optional[PlantReminderModel]:
        res = await self.session.execute(
            select(PlantReminderModel).where(
                PlantReminderModel.id == reminder_id,
                PlantReminderModel.user_id == user_id,
            )
        )
        return res.scalar_one_or_none()

    async def add_reminder(self, reminder: PlantReminderModel) -> PlantReminderModel:
        self.session.add(reminder)
        await self.session.flush()
        return reminder

    async def delete_reminder(self, reminder: PlantReminderModel) -> None:
        await self.session.delete(reminder)
        await self.session.flush()
