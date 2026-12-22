import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  ListChecks,
  Play,
} from 'lucide-react';
import { courseApi } from '../api/course.api.js';
import { getApiErrorMessage } from '../api/client.js';
import LessonSection from '../components/lesson/LessonSection.jsx';
import VocabularySection from '../components/lesson/VocabularySection.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { formatMinutes, formatPercent } from '../utils/format.js';

const SECTION_LABELS = {
  OBJECTIVES: 'Your goal',
  GRAMMAR: 'Grammar',
  EXAMPLES: 'Examples',
  COMMON_MISTAKES: 'Watch out',
  PRACTICE: 'Practice',
};

export default function LessonPage() {
  const { slug } = useParams();
  const fetchLesson = useCallback(() => courseApi.getLesson(slug).then((response) => response.data), [slug]);
  const { data, loading, error, reload, setData } = useApiResource(fetchLesson);

  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');
  const [justCompleted, setJustCompleted] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setCompleteError('');
    setJustCompleted(false);
  }, [slug]);

  async function handleComplete() {
    setCompleting(true);
    setCompleteError('');
    try {
      const response = await courseApi.completeLesson(slug);
      setData((current) =>
        current?.lesson
          ? { ...current, lesson: { ...current.lesson, progress: response.data.progress } }
          : current,
      );
      setJustCompleted(true);
    } catch (requestError) {
      setCompleteError(getApiErrorMessage(requestError, 'We could not save your progress. Please try again.'));
    } finally {
      setCompleting(false);
    }
  }

  if (loading) return <LoadingBlock message="Opening lesson…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not open this lesson"
        message={getApiErrorMessage(error, 'This lesson may not exist yet.')}
        onRetry={reload}
      />
    );
  }

  const lesson = data?.lesson;
  if (!lesson) return null;

  const isCompleted = lesson.progress?.status === 'COMPLETED';
  const sections = lesson.sections || [];
  const hasVocabulary = (lesson.vocabulary || []).length > 0;
  const quizReady = Boolean(lesson.quiz);

  return (
    <div className="lesson-page">
      <nav className="lesson-breadcrumb" aria-label="Breadcrumb">
        <Link to="/learn">Learning path</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/levels/${lesson.level.code}`}>
          {lesson.level.code} · {lesson.level.title}
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Lesson {lesson.position}</span>
      </nav>

      <header className="lesson-hero card">
        <div className="lesson-hero__copy">
          <span className="eyebrow">
            {lesson.level.code} · {lesson.module.title}
          </span>
          <h1>{lesson.title}</h1>
          <p>{lesson.description}</p>
          <div className="lesson-hero__meta">
            <span>
              <Clock aria-hidden="true" />
              {formatMinutes(lesson.estimatedMinutes)}
            </span>
            <span>
              <BookOpen aria-hidden="true" />
              {lesson.vocabulary.length} words
            </span>
            {lesson.quiz && (
              <span>
                <ListChecks aria-hidden="true" />
                {lesson.quiz.questionCount} quiz questions
              </span>
            )}
          </div>
        </div>

        <div className="lesson-hero__status">
          {isCompleted ? (
            <span className="badge badge--green lesson-hero__badge">
              <CheckCircle2 aria-hidden="true" />
              Completed
            </span>
          ) : lesson.progress?.status === 'IN_PROGRESS' ? (
            <span className="badge badge--amber lesson-hero__badge">In progress</span>
          ) : (
            <span className="badge badge--outline lesson-hero__badge">Not started</span>
          )}
          {lesson.progress?.bestScore != null && (
            <p className="lesson-hero__score">
              Best quiz score: <strong>{formatPercent(lesson.progress.bestScore)}</strong>
            </p>
          )}
        </div>
      </header>

      <div className="lesson-layout">
        <main className="lesson-main">
          {sections.map((section) => (
            <LessonSection key={section.id} section={section} />
          ))}

          <VocabularySection vocabulary={lesson.vocabulary} />

          <section className="lesson-finish card card--padded" aria-labelledby="lesson-finish-title">
            <div className="lesson-finish__copy">
              <span className="eyebrow">Finish line</span>
              <h2 id="lesson-finish-title">
                {isCompleted ? 'Lesson complete — gut gemacht!' : 'Ready to test what you learned?'}
              </h2>
              <p>
                {isCompleted
                  ? 'You can revisit this lesson at any time or retake the quiz to improve your best score.'
                  : 'The final quiz has 10–20 questions. Score at least ' +
                    `${lesson.quiz?.passingScore ?? 70}% and this lesson is marked complete automatically.`}
              </p>
            </div>

            {justCompleted && (
              <div className="alert alert--success" role="status">
                <CheckCircle2 aria-hidden="true" />
                <div className="alert__body">Progress saved. This lesson is now marked as complete.</div>
              </div>
            )}

            {completeError && (
              <div className="alert alert--error" role="alert">
                <AlertCircle aria-hidden="true" />
                <div className="alert__body">{completeError}</div>
              </div>
            )}

            <div className="lesson-finish__actions">
              {quizReady ? (
                <Link to={`/lessons/${lesson.slug}/quiz`} className="btn btn--primary btn--lg">
                  <ListChecks aria-hidden="true" />
                  {isCompleted ? 'Retake the final quiz' : 'Take the final quiz'}
                </Link>
              ) : (
                <button type="button" className="btn btn--primary btn--lg" disabled>
                  <ListChecks aria-hidden="true" />
                  Quiz coming soon
                </button>
              )}

              {!isCompleted && (
                <button type="button" className="btn btn--secondary btn--lg" onClick={handleComplete} disabled={completing}>
                  {completing ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 aria-hidden="true" />
                      Mark as read without quiz
                    </>
                  )}
                </button>
              )}
            </div>
          </section>

          <nav className="lesson-pager" aria-label="Lesson navigation">
            {lesson.navigation?.previous ? (
              <Link to={`/lessons/${lesson.navigation.previous.slug}`} className="lesson-pager__link card">
                <ChevronLeft aria-hidden="true" />
                <span>
                  <span className="lesson-pager__label">Previous lesson</span>
                  <span className="lesson-pager__title">{lesson.navigation.previous.title}</span>
                </span>
              </Link>
            ) : (
              <span className="lesson-pager__spacer" />
            )}

            {lesson.navigation?.next ? (
              <Link
                to={`/lessons/${lesson.navigation.next.slug}`}
                className="lesson-pager__link lesson-pager__link--next card"
              >
                <span>
                  <span className="lesson-pager__label">Next lesson</span>
                  <span className="lesson-pager__title">{lesson.navigation.next.title}</span>
                </span>
                <ChevronRight aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/learn" className="lesson-pager__link lesson-pager__link--next card">
                <span>
                  <span className="lesson-pager__label">End of the path</span>
                  <span className="lesson-pager__title">Back to learning path</span>
                </span>
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </nav>
        </main>

        <aside className="lesson-aside">
          <div className="lesson-toc card card--padded">
            <p className="lesson-toc__label">On this page</p>
            <nav aria-label="Lesson contents">
              <ul className="lesson-toc__list">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#section-${section.id}`}>
                      <span>{SECTION_LABELS[section.type] || 'Section'}</span>
                      {section.title}
                    </a>
                  </li>
                ))}
                {hasVocabulary && (
                  <li>
                    <a href="#lesson-vocabulary">
                      <span>Vocabulary</span>
                      Words from this lesson
                    </a>
                  </li>
                )}
              </ul>
            </nav>
          </div>

          <div className="lesson-aside__card card card--padded">
            <span className="icon-tile icon-tile--amber" aria-hidden="true">
              <Layers />
            </span>
            <p className="lesson-aside__title">Lesson checklist</p>
            <ul className="lesson-checklist" role="list">
              <li>
                <CheckCircle2 aria-hidden="true" />
                Read the explanation
              </li>
              <li>
                <CheckCircle2 aria-hidden="true" />
                Study the examples
              </li>
              <li>
                <CheckCircle2 aria-hidden="true" />
                Review the vocabulary
              </li>
              <li className={isCompleted ? 'is-done' : ''}>
                {isCompleted ? <CheckCircle2 aria-hidden="true" /> : <Play aria-hidden="true" />}
                Pass the final quiz
              </li>
            </ul>
            {quizReady && (
              <Link to={`/lessons/${lesson.slug}/quiz`} className="btn btn--primary btn--block">
                {isCompleted ? 'Retake quiz' : 'Start final quiz'}
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>

          <Link to={`/levels/${lesson.level.code}`} className="btn btn--ghost btn--block">
            <ArrowLeft aria-hidden="true" />
            Back to {lesson.level.code} overview
          </Link>
        </aside>
      </div>
    </div>
  );
}
