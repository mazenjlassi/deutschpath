import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Target, XCircle } from 'lucide-react';
import { formatDateTime, pluralize } from '../../utils/format.js';
import { formatDurationSeconds, getAttemptStatus } from '../../utils/progress.js';

function StatusIcon({ kind }) {
  if (kind === 'passed') return <CheckCircle2 aria-hidden="true" />;
  if (kind === 'failed') return <XCircle aria-hidden="true" />;
  if (kind === 'in-progress') return <Clock aria-hidden="true" />;
  return <Target aria-hidden="true" />;
}

export default function AttemptItem({ attempt, showLesson = true }) {
  const status = getAttemptStatus(attempt);
  const completed = attempt.status === 'COMPLETED';
  const title = attempt.quizTitle || 'Quiz';
  const actionLabel = completed ? 'Review answers' : 'View details';
  const dateLabel = attempt.completedAt
    ? `Completed ${formatDateTime(attempt.completedAt)}`
    : attempt.startedAt
      ? `Started ${formatDateTime(attempt.startedAt)}`
      : null;

  return (
    <article className={`attempt-item ${completed ? 'attempt-item--completed' : ''}`.trim()} aria-label={`${title} attempt`}>
      <div className={`attempt-item__score ${attempt.passed ? 'is-pass' : ''}`.trim()} aria-hidden="true">
        <span>{completed ? `${Math.round(attempt.percentage)}%` : '—'}</span>
        <small>{completed ? 'score' : status.label.toLowerCase()}</small>
      </div>

      <div className="attempt-item__body">
        <div className="attempt-item__head">
          <h3 className="attempt-item__title">{title}</h3>
          <span className={`badge badge--${status.tone}`}>
            <StatusIcon kind={status.kind} />
            {status.label}
          </span>
        </div>

        <p className="attempt-item__meta">
          {attempt.levelCode && <span className="badge badge--outline">{attempt.levelCode}</span>}
          {showLesson && attempt.lessonTitle && <span className="attempt-item__lesson">{attempt.lessonTitle}</span>}
          {completed && (
            <span>
              {attempt.correctAnswers} of {attempt.totalQuestions} correct · {attempt.score}/{attempt.totalPoints}{' '}
              {attempt.totalPoints === 1 ? 'point' : 'points'}
            </span>
          )}
          {completed && <span>{formatDurationSeconds(attempt.durationSeconds)}</span>}
          {dateLabel && <span>{dateLabel}</span>}
        </p>
      </div>

      <Link
        to={`/quiz/results/${attempt.id}`}
        className="btn btn--ghost btn--sm attempt-item__link"
        aria-label={`${actionLabel} for ${title}`}
      >
        {actionLabel}
        <ArrowRight aria-hidden="true" />
      </Link>
    </article>
  );
}

export function AttemptList({ attempts, showLesson = true }) {
  if (!attempts || attempts.length === 0) return null;
  return (
    <div className="attempt-list" role="list" aria-label={pluralize(attempts.length, 'quiz attempt')}>
      {attempts.map((attempt) => (
        <div role="listitem" key={attempt.id}>
          <AttemptItem attempt={attempt} showLesson={showLesson} />
        </div>
      ))}
    </div>
  );
}
