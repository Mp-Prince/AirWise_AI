"""Unit & authorization tests for Phase 8 (Family groups, roles, invites, privacy)."""
from types import SimpleNamespace
import uuid

from fastapi.testclient import TestClient

from app.main import app
from app.modules.families.models import FamilyModel
from app.modules.families.service import (
    can_manage_family,
    can_remove_target,
    hash_invite_code,
)
from app.modules.family_members.models import FamilyRole


def test_invite_code_is_hashed_not_plaintext():
    raw = "AW-1234ABCD"
    hashed = hash_invite_code(raw)
    assert hashed != raw
    assert len(hashed) == 64
    assert hashed == hash_invite_code(" aw-1234abcd ")


def test_role_permissions_and_member_removal_rules():
    assert can_manage_family(FamilyRole.OWNER) is True
    assert can_manage_family(FamilyRole.ADMIN) is True
    assert can_manage_family(FamilyRole.MEMBER) is False

    owner_id = uuid.uuid4()
    admin_id = uuid.uuid4()
    other_admin_id = uuid.uuid4()
    member_id = uuid.uuid4()

    target_self_admin = SimpleNamespace(user_id=admin_id, role=FamilyRole.ADMIN)
    target_other_admin = SimpleNamespace(user_id=other_admin_id, role=FamilyRole.ADMIN)
    target_member = SimpleNamespace(user_id=member_id, role=FamilyRole.MEMBER)
    target_owner = SimpleNamespace(user_id=owner_id, role=FamilyRole.OWNER)

    # Owner can remove admin or member, but not self directly
    assert can_remove_target(FamilyRole.OWNER, owner_id, target_other_admin) is True
    assert can_remove_target(FamilyRole.OWNER, owner_id, target_member) is True
    assert can_remove_target(FamilyRole.OWNER, owner_id, target_owner) is False

    # Admin can remove member or self, not owner or another admin
    assert can_remove_target(FamilyRole.ADMIN, admin_id, target_member) is True
    assert can_remove_target(FamilyRole.ADMIN, admin_id, target_self_admin) is True
    assert can_remove_target(FamilyRole.ADMIN, admin_id, target_owner) is False
    assert can_remove_target(FamilyRole.ADMIN, admin_id, target_other_admin) is False

    # Member can only remove self
    assert can_remove_target(FamilyRole.MEMBER, member_id, target_member) is True
    assert can_remove_target(FamilyRole.MEMBER, member_id, target_other_admin) is False


def test_unauthenticated_family_endpoints_rejected():
    client = TestClient(app)
    assert client.get("/api/v1/families").status_code == 401
    assert client.post("/api/v1/families", json={"name": "Test"}).status_code == 401
    assert client.get(f"/api/v1/families/{uuid.uuid4()}/progress").status_code == 401
