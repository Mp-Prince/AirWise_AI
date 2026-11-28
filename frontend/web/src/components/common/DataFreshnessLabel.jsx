import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';

/**
 * Shows how old the displayed environmental data is.
 * Pages must label freshness and source; missing or offline data is
 * explicitly marked and never presented as live.
 */
export default function DataFreshnessLabel({ fetchedAt, source, forceOffline = false }) {
  const isOnline = useOnlineStatus();
  const offline = forceOffline || !isOnline;

  if (offline && !fetchedAt) {
    return (
      <span className="badge text-bg-warning">
        <i className="bi bi-wifi-off me-1" aria-hidden="true" />
        Offline · Live data unavailable
      </span>
    );
  }

  if (!fetchedAt) {
    return (
      <span className="badge text-bg-secondary">
        <i className="bi bi-clock me-1" aria-hidden="true" />
        Data unavailable
      </span>
    );
  }

  const minutes = Math.max(0, Math.round((Date.now() - new Date(fetchedAt).getTime()) / 60000));
  const age = minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} h ago`;

  if (offline) {
    return (
      <span className="badge text-bg-warning">
        <i className="bi bi-wifi-off me-1" aria-hidden="true" />
        Offline · Last reading {age} (not live)
      </span>
    );
  }

  const isStale = minutes > 60;

  return (
    <span className={`badge ${isStale ? 'text-bg-warning' : 'text-bg-light border'}`}>
      <i className="bi bi-clock me-1" aria-hidden="true" />
      Updated {age}
      {source ? ` · ${source}` : ''}
    </span>
  );
}
