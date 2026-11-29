/**
 * Summary metric cards for Plant Care page (Phase 10).
 */
export default function PlantCareMetricCards({ summary }) {
  if (!summary) return null;

  return (
    <div className="row g-3 mb-3">
      <div className="col-12 col-md-4">
        <div className="card shadow-sm h-100">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
              <span className="text-supporting small text-uppercase">Plants in House</span>
              <span className="badge text-bg-light border">Inventory</span>
            </div>
            <div className="fs-2 fw-bold text-primary">
              {summary.total_plants}{' '}
              <span className="fs-6 fw-normal text-muted">
                plant{summary.total_plants === 1 ? '' : 's'}
              </span>
            </div>
            <div className="small text-supporting mt-1">
              Across {summary.rooms_count} room(s) · {summary.total_entries} tracked group(s)
            </div>
          </div>
        </div>
      </div>

      <div className="col-12 col-md-4">
        <div className="card shadow-sm h-100">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
              <span className="text-supporting small text-uppercase">Pollution Support</span>
              <span className="badge text-bg-light border">Estimated · Chamber Ref</span>
            </div>
            <div className="fs-2 fw-bold text-success">
              {summary.estimated_daily_voc_mg.toFixed(2)}{' '}
              <span className="fs-6 fw-normal text-muted">mg VOC/day</span>
            </div>
            <div className="small text-supporting mt-1">
              ~{summary.estimated_monthly_voc_mg.toFixed(1)} mg/month chamber ref ·{' '}
              {summary.chamber_heuristic_sqft} sq ft heuristic
            </div>
          </div>
        </div>
      </div>

      <div className="col-12 col-md-4">
        <div className="card shadow-sm h-100">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
              <span className="text-supporting small text-uppercase">Watering Recency</span>
              <span
                className={`badge ${
                  summary.due_or_overdue_count > 0 ? 'text-bg-warning' : 'text-bg-success'
                }`}
              >
                {summary.due_or_overdue_count > 0
                  ? `${summary.due_or_overdue_count} due`
                  : 'Up to date'}
              </span>
            </div>
            <div className="fs-2 fw-bold">
              {summary.watered_logged_count}{' '}
              <span className="fs-6 fw-normal text-muted">
                / {summary.total_entries} logged
              </span>
            </div>
            <div className="small text-supporting mt-1">
              {summary.never_watered_count > 0
                ? `${summary.never_watered_count} awaiting first logged watering`
                : 'All houseplants have watering logs'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
