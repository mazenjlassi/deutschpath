import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorState({ title = 'We could not load this page', message, onRetry }) {
  return (
    <div className="empty-state card" role="alert">
      <span className="empty-state__icon empty-state__icon--error" aria-hidden="true">
        <AlertTriangle />
      </span>
      <h2 className="empty-state__title">{title}</h2>
      <p className="empty-state__text">{message || 'Check your connection and try again.'}</p>
      {onRetry && (
        <div className="empty-state__actions">
          <button type="button" className="btn btn--secondary" onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
