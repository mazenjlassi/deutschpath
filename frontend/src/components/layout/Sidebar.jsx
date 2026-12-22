import { Link, useLocation } from 'react-router-dom';
import { Lightbulb, LogIn, LogOut, X } from 'lucide-react';
import Brand from '../Brand.jsx';
import { NAV_GROUPS, isNavItemActive } from '../../config/navigation.js';
import { getInitials } from '../../utils/format.js';

export default function Sidebar({ open = false, onClose, user = null, onLogout, dueCount = 0 }) {
  const location = useLocation();

  return (
    <aside id="app-sidebar" className={`sidebar ${open ? 'is-open' : ''}`.trim()} aria-label="Sidebar navigation">
      <div className="sidebar__top">
        <Brand to={user ? '/dashboard' : '/'} className="sidebar__brand" onClick={onClose} />
        <button type="button" className="sidebar__close" onClick={onClose} aria-label="Close navigation">
          <X aria-hidden="true" />
        </button>
      </div>

      <nav className="sidebar__nav" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div className="sidebar__group" key={group.label}>
            <p className="sidebar__group-label">{group.label}</p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(location.pathname, item);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar__link ${active ? 'is-active' : ''}`.trim()}
                  aria-current={active ? 'page' : undefined}
                  onClick={onClose}
                >
                  <Icon aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge === 'due' && dueCount > 0 && (
                    <span className="sidebar__link-badge" aria-label={`${dueCount} cards due`}>
                      {dueCount > 99 ? '99+' : dueCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar__note">
        <p className="sidebar__note-label">
          <Lightbulb aria-hidden="true" />
          Easy win
        </p>
        <p>Ten focused minutes today beat a three-hour cram on Sunday. Keep the streak gentle.</p>
      </div>

      <div className="sidebar__footer">
        {user ? (
          <div className="sidebar__user">
            <span className="avatar" aria-hidden="true">
              {getInitials(user.name)}
            </span>
            <div className="sidebar__user-meta">
              <p className="sidebar__user-name">{user.name}</p>
              <p className="sidebar__user-email">{user.email}</p>
            </div>
            {onLogout && (
              <button type="button" className="sidebar__logout" onClick={onLogout} aria-label="Sign out" title="Sign out">
                <LogOut aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div className="sidebar__signin">
            <p>Sign in to save your progress across lessons and reviews.</p>
            <Link to="/login" className="btn btn--accent btn--sm btn--block" onClick={onClose}>
              <LogIn aria-hidden="true" />
              Sign in
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
