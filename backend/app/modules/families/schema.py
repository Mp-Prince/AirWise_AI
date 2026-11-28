"""Family & shared goal Pydantic schemas (Phase 8)."""
from datetime import date, datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


FamilyRoleType = Literal["owner", "admin", "member"]


class FamilyCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    owner_display_name: Optional[str] = Field(None, min_length=1, max_length=100)
    share_impact: bool = False
    share_actions: bool = False


class FamilyInvitationResponse(BaseModel):
    family_id: UUID
    invite_code: str
    expires_at: datetime


class FamilyJoinRequest(BaseModel):
    invite_code: str = Field(..., min_length=4, max_length=64)
    relation_type: str = Field(default="member", min_length=1, max_length=50)
    display_name: Optional[str] = Field(None, min_length=1, max_length=100)


class FamilySharingUpdate(BaseModel):
    share_impact: bool
    share_actions: bool


class MemberRoleUpdate(BaseModel):
    role: Literal["admin", "member"]


class DependentMemberCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    relation_type: str = Field(..., min_length=1, max_length=50)
    health_conditions: list[str] = Field(default_factory=list)
    sensitivities: list[str] = Field(default_factory=list)


class FamilyMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    family_id: UUID
    user_id: Optional[UUID] = None
    name: str
    relation_type: str
    role: str
    share_impact: bool
    share_actions: bool
    health_conditions: list[str] = []
    sensitivities: list[str] = []
    joined_at: datetime


class FamilyGoalCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    description: Optional[str] = Field(None, max_length=1000)
    target_co2e_kg: float = Field(..., gt=0, le=100000)
    target_actions: Optional[int] = Field(None, ge=1, le=10000)
    deadline: Optional[date] = None


class FamilyGoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    family_id: UUID
    created_by: UUID
    title: str
    description: Optional[str] = None
    target_co2e_kg: float
    target_actions: Optional[int] = None
    deadline: Optional[date] = None
    status: str
    progress_pct: float = 0.0
    created_at: datetime


class FamilySummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner_id: UUID
    name: str
    my_role: str
    member_count: int
    created_at: datetime


class FamilyDetailResponse(BaseModel):
    id: UUID
    owner_id: UUID
    name: str
    my_role: str
    my_share_impact: bool
    my_share_actions: bool
    members: list[FamilyMemberResponse]
    goals: list[FamilyGoalResponse]
    created_at: datetime


class MemberContribution(BaseModel):
    member_name: str
    co2e_kg: Optional[float] = None
    actions_count: Optional[int] = None


class FamilyProgressResponse(BaseModel):
    family_id: UUID
    family_name: str
    shared_co2e_avoided_kg: float
    shared_actions_count: int
    opted_in_impact_members: int
    opted_in_action_members: int
    total_account_members: int
    is_estimated: bool = True
    privacy_note: str
    contributions: list[MemberContribution]
