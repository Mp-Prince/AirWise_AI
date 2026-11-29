"""Service logic for indoor plant advisor and care reminders (Phase 10)."""
from datetime import datetime, time as dt_time, timedelta, timezone
from typing import Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.air_quality_readings.service import AirQualityService
from app.modules.daily_routines.models import DailyRoutineModel, RoutineStatus, RoutineType
from app.modules.daily_routines.repository import DailyRoutineRepository
from app.modules.family_members.models import FamilyMemberModel
from app.modules.indoor_plants.models import DEFAULT_INDOOR_PLANTS, IndoorPlantModel
from app.modules.locations.service import LocationService
from app.modules.plant_reminders.models import PlantReminderModel
from app.modules.plant_reminders.repository import PlantRepository
from app.modules.plant_reminders.schema import (
    AddPlantToPlannerRequest,
    IndoorPlantSuggestion,
    PlantCareItem,
    PlantCareRoomSummary,
    PlantCareSummaryResponse,
    PlantReminderCreate,
    PlantReminderListResponse,
    PlantReminderResponse,
    PlantReminderUpdate,
    PlantSuggestionsResponse,
)
from app.modules.user_profiles.service import UserProfileService
from app.modules.weather_readings.service import WeatherService

SCIENCE_DISCLAIMER = (
    "Houseplants support indoor comfort, natural humidity balance, and minor trace VOC absorption, "
    "but they do not remove PM2.5 particulate pollution as fast as closed windows, source control, or HEPA filtration."
)

# Sealed-chamber baseline VOC uptake reference factors (mg/day per potted plant, estimated).
CHAMBER_VOC_MG_PER_DAY_BY_SLUG = {
    "areca-palm": 0.60,
    "boston-fern": 0.55,
    "peace-lily": 0.50,
    "rubber-plant": 0.50,
    "spider-plant": 0.45,
    "golden-pothos": 0.45,
    "snake-plant": 0.40,
    "parlor-palm": 0.40,
    "baby-rubber-plant": 0.30,
}
DEFAULT_CUSTOM_VOC_MG_PER_DAY = 0.35
CHAMBER_SQFT_PER_PLANT = 100


def compute_plant_care_summary(
    reminders: list[PlantReminderModel],
    plant_slug_by_id: dict[UUID, str],
    now: Optional[datetime] = None,
) -> PlantCareSummaryResponse:
    """Compute household plant count, estimated lab-chamber VOC uptake, and watering recency."""
    ref = now or datetime.now(timezone.utc)
    total_plants = 0
    watered_logged = 0
    never_watered = 0
    due_or_overdue = 0
    total_daily_voc = 0.0
    room_totals: dict[str, dict] = {}
    items: list[PlantCareItem] = []

    for rem in reminders:
        if not rem.is_active:
            continue
        qty = max(1, int(getattr(rem, "quantity", 1) or 1))
        slug = plant_slug_by_id.get(rem.plant_id) if rem.plant_id else None
        per_pot_mg = CHAMBER_VOC_MG_PER_DAY_BY_SLUG.get(slug or "", DEFAULT_CUSTOM_VOC_MG_PER_DAY)
        entry_voc_mg = round(per_pot_mg * qty, 2)

        due_ts = (
            rem.next_due_at
            if rem.next_due_at.tzinfo
            else rem.next_due_at.replace(tzinfo=timezone.utc)
        )
        is_overdue = due_ts < ref
        is_due = due_ts.date() <= ref.date()
        if is_due or is_overdue:
            due_or_overdue += 1

        last_ts = None
        days_since = None
        if rem.last_completed_at:
            last_ts = (
                rem.last_completed_at
                if rem.last_completed_at.tzinfo
                else rem.last_completed_at.replace(tzinfo=timezone.utc)
            )
            days_since = max(0, (ref.date() - last_ts.date()).days)
            watered_logged += 1
        else:
            never_watered += 1

        room = rem.room_label or "Living Room"
        if room not in room_totals:
            room_totals[room] = {"plant_count": 0, "voc_mg": 0.0}
        room_totals[room]["plant_count"] += qty
        room_totals[room]["voc_mg"] = round(room_totals[room]["voc_mg"] + entry_voc_mg, 2)

        total_plants += qty
        total_daily_voc = round(total_daily_voc + entry_voc_mg, 2)

        items.append(
            PlantCareItem(
                id=rem.id,
                plant_id=rem.plant_id,
                plant_name=rem.plant_name,
                is_custom=rem.is_custom,
                room_label=room,
                reminder_type=rem.reminder_type,
                quantity=qty,
                interval_days=rem.interval_days,
                preferred_time=rem.preferred_time or dt_time(9, 0),
                last_watered_at=last_ts,
                days_since_watered=days_since,
                next_due_at=due_ts,
                is_due=is_due,
                is_overdue=is_overdue,
                estimated_voc_mg_per_day_per_pot=per_pot_mg,
                estimated_voc_mg_per_day_total=entry_voc_mg,
                notes=rem.notes,
            )
        )

    room_breakdown = [
        PlantCareRoomSummary(
            room_label=room,
            plant_count=vals["plant_count"],
            estimated_daily_voc_mg=vals["voc_mg"],
        )
        for room, vals in sorted(room_totals.items())
    ]

    return PlantCareSummaryResponse(
        total_plants=total_plants,
        total_entries=len(items),
        rooms_count=len(room_breakdown),
        watered_logged_count=watered_logged,
        never_watered_count=never_watered,
        due_or_overdue_count=due_or_overdue,
        estimated_daily_voc_mg=total_daily_voc,
        estimated_monthly_voc_mg=round(total_daily_voc * 30, 2),
        chamber_heuristic_sqft=total_plants * CHAMBER_SQFT_PER_PLANT,
        is_estimated=True,
        estimate_methodology=(
            "Estimated lab-chamber trace VOC support sums pot quantity x per-species reference factor "
            "(0.30 to 0.60 mg/day per pot) and NASA-era 1 plant per 100 sq ft chamber greenery heuristic."
        ),
        pm25_honesty_note=(
            "Important: In real ventilated rooms, indoor air exchange dominates and houseplants do NOT measurably remove PM2.5 particles. "
            "Keep windows closed during smog spikes and rely on HEPA filtration or source control for PM2.5 protection."
        ),
        room_breakdown=room_breakdown,
        plants=items,
    )

CHILD_SENSITIVE_RELATIONS = {"child", "kid", "toddler", "infant"}


def build_plant_advisory_context(
    location_name: Optional[str],
    aqi_value: Optional[int],
    aqi_standard: Optional[str],
    humidity_pct: Optional[float],
) -> str:
    loc_label = location_name or "your home"
    if aqi_value is None:
        base = f"No live AQI reading is stored yet for {loc_label}; pair indoor greenery with live AQI checks before opening windows."
    elif aqi_value >= 101:
        base = (
            f"AQI in {loc_label} is {aqi_value} ({aqi_standard}). Keep windows closed and rely on filtration for PM2.5; "
            "set biweekly leaf-wipe reminders so indoor dust does not settle on foliage."
        )
    else:
        base = (
            f"AQI in {loc_label} is {aqi_value} ({aqi_standard}). Brief cross-ventilation alongside indoor plants helps keep indoor air fresh."
        )

    if humidity_pct is not None and humidity_pct < 40:
        return base + f" Indoor humidity support is especially helpful right now ({round(humidity_pct)}% ambient humidity)."
    return base


def rank_plant_suggestions(
    plants: list[IndoorPlantModel],
    *,
    light_level: Optional[str] = None,
    difficulty: Optional[str] = None,
    pet_safe_only: Optional[bool] = None,
    has_child_dependent: bool = False,
    humidity_pct: Optional[float] = None,
    aqi_value: Optional[int] = None,
) -> tuple[list[IndoorPlantSuggestion], bool]:
    """Filter and score indoor plants deterministically with household safety guardrails."""
    enforce_safe = pet_safe_only if pet_safe_only is not None else has_child_dependent

    ranked: list[tuple[int, IndoorPlantSuggestion]] = []
    for plant in plants:
        if enforce_safe and not plant.pet_safe:
            continue
        if light_level and plant.light_level != light_level:
            continue
        if difficulty and plant.care_difficulty != difficulty:
            continue

        score = 0
        reasons: list[str] = []

        if plant.pet_safe:
            score += 2
            reasons.append("Safe for households with pets and children")
        if plant.care_difficulty == "easy":
            score += 2
            reasons.append("Low-maintenance indoor care")
        if humidity_pct is not None and humidity_pct < 45 and plant.humidity_preference in ("moderate", "high"):
            score += 2
            reasons.append("Helps buffer dry indoor air")
        if aqi_value is not None and aqi_value >= 101 and plant.leaf_care_interval_days <= 14:
            score += 1
            reasons.append("Easy-to-wipe foliage during high-dust periods")
        if not reasons:
            reasons.append(f"Well-suited for {plant.light_level.replace('_', ' ')} light spaces")

        suggestion = IndoorPlantSuggestion(
            id=plant.id,
            slug=plant.slug,
            common_name=plant.common_name,
            scientific_name=plant.scientific_name,
            light_level=plant.light_level,
            humidity_preference=plant.humidity_preference,
            water_interval_days=plant.water_interval_days,
            leaf_care_interval_days=plant.leaf_care_interval_days,
            pet_safe=plant.pet_safe,
            child_safe_note=plant.child_safe_note,
            care_difficulty=plant.care_difficulty,
            target_benefits=list(plant.target_benefits or []),
            limitations_note=plant.limitations_note,
            match_reason="; ".join(reasons[:2]),
        )
        ranked.append((score, suggestion))

    ranked.sort(key=lambda item: (-item[0], item[1].common_name))
    return [item[1] for item in ranked], enforce_safe


class PlantAdvisorService:
    """Business logic for Phase 10 indoor plant advisor and reminders."""

    def __init__(self, session: AsyncSession):
        self.session = session
        self.repo = PlantRepository(session)

    async def ensure_catalog_seeded(self) -> None:
        if await self.repo.count_plants() > 0:
            return
        models = [IndoorPlantModel(**item) for item in DEFAULT_INDOOR_PLANTS]
        await self.repo.add_plants(models)

    async def _has_child_dependent_or_sensitivity(self, user_id: UUID) -> bool:
        profile = await UserProfileService(self.session).get_by_user_id(user_id)
        if profile:
            sens = [s.lower() for s in (profile.sensitivities or [])]
            if any("child" in s or "infant" in s or "pregnan" in s for s in sens):
                return True

        family_ids_res = await self.session.execute(
            select(FamilyMemberModel.family_id).where(FamilyMemberModel.user_id == user_id)
        )
        family_ids = list(family_ids_res.scalars().all())
        if not family_ids:
            return False

        all_members_res = await self.session.execute(
            select(FamilyMemberModel.relation_type).where(
                FamilyMemberModel.family_id.in_(family_ids)
            )
        )
        for rel in all_members_res.scalars().all():
            if rel and rel.strip().lower() in CHILD_SENSITIVE_RELATIONS:
                return True
        return False

    async def _get_environment_context(self, user_id: UUID) -> dict:
        loc = await LocationService(self.session).get_default_location(user_id)
        if not loc:
            locs = await LocationService(self.session).get_by_user(user_id)
            loc = locs[0] if locs else None

        aqi_val: Optional[int] = None
        aqi_std: Optional[str] = None
        humidity_pct: Optional[float] = None
        if loc:
            latest_aqi = await AirQualityService(self.session).get_latest_reading(loc.id)
            if latest_aqi:
                aqi_val = latest_aqi.aqi_value
                aqi_std = latest_aqi.aqi_standard
            latest_weather = await WeatherService(self.session).get_latest_reading(loc.id)
            if latest_weather and latest_weather.humidity_pct is not None:
                humidity_pct = float(latest_weather.humidity_pct)

        return {
            "location_name": (loc.city or loc.name) if loc else None,
            "aqi_value": aqi_val,
            "aqi_standard": aqi_std,
            "humidity_pct": humidity_pct,
        }

    async def get_suggestions(
        self,
        user_id: UUID,
        light_level: Optional[str] = None,
        difficulty: Optional[str] = None,
        pet_safe_only: Optional[bool] = None,
    ) -> PlantSuggestionsResponse:
        await self.ensure_catalog_seeded()
        plants = await self.repo.list_plants()
        has_child = await self._has_child_dependent_or_sensitivity(user_id)
        env = await self._get_environment_context(user_id)

        ranked, auto_filtered = rank_plant_suggestions(
            plants,
            light_level=light_level,
            difficulty=difficulty,
            pet_safe_only=pet_safe_only,
            has_child_dependent=has_child,
            humidity_pct=env["humidity_pct"],
            aqi_value=env["aqi_value"],
        )
        advisory = build_plant_advisory_context(
            env["location_name"],
            env["aqi_value"],
            env["aqi_standard"],
            env["humidity_pct"],
        )
        return PlantSuggestionsResponse(
            plants=ranked,
            total=len(ranked),
            safety_auto_filtered=auto_filtered,
            has_child_dependent=has_child,
            location_name=env["location_name"],
            aqi_value=env["aqi_value"],
            aqi_standard=env["aqi_standard"],
            context_advisory=advisory,
            science_disclaimer=SCIENCE_DISCLAIMER,
        )

    @staticmethod
    def _serialize_reminder(model: PlantReminderModel, now: Optional[datetime] = None) -> PlantReminderResponse:
        ref = now or datetime.now(timezone.utc)
        due_ts = (
            model.next_due_at
            if model.next_due_at.tzinfo
            else model.next_due_at.replace(tzinfo=timezone.utc)
        )
        is_overdue = model.is_active and due_ts < ref
        is_due = model.is_active and due_ts.date() <= ref.date()
        resp = PlantReminderResponse.model_validate(model)
        resp.is_due = is_due
        resp.is_overdue = is_overdue
        return resp

    async def list_reminders(self, user_id: UUID) -> PlantReminderListResponse:
        items = await self.repo.list_reminders_for_user(user_id)
        now = datetime.now(timezone.utc)
        serialized = [self._serialize_reminder(r, now=now) for r in items]
        return PlantReminderListResponse(
            reminders=serialized,
            due_count=sum(1 for r in serialized if r.is_due),
            overdue_count=sum(1 for r in serialized if r.is_overdue),
        )

    async def get_care_summary(self, user_id: UUID) -> PlantCareSummaryResponse:
        await self.ensure_catalog_seeded()
        plants = await self.repo.list_plants()
        plant_slug_by_id = {p.id: p.slug for p in plants}
        reminders = await self.repo.list_reminders_for_user(user_id, active_only=True)
        return compute_plant_care_summary(reminders, plant_slug_by_id)

    async def create_reminder(
        self, user_id: UUID, payload: PlantReminderCreate
    ) -> PlantReminderResponse:
        await self.ensure_catalog_seeded()
        resolved_name = (payload.plant_name or "").strip()
        is_custom = payload.plant_id is None
        plant_id = payload.plant_id

        if plant_id is not None:
            plant = await self.repo.get_plant_by_id(plant_id)
            if not plant:
                raise ValueError("Selected catalog plant not found")
            resolved_name = resolved_name or plant.common_name
            is_custom = False
        elif not resolved_name:
            raise ValueError("Please choose a plant or enter a custom plant name")

        now = datetime.now(timezone.utc)
        first_due = datetime.combine(
            (now + timedelta(days=payload.interval_days)).date(),
            payload.preferred_time,
            tzinfo=timezone.utc,
        )
        reminder = PlantReminderModel(
            user_id=user_id,
            plant_id=plant_id,
            plant_name=resolved_name,
            is_custom=is_custom,
            room_label=payload.room_label.strip() or "Living Room",
            reminder_type=payload.reminder_type,
            quantity=payload.quantity,
            interval_days=payload.interval_days,
            preferred_time=payload.preferred_time,
            next_due_at=first_due,
            notes=payload.notes.strip() if payload.notes else None,
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        await self.repo.add_reminder(reminder)
        return self._serialize_reminder(reminder, now=now)

    async def update_reminder(
        self, reminder_id: UUID, user_id: UUID, payload: PlantReminderUpdate
    ) -> Optional[PlantReminderResponse]:
        reminder = await self.repo.get_reminder_for_user(reminder_id, user_id)
        if not reminder:
            return None

        if payload.plant_name is not None:
            reminder.plant_name = payload.plant_name.strip()
        if payload.room_label is not None:
            reminder.room_label = payload.room_label.strip()
        if payload.reminder_type is not None:
            reminder.reminder_type = payload.reminder_type
        if payload.quantity is not None:
            reminder.quantity = payload.quantity
        if payload.interval_days is not None:
            reminder.interval_days = payload.interval_days
        if payload.preferred_time is not None:
            reminder.preferred_time = payload.preferred_time
        if payload.notes is not None:
            reminder.notes = payload.notes.strip() or None
        if payload.is_active is not None:
            reminder.is_active = payload.is_active

        now = datetime.now(timezone.utc)
        reminder.updated_at = now
        await self.session.flush()
        return self._serialize_reminder(reminder, now=now)

    async def complete_reminder(
        self, reminder_id: UUID, user_id: UUID
    ) -> Optional[PlantReminderResponse]:
        reminder = await self.repo.get_reminder_for_user(reminder_id, user_id)
        if not reminder:
            return None

        now = datetime.now(timezone.utc)
        reminder.last_completed_at = now
        reminder.next_due_at = datetime.combine(
            (now + timedelta(days=reminder.interval_days)).date(),
            reminder.preferred_time,
            tzinfo=timezone.utc,
        )
        reminder.updated_at = now
        await self.session.flush()
        return self._serialize_reminder(reminder, now=now)

    async def delete_reminder(self, reminder_id: UUID, user_id: UUID) -> bool:
        reminder = await self.repo.get_reminder_for_user(reminder_id, user_id)
        if not reminder:
            return False
        await self.repo.delete_reminder(reminder)
        return True

    async def add_to_planner(
        self,
        reminder_id: UUID,
        user_id: UUID,
        payload: AddPlantToPlannerRequest,
    ) -> Optional[DailyRoutineModel]:
        reminder = await self.repo.get_reminder_for_user(reminder_id, user_id)
        if not reminder:
            return None

        loc = await LocationService(self.session).get_default_location(user_id)
        start_t = payload.start_time or reminder.preferred_time or dt_time(9, 0)
        start_dt = datetime.combine(datetime.today().date(), start_t)
        end_dt = start_dt + timedelta(minutes=payload.duration_minutes)
        if end_dt.date() != start_dt.date():
            end_t = dt_time(23, 59)
        else:
            end_t = end_dt.time()

        task_label = reminder.reminder_type.replace("_", " ").title()
        routine = DailyRoutineModel(
            user_id=user_id,
            name=f"{task_label}: {reminder.plant_name} ({reminder.room_label})"[:160],
            description=reminder.notes or f"Scheduled indoor plant care every {reminder.interval_days} day(s).",
            routine_type=RoutineType.INDOOR_AIR,
            routine_date=payload.routine_date or reminder.next_due_at.date(),
            start_time=start_t,
            end_time=end_t,
            days_of_week=[],
            location_id=loc.id if loc else None,
            status=RoutineStatus.PLANNED,
            reminder_minutes=15,
            is_active=True,
        )
        return await DailyRoutineRepository(self.session).add(routine)
