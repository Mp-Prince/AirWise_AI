import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';
import environmentalApi from '../../services/environmentalApi.js';
import recommendationService from '../../services/recommendationService.js';
import plantService from '../../services/plantService.js';
import NAV_ITEMS from './navItems.js';

/**
 * Responsive top navbar with mobile offcanvas trigger, selected city pill,
 * optional PWA install prompt, live notifications summary dropdown, and profile menu.
 */
export default function TopNavbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isOnline = useOnlineStatus();

  const [defaultLocation, setDefaultLocation] = useState(null);
  const [aqiAlert, setAqiAlert] = useState(null);
  const [pendingRecCount, setPendingRecCount] = useState(0);
  const [duePlantCount, setDuePlantCount] = useState(0);
  const [installPromptEvent, setInstallPromptEvent] = useState(null);

  const currentLabel =
    NAV_ITEMS.find((i) => pathname.startsWith(i.to))?.label ?? 'AirWise AI';

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  useEffect(() => {
    let active = true;
    if (!user || !isOnline) {
      if (!user) {
        setDefaultLocation(null);
        setAqiAlert(null);
        setPendingRecCount(0);
        setDuePlantCount(0);
      }
      return undefined;
    }

    environmentalApi
      .getLocations()
      .then(async (res) => {
        if (!active) return;
        const locs = res?.locations || [];
        const def = locs.find((l) => l.is_default) || locs[0] || null;
        setDefaultLocation(def);
        if (def) {
          try {
            const info = await environmentalApi.getCurrentAQIInfo(def.id);
            if (!active) return;
            const val = info?.reading?.aqi_value;
            let threshold = 101;
            try {
              const saved = JSON.parse(localStorage.getItem('airwise_notification_prefs') || '{}');
              const parsed = Number(saved.aqiAlertThreshold);
              if (Number.isFinite(parsed) && parsed > 0) threshold = parsed;
            } catch {
              // Keep default threshold 101
            }
            if (val !== null && val !== undefined && val >= threshold) {
              setAqiAlert({
                city: def.city || def.name,
                aqi: val,
                category: info?.aqi_info?.category || 'Elevated AQI',
              });
            } else {
              setAqiAlert(null);
            }
          } catch {
            if (active) setAqiAlert(null);
          }
        }
      })
      .catch(() => {
        if (active) setDefaultLocation(null);
      });

    recommendationService
      .getTodayRecommendations()
      .then((res) => {
        if (active) {
          setPendingRecCount((res?.recommendations || []).length);
        }
      })
      .catch(() => {
        if (active) setPendingRecCount(0);
      });

    plantService
      .listReminders()
      .then((res) => {
        if (!active) return;
        const due = res?.due_count || 0;
        setDuePlantCount(due);
        if (
          due > 0 &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          const dayKey = `airwise_notified_plants_${new Date().toISOString().slice(0, 10)}`;
          if (!sessionStorage.getItem(dayKey)) {
            sessionStorage.setItem(dayKey, '1');
            new window.Notification('AirWise AI · Plant Care Reminder', {
              body: `You have ${due} indoor plant care reminder(s) due today.`,
              icon: '/favicon.svg',
            });
          }
        }
      })
      .catch(() => {
        if (active) setDuePlantCount(0);
      });

    return () => {
      active = false;
    };
  }, [user, pathname, isOnline]);

  const handleInstallApp = async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    setInstallPromptEvent(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const alertCount =
    (aqiAlert ? 1 : 0) +
    (pendingRecCount > 0 ? 1 : 0) +
    (duePlantCount > 0 ? 1 : 0) +
    (!isOnline ? 1 : 0);

  return (
    <header className="aw-topbar navbar sticky-top px-3 py-2">
      <div className="d-flex align-items-center gap-2 w-100">
        <button
          className="btn btn-outline-secondary aw-topbar-toggle"
          type="button"
          data-bs-toggle="offcanvas"
          data-bs-target="#awMobileMenu"
          aria-controls="awMobileMenu"
          aria-label="Open navigation menu"
        >
          <i className="bi bi-list" aria-hidden="true" />
        </button>

        <span className="navbar-brand mb-0 h1 d-lg-none">AirWise AI</span>
        <span className="text-supporting d-none d-lg-inline ms-2 fw-medium">{currentLabel}</span>

        <div className="ms-auto d-flex align-items-center gap-2">
          {installPromptEvent && (
            <button
              type="button"
              className="btn btn-outline-primary btn-sm d-none d-md-inline-flex align-items-center gap-1"
              onClick={handleInstallApp}
            >
              <i className="bi bi-download" aria-hidden="true" />
              <span>Install App</span>
            </button>
          )}

          <Link
            to="/profile"
            className="badge text-bg-light border text-decoration-none d-none d-sm-inline-flex align-items-center py-2 px-2"
            title="Manage saved locations"
          >
            <i className="bi bi-geo-alt me-1" aria-hidden="true" />
            {defaultLocation ? defaultLocation.city || defaultLocation.name : 'Location not set'}
          </Link>

          <div className="dropdown">
            <button
              className="btn btn-light position-relative"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              aria-label={`Notifications (${alertCount})`}
            >
              <i className="bi bi-bell" aria-hidden="true" />
              {alertCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {alertCount}
                  <span className="visually-hidden">active alerts</span>
                </span>
              )}
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm" style={{ minWidth: '280px' }}>
              <li className="dropdown-header fw-semibold">Alerts & Status</li>
              {!isOnline && (
                <li>
                  <span className="dropdown-item-text small text-warning">
                    <i className="bi bi-wifi-off me-1" aria-hidden="true" />
                    Offline mode active — live AQI paused
                  </span>
                </li>
              )}
              {aqiAlert && (
                <li>
                  <Link className="dropdown-item small text-wrap" to="/dashboard">
                    <i className="bi bi-exclamation-triangle text-warning me-1" aria-hidden="true" />
                    <strong>{aqiAlert.city}</strong>: AQI {aqiAlert.aqi} ({aqiAlert.category})
                  </Link>
                </li>
              )}
              {pendingRecCount > 0 && (
                <li>
                  <Link className="dropdown-item small text-wrap" to="/recommendations">
                    <i className="bi bi-lightbulb text-primary me-1" aria-hidden="true" />
                    {pendingRecCount} pending recommendation(s) for today
                  </Link>
                </li>
              )}
              {duePlantCount > 0 && (
                <li>
                  <Link className="dropdown-item small text-wrap" to="/plants">
                    <i className="bi bi-flower1 text-success me-1" aria-hidden="true" />
                    {duePlantCount} plant care reminder(s) due today
                  </Link>
                </li>
              )}
              {alertCount === 0 && (
                <li>
                  <span className="dropdown-item-text small text-muted">
                    No active air quality alerts right now.
                  </span>
                </li>
              )}
              <li>
                <hr className="dropdown-divider" />
              </li>
              <li>
                <Link className="dropdown-item small" to="/profile">
                  <i className="bi bi-sliders me-1" aria-hidden="true" />
                  Manage notification preferences
                </Link>
              </li>
            </ul>
          </div>

          <div className="dropdown">
            <button
              className="btn btn-light d-flex align-items-center gap-1"
              type="button"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              aria-label="Profile menu"
            >
              <i className="bi bi-person-circle fs-5" aria-hidden="true" />
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm">
              {user?.email && (
                <li>
                  <span className="dropdown-item-text small text-muted text-truncate" style={{ maxWidth: '220px' }}>
                    {user.email}
                  </span>
                </li>
              )}
              <li>
                <Link className="dropdown-item" to="/profile">
                  Profile / Settings
                </Link>
              </li>
              <li>
                <hr className="dropdown-divider" />
              </li>
              {user ? (
                <li>
                  <button type="button" className="dropdown-item text-danger" onClick={handleLogout}>
                    Log out
                  </button>
                </li>
              ) : (
                <li>
                  <Link className="dropdown-item" to="/login">
                    Log in
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}
