import { Link } from 'react-router-dom';

/**
 * Compact Dashboard card displaying due/upcoming indoor plant care reminders (Phase 10).
 */
export default function PlantReminderPreview({
  reminders,
  dueCount,
  busyId,
  onCompleteReminder,
  disabled = false,
}) {
  return (
    <div className="card shadow-sm mt-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div className="d-flex align-items-center gap-2">
            <h2 className="section-heading mb-0">Plant care due</h2>
            {dueCount > 0 && <span className="badge text-bg-warning">{dueCount} due</span>}
          </div>
          <Link to="/plants" className="small text-decoration-none">
            Open advisor
          </Link>
        </div>

        {!reminders || reminders.length === 0 ? (
          <p className="text-supporting mb-0">
            No indoor plant reminders set yet. Browse pet- & child-safe houseplants in{' '}
            <Link to="/plants">Plant Advisor</Link>.
          </p>
        ) : (
          <ul className="list-group list-group-flush">
            {reminders.slice(0, 3).map((rem) => {
              const busy = busyId === rem.id || disabled;
              const dueLabel = new Date(rem.next_due_at).toLocaleDateString();
              return (
                <li
                  key={rem.id}
                  className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2"
                >
                  <div className="min-w-0 flex-grow-1">
                    <div className="small fw-semibold text-truncate">{rem.plant_name}</div>
                    <div className="small text-muted text-truncate">
                      {rem.room_label} · {rem.reminder_type.replace('_', ' ')} ·{' '}
                      {rem.is_overdue ? 'Overdue' : rem.is_due ? 'Due today' : dueLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-success btn-sm flex-shrink-0"
                    disabled={busy}
                    onClick={() => onCompleteReminder(rem)}
                    aria-label={`Complete ${rem.plant_name} reminder`}
                    title="Mark done"
                  >
                    <i className="bi bi-check2" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
