"""Pydantic schemas for indoor plant suggestions and reminders (Phase 10)."""
from datetime import date, datetime, time
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


LightLevel = Literal["low", "medium", "bright_indirect"]
CareDifficulty = Literal["easy", "moderate"]
ReminderType = Literal["water", "wipe_leaves", "fertilize", "ventilation_check"]


class IndoorPlantSuggestion(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    common_name: str
    scientific_name: str
    light_level: str
    humidity_preference: str
    water_interval_days: int
    leaf_care_interval_days: int
    pet_safe: bool
    child_safe_note: str
    care_difficulty: str
    target_benefits: list[str]
    limitations_note: str
    match_reason: str


class PlantSuggestionsResponse(BaseModel):
    plants: list[IndoorPlantSuggestion]
    total: int
    safety_auto_filtered: bool
    has_child_dependent: bool
    location_name: Optional[str] = None
    aqi_value: Optional[int] = None
    aqi_standard: Optional[str] = None
    context_advisory: str
    science_disclaimer: str


class PlantReminderCreate(BaseModel):
    plant_id: Optional[UUID] = None
    plant_name: Optional[str] = Field(None, min_length=2, max_length=120)
    room_label: str = Field(default="Living Room", min_length=1, max_length=80)
    reminder_type: ReminderType = "water"
    quantity: int = Field(default=1, ge=1, le=100)
    interval_days: int = Field(default=7, ge=1, le=90)
    preferred_time: time = Field(default=time(9, 0))
    notes: Optional[str] = Field(None, max_length=500)


class PlantReminderUpdate(BaseModel):
    plant_name: Optional[str] = Field(None, min_length=2, max_length=120)
    room_label: Optional[str] = Field(None, min_length=1, max_length=80)
    reminder_type: Optional[ReminderType] = None
    quantity: Optional[int] = Field(None, ge=1, le=100)
    interval_days: Optional[int] = Field(None, ge=1, le=90)
    preferred_time: Optional[time] = None
    notes: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class PlantReminderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    plant_id: Optional[UUID] = None
    plant_name: str
    is_custom: bool
    room_label: str
    reminder_type: str
    quantity: int = 1
    interval_days: int
    preferred_time: time
    next_due_at: datetime
    last_completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    is_active: bool
    is_due: bool = False
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class PlantReminderListResponse(BaseModel):
    reminders: list[PlantReminderResponse]
    due_count: int
    overdue_count: int


class AddPlantToPlannerRequest(BaseModel):
    routine_date: Optional[date] = None
    start_time: Optional[time] = None
    duration_minutes: int = Field(default=15, ge=5, le=120)


class PlantCareRoomSummary(BaseModel):
    room_label: str
    plant_count: int
    estimated_daily_voc_mg: float


class PlantCareItem(BaseModel):
    id: UUID
    plant_id: Optional[UUID] = None
    plant_name: str
    is_custom: bool
    room_label: str
    reminder_type: str
    quantity: int
    interval_days: int
    preferred_time: time = time(9, 0)
    last_watered_at: Optional[datetime] = None
    days_since_watered: Optional[int] = None
    next_due_at: datetime
    is_due: bool
    is_overdue: bool
    estimated_voc_mg_per_day_per_pot: float
    estimated_voc_mg_per_day_total: float
    notes: Optional[str] = None


class PlantCareSummaryResponse(BaseModel):
    total_plants: int
    total_entries: int
    rooms_count: int
    watered_logged_count: int
    never_watered_count: int
    due_or_overdue_count: int
    estimated_daily_voc_mg: float
    estimated_monthly_voc_mg: float
    chamber_heuristic_sqft: int
    is_estimated: bool = True
    estimate_methodology: str
    pm25_honesty_note: str
    room_breakdown: list[PlantCareRoomSummary]
    plants: list[PlantCareItem]
