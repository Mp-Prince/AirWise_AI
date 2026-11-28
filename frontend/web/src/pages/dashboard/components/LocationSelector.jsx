import { Link } from 'react-router-dom';

/**
 * Allows switching between saved locations directly from the Dashboard.
 */
export default function LocationSelector({
  locations,
  activeLocation,
  onSelectLocation,
  switching = false,
  disabled = false,
}) {
  if (!locations || locations.length === 0) {
    return (
      <Link to="/profile" className="btn btn-outline-primary btn-sm">
        <i className="bi bi-geo-alt me-1" aria-hidden="true" />
        Add location
      </Link>
    );
  }

  return (
    <div className="d-flex align-items-center gap-2">
      <label htmlFor="dashboard-location-select" className="visually-hidden">
        Select active location
      </label>
      <div className="input-group input-group-sm">
        <span className="input-group-text bg-white">
          <i className="bi bi-geo-alt text-primary" aria-hidden="true" />
        </span>
        <select
          id="dashboard-location-select"
          className="form-select form-select-sm"
          value={activeLocation?.id || ''}
          onChange={(e) => onSelectLocation(e.target.value)}
          disabled={switching || disabled || locations.length <= 1}
        >
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.city || loc.name}
              {loc.is_default ? ' (Default)' : ''}
            </option>
          ))}
        </select>
      </div>
      <Link to="/profile" className="btn btn-outline-secondary btn-sm text-nowrap">
        Manage
      </Link>
    </div>
  );
}
