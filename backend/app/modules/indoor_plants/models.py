"""Indoor plants catalog entity model and curated seed catalog (Phase 10)."""
import uuid
from datetime import datetime, timezone
from sqlalchemy import ARRAY, Boolean, DateTime, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database.base import Base


class IndoorPlantModel(Base):
    __tablename__ = "indoor_plants"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    common_name: Mapped[str] = mapped_column(String(120), nullable=False)
    scientific_name: Mapped[str] = mapped_column(String(160), nullable=False)
    light_level: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    humidity_preference: Mapped[str] = mapped_column(String(30), default="moderate", nullable=False)
    water_interval_days: Mapped[int] = mapped_column(Integer, default=7, nullable=False)
    leaf_care_interval_days: Mapped[int] = mapped_column(Integer, default=14, nullable=False)
    pet_safe: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False, index=True)
    child_safe_note: Mapped[str] = mapped_column(String(240), nullable=False)
    care_difficulty: Mapped[str] = mapped_column(String(20), default="easy", nullable=False)
    target_benefits: Mapped[list[str]] = mapped_column(ARRAY(String), default=list, nullable=False)
    limitations_note: Mapped[str] = mapped_column(Text, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    __table_args__ = (Index("ix_indoor_plants_light_pet_safe", "light_level", "pet_safe"),)


DEFAULT_INDOOR_PLANTS: list[dict] = [
    {
        "slug": "spider-plant",
        "common_name": "Spider Plant",
        "scientific_name": "Chlorophytum comosum",
        "light_level": "medium",
        "humidity_preference": "moderate",
        "water_interval_days": 5,
        "leaf_care_interval_days": 14,
        "pet_safe": True,
        "child_safe_note": "Non-toxic to cats, dogs, and children (ASPCA listed).",
        "care_difficulty": "easy",
        "target_benefits": ["Indoor greenery", "Humidity buffering", "Trace VOC support"],
        "limitations_note": "Supports general indoor comfort and minor trace VOC uptake; does not filter PM2.5 like a HEPA purifier.",
    },
    {
        "slug": "areca-palm",
        "common_name": "Areca Palm",
        "scientific_name": "Dypsis lutescens",
        "light_level": "bright_indirect",
        "humidity_preference": "moderate",
        "water_interval_days": 4,
        "leaf_care_interval_days": 14,
        "pet_safe": True,
        "child_safe_note": "Non-toxic to pets and safe for family living areas.",
        "care_difficulty": "moderate",
        "target_benefits": ["Natural humidification", "Dry-air relief", "Indoor greenery"],
        "limitations_note": "Helps add moisture in dry AC-cooled rooms; wipe fronds to prevent dust buildup rather than relying on it for PM2.5 removal.",
    },
    {
        "slug": "parlor-palm",
        "common_name": "Parlor Palm",
        "scientific_name": "Chamaedorea elegans",
        "light_level": "low",
        "humidity_preference": "moderate",
        "water_interval_days": 7,
        "leaf_care_interval_days": 14,
        "pet_safe": True,
        "child_safe_note": "Non-toxic to pets and suitable for bedrooms or nurseries.",
        "care_difficulty": "easy",
        "target_benefits": ["Low-light greenery", "Gentle humidity support"],
        "limitations_note": "Thrives away from bright windows; complements outdoor ventilation when AQI is clean.",
    },
    {
        "slug": "boston-fern",
        "common_name": "Boston Fern",
        "scientific_name": "Nephrolepis exaltata",
        "light_level": "medium",
        "humidity_preference": "high",
        "water_interval_days": 3,
        "leaf_care_interval_days": 10,
        "pet_safe": True,
        "child_safe_note": "Non-toxic to pets and children.",
        "care_difficulty": "moderate",
        "target_benefits": ["Humidity buffering", "Trace formaldehyde uptake in chamber studies"],
        "limitations_note": "Prefers consistent moisture and clean leaves; will not remove fine particulate pollution (PM2.5) from smoky air.",
    },
    {
        "slug": "baby-rubber-plant",
        "common_name": "Peperomia (Baby Rubber Plant)",
        "scientific_name": "Peperomia obtusifolia",
        "light_level": "low",
        "humidity_preference": "low",
        "water_interval_days": 9,
        "leaf_care_interval_days": 14,
        "pet_safe": True,
        "child_safe_note": "Non-toxic to cats, dogs, and small children.",
        "care_difficulty": "easy",
        "target_benefits": ["Low-maintenance greenery", "Compact desk/shelf fit"],
        "limitations_note": "Thick leaves tolerate low light and occasional missed watering; pair with closed windows during smog spikes.",
    },
    {
        "slug": "snake-plant",
        "common_name": "Snake Plant",
        "scientific_name": "Dracaena trifasciata",
        "light_level": "low",
        "humidity_preference": "low",
        "water_interval_days": 14,
        "leaf_care_interval_days": 14,
        "pet_safe": False,
        "child_safe_note": "Mildly toxic if chewed by pets or toddlers (contains saponins). Place out of reach.",
        "care_difficulty": "easy",
        "target_benefits": ["Nighttime CAM oxygen release", "Very drought tolerant", "Low-light friendly"],
        "limitations_note": "Very easy to keep alive in bedrooms, though oxygen output is modest and does not substitute fresh low-AQI airflow.",
    },
    {
        "slug": "peace-lily",
        "common_name": "Peace Lily",
        "scientific_name": "Spathiphyllum wallisii",
        "light_level": "medium",
        "humidity_preference": "moderate",
        "water_interval_days": 6,
        "leaf_care_interval_days": 14,
        "pet_safe": False,
        "child_safe_note": "Toxic if ingested by cats, dogs, or young children (calcium oxalates). Keep elevated.",
        "care_difficulty": "easy",
        "target_benefits": ["Indoor greenery", "Humidity buffering", "Clear drooping water cue"],
        "limitations_note": "Well-known NASA chamber plant for trace VOCs, yet real-room VOC reduction requires ventilation or activated-carbon filtration.",
    },
    {
        "slug": "golden-pothos",
        "common_name": "Golden Pothos (Money Plant)",
        "scientific_name": "Epipremnum aureum",
        "light_level": "low",
        "humidity_preference": "moderate",
        "water_interval_days": 7,
        "leaf_care_interval_days": 14,
        "pet_safe": False,
        "child_safe_note": "Toxic if chewed by pets or young children (calcium oxalate crystals). Hang or place high.",
        "care_difficulty": "easy",
        "target_benefits": ["Fast-growing shelf vine", "Indoor comfort", "Tolerates indoor shade"],
        "limitations_note": "Great starter houseplant for Indian apartments; keep soil damp not soggy and dust leaves biweekly.",
    },
    {
        "slug": "rubber-plant",
        "common_name": "Indian Rubber Plant",
        "scientific_name": "Ficus elastica",
        "light_level": "bright_indirect",
        "humidity_preference": "moderate",
        "water_interval_days": 7,
        "leaf_care_interval_days": 10,
        "pet_safe": False,
        "child_safe_note": "Milky sap irritates pets and skin/stomach if ingested; wash hands after pruning.",
        "care_difficulty": "easy",
        "target_benefits": ["Broad leaves collect settled dust (easy to wipe)", "Living room focal plant"],
        "limitations_note": "Broad glossy leaves trap settled indoor dust that should be wiped off every 10–14 days with a damp cloth.",
    },
]
