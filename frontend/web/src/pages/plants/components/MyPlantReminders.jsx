const TYPE_LABEL = {
  water: 'Water plant',
  wipe_leaves: 'Wipe leaf dust',
  fertilize: 'Fertilize',
  ventilation_check: 'Check window ventilation',
};

/**
 * User's saved home plants & recurring care/ventilation reminders (Phase 10).
 */
export default function MyPlantReminders({
  reminders,
  busyId,
  onComplete,
  onEdit,
  onAddToPlanner,
  onDelete,
  disabled = false,
}) {
  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="section-heading mb-0">My Plant & Air-Care Reminders</h2>
          <div className="small text-supporting">
            In-app due list, TopNavbar bell alerts, and optional browser reminders.
          </div>
        </div>
        <span className="badge text-bg-light border">
          {reminders.length} active schedule(s)
        </span>
      </div>
      <div className="card-body">
        {reminders.length === 0 ? (
          <p className="text-supporting mb-0">
            No plant reminders saved yet. Pick a recommended plant below or click <strong>Add Custom Plant / Reminder</strong>.
          </p>
        ) : (
          <div className="list-group list-group-flush">
            {reminders.map((rem) => {
              const busy = busyId === rem.id || disabled;
              const dueDate = new Date(rem.next_due_at).toLocaleDateString();
              return (
                <div
                  key={rem.id}
                  className="list-group-item px-0 py-3 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-2"
                >
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <strong>{rem.plant_name}</strong>
                      <span className="badge text-bg-light border">{rem.room_label}</span>
                      {rem.is_custom && (
                        <span className="badge text-bg-secondary">Custom</span>
                      )}
                      {rem.is_overdue ? (
                        <span className="badge text-bg-danger">Overdue ({dueDate})</span>
                      ) : rem.is_due ? (
                        <span className="badge text-bg-warning">Due today ({dueDate})</span>
                      ) : (
                        <span className="badge text-bg-light border">Next due: {dueDate}</span>
                      )}
                    </div>
                    <div className="small text-supporting">
                      <i className="bi bi-repeat me-1" aria-hidden="true" />
                      {TYPE_LABEL[rem.reminder_type] || rem.reminder_type} every{' '}
                      <strong>{rem.interval_days} day(s)</strong> at {String(rem.preferred_time).slice(0, 5)}
                      {rem.notes ? ` · ${rem.notes}` : ''}
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      disabled={busy}
                      onClick={() => onComplete(rem)}
                    >
                      <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                      Mark Done
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={busy}
                      onClick={() => onAddToPlanner(rem)}
                    >
                      <i className="bi bi-calendar-plus me-1" aria-hidden="true" />
                      Add to Planner
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      disabled={busy}
                      onClick={() => onEdit(rem)}
                      aria-label={`Edit ${rem.plant_name}`}
                    >
                      <i className="bi bi-pencil" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      disabled={busy}
                      onClick={() => onDelete(rem)}
                      aria-label={`Delete ${rem.plant_name}`}
                    >
                      <i className="bi bi-trash" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
