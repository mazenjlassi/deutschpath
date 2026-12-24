import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  History,
  Layers,
  ListChecks,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { progressApi } from '../api/progress.api.js';
import { getApiErrorMessage } from '../api/client.js';
import { AttemptList } from '../components/progress/AttemptItem.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMinutes, formatPercent, pluralize } from '../utils/format.js';
import { LEVEL_TONES, formatNumber } from '../utils/vocabulary.js';
import { formatScore, getLessonCompletionPercent } from '../utils/progress.js';

function buildSummary(summary) {
  if (summary.totalLessons > 0 && summary.completedLessons >= summary.totalLessons) {
    return 'You have completed every lesson from A0 to A2 — congratulations. Keep your vocabulary fresh with a short review.';
  }
  if (summary.completedLessons === 0) {
    return 'Your A0 path is ready when you are. Start with one short lesson, then let flashcards keep the new words fresh.';
  }
  const dueText =
    summary.dueVocabulary > 0
      ? `You have ${pluralize(summary.dueVocabulary, 'card')} due for review — a few minutes now keeps them in memory.`
      : 'One short session today keeps your momentum going.';
  return `You have completed ${summary.completedLessons} of ${summary.totalLessons} lessons. ${dueText}`;
}

function StatCard({ icon: Icon, tone = '', value, label, hint }) {
  return (
    <div className="stat-card card">
      <span className={`icon-tile ${tone}`.trim()} aria-hidden="true">
        <Icon />
      </span>
      <p className="stat-card__value">{value}</p>
      <p className="stat-card__label">{label}</p>
      <p className="stat-card__hint">{hint}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'learner';
  const fetchOverview = useCallback(() => progressApi.getOverview().then((response) => response.data), []);
  const { data, loading, error, reload } = useApiResource(fetchOverview);

  if (loading) return <LoadingBlock message="Loading your dashboard…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not load your dashboard"
        message={getApiErrorMessage(error)}
        onRetry={reload}
      />
    );
  }

  const { summary, levels = [], vocabulary, nextLesson, recentAttempts = [] } = data || {};
  if (!summary || !vocabulary) return null;

  const vocabularyPercent = getLessonCompletionPercent(vocabulary.reviewedCount, vocabulary.total);
  const hasDue = summary.dueVocabulary > 0;
  const attemptsHint =
    summary.completedAttempts > 0
      ? `${summary.completedAttempts} completed · best ${formatScore(summary.bestScore)}`
      : 'No completed quizzes yet';

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero" aria-labelledby="dashboard-title">
        <div className="dashboard-hero__copy">
          <span className="eyebrow">
            <Sparkles aria-hidden="true" />
            Your dashboard
          </span>
          <h1 id="dashboard-title">Welcome back, {firstName}.</h1>
          <p className="dashboard-hero__summary">{buildSummary(summary)}</p>

          <div className="dashboard-hero__actions">
            {hasDue && (
              <Link to="/review" className="btn btn--primary btn--lg">
                <RotateCcw aria-hidden="true" />
                Review {pluralize(summary.dueVocabulary, 'due card')}
              </Link>
            )}
            <Link to="/learn" className={`btn btn--lg ${hasDue ? 'btn--secondary' : 'btn--primary'}`}>
              <Compass aria-hidden="true" />
              Open learning path
            </Link>
            <Link to="/study-hub" className="btn btn--ghost btn--lg">
              Study Hub
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>

          <dl className="dashboard-hero__facts">
            <div>
              <dt>Course</dt>
              <dd>{formatPercent(summary.lessonCompletionPercent)} complete</dd>
            </div>
            <div>
              <dt>Words reviewed</dt>
              <dd>
                {formatNumber(summary.reviewedVocabulary)} of {formatNumber(vocabulary.total)}
              </dd>
            </div>
            <div>
              <dt>Due now</dt>
              <dd>{formatNumber(summary.dueVocabulary)}</dd>
            </div>
          </dl>
        </div>

        <aside className="dashboard-upnext" aria-labelledby="dashboard-upnext-title">
          <span className="eyebrow">
            <Sparkles aria-hidden="true" />
            {nextLesson ? (nextLesson.status === 'IN_PROGRESS' ? 'Continue learning' : 'Up next') : 'Path complete'}
          </span>

          {nextLesson ? (
            <>
              <div className="dashboard-upnext__badges">
                <span className={`level-pill level-pill--${LEVEL_TONES[nextLesson.level.code] || 'green'}`}>
                  {nextLesson.level.code}
                </span>
                <span className="badge badge--outline">{nextLesson.module.title}</span>
                {nextLesson.status === 'IN_PROGRESS' && <span className="badge badge--amber">In progress</span>}
              </div>
              <h2 id="dashboard-upnext-title">{nextLesson.title}</h2>
              <p className="dashboard-upnext__description">{nextLesson.description}</p>
              <div className="dashboard-upnext__meta">
                <span>
                  <Clock aria-hidden="true" />
                  {formatMinutes(nextLesson.estimatedMinutes)}
                </span>
                {nextLesson.quiz && (
                  <span>
                    <ListChecks aria-hidden="true" />
                    {nextLesson.quiz.questionCount}-question quiz
                  </span>
                )}
                {nextLesson.bestScore !== null && nextLesson.bestScore !== undefined && (
                  <span>
                    <Award aria-hidden="true" />
                    Best {formatScore(nextLesson.bestScore)}
                  </span>
                )}
              </div>
              <Link to={`/lessons/${nextLesson.slug}`} className="btn btn--primary btn--lg dashboard-upnext__cta">
                <Play aria-hidden="true" />
                {nextLesson.status === 'IN_PROGRESS' ? 'Continue lesson' : 'Start next lesson'}
              </Link>
              <p className="dashboard-upnext__level">
                {nextLesson.level.title} · {nextLesson.module.title}
              </p>
            </>
          ) : (
            <>
              <h2 id="dashboard-upnext-title">Every lesson is complete</h2>
              <p className="dashboard-upnext__description">
                You have finished the whole A0 → A2 path. Revisit any level or keep your vocabulary sharp with
                flashcards.
              </p>
              <Link to="/learn" className="btn btn--primary btn--lg dashboard-upnext__cta">
                <Trophy aria-hidden="true" />
                Open learning path
              </Link>
            </>
          )}
        </aside>
      </section>

      <section className="stat-grid" aria-label="Learning summary">
        <StatCard
          icon={BookOpen}
          value={`${summary.completedLessons} of ${summary.totalLessons}`}
          label="Lessons completed"
          hint={`${formatPercent(summary.lessonCompletionPercent)} of the course${
            summary.inProgressLessons > 0 ? ` · ${summary.inProgressLessons} in progress` : ''
          }`}
        />
        <StatCard
          icon={Target}
          tone="icon-tile--blue"
          value={formatScore(summary.averageScore)}
          label="Quiz average"
          hint={attemptsHint}
        />
        <StatCard
          icon={RotateCcw}
          tone={hasDue ? 'icon-tile--red' : 'icon-tile--amber'}
          value={formatNumber(summary.dueVocabulary)}
          label="Cards due now"
          hint={
            summary.reviewedVocabulary > 0
              ? `${formatNumber(summary.reviewedVocabulary)} words reviewed`
              : 'No words reviewed yet'
          }
        />
        <StatCard
          icon={CheckCircle2}
          value={formatNumber(summary.masteredVocabulary)}
          label="Words mastered"
          hint={`of ${formatNumber(vocabulary.total)} dictionary words`}
        />
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-panel card card--padded" aria-labelledby="dashboard-levels-title">
          <div className="dashboard-panel__head">
            <div>
              <h2 id="dashboard-levels-title">Level progress</h2>
              <p>Your journey through A0, A1 and A2.</p>
            </div>
            <Link to="/learn" className="btn btn--ghost btn--sm">
              All levels
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>

          {levels.length === 0 ? (
            <p className="dashboard-panel__empty">No levels are published yet. Check back soon.</p>
          ) : (
            <ul className="dashboard-levels" role="list">
              {levels.map((level) => (
                <li className="dashboard-level" key={level.id}>
                  <div className="dashboard-level__top">
                    <span className={`level-pill level-pill--${LEVEL_TONES[level.code] || 'green'}`}>
                      {level.code}
                    </span>
                    <div className="dashboard-level__titles">
                      <Link to={`/levels/${level.code}`} className="dashboard-level__title">
                        {level.title}
                      </Link>
                      <p>
                        {level.completedLessons} of {level.totalLessons} lessons completed
                        {level.inProgressLessons > 0
                          ? ` · ${level.inProgressLessons} in progress`
                          : ` · ${pluralize(level.moduleCount, 'module')}`}
                      </p>
                    </div>
                    <strong className="dashboard-level__percent">{formatPercent(level.percentage)}</strong>
                  </div>
                  <ProgressBar value={level.percentage} showMeta={false} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dashboard-panel card card--padded" aria-labelledby="dashboard-vocab-title">
          <div className="dashboard-panel__head">
            <div>
              <h2 id="dashboard-vocab-title">Vocabulary</h2>
              <p>Spaced repetition keeps new words fresh.</p>
            </div>
            <span className="icon-tile icon-tile--amber" aria-hidden="true">
              <Layers />
            </span>
          </div>

          <div className="dashboard-vocab__due">
            <div>
              <p className="dashboard-vocab__number">{formatNumber(vocabulary.dueCount)}</p>
              <p className="dashboard-vocab__due-label">
                {vocabulary.dueCount === 1 ? 'card due now' : 'cards due now'}
              </p>
            </div>
            <Link
              to="/review"
              className={`btn ${vocabulary.dueCount > 0 ? 'btn--primary' : 'btn--secondary'} btn--sm`}
            >
              <RotateCcw aria-hidden="true" />
              Review due
            </Link>
          </div>

          <ProgressBar
            value={vocabularyPercent}
            label={`${formatNumber(vocabulary.reviewedCount)} of ${formatNumber(vocabulary.total)} words reviewed`}
            hint={formatPercent(vocabularyPercent)}
            tone="amber"
          />

          <ul className="dashboard-vocab__breakdown" role="list">
            <li>
              <span>New</span>
              <strong>{formatNumber(vocabulary.newCount)}</strong>
            </li>
            <li>
              <span>Learning</span>
              <strong>{formatNumber(vocabulary.learningCount)}</strong>
            </li>
            <li>
              <span>Mastered</span>
              <strong>{formatNumber(vocabulary.masteredCount)}</strong>
            </li>
            <li>
              <span>Due</span>
              <strong>{formatNumber(vocabulary.dueCount)}</strong>
            </li>
          </ul>

          <div className="dashboard-vocab__links">
            <Link to="/flashcards" className="btn btn--secondary btn--sm">
              <Layers aria-hidden="true" />
              Flashcards
            </Link>
            <Link to="/vocabulary" className="btn btn--ghost btn--sm">
              <BookOpen aria-hidden="true" />
              Dictionary
            </Link>
          </div>
        </section>

        <section className="dashboard-panel dashboard-panel--wide card card--padded" aria-labelledby="dashboard-attempts-title">
          <div className="dashboard-panel__head">
            <div>
              <h2 id="dashboard-attempts-title">Recent quiz attempts</h2>
              <p>Your latest completed quizzes and their scores.</p>
            </div>
            <Link to="/progress" className="btn btn--ghost btn--sm">
              <History aria-hidden="true" />
              View all progress
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>

          {recentAttempts.length > 0 ? (
            <AttemptList attempts={recentAttempts} />
          ) : (
            <div className="dashboard-empty">
              <span className="icon-tile icon-tile--blue" aria-hidden="true">
                <History />
              </span>
              <div>
                <h3>No quiz attempts yet</h3>
                <p>
                  Every lesson ends with a short quiz. Finish your first lesson and take its quiz to see your score
                  here.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
