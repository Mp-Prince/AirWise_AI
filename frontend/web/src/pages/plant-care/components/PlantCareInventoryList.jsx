/**
 * Inventory list of houseplants showing pot count controls, estimated VOC impact,
 * last-watered timestamp, next due date, and Water Now action (Phase 10).
 */
export default function PlantCareInventoryList({
  plants,
  busyId,
  onAdjustQuantity,
  onWaterNow,
  onEdit,
  onDelete,
  disabled = false,
}) {
  if (!plants || plants.length === 0) {
    return null;
  }

  const formatLastWatered = (plant) => {
    if (!plant.last_watered_at) {
      return 'Not watered yet';
    }
    const dateText = new Date(plant.last_watered_at).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    if (plant.days_since_watered === 0) {
      return `Today (${dateText})`;
    }
    if (plant.days_since_watered === 1) {
      return `Yesterday (${dateText})`;
    }
    return `${plant.days_since_watered} days ago (${dateText})`;
  };

  return (
    <div className="card shadow-sm">
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h2 className="section-heading mb-0">Houseplant Watering & Count Log</h2>
        <span className="small text-supporting">Click "Water Now" to log watering and reset due date</span>
      </div>
      <div className="card-body">
        <div className="list-group list-group-flush">
          {plants.map((plant) => {
            const busy = busyId === plant.id || disabled;
            const dueText = new Date(plant.next_due_at).toLocaleDateString();

            return (
              <div
                key={plant.id}
                className="list-group-item px-0 py-3 d-flex flex-column flex-lg-row justify-content-between align-items-start align-items-lg-center gap-3"
              >
                <div className="flex-grow-1">
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <strong>{plant.plant_name}</strong>
                    <span className="badge text-bg-light border">{plant.room_label}</span>
                    <span className="badge bg-success-subtle text-success-emphasis">
                      ~{plant.estimated_voc_mg_per_day_total.toFixed(2)} mg VOC/day (est.)
                    </span>
                    {plant.is_overdue ? (
                      <span className="badge text-bg-danger">Overdue ({dueText})</span>
                    ) : plant.is_due ? (
                      <span className="badge text-bg-warning">Due today ({dueText})</span>
                    ) : (
                      <span className="badge text-bg-light border">Next due: {dueText}</span>
                    )}
                  </div>

                  <div className="small text-supporting">
                    <i className="bi bi-droplet-fill text-info me-1" aria-hidden="true" />
                    <strong>Last watered:</strong> {formatLastWatered(plant)} · Interval: every{' '}
                    {plant.interval_days} day(s)
                  </div>
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  <div className="btn-group btn-group-sm" role="group" aria-label={`Pot count for ${plant.plant_name}`}>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={busy || plant.quantity <= 1}
                      onClick={() => onAdjustQuantity(plant, -1)}
                      aria-label={`Decrease ${plant.plant_name} count`}
                    >
                      −
                    </button>
                    <span className="btn btn-light border disabled fw-semibold">
                      {plant.quantity} pot{plant.quantity === 1 ? '' : 's'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      disabled={busy || plant.quantity >= 100}
                      onClick={() => onAdjustQuantity(plant, 1)}
                      aria-label={`Increase ${plant.plant_name} count`}
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={busy}
                    onClick={() => onWaterNow(plant)}
                  >
                    <i className="bi bi-droplet me-1" aria-hidden="true" />
                    Water Now
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    disabled={busy}
                    onClick={() => onEdit(plant)}
                    aria-label={`Edit ${plant.plant_name}`}
                  >
                    <i className="bi bi-pencil" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={busy}
                    onClick={() => onDelete(plant)}
                    aria-label={`Delete ${plant.plant_name}`}
                  >
                    <i className="bi bi-trash" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
