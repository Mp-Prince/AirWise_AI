import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import NAV_ITEMS from './navItems.js';

/**
 * Offcanvas navigation for mobile/tablet screens (Bootstrap 5.3 offcanvas).
 * Automatically closes when selecting a route so the backdrop never stays stuck open.
 */
export default function MobileOffcanvasMenu() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const closeBtnRef = useRef(null);

  const dismissOffcanvas = () => {
    const el = document.getElementById('awMobileMenu');
    if (el && window.bootstrap?.Offcanvas) {
      const instance = window.bootstrap.Offcanvas.getInstance(el);
      if (instance) {
        instance.hide();
        return;
      }
    }
    if (el?.classList.contains('show') && closeBtnRef.current) {
      closeBtnRef.current.click();
    }
  };

  useEffect(() => {
    dismissOffcanvas();
  }, [pathname]);

  return (
    <div
      className="offcanvas offcanvas-start"
      tabIndex={-1}
      id="awMobileMenu"
      aria-labelledby="awMobileMenuLabel"
    >
      <div className="offcanvas-header border-bottom">
        <div className="d-flex align-items-center gap-2">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <h2 className="offcanvas-title h5 mb-0" id="awMobileMenuLabel">
            AirWise AI
          </h2>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          className="btn-close"
          data-bs-dismiss="offcanvas"
          aria-label="Close navigation menu"
        />
      </div>
      <div className="offcanvas-body d-flex flex-column justify-content-between">
        <nav className="aw-nav" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={dismissOffcanvas}
              className={({ isActive }) => 'aw-nav-link' + (isActive ? ' active' : '')}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        {user?.email && (
          <div className="border-top pt-3 mt-3 px-2 small text-supporting text-truncate">
            <i className="bi bi-person-circle me-1" aria-hidden="true" />
            {user.email}
          </div>
        )}
      </div>
    </div>
  );
}
