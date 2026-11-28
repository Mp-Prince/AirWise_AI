import { Link } from 'react-router-dom';

/**
 * Dashboard today's recommendations card with direct Add-to-Planner and Mark-Done actions.
 */
export default function TodayRecommendations({
  recommendations,
  busyId,
  onAddToPlanner,
  onMarkDone,
  disabled = false,
}) {
  return (
    <div className="card shadow-sm mt-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="section-heading mb-0">Today's recommendations</h2>
          <Link to="/recommendations" className="small text-decoration-none">
            View all
          </Link>
        </div>
        {recommendations.length === 0 ? (
          <p className="text-supporting mb-0">
            Open <Link to="/recommendations">Recommendations</Link> to generate tailored health and eco actions.
          </p>
        ) : (
          <ul className="list-group list-group-flush">
            {recommendations.map((rec) => {
              const busy = busyId === rec.id || disabled;
              return (
                <li key={rec.id} className="list-group-item px-0 py-2">
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <strong className="small">{rec.title}</strong>
                    <span className="badge text-bg-light border">{rec.category}</span>
                  </div>
                  <div className="small text-supporting mt-1">{rec.description}</div>
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={busy}
                      onClick={() => onAddToPlanner(rec)}
                    >
                      <i className="bi bi-calendar-plus me-1" aria-hidden="true" />
                      Add to planner
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      disabled={busy}
                      onClick={() => onMarkDone(rec)}
                    >
                      <i className="bi bi-check2 me-1" aria-hidden="true" />
                      Mark done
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
