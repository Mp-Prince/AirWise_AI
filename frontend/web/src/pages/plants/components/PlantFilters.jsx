/**
 * Filter controls for Indoor Plant Suggestions (Phase 10).
 */
export default function PlantFilters({
  lightLevel,
  difficulty,
  petSafeOnly,
  onLightChange,
  onDifficultyChange,
  onPetSafeChange,
  onAddCustomPlant,
  disabled = false,
}) {
  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body py-2">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              aria-label="Filter by sunlight"
              value={lightLevel}
              onChange={(e) => onLightChange(e.target.value)}
            >
              <option value="">All sunlight levels</option>
              <option value="low">Low light</option>
              <option value="medium">Medium light</option>
              <option value="bright_indirect">Bright indirect</option>
            </select>

            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              aria-label="Filter by care difficulty"
              value={difficulty}
              onChange={(e) => onDifficultyChange(e.target.value)}
            >
              <option value="">All difficulty</option>
              <option value="easy">Easy care</option>
              <option value="moderate">Moderate care</option>
            </select>

            <div className="form-check form-switch mb-0 ms-1">
              <input
                id="pet-child-safe-switch"
                className="form-check-input"
                type="checkbox"
                checked={petSafeOnly}
                onChange={(e) => onPetSafeChange(e.target.checked)}
              />
              <label className="form-check-label small" htmlFor="pet-child-safe-switch">
                Pet & Child Safe only
              </label>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onAddCustomPlant}
            disabled={disabled}
          >
            <i className="bi bi-plus-circle me-1" aria-hidden="true" />
            Add Custom Plant / Reminder
          </button>
        </div>
      </div>
    </div>
  );
}
