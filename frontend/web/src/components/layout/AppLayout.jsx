import { Outlet } from 'react-router-dom';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.js';

import Sidebar from './Sidebar.jsx';
import TopNavbar from './TopNavbar.jsx';
import MobileOffcanvasMenu from './MobileOffcanvasMenu.jsx';
import Footer from './Footer.jsx';

/**
 * Shared shell for all authenticated pages.
 * Desktop: persistent Sidebar. Mobile/tablet: TopNavbar + Offcanvas menu.
 * Includes keyboard skip link and explicit offline warning so cached data is never mistaken for live.
 */
export default function AppLayout() {
  const isOnline = useOnlineStatus();

  return (
    <div className="aw-shell">
      <a
        href="#main-content"
        className="visually-hidden-focusable position-fixed top-0 start-0 m-2 btn btn-primary btn-sm z-3"
      >
        Skip to main content
      </a>
      <Sidebar />
      <div className="aw-main">
        <TopNavbar />
        <MobileOffcanvasMenu />
        {!isOnline && (
          <div
            className="alert alert-warning rounded-0 border-0 border-bottom mb-0 py-2 px-3 small d-flex align-items-center gap-2"
            role="alert"
          >
            <i className="bi bi-wifi-off flex-shrink-0" aria-hidden="true" />
            <span>
              <strong>You are offline.</strong> Live AQI, weather, and AI requests cannot be fetched right now — any older readings shown are not live.
            </span>
          </div>
        )}
        <main className="aw-content" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
