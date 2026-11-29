"""Indoor plants & care reminders API module (Phase 10)."""
from typing import Annotated, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_async_session
from app.modules.daily_routines.schema import DailyRoutineResponse
from app.modules.daily_routines.service import compute_safety_band
from app.modules.plant_reminders.schema import (
    AddPlantToPlannerRequest,
    PlantCareSummaryResponse,
    PlantReminderCreate,
    PlantReminderListResponse,
    PlantReminderResponse,
    PlantReminderUpdate,
    PlantSuggestionsResponse,
)
from app.modules.plant_reminders.service import PlantAdvisorService
from app.modules.users.models import UserModel
from app.modules.users.routes import get_current_active_user

router = APIRouter(tags=["plants"])


@router.get("/suggestions", response_model=PlantSuggestionsResponse)
async def list_plant_suggestions(
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
    light_level: Optional[str] = Query(None, description="Filter by light: low, medium, bright_indirect"),
    difficulty: Optional[str] = Query(None, description="Filter by care difficulty: easy, moderate"),
    pet_safe_only: Optional[bool] = Query(
        None,
        description="Filter strictly to pet/child safe species (defaults to True when family has child dependents)",
    ),
):
    """Return indoor plant suggestions ranked with pet/child safety & local AQI/humidity context."""
    service = PlantAdvisorService(session)
    res = await service.get_suggestions(
        user_id=current_user.id,
        light_level=light_level,
        difficulty=difficulty,
        pet_safe_only=pet_safe_only,
    )
    await session.commit()
    return res


@router.get("/reminders", response_model=PlantReminderListResponse)
async def list_plant_reminders(
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """List saved indoor plants and recurring care/ventilation reminders."""
    return await PlantAdvisorService(session).list_reminders(current_user.id)


@router.get("/care-summary", response_model=PlantCareSummaryResponse)
async def get_plant_care_summary(
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """Return household plant inventory count, estimated lab-chamber VOC uptake, and watering status."""
    return await PlantAdvisorService(session).get_care_summary(current_user.id)


@router.post("/reminders", response_model=PlantReminderResponse, status_code=status.HTTP_201_CREATED)
async def create_plant_reminder(
    payload: PlantReminderCreate,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """Create a recurring care or indoor-air reminder for a catalog or custom plant."""
    service = PlantAdvisorService(session)
    try:
        created = await service.create_reminder(current_user.id, payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    await session.commit()
    return created


@router.patch("/reminders/{reminder_id}", response_model=PlantReminderResponse)
async def update_plant_reminder(
    reminder_id: UUID,
    payload: PlantReminderUpdate,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """Update room, interval, preferred time, or active status of a plant reminder."""
    updated = await PlantAdvisorService(session).update_reminder(
        reminder_id, current_user.id, payload
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Plant reminder not found")
    await session.commit()
    return updated


@router.post("/reminders/{reminder_id}/complete", response_model=PlantReminderResponse)
async def complete_plant_reminder(
    reminder_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """Mark a plant reminder done and advance its next due timestamp by interval_days."""
    updated = await PlantAdvisorService(session).complete_reminder(reminder_id, current_user.id)
    if not updated:
        raise HTTPException(status_code=404, detail="Plant reminder not found")
    await session.commit()
    return updated


@router.delete("/reminders/{reminder_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_plant_reminder(
    reminder_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """Delete a plant care reminder."""
    deleted = await PlantAdvisorService(session).delete_reminder(reminder_id, current_user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Plant reminder not found")
    await session.commit()


@router.post(
    "/reminders/{reminder_id}/add-to-planner",
    response_model=DailyRoutineResponse,
    status_code=status.HTTP_201_CREATED,
)
async def add_plant_reminder_to_planner(
    reminder_id: UUID,
    payload: AddPlantToPlannerRequest,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    """Schedule a plant care reminder as an Indoor Air task in Daily Planner."""
    routine = await PlantAdvisorService(session).add_to_planner(
        reminder_id, current_user.id, payload
    )
    if not routine:
        raise HTTPException(status_code=404, detail="Plant reminder not found")
    await session.commit()
    await session.refresh(routine)
    band, note = compute_safety_band(routine.routine_type, None, False)
    resp = DailyRoutineResponse.model_validate(routine)
    resp.safety_band = band
    resp.safety_note = note
    return resp
