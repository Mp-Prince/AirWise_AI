/**
 * Family shared progress summary using ONLY opted-in records (Phase 8).
 */
export default function FamilyProgress({ progress }) {
  if (!progress) return null;

  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="section-heading mb-0">Shared Family Progress</h2>
          <span className="badge text-bg-light border">Opt-in & Estimated</span>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-md-4">
            <div className="bg-light rounded p-3">
              <div className="small text-muted">Shared CO2e Avoided</div>
              <div className="fs-4 fw-bold text-success">
                {progress.shared_co2e_avoided_kg.toFixed(2)} kg CO2e
              </div>
              <div className="small text-muted">
                From {progress.opted_in_impact_members}/{progress.total_account_members} opted-in member(s)
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="bg-light rounded p-3">
              <div className="small text-muted">Shared Eco Actions</div>
              <div className="fs-4 fw-bold">{progress.shared_actions_count}</div>
              <div className="small text-muted">
                From {progress.opted_in_action_members}/{progress.total_account_members} opted-in member(s)
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="bg-light rounded p-3 h-100">
              <div className="small text-muted mb-1">Opted-in Contributions</div>
              {progress.contributions.length === 0 ? (
                <div className="small text-supporting">No members have opted in yet.</div>
              ) : (
                progress.contributions.map((c, idx) => (
                  <div key={idx} className="small d-flex justify-content-between">
                    <span>{c.member_name}</span>
                    <span className="fw-semibold">
                      {c.co2e_kg !== null ? `${c.co2e_kg.toFixed(2)} kg` : '—'}
                      {c.actions_count !== null ? ` · ${c.actions_count} act` : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="alert alert-light border small mb-0">
          <i className="bi bi-shield-check me-1" aria-hidden="true" />
          {progress.privacy_note}
        </div>
      </div>
    </div>
  );
}
