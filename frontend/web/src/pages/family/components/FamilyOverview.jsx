/**
 * Family overview, privacy opt-in controls, and leave/invite controls (Phase 8).
 */
export default function FamilyOverview({
  family,
  onToggleShareImpact,
  onToggleShareActions,
  onLeaveFamily,
  onOpenInvite,
  busy,
}) {
  if (!family) return null;

  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <div>
            <h2 className="section-heading mb-1">{family.name}</h2>
            <span className="badge text-bg-primary me-2">Your role: {family.my_role}</span>
            <span className="badge text-bg-light border">
              {family.members?.length || 0} member(s)
            </span>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {(family.my_role === 'owner' || family.my_role === 'admin') && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onOpenInvite}
                disabled={busy}
              >
                <i className="bi bi-person-plus me-1" aria-hidden="true" />
                Invite / Add Member
              </button>
            )}
            {family.my_role !== 'owner' && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={onLeaveFamily}
                disabled={busy}
              >
                Leave Family
              </button>
            )}
          </div>
        </div>

        <div className="border-top pt-3">
          <div className="small fw-semibold mb-2">
            <i className="bi bi-shield-lock me-1" aria-hidden="true" />
            Your Family Privacy & Sharing Controls (Opt-in only)
          </div>
          <div className="d-flex flex-wrap gap-4">
            <div className="form-check form-switch">
              <input
                id="share-impact-switch"
                type="checkbox"
                className="form-check-input"
                checked={family.my_share_impact}
                onChange={(e) => onToggleShareImpact(e.target.checked)}
                disabled={busy}
              />
              <label className="form-check-label small" htmlFor="share-impact-switch">
                Share my estimated CO2e savings
              </label>
            </div>
            <div className="form-check form-switch">
              <input
                id="share-actions-switch"
                type="checkbox"
                className="form-check-input"
                checked={family.my_share_actions}
                onChange={(e) => onToggleShareActions(e.target.checked)}
                disabled={busy}
              />
              <label className="form-check-label small" htmlFor="share-actions-switch">
                Share my logged action count
              </label>
            </div>
          </div>
          <div className="form-text mt-1">
            Private AI chat conversations are never shared with family members.
          </div>
        </div>
      </div>
    </div>
  );
}
