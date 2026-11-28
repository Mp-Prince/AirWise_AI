import { useCallback, useEffect, useState } from 'react';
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
  const [error, setError] = useState(null);

  const loadHistory = useCallback(async () => {
    if (!location?.id) {
      setReadings([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await environmentalApi.getAQIHistory(location.id, { limit });
      setReadings(res?.readings || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load AQI history');
    } finally {
      setLoading(false);
    }
  }, [location?.id, limit, refreshKey]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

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
          <AQITrendChart
            readings={readings}
            standard={readings[0]?.aqi_standard}
          />
        )}
      </div>
    </div>
  );
}
