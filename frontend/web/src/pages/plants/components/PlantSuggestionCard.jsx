const LIGHT_LABEL = {
  low: 'Low light',
  medium: 'Medium light',
  bright_indirect: 'Bright indirect',
};

/**
 * Single curated indoor plant suggestion card (Phase 10).
 */
export default function PlantSuggestionCard({ plant, onSavePlant, disabled = false }) {
  return (
    <div className="card shadow-sm h-100">
      <div className="card-body d-flex flex-column">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div>
            <h5 className="card-title h6 mb-0">{plant.common_name}</h5>
            <small className="text-muted fst-italic">{plant.scientific_name}</small>
          </div>
          <span className={`badge ${plant.pet_safe ? 'text-bg-success' : 'text-bg-warning'}`}>
            <i
              className={`bi ${plant.pet_safe ? 'bi-shield-check' : 'bi-exclamation-triangle'} me-1`}
              aria-hidden="true"
            />
            {plant.pet_safe ? 'Pet & Child Safe' : 'Keep Out of Reach'}
          </span>
        </div>

        <div className="d-flex flex-wrap gap-1 mb-2">
          <span className="badge text-bg-light border">
            <i className="bi bi-brightness-high me-1" aria-hidden="true" />
            {LIGHT_LABEL[plant.light_level] || plant.light_level}
          </span>
          <span className="badge text-bg-light border">
            <i className="bi bi-droplet me-1" aria-hidden="true" />
            Water every {plant.water_interval_days}d
          </span>
          <span className="badge text-bg-light border">
            Care: {plant.care_difficulty}
          </span>
        </div>

        <div className="small text-primary mb-2">
          <strong>Why suggested:</strong> {plant.match_reason}
        </div>

        {plant.target_benefits?.length > 0 && (
          <div className="d-flex flex-wrap gap-1 mb-2">
            {plant.target_benefits.map((b) => (
              <span key={b} className="badge bg-success-subtle text-success-emphasis">
                {b}
              </span>
            ))}
          </div>
        )}

        <p className="small text-supporting mb-2 flex-grow-1">{plant.limitations_note}</p>
        <p className="small text-muted mb-3">
          <i className="bi bi-info-circle me-1" aria-hidden="true" />
          {plant.child_safe_note}
        </p>

        <div className="pt-2 border-top d-grid">
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() => onSavePlant(plant)}
            disabled={disabled}
          >
            <i className="bi bi-bell-plus me-1" aria-hidden="true" />
            Save Plant & Set Reminder
          </button>
        </div>
      </div>
    </div>
  );
}
