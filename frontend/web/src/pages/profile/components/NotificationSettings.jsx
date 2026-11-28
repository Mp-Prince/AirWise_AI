import { useState } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'airwise_notification_prefs';

function loadSavedPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage read failure
  }
  return {
    aqiAlertThreshold: '101',
    dailyRoutineReminders: true,
    highTempAdvisory: true,
  };
}

/**
 * Notification & browser alert preferences for Profile/Settings (Phase 9).
 */
export default function NotificationSettings() {
  const [prefs, setPrefs] = useState(loadSavedPrefs);
  const [permission, setPermission] = useState(
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage write failure
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
    } catch {
      // Permission prompt cancelled or blocked
    }
  };

  return (
    <form onSubmit={handleSave}>
      <h5 className="card-title mb-2">Notifications & Alerts</h5>
      <p className="text-supporting small mb-3">
        Configure when AirWise highlights high-AQI advisories in your navigation bar and local reminders. Stored locally in this browser.
      </p>

      {savedNotice && (
        <div className="alert alert-success py-2 small mb-3" role="alert">
          <i className="bi bi-check-circle me-1" aria-hidden="true" />
          Notification preferences saved for this device.
        </div>
      )}

      <div className="border rounded p-3 bg-light mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="fw-semibold small">Browser Push / Alert Permission</div>
          <div className="text-supporting small">
            Current browser status:{' '}
            <strong className="text-capitalize">{permission}</strong>
          </div>
        </div>
        {permission === 'default' && (
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={handleRequestPermission}
          >
            Enable Browser Alerts
          </button>
        )}
        {permission === 'granted' && (
          <span className="badge text-bg-success">Enabled</span>
        )}
        {permission === 'denied' && (
          <span className="badge text-bg-secondary">Blocked in browser settings</span>
        )}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-12 col-md-6">
          <label htmlFor="aqi-threshold-select" className="form-label small fw-semibold">
            Highlight navbar AQI alert at or above
          </label>
          <select
            id="aqi-threshold-select"
            className="form-select"
            value={prefs.aqiAlertThreshold}
            onChange={(e) => setPrefs((p) => ({ ...p, aqiAlertThreshold: e.target.value }))}
          >
            <option value="51">51+ (Moderate — extra sensitive)</option>
            <option value="101">101+ (Unhealthy for Sensitive Groups)</option>
            <option value="151">151+ (Unhealthy for All)</option>
          </select>
        </div>

        <div className="col-12 col-md-6 d-flex flex-column justify-content-center gap-2">
          <div className="form-check form-switch">
            <input
              id="routine-reminders-switch"
              className="form-check-input"
              type="checkbox"
              checked={prefs.dailyRoutineReminders}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, dailyRoutineReminders: e.target.checked }))
              }
            />
            <label className="form-check-label small" htmlFor="routine-reminders-switch">
              Include Daily Planner safety alerts
            </label>
          </div>
          <div className="form-check form-switch">
            <input
              id="heat-advisory-switch"
              className="form-check-input"
              type="checkbox"
              checked={prefs.highTempAdvisory}
              onChange={(e) =>
                setPrefs((p) => ({ ...p, highTempAdvisory: e.target.checked }))
              }
            />
            <label className="form-check-label small" htmlFor="heat-advisory-switch">
              Show high-temperature outdoor advisories
            </label>
          </div>
        </div>
      </div>

      <div className="border-top pt-3 mt-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span className="small text-supporting">
          Family progress sharing privacy controls live in <Link to="/family">Family Settings</Link>.
        </span>
        <button type="submit" className="btn btn-primary btn-sm">
          Save Alert Preferences
        </button>
      </div>
    </form>
  );
}
