"""Unit & authorization tests for Phase 10 (Indoor plant advisor & care reminders)."""
from datetime import date, datetime, time as dt_time, timedelta, timezone
import uuid

from fastapi.testclient import TestClient
import pytest

from app.main import app
from app.modules.daily_routines.schema import DailyRoutineResponse
from app.modules.daily_routines.service import compute_safety_band
from app.modules.indoor_plants.models import DEFAULT_INDOOR_PLANTS, IndoorPlantModel
from app.modules.plant_reminders.models import PlantReminderModel
from app.modules.plant_reminders.schema import AddPlantToPlannerRequest, PlantReminderCreate
from app.modules.plant_reminders.service import (
    PlantAdvisorService,
    build_plant_advisory_context,
    compute_plant_care_summary,
    rank_plant_suggestions,
)


def _sample_plant_models() -> list[IndoorPlantModel]:
    return [IndoorPlantModel(id=uuid.uuid4(), **item) for item in DEFAULT_INDOOR_PLANTS]


def test_plant_catalog_safety_auto_filtering_for_child_dependent():
    plants = _sample_plant_models()
    safe_list, auto_filtered = rank_plant_suggestions(
        plants,
        has_child_dependent=True,
        pet_safe_only=None,
    )
    assert auto_filtered is True
    assert len(safe_list) > 0
    assert all(p.pet_safe is True for p in safe_list)

    # Explicit override allows viewing full catalog if requested
    all_list, overridden = rank_plant_suggestions(
        plants,
        has_child_dependent=True,
        pet_safe_only=False,
    )
    assert overridden is False
    assert len(all_list) == len(DEFAULT_INDOOR_PLANTS)
    assert any(p.pet_safe is False for p in all_list)


def test_plant_light_filter_and_honest_aqi_advisory():
    plants = _sample_plant_models()
    low_light_safe, _ = rank_plant_suggestions(
        plants,
        light_level="low",
        pet_safe_only=True,
        humidity_pct=30.0,
        aqi_value=145,
    )
    assert len(low_light_safe) >= 1
    assert all(p.light_level == "low" and p.pet_safe for p in low_light_safe)

    advisory = build_plant_advisory_context("Bengaluru", 145, "US_AQI", 32.0)
    assert "Bengaluru" in advisory
    assert "145" in advisory
    assert "filtration" in advisory.lower()


@pytest.mark.asyncio
async def test_custom_plant_reminder_create_and_complete_advances_due_date():
    class FakeSession:
        async def flush(self):
            return None

    class FakePlantRepo:
        def __init__(self):
            self.reminders = []

        async def count_plants(self):
            return len(DEFAULT_INDOOR_PLANTS)

        async def get_plant_by_id(self, _plant_id):
            return None

        async def add_reminder(self, reminder):
            reminder.id = uuid.uuid4()
            self.reminders.append(reminder)
            return reminder

        async def get_reminder_for_user(self, reminder_id, user_id):
            return next(
                (r for r in self.reminders if r.id == reminder_id and r.user_id == user_id),
                None,
            )

    svc = PlantAdvisorService(FakeSession())
    svc.repo = FakePlantRepo()
    uid = uuid.uuid4()

    created = await svc.create_reminder(
        uid,
        PlantReminderCreate(
            plant_name="Money Tree (Custom)",
            room_label="Study Desk",
            reminder_type="water",
            interval_days=5,
        ),
    )
    assert created.is_custom is True
    assert created.plant_name == "Money Tree (Custom)"
    assert created.interval_days == 5

    completed = await svc.complete_reminder(created.id, uid)
    assert completed is not None
    assert completed.last_completed_at is not None
    assert completed.next_due_at.date() == (datetime.now(timezone.utc) + timedelta(days=5)).date()


@pytest.mark.asyncio
async def test_add_plant_reminder_to_planner_builds_valid_routine_response(monkeypatch):
    from app.modules.plant_reminders import service as plant_svc_mod

    class FakeSession:
        pass

    uid = uuid.uuid4()
    rem_id = uuid.uuid4()
    now = datetime.now(timezone.utc)

    reminder = type(
        "FakeReminder",
        (),
        {
            "id": rem_id,
            "user_id": uid,
            "plant_name": "Spider Plant",
            "room_label": "Living Room",
            "reminder_type": "water",
            "interval_days": 5,
            "preferred_time": dt_time(9, 0),
            "next_due_at": now,
            "notes": None,
        },
    )()

    class FakePlantRepo:
        async def get_reminder_for_user(self, rid, user_id):
            return reminder if rid == rem_id and user_id == uid else None

    class FakeLocService:
        def __init__(self, _s):
            pass

        async def get_default_location(self, _uid):
            return None

    class FakeRoutineRepo:
        def __init__(self, _s):
            pass

        async def add(self, routine):
            routine.id = uuid.uuid4()
            routine.created_at = now
            routine.updated_at = now
            return routine

    monkeypatch.setattr(plant_svc_mod, "LocationService", FakeLocService)
    monkeypatch.setattr(plant_svc_mod, "DailyRoutineRepository", FakeRoutineRepo)

    svc = PlantAdvisorService(FakeSession())
    svc.repo = FakePlantRepo()

    routine = await svc.add_to_planner(
        rem_id,
        uid,
        AddPlantToPlannerRequest(routine_date=date(2026, 11, 29), start_time=dt_time(9, 0), duration_minutes=15),
    )
    assert routine is not None
    assert routine.routine_type == "indoor_air"
    band, note = compute_safety_band(routine.routine_type, None, False)
    resp = DailyRoutineResponse.model_validate(routine)
    resp.safety_band = band
    resp.safety_note = note
    assert resp.safety_band == "safe"
    assert resp.safety_note == note


def test_unauthenticated_plant_endpoints_rejected():
    client = TestClient(app)
    assert client.get("/api/v1/plants/suggestions").status_code == 401
    assert client.get("/api/v1/plants/reminders").status_code == 401
    assert client.get("/api/v1/plants/care-summary").status_code == 401
    assert (
        client.post(
            "/api/v1/plants/reminders",
            json={"plant_name": "Spider Plant", "room_label": "Hall"},
        ).status_code
        == 401
    )


def test_compute_plant_care_summary_counts_pots_watering_and_voc():
    now = datetime(2026, 11, 29, 10, 0, tzinfo=timezone.utc)
    spider_id = uuid.uuid4()
    uid = uuid.uuid4()

    rem1 = PlantReminderModel(
        id=uuid.uuid4(),
        user_id=uid,
        plant_id=spider_id,
        plant_name="Spider Plant",
        is_custom=False,
        room_label="Living Room",
        reminder_type="water",
        quantity=3,
        interval_days=5,
        next_due_at=now + timedelta(days=2),
        last_completed_at=now - timedelta(days=3),
        is_active=True,
    )
    rem2 = PlantReminderModel(
        id=uuid.uuid4(),
        user_id=uid,
        plant_id=None,
        plant_name="Tulsi",
        is_custom=True,
        room_label="Balcony",
        reminder_type="water",
        quantity=2,
        interval_days=2,
        next_due_at=now - timedelta(days=1),
        last_completed_at=None,
        is_active=True,
    )

    summary = compute_plant_care_summary([rem1, rem2], {spider_id: "spider-plant"}, now=now)
    assert summary.total_plants == 5
    assert summary.rooms_count == 2
    assert summary.watered_logged_count == 1
    assert summary.never_watered_count == 1
    assert summary.due_or_overdue_count == 1
    # 3 * 0.45 + 2 * 0.35 = 1.35 + 0.70 = 2.05 mg/day
    assert summary.estimated_daily_voc_mg == 2.05
    assert summary.is_estimated is True
    assert summary.plants[0].days_since_watered == 3
    assert summary.plants[1].last_watered_at is None
