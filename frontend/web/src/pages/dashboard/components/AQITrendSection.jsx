import { useCallback, useEffect, useRef, useState } from 'react';
import environmentalApi from '../../../services/environmentalApi.js';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';
import AQITrendChart from '../../../components/charts/AQITrendChart.jsx';

/**
 * Historical AQI trend section for Dashboard (Phase 9).
 */
export default function AQITrendSection({ location, refreshKey = 0, isOffline = false }) {
  const [limit, setLimit] = useState(24);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const autoSyncedLocationRef = useRef(null);

  const loadHistory = useCallback(async () => {
    if (!location?.id) {
      setReadings([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await environmentalApi.getAQIHistory(location.id, { limit });
      const rows = res?.readings || [];
      setReadings(rows);

      if (
        rows.length <= 1 &&
        !isOffline &&
        autoSyncedLocationRef.current !== location.id
      ) {
        autoSyncedLocationRef.current = location.id;
        try {
          await environmentalApi.syncAQIData(location.id);
          const refreshed = await environmentalApi.getAQIHistory(location.id, { limit });
          setReadings(refreshed?.readings || rows);
        } catch {
          // Keep existing rows if background history backfill fails
        }
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load AQI history');
    } finally {
      setLoading(false);
    }
  }, [location?.id, limit, refreshKey, isOffline]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSyncHistory = async () => {
    if (!location?.id || isOffline || syncing) return;
    setSyncing(true);
    setError(null);
    try {
      await environmentalApi.syncAQIData(location.id);
      const res = await environmentalApi.getAQIHistory(location.id, { limit });
      setReadings(res?.readings || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to sync AQI history');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="card shadow-sm mt-3">
      <div className="card-body">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h2 className="section-heading mb-0">
              AQI History {location ? `· ${location.city || location.name}` : ''}
            </h2>
            <div className="small text-supporting">
              Recorded readings over time {isOffline ? '(offline — not live)' : ''}
            </div>
          </div>
          <div className="d-flex align-items-center gap-2">
            <select
              className="form-select form-select-sm"
              style={{ width: 'auto' }}
              aria-label="AQI history reading limit"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              <option value={12}>Latest 12 readings</option>
              <option value={24}>Latest 24 readings</option>
              <option value={48}>Latest 48 readings</option>
            </select>
            {location && (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={handleSyncHistory}
                disabled={syncing || isOffline}
                title={isOffline ? 'Sync disabled while offline' : 'Sync recent hourly readings from OpenAQ'}
              >
                {syncing ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
                    Syncing...
                  </>
                ) : (
                  <>
                    <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
                    Sync
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {!location ? (
          <p className="text-supporting mb-0">
            Select or save a location to view historical AQI trends.
          </p>
        ) : loading ? (
          <LoadingSpinner label="Loading AQI trend..." />
        ) : error ? (
          <div className="alert alert-warning small mb-0" role="alert">
            {error}
          </div>
        ) : (
          <>
            <AQITrendChart
              readings={readings}
              standard={readings[0]?.aqi_standard}
            />
            {readings.length === 1 && (
              <p className="small text-supporting text-center mt-2 mb-0">
                Only 1 recorded reading is stored so far. Click Sync to fetch recent hourly OpenAQ readings.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
