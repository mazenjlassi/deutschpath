import { Link, useLocation } from 'react-router-dom';
import { Menu, RotateCcw } from 'lucide-react';
import { getPageTitle } from '../../config/navigation.js';
import { getInitials } from '../../utils/format.js';

export default function Topbar({ onMenuClick, menuOpen = false, dueCount = 0, user = null }) {
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="topbar__menu"
          onClick={onMenuClick}
          aria-label="Open navigation"
          aria-controls="app-sidebar"
          aria-expanded={menuOpen}
        >
          <Menu aria-hidden="true" />
        </button>
        <p className="topbar__title">{title}</p>
      </div>

      <div className="topbar__actions">
        <Link
          to="/review"
          className="topbar__review"
          aria-label={dueCount > 0 ? `Review due: ${dueCount} cards` : 'Review due'}
        >
          <RotateCcw aria-hidden="true" />
          <span className="topbar__review-label">Review due</span>
          {dueCount > 0 && <span className="topbar__review-count">{dueCount > 99 ? '99+' : dueCount}</span>}
        </Link>
        {user && (
          <Link to="/progress" className="avatar topbar__avatar" aria-label="View your progress" title={user.name}>
            {getInitials(user.name)}
          </Link>
        )}
      </div>
    </header>
  );
}
