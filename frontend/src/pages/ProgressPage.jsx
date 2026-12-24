import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Map,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import { progressApi } from '../api/progress.api.js';
import { getApiErrorMessage } from '../api/client.js';
import { AttemptList } from '../components/progress/AttemptItem.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { formatPercent } from '../utils/format.js';
import { LEVEL_TONES, formatNumber } from '../utils/vocabulary.js';
import { formatScore, getLessonCompletionPercent } from '../utils/progress.js';

const PAGE_SIZE = 10;

const HISTORY_TABS = [
  { value: 'ALL', label: 'All', countKey: 'all' },
  { value: 'COMPLETED', label: 'Completed', countKey: 'completed' },
  { value: 'IN_PROGRESS', label: 'In progress', countKey: 'inProgress' },
  { value: 'ABANDONED', label: 'Abandoned', countKey: 'abandoned' },
];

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

export default function ProgressPage() {
  const fetchOverview = useCallback(() => progressApi.getOverview().then((response) => response.data), []);
  const { data, loading, error, reload } = useApiResource(fetchOverview);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [historyState, setHistoryState] = useState({ loading: true, error: null, data: null });
  const [historyNonce, setHistoryNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setHistoryState((current) => ({ ...current, loading: true, error: null }));

    const params = { page, pageSize: PAGE_SIZE };
    if (statusFilter !== 'ALL') params.status = statusFilter;

    progressApi
      .getQuizHistory(params)
      .then((response) => {
        if (active) setHistoryState({ loading: false, error: null, data: response.data });
      })
      .catch((historyError) => {
        if (active) setHistoryState({ loading: false, error: historyError, data: null });
      });

    return () => {
      active = false;
    };
  }, [statusFilter, page, historyNonce]);

  if (loading) return <LoadingBlock message="Loading your progress…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not load your progress"
        message={getApiErrorMessage(error)}
        onRetry={reload}
      />
    );
  }

  const { summary, levels = [], vocabulary, nextLesson } = data || {};
  if (!summary || !vocabulary) return null;

  const vocabularyPercent = getLessonCompletionPercent(vocabulary.reviewedCount, vocabulary.total);
  const history = historyState.data;
  const meta = history?.meta || null;
  const attempts = history?.attempts || [];
  const activeTab = HISTORY_TABS.find((tab) => tab.value === statusFilter) || HISTORY_TABS[0];

  function handleStatusChange(nextStatus) {
    if (nextStatus === statusFilter) return;
    setStatusFilter(nextStatus);
    setPage(1);
  }

  function handleGoToPage(nextPage) {
    setPage(nextPage);
  }

  function renderHistory() {
    if (historyState.loading) return <LoadingBlock message="Loading quiz history…" />;
    if (historyState.error) {
      return (
        <ErrorState
          title="We could not load your quiz history"
          message={getApiErrorMessage(historyState.error)}
          onRetry={() => setHistoryNonce((value) => value + 1)}
        />
      );
    }

    if (attempts.length === 0) {
      if (statusFilter !== 'ALL') {
        return (
          <div className="empty-state progress-history__empty">
            <span className="empty-state__icon" aria-hidden="true">
              <Clock />
            </span>
            <h3 className="empty-state__title">No {activeTab.label.toLowerCase()} attempts</h3>
            <p className="empty-state__text">
              Nothing matches this filter right now. Switch back to all attempts to see the rest of your quiz
              history.
            </p>
            <div className="empty-state__actions">
              <button type="button" className="btn btn--secondary" onClick={() => handleStatusChange('ALL')}>
                Show all attempts
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="empty-state progress-history__empty">
          <span className="empty-state__icon" aria-hidden="true">
            <BarChart3 />
          </span>
          <h3 className="empty-state__title">No quiz attempts yet</h3>
          <p className="empty-state__text">
            Every lesson ends with a short quiz. Finish your first lesson and take its quiz — your scores, attempts
            and explanations will be collected here.
          </p>
          <div className="empty-state__actions">
            {nextLesson ? (
              <Link to={`/lessons/${nextLesson.slug}`} className="btn btn--primary">
                <Map aria-hidden="true" />
                Start your first lesson
              </Link>
            ) : (
              <Link to="/learn" className="btn btn--primary">
                <Map aria-hidden="true" />
                Open learning path
              </Link>
            )}
          </div>
        </div>
      );
    }

    const start = (meta.page - 1) * meta.pageSize + 1;
    const end = Math.min(meta.total, meta.page * meta.pageSize);

    return (
      <>
        <AttemptList attempts={attempts} />
        <div className="progress-pagination">
          <p className="progress-pagination__count" aria-live="polite">
            Showing {start}–{end} of {pluralizeTotal(meta.total)}
          </p>
          <div className="progress-pagination__controls">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => handleGoToPage(meta.page - 1)}
              disabled={!meta.hasPreviousPage || historyState.loading}
            >
              Previous
            </button>
            <span className="progress-pagination__status">
              Page {meta.page} of {meta.totalPages}
            </span>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => handleGoToPage(meta.page + 1)}
              disabled={!meta.hasNextPage || historyState.loading}
            >
              Next
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="progress-page">
      <header className="page-header">
        <div className="page-header__copy">
          <span className="eyebrow">
            <BarChart3 aria-hidden="true" />
            Progress overview
          </span>
          <h1 className="page-header__title">Your progress</h1>
          <p className="page-header__subtitle">
            See what you have finished, how your quizzes are going and how much vocabulary is sticking. Every quiz
            attempt stays here so you can revisit the explanations.
          </p>
        </div>
        <div className="page-header__actions">
          <Link to="/learn" className="btn btn--secondary">
            <Map aria-hidden="true" />
            Learning path
          </Link>
        </div>
      </header>

      <section className="stat-grid" aria-label="Progress summary">
        <StatCard
          icon={Map}
          value={`${summary.completedLessons} of ${summary.totalLessons}`}
          label="Lessons completed"
          hint={`${formatPercent(summary.lessonCompletionPercent)} of the course${
            summary.inProgressLessons > 0 ? ` · ${summary.inProgressLessons} in progress` : ''
          }`}
        />
        <StatCard
          icon={TrendingUp}
          tone="icon-tile--blue"
          value={formatScore(summary.averageScore)}
          label="Quiz average"
          hint={
            summary.completedAttempts > 0
              ? `Best ${formatScore(summary.bestScore)} · ${summary.completedAttempts} completed`
              : 'No completed quizzes yet'
          }
        />
        <StatCard
          icon={CheckCircle2}
          value={summary.passRate === null ? '—' : `${summary.passRate}%`}
          label="Quiz pass rate"
          hint={
            summary.completedAttempts > 0
              ? `${summary.passedAttempts} of ${pluralizeTotal(summary.completedAttempts)} passed`
              : 'Pass mark is 70%'
          }
        />
        <StatCard
          icon={Layers}
          tone="icon-tile--amber"
          value={formatNumber(summary.masteredVocabulary)}
          label="Words mastered"
          hint={`${formatNumber(summary.reviewedVocabulary)} of ${formatNumber(vocabulary.total)} words reviewed`}
        />
      </section>

      <div className="progress-layout">
        <section className="progress-panel card card--padded" aria-labelledby="progress-levels-title">
          <div className="progress-panel__head">
            <span className="icon-tile" aria-hidden="true">
              <Map />
            </span>
            <div>
              <h2 id="progress-levels-title">Lesson progress by level</h2>
              <p>Passing a lesson&apos;s final quiz marks it complete and moves you forward.</p>
            </div>
          </div>

          <ul className="progress-level-list" role="list">
            {levels.map((level) => (
              <li className="progress-level" key={level.id}>
                <div className="progress-level__head">
                  <span className={`level-pill level-pill--${LEVEL_TONES[level.code] || 'green'}`}>
                    {level.code}
                  </span>
                  <div className="progress-level__titles">
                    <h3>{level.title}</h3>
                    <p>{level.subtitle}</p>
                  </div>
                  <span className="badge badge--outline">
                    {level.completedLessons} of {level.totalLessons} lessons
                  </span>
                </div>

                <ProgressBar
                  value={level.percentage}
                  label={`${level.completedLessons} of ${level.totalLessons} lessons completed`}
                  hint={formatPercent(level.percentage)}
                  size="lg"
                />

                <div className="progress-level__footer">
                  <span className="progress-level__next">
                    {level.nextLesson ? (
                      <>
                        {level.nextLesson.status === 'IN_PROGRESS' ? 'In progress: ' : 'Up next: '}
                        <strong>{level.nextLesson.title}</strong>
                      </>
                    ) : (
                      'Every lesson in this level is complete.'
                    )}
                  </span>
                  <div className="progress-level__links">
                    {level.nextLesson && (
                      <Link to={`/lessons/${level.nextLesson.slug}`} className="btn btn--secondary btn--sm">
                        {level.nextLesson.status === 'IN_PROGRESS' ? 'Continue lesson' : 'Open next lesson'}
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    )}
                    <Link to={`/levels/${level.code}`} className="btn btn--ghost btn--sm">
                      Level overview
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="progress-panel card card--padded" aria-labelledby="progress-vocab-title">
          <div className="progress-panel__head">
            <span className="icon-tile icon-tile--amber" aria-hidden="true">
              <Layers />
            </span>
            <div>
              <h2 id="progress-vocab-title">Vocabulary mastery</h2>
              <p>Words enter your long-term memory after repeated spaced reviews.</p>
            </div>
          </div>

          <div className="progress-vocab__summary">
            <p className="progress-vocab__percent">{formatPercent(vocabularyPercent)}</p>
            <p className="progress-vocab__caption">
              {formatNumber(vocabulary.reviewedCount)} of {formatNumber(vocabulary.total)} dictionary words reviewed
            </p>
          </div>

          <ProgressBar
            value={vocabularyPercent}
            label="Words reviewed"
            hint={`${formatNumber(vocabulary.reviewedCount)} / ${formatNumber(vocabulary.total)}`}
            size="lg"
            tone="amber"
          />

          <ul className="progress-vocab__breakdown" role="list">
            <li className="progress-vocab__tile progress-vocab__tile--due">
              <span>Due now</span>
              <strong>{formatNumber(vocabulary.dueCount)}</strong>
            </li>
            <li className="progress-vocab__tile">
              <span>Learning</span>
              <strong>{formatNumber(vocabulary.learningCount)}</strong>
            </li>
            <li className="progress-vocab__tile">
              <span>Mastered</span>
              <strong>{formatNumber(vocabulary.masteredCount)}</strong>
            </li>
            <li className="progress-vocab__tile">
              <span>New</span>
              <strong>{formatNumber(vocabulary.newCount)}</strong>
            </li>
          </ul>

          <div className="progress-vocab__actions">
            <Link to="/review" className="btn btn--primary btn--sm">
              <RotateCcw aria-hidden="true" />
              Review due
            </Link>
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
      </div>

      <section className="progress-panel card card--padded" aria-labelledby="progress-history-title">
        <div className="progress-panel__head progress-panel__head--wrap">
          <span className="icon-tile icon-tile--blue" aria-hidden="true">
            <BarChart3 />
          </span>
          <div>
            <h2 id="progress-history-title">Quiz history</h2>
            <p>Every attempt, newest first. Open a completed attempt to review answers and explanations.</p>
          </div>
        </div>

        <div className="tabs progress-history__tabs" role="tablist" aria-label="Filter quiz attempts by status">
          {HISTORY_TABS.map((tab) => {
            const count = meta?.statusCounts?.[tab.countKey];
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.value}
                className={`tabs__button ${statusFilter === tab.value ? 'is-active' : ''}`.trim()}
                onClick={() => handleStatusChange(tab.value)}
              >
                {tab.label}
                {count !== undefined && <span className="tabs__count">{formatNumber(count)}</span>}
              </button>
            );
          })}
        </div>

        {renderHistory()}
      </section>
    </div>
  );
}

function pluralizeTotal(count) {
  return `${formatNumber(count)} ${count === 1 ? 'attempt' : 'attempts'}`;
}
