import { Link } from 'react-router-dom';

const BAND_BADGE = {
  safe: 'text-bg-success',
  caution: 'text-bg-warning',
  avoid: 'text-bg-danger',
  unknown: 'text-bg-secondary',
};

/**
 * Dashboard preview of today's scheduled routines with quick complete toggle.
 */
export default function TodayRoutinePreview({
  routines,
  busyId,
  onToggleComplete,
  disabled = false,
}) {
  return (
    <div className="card shadow-sm mt-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="section-heading mb-0">Today's plan</h2>
          <Link to="/planner" className="small text-decoration-none">
            Open planner
          </Link>
        </div>
        {routines.length === 0 ? (
          <p className="text-supporting mb-0">
            No activities scheduled for today yet. Add commute or exercise blocks in Daily Planner.
          </p>
        ) : (
          <ul className="list-group list-group-flush">
            {routines.slice(0, 4).map((ev) => {
              const isDone = ev.status === 'completed';
              const busy = busyId === ev.id || disabled;
              return (
                <li
                  key={ev.id}
                  className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2"
                >
                  <div className="min-w-0 flex-grow-1">
                    <div
                      className={`small fw-semibold text-truncate ${
                        isDone ? 'text-decoration-line-through text-muted' : ''
                      }`}
                    >
                      {ev.name}
                    </div>
                    <div className="small text-muted">
                      {String(ev.start_time).slice(0, 5)}–{String(ev.end_time).slice(0, 5)}
                    </div>
                  </div>
                  <div className="d-flex align-items-center gap-2 flex-shrink-0">
                    <span className={`badge ${BAND_BADGE[ev.safety_band] || 'text-bg-secondary'}`}>
                      {ev.safety_band}
                    </span>
                    <button
                      type="button"
                      className={`btn btn-sm ${isDone ? 'btn-success' : 'btn-outline-secondary'}`}
                      disabled={busy}
                      onClick={() => onToggleComplete(ev)}
                      aria-label={isDone ? `Mark ${ev.name} incomplete` : `Mark ${ev.name} complete`}
                      title={isDone ? 'Completed' : 'Mark complete'}
                    >
                      <i className="bi bi-check2" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
