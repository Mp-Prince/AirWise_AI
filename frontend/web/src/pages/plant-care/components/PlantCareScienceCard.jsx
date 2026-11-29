/**
 * Room breakdown + honest methodology and PM2.5 limitation explanation (Phase 10).
 */
export default function PlantCareScienceCard({ summary }) {
  if (!summary) return null;

  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h2 className="section-heading mb-0">Room Breakdown & Pollution Reduction Estimate</h2>
          <span className="badge text-bg-light border">Estimated vs. Measured</span>
        </div>

        {summary.room_breakdown?.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-3">
            {summary.room_breakdown.map((room) => (
              <span key={room.room_label} className="badge text-bg-light border py-2 px-3">
                <i className="bi bi-door-open me-1 text-primary" aria-hidden="true" />
                {room.room_label}: <strong>{room.plant_count}</strong> plant(s) ·{' '}
                {room.estimated_daily_voc_mg.toFixed(2)} mg VOC/day
              </span>
            ))}
          </div>
        )}

        <div className="small text-supporting mb-2">
          <strong>How this estimate works:</strong> {summary.estimate_methodology}
        </div>
        <div className="alert alert-warning py-2 px-3 small mb-0" role="note">
          <i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />
          {summary.pm25_honesty_note}
        </div>
      </div>
    </div>
  );
}
