"""Families API module with backend authorization (Phase 8)."""
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.connection import get_async_session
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
    MemberRoleUpdate,
)
from app.modules.families.service import (
    FamilyAuthorizationError,
    FamilyNotFoundError,
    FamilyService,
)
from app.modules.users.models import UserModel
from app.modules.users.routes import get_current_active_user

router = APIRouter(tags=["families"])


def _handle_domain_error(exc: Exception) -> None:
    if isinstance(exc, FamilyNotFoundError):
        raise HTTPException(status_code=404, detail=str(exc))
    if isinstance(exc, FamilyAuthorizationError):
        raise HTTPException(status_code=403, detail=str(exc))
    if isinstance(exc, ValueError):
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("", response_model=FamilyDetailResponse, status_code=status.HTTP_201_CREATED)
async def create_family(
    payload: FamilyCreateRequest,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    res = await service.create_family(current_user, payload)
    await session.commit()
    return res


@router.get("", response_model=list[FamilySummaryResponse])
async def list_my_families(
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    return await FamilyService(session).list_families(current_user.id)


@router.post("/join", response_model=FamilyDetailResponse)
async def join_family(
    payload: FamilyJoinRequest,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        res = await service.join_by_invite(current_user, payload)
        await session.commit()
        return res
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.get("/{family_id}", response_model=FamilyDetailResponse)
async def get_family_detail(
    family_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    try:
        return await FamilyService(session).get_family_detail(family_id, current_user.id)
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.post("/{family_id}/invitations", response_model=FamilyInvitationResponse)
async def create_invitation(
    family_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        res = await service.generate_invitation(family_id, current_user.id)
        await session.commit()
        return res
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.post("/{family_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
async def leave_family(
    family_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        await service.leave_family(family_id, current_user.id)
        await session.commit()
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.patch("/{family_id}/sharing", response_model=FamilyMemberResponse)
async def update_sharing_preferences(
    family_id: UUID,
    payload: FamilySharingUpdate,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        res = await service.update_my_sharing(family_id, current_user.id, payload)
        await session.commit()
        return res
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.patch("/{family_id}/members/{member_id}/role", response_model=FamilyMemberResponse)
async def change_member_role(
    family_id: UUID,
    member_id: UUID,
    payload: MemberRoleUpdate,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        res = await service.change_member_role(
            family_id, current_user.id, member_id, payload.role
        )
        await session.commit()
        return res
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.post("/{family_id}/dependents", response_model=FamilyMemberResponse, status_code=status.HTTP_201_CREATED)
async def add_dependent_member(
    family_id: UUID,
    payload: DependentMemberCreate,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        res = await service.add_dependent(family_id, current_user.id, payload)
        await session.commit()
        return res
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.delete("/{family_id}/members/{target_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_family_member(
    family_id: UUID,
    target_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        await service.remove_member(family_id, current_user.id, target_id)
        await session.commit()
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.post("/{family_id}/goals", response_model=FamilyGoalResponse, status_code=status.HTTP_201_CREATED)
async def create_family_goal(
    family_id: UUID,
    payload: FamilyGoalCreate,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    service = FamilyService(session)
    try:
        res = await service.create_goal(family_id, current_user.id, payload)
        await session.commit()
        return res
    except Exception as exc:
        _handle_domain_error(exc)
        raise


@router.get("/{family_id}/progress", response_model=FamilyProgressResponse)
async def get_family_progress(
    family_id: UUID,
    current_user: Annotated[UserModel, Depends(get_current_active_user)],
    session: Annotated[AsyncSession, Depends(get_async_session)],
):
    try:
        return await FamilyService(session).get_progress(family_id, current_user.id)
    except Exception as exc:
        _handle_domain_error(exc)
        raise
