import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
  Play,
  Sparkles,
} from 'lucide-react';
import { courseApi } from '../api/course.api.js';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../api/client.js';
import { formatMinutes } from '../utils/format.js';

const LEVEL_TONES = {
  A0: 'green',
  A1: 'amber',
  A2: 'blue',
};

export default function LearnPage() {
  const { user } = useAuth();
  const fetchLevels = useCallback(() => courseApi.getLevels().then((response) => response.data), []);
  const { data, loading, error, reload } = useApiResource(fetchLevels);

  if (loading) return <LoadingBlock message="Loading your learning path…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not load the learning path"
        message={getApiErrorMessage(error)}
        onRetry={reload}
      />
    );
  }

  const { levels = [], nextLesson, overall } = data || {};
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  return (
    <div className="learn-page">
      <header className="page-header">
        <div className="page-header__copy">
          <span className="eyebrow">
            <Compass aria-hidden="true" />
            A0 → A2 · 40 lessons
          </span>
          <h1 className="page-header__title">Your learning path, {firstName}</h1>
          <p className="page-header__subtitle">
            Follow the levels in order or jump to any lesson. Every lesson ends with a quiz, and passing it marks the
            lesson as complete.
          </p>
        </div>
        {overall && (
          <div className="learn-overall card card--padded" aria-label="Overall course progress">
            <div className="learn-overall__top">
              <span className="icon-tile" aria-hidden="true">
                <BookOpen />
              </span>
              <div>
                <p className="learn-overall__label">Course progress</p>
                <p className="learn-overall__value">
                  {overall.completedLessons} <span>of {overall.totalLessons} lessons</span>
                </p>
              </div>
            </div>
            <ProgressBar value={overall.percentage} label="Completed" size="lg" />
          </div>
        )}
      </header>

      {levels.length === 0 ? (
        <div className="empty-state card">
          <span className="empty-state__icon" aria-hidden="true">
            <BookOpen />
          </span>
          <h2 className="empty-state__title">The course content is on its way</h2>
          <p className="empty-state__text">
            No levels have been published yet. Check back shortly — your learning path will appear here.
          </p>
        </div>
      ) : (
        <>
          {nextLesson && (
            <section className="next-up card" aria-labelledby="next-up-title">
              <div className="next-up__copy">
                <span className="eyebrow">
                  <Sparkles aria-hidden="true" />
                  {nextLesson.status === 'IN_PROGRESS' ? 'Continue where you left off' : 'Start here'}
                </span>
                <h2 id="next-up-title">
                  <span className="badge badge--dark">{nextLesson.levelCode}</span>
                  {nextLesson.title}
                </h2>
                <p>{nextLesson.description}</p>
                <div className="next-up__meta">
                  <span>
                    <Clock aria-hidden="true" />
                    {formatMinutes(nextLesson.estimatedMinutes)}
                  </span>
                  {nextLesson.quiz && (
                    <span>
                      <CheckCircle2 aria-hidden="true" />
                      {nextLesson.quiz.questionCount}-question final quiz
                    </span>
                  )}
                </div>
              </div>
              <Link to={`/lessons/${nextLesson.slug}`} className="btn btn--primary btn--lg next-up__cta">
                <Play aria-hidden="true" />
                {nextLesson.status === 'IN_PROGRESS' ? 'Continue lesson' : 'Start lesson'}
              </Link>
            </section>
          )}

          <div className="learn-levels">
            {levels.map((level) => (
              <article className="learn-level card" data-level={level.code} key={level.id}>
                <div className="learn-level__head">
                  <span className={`level-pill level-pill--${LEVEL_TONES[level.code] || 'green'}`}>
                    {level.code}
                  </span>
                  <span className="badge badge--outline">{level.totalLessons} lessons</span>
                </div>

                <div className="learn-level__body">
                  <h2>{level.title}</h2>
                  <p className="learn-level__subtitle">{level.subtitle}</p>
                  <p className="learn-level__description">{level.description}</p>

                  <ProgressBar
                    value={level.percentage}
                    label={`${level.completedLessons} of ${level.totalLessons} lessons completed`}
                    hint={`${level.percentage}%`}
                    size="lg"
                  />

                  <div className="learn-level__modules">
                    {level.modules.map((module) => (
                      <div className="learn-level__module" key={module.id}>
                        <span className="learn-level__module-num">{String(module.order).padStart(2, '0')}</span>
                        <div>
                          <p>{module.title}</p>
                          <span>
                            {module.lessons.length} {module.lessons.length === 1 ? 'lesson' : 'lessons'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="learn-level__footer">
                  <span className="learn-level__status">
                    <Layers aria-hidden="true" />
                    {level.completedLessons === level.totalLessons && level.totalLessons > 0
                      ? 'Level complete — well done!'
                      : level.inProgressLessons > 0
                        ? `${level.inProgressLessons} lesson in progress`
                        : 'Ready when you are'}
                  </span>
                  <Link to={`/levels/${level.code}`} className="btn btn--secondary">
                    Open level
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
