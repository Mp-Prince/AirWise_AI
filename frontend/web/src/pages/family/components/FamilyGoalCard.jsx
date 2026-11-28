/**
 * Shared family goal card displaying progress from opted-in members (Phase 8).
 */
export default function FamilyGoalCard({ goal }) {
  const pct = Math.min(100, Math.max(0, goal.progress_pct || 0));

  return (
    <div className="card shadow-sm h-100">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
          <h5 className="card-title h6 mb-0">{goal.title}</h5>
          <span className="badge text-bg-light border">{goal.status}</span>
        </div>
        {goal.description && (
          <p className="small text-supporting mb-2">{goal.description}</p>
        )}
        <div className="small text-muted mb-2">
          Target: <strong>{Number(goal.target_co2e_kg).toFixed(1)} kg CO2e (estimated)</strong>
          {goal.deadline ? ` · Due ${goal.deadline}` : ''}
        </div>
        <div className="progress" style={{ height: '10px' }}>
          <div
            className="progress-bar bg-success"
            role="progressbar"
            style={{ width: `${pct}%` }}
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        <div className="small text-muted mt-1">{pct.toFixed(1)}% of target</div>
      </div>
    </div>
  );
}
