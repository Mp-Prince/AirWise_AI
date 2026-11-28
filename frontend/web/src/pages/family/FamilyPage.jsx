import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import PageHeader from '../../components/common/PageHeader.jsx';
import ErrorAlert from '../../components/common/ErrorAlert.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import familyService from '../../services/familyService.js';
import FamilyOverview from './components/FamilyOverview.jsx';
import FamilyMemberList from './components/FamilyMemberList.jsx';
import InviteMemberModal from './components/InviteMemberModal.jsx';
import FamilyGoalCard from './components/FamilyGoalCard.jsx';
import FamilyProgress from './components/FamilyProgress.jsx';

/**
 * Family hub (page workflows doc, section 9): create/join family, invitations,
 * role management, shared goals, and opt-in progress.
 */
export default function FamilyPage() {
  const { user } = useAuth();
  const [families, setFamilies] = useState([]);
  const [selectedFamilyId, setSelectedFamilyId] = useState(null);
  const [familyDetail, setFamilyDetail] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [newFamilyName, setNewFamilyName] = useState('');
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteInfo, setInviteInfo] = useState(null);

  const [goalForm, setGoalForm] = useState({
    title: '',
    target_co2e_kg: '25',
    deadline: '',
    description: '',
  });

  const loadFamilies = useCallback(async (preferredId = null) => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const list = await familyService.listFamilies();
      setFamilies(list);
      const targetId = preferredId || selectedFamilyId || list[0]?.id || null;
      setSelectedFamilyId(targetId);
      if (targetId) {
        const [detail, prog] = await Promise.all([
          familyService.getFamilyDetail(targetId),
          familyService.getProgress(targetId),
        ]);
        setFamilyDetail(detail);
        setProgress(prog);
      } else {
        setFamilyDetail(null);
        setProgress(null);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load family data');
    } finally {
      setLoading(false);
    }
  }, [user, selectedFamilyId]);

  useEffect(() => {
    loadFamilies();
  }, [user]);

  const handleSelectFamily = async (id) => {
    setSelectedFamilyId(id);
    await loadFamilies(id);
  };

  const handleCreateFamily = async (e) => {
    e.preventDefault();
    if (!newFamilyName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await familyService.createFamily({ name: newFamilyName.trim() });
      setNewFamilyName('');
      setSuccess(`Created family "${created.name}".`);
      await loadFamilies(created.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create family');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinFamily = async (e) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const joined = await familyService.joinFamily({ invite_code: inviteCodeInput.trim() });
      setInviteCodeInput('');
      setSuccess(`Joined "${joined.name}".`);
      await loadFamilies(joined.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or expired invite code');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSharing = async (nextImpact, nextActions) => {
    if (!familyDetail) return;
    setBusy(true);
    setError(null);
    try {
      await familyService.updateSharing(familyDetail.id, {
        share_impact: nextImpact,
        share_actions: nextActions,
      });
      await loadFamilies(familyDetail.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update privacy settings');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateInvite = async () => {
    if (!familyDetail) return;
    setBusy(true);
    setError(null);
    try {
      const info = await familyService.generateInvitation(familyDetail.id);
      setInviteInfo(info);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to generate invite');
    } finally {
      setBusy(false);
    }
  };

  const handleAddDependent = async (payload) => {
    if (!familyDetail) return;
    setBusy(true);
    setError(null);
    try {
      await familyService.addDependent(familyDetail.id, payload);
      setInviteModalOpen(false);
      setSuccess('Added dependent profile.');
      await loadFamilies(familyDetail.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to add dependent');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeRole = async (memberId, role) => {
    if (!familyDetail) return;
    setBusy(true);
    setError(null);
    try {
      await familyService.changeMemberRole(familyDetail.id, memberId, role);
      await loadFamilies(familyDetail.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update role');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (member) => {
    if (!familyDetail || !window.confirm(`Remove "${member.name}" from this family?`)) return;
    setBusy(true);
    setError(null);
    try {
      await familyService.removeMember(familyDetail.id, member.id);
      await loadFamilies(familyDetail.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to remove member');
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveFamily = async () => {
    if (!familyDetail || !window.confirm(`Leave "${familyDetail.name}"?`)) return;
    setBusy(true);
    setError(null);
    try {
      await familyService.leaveFamily(familyDetail.id);
      setSelectedFamilyId(null);
      setSuccess(`Left "${familyDetail.name}".`);
      await loadFamilies(null);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to leave family');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!familyDetail || !goalForm.title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await familyService.createGoal(familyDetail.id, {
        title: goalForm.title.trim(),
        target_co2e_kg: parseFloat(goalForm.target_co2e_kg),
        deadline: goalForm.deadline || null,
        description: goalForm.description.trim() || null,
      });
      setGoalForm({ title: '', target_co2e_kg: '25', deadline: '', description: '' });
      setSuccess('Shared family goal created.');
      await loadFamilies(familyDetail.id);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create goal');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-fluid px-3 px-lg-4">
      <PageHeader
        title="Family"
        subtitle="Shared family goals, invitations, and opt-in sustainability progress."
      />

      {error && <ErrorAlert message={error} onDismiss={() => setError(null)} />}
      {success && (
        <div className="alert alert-success alert-dismissible fade show mb-3" role="alert">
          {success}
          <button type="button" className="btn-close" onClick={() => setSuccess(null)} aria-label="Close" />
        </div>
      )}

      {/* Create or Join Bar */}
      <div className="row g-3 mb-3">
        <div className="col-12 col-md-6">
          <form className="card shadow-sm h-100" onSubmit={handleCreateFamily}>
            <div className="card-body">
              <label className="form-label small fw-semibold" htmlFor="new-family-name">
                Create a Family Group
              </label>
              <div className="d-flex gap-2">
                <input
                  id="new-family-name"
                  type="text"
                  className="form-control form-control-sm"
                  value={newFamilyName}
                  onChange={(e) => setNewFamilyName(e.target.value)}
                  placeholder="e.g., Sharma Household"
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm flex-shrink-0" disabled={busy}>
                  Create
                </button>
              </div>
            </div>
          </form>
        </div>
        <div className="col-12 col-md-6">
          <form className="card shadow-sm h-100" onSubmit={handleJoinFamily}>
            <div className="card-body">
              <label className="form-label small fw-semibold" htmlFor="join-invite-code">
                Join via Invitation Code
              </label>
              <div className="d-flex gap-2">
                <input
                  id="join-invite-code"
                  type="text"
                  className="form-control form-control-sm"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value)}
                  placeholder="e.g., AW-1A2B3C4D"
                  required
                />
                <button type="submit" className="btn btn-outline-primary btn-sm flex-shrink-0" disabled={busy}>
                  Join Family
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {families.length > 1 && (
        <div className="mb-3 d-flex flex-wrap gap-2">
          {families.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`btn btn-sm ${f.id === selectedFamilyId ? 'btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => handleSelectFamily(f.id)}
            >
              {f.name} ({f.my_role})
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <LoadingSpinner size="lg" />
          <p className="text-supporting mt-2 mb-0">Loading family hub...</p>
        </div>
      ) : !familyDetail ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-people fs-1 text-muted d-block mb-2" aria-hidden="true" />
            <h5>No family group yet</h5>
            <p className="text-supporting mb-0">
              Create a new family group or enter an invitation code above to collaborate on clean-air goals.
            </p>
          </div>
        </div>
      ) : (
        <>
          <FamilyOverview
            family={familyDetail}
            onToggleShareImpact={(val) =>
              handleToggleSharing(val, familyDetail.my_share_actions)
            }
            onToggleShareActions={(val) =>
              handleToggleSharing(familyDetail.my_share_impact, val)
            }
            onLeaveFamily={handleLeaveFamily}
            onOpenInvite={() => {
              setInviteInfo(null);
              setInviteModalOpen(true);
            }}
            busy={busy}
          />

          <FamilyProgress progress={progress} />

          <FamilyMemberList
            members={familyDetail.members}
            myRole={familyDetail.my_role}
            currentUserId={user?.id}
            onChangeRole={handleChangeRole}
            onRemoveMember={handleRemoveMember}
            busy={busy}
          />

          {/* Shared Goals */}
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="section-heading mb-3">Shared Family Goals</h2>
              {(familyDetail.my_role === 'owner' || familyDetail.my_role === 'admin') && (
                <form className="row g-2 mb-3 pb-3 border-bottom" onSubmit={handleCreateGoal}>
                  <div className="col-12 col-md-4">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={goalForm.title}
                      onChange={(e) => setGoalForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Goal title (e.g., Save 25 kg CO2e this month)"
                      required
                    />
                  </div>
                  <div className="col-6 col-md-2">
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      className="form-control form-control-sm"
                      value={goalForm.target_co2e_kg}
                      onChange={(e) => setGoalForm((p) => ({ ...p, target_co2e_kg: e.target.value }))}
                      placeholder="Target kg"
                      required
                    />
                  </div>
                  <div className="col-6 col-md-2">
                    <input
                      type="date"
                      className="form-control form-control-sm"
                      value={goalForm.deadline}
                      onChange={(e) => setGoalForm((p) => ({ ...p, deadline: e.target.value }))}
                    />
                  </div>
                  <div className="col-12 col-md-4 d-flex gap-2">
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      value={goalForm.description}
                      onChange={(e) => setGoalForm((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Optional description"
                    />
                    <button type="submit" className="btn btn-primary btn-sm flex-shrink-0" disabled={busy}>
                      Add Goal
                    </button>
                  </div>
                </form>
              )}

              {!familyDetail.goals || familyDetail.goals.length === 0 ? (
                <p className="text-supporting small mb-0">No shared family goals created yet.</p>
              ) : (
                <div className="row g-3">
                  {familyDetail.goals.map((goal) => (
                    <div className="col-12 col-md-6" key={goal.id}>
                      <FamilyGoalCard goal={goal} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      <InviteMemberModal
        show={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        onGenerateInvite={handleGenerateInvite}
        inviteInfo={inviteInfo}
        onAddDependent={handleAddDependent}
        busy={busy}
      />
    </div>
  );
}
