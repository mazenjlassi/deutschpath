export function formatScore(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return Number.isInteger(number) ? `${number}%` : `${number.toFixed(1)}%`;
}

export function formatDurationSeconds(seconds) {
  if (seconds === null || seconds === undefined) return '—';
  const total = Number(seconds);
  if (!Number.isFinite(total) || total < 0) return '—';
  const rounded = Math.round(total);
  if (rounded < 60) return `${rounded} sec`;
  const minutes = Math.floor(rounded / 60);
  const rest = rounded % 60;
  if (minutes < 60) return rest ? `${minutes} min ${rest} sec` : `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours} h ${remainingMinutes} min` : `${hours} h`;
}

export function getAttemptStatus(attempt) {
  if (attempt?.status === 'COMPLETED') {
    return attempt.passed
      ? { label: 'Passed', tone: 'green', kind: 'passed' }
      : { label: 'Not passed', tone: 'amber', kind: 'failed' };
  }
  if (attempt?.status === 'IN_PROGRESS') {
    return { label: 'In progress', tone: 'blue', kind: 'in-progress' };
  }
  return { label: 'Abandoned', tone: 'outline', kind: 'abandoned' };
}

export function getLessonCompletionPercent(completed, total) {
  const safeTotal = Number(total) || 0;
  if (safeTotal <= 0) return 0;
  const safeCompleted = Number(completed) || 0;
  return Math.max(0, Math.min(100, Math.round((safeCompleted / safeTotal) * 100)));
}
