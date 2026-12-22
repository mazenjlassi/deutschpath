import { useCallback, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ListChecks,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { courseApi } from '../api/course.api.js';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { getApiErrorMessage } from '../api/client.js';
import { formatMinutes, formatPercent } from '../utils/format.js';

function lessonActionLabel(status) {
  if (status === 'COMPLETED') return 'Review';
  if (status === 'IN_PROGRESS') return 'Continue';
  return 'Start';
}

export default function LevelPage() {
  const { code } = useParams();
  const fetchLevel = useCallback(() => courseApi.getLevel(code).then((response) => response.data), [code]);
  const { data, loading, error, reload } = useApiResource(fetchLevel);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [code]);

  if (loading) return <LoadingBlock message="Loading level…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not load this level"
        message={getApiErrorMessage(error, 'This level may not exist yet.')}
        onRetry={reload}
      />
    );
  }

  const level = data?.level;
  if (!level) return null;

  return (
    <div className="level-page">
      <Link to="/learn" className="back-link">
        <ArrowLeft aria-hidden="true" />
        Back to learning path
      </Link>

      <section className="level-hero card" data-level={level.code}>
        <div className="level-hero__main">
          <div className="level-hero__top">
            <span className="level-pill level-pill--green">{level.code}</span>
            <span className="badge badge--outline">{level.totalLessons} lessons</span>
          </div>
          <h1>{level.title}</h1>
          <p className="level-hero__subtitle">{level.subtitle}</p>
          <p className="level-hero__description">{level.description}</p>

          <div className="level-hero__goal">
            <span className="icon-tile icon-tile--amber" aria-hidden="true">
              <Target />
            </span>
            <div>
              <p className="level-hero__goal-label">By the end of {level.code}, you can…</p>
              <p>{level.cefrDescriptor}</p>
            </div>
          </div>
        </div>

        <aside className="level-hero__side" aria-label="Level progress">
          <p className="level-hero__side-label">Your progress</p>
          <p className="level-hero__side-value">
            {level.completedLessons}
            <span> / {level.totalLessons} lessons</span>
          </p>
          <ProgressBar value={level.percentage} label="Completed" size="lg" />
          {level.nextLesson ? (
            <Link to={`/lessons/${level.nextLesson.slug}`} className="btn btn--primary btn--block level-hero__cta">
              <Play aria-hidden="true" />
              {level.nextLesson.status === 'IN_PROGRESS' ? 'Continue' : 'Start'} · {level.nextLesson.title}
            </Link>
          ) : (
            <div className="alert alert--success level-hero__done">
              <CheckCircle2 aria-hidden="true" />
              <div className="alert__body">You have completed every lesson in this level. Review any lesson below.</div>
            </div>
          )}
        </aside>
      </section>

      <div className="level-modules">
        {level.modules.map((module) => (
          <section className="level-module card" key={module.id} aria-labelledby={`module-${module.id}`}>
            <header className="level-module__head">
              <span className="level-module__num">{String(module.order).padStart(2, '0')}</span>
              <div>
                <span className="eyebrow">Module {module.order}</span>
                <h2 id={`module-${module.id}`}>{module.title}</h2>
                <p>{module.description}</p>
              </div>
            </header>

            {module.lessons.length === 0 ? (
              <p className="level-module__empty">Lessons for this module are being prepared.</p>
            ) : (
              <ol className="level-lessons">
                {module.lessons.map((lesson) => {
                  const isCompleted = lesson.status === 'COMPLETED';
                  const isInProgress = lesson.status === 'IN_PROGRESS';

                  return (
                    <li key={lesson.id}>
                      <Link
                        to={`/lessons/${lesson.slug}`}
                        className={`level-lesson ${isCompleted ? 'is-completed' : ''} ${
                          isInProgress ? 'is-progress' : ''
                        }`.trim()}
                      >
                        <span className="level-lesson__marker" aria-hidden="true">
                          {isCompleted ? <CheckCircle2 /> : isInProgress ? <Play /> : <Circle />}
                        </span>

                        <span className="level-lesson__body">
                          <span className="level-lesson__title-row">
                            <span className="level-lesson__index">Lesson {lesson.position}</span>
                            <span className="level-lesson__title">{lesson.title}</span>
                            {isCompleted && <span className="badge badge--green">Completed</span>}
                            {isInProgress && <span className="badge badge--amber">In progress</span>}
                          </span>
                          <span className="level-lesson__description">{lesson.description}</span>
                          <span className="level-lesson__meta">
                            <span>
                              <Clock aria-hidden="true" />
                              {formatMinutes(lesson.estimatedMinutes)}
                            </span>
                            {lesson.quiz && (
                              <span>
                                <ListChecks aria-hidden="true" />
                                {lesson.quiz.questionCount} quiz questions
                              </span>
                            )}
                            {isCompleted && lesson.bestScore != null && (
                              <span>
                                <BookOpen aria-hidden="true" />
                                Best score: {formatPercent(lesson.bestScore)}
                              </span>
                            )}
                          </span>
                        </span>

                        <span className="level-lesson__action">
                          {isCompleted && <RotateCcw aria-hidden="true" />}
                          {lessonActionLabel(lesson.status)}
                          <ArrowRight aria-hidden="true" />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
