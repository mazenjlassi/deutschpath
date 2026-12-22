export default function ProgressBar({ value = 0, label, hint, size = 'md', tone = 'green', showMeta = true }) {
  const safeValue = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

  return (
    <div className={`progress ${size === 'lg' ? 'progress--lg' : ''}`.trim()}>
      {showMeta && (
        <div className="progress__meta">
          <span>{label}</span>
          <strong>{hint || `${safeValue}%`}</strong>
        </div>
      )}
      <div
        className="progress__track"
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
      >
        <div
          className={`progress__bar ${tone === 'amber' ? 'progress__bar--amber' : ''}`.trim()}
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}
