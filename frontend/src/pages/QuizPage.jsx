import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  ListChecks,
  XCircle,
} from 'lucide-react';
import { courseApi } from '../api/course.api.js';
import { quizApi } from '../api/quiz.api.js';
import { getApiErrorMessage } from '../api/client.js';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import ProgressBar from '../components/ui/ProgressBar.jsx';
import QuizQuestion, {
  QUESTION_TYPE_HINTS,
  QUESTION_TYPE_LABELS,
  initialDraftFor,
} from '../components/quiz/QuizQuestion.jsx';

const INACTIVE_CODES = new Set(['ATTEMPT_NOT_ACTIVE', 'ATTEMPT_COMPLETED']);

const DRAFT_MESSAGES = {
  SINGLE_CHOICE: 'Choose one option before checking your answer.',
  MULTIPLE_CHOICE: 'Select at least one option before checking your answer.',
  FILL_BLANK: 'Type the missing word before checking your answer.',
  TRANSLATION_EN_DE: 'Write your German translation before checking it.',
  SENTENCE_CONSTRUCTION: 'Tap at least one word to build your sentence.',
};

function loadQuiz(slug) {
  return courseApi.getLesson(slug).then((lessonResponse) => {
    const lesson = lessonResponse.data.lesson;
    if (!lesson?.quiz) {
      const error = new Error('This lesson does not have a final quiz yet.');
      error.isQuizUnavailable = true;
      throw error;
    }
    return quizApi.startAttempt(lesson.quiz.id).then((attemptResponse) => ({
      lesson,
      attempt: attemptResponse.data.attempt,
    }));
  });
}

function isDraftReady(question, draft) {
  switch (question.type) {
    case 'SINGLE_CHOICE':
      return Number.isInteger(draft);
    case 'MULTIPLE_CHOICE':
      return Array.isArray(draft) && draft.length > 0;
    case 'FILL_BLANK':
    case 'TRANSLATION_EN_DE':
      return typeof draft === 'string' && draft.trim().length > 0;
    case 'SENTENCE_CONSTRUCTION':
      return Array.isArray(draft) && draft.length > 0;
    default:
      return false;
  }
}

function buildResponse(question, draft) {
  switch (question.type) {
    case 'SINGLE_CHOICE':
      return { optionId: draft };
    case 'MULTIPLE_CHOICE':
      return { optionIds: draft };
    case 'FILL_BLANK':
    case 'TRANSLATION_EN_DE':
      return { text: draft.trim() };
    case 'SENTENCE_CONSTRUCTION':
      return { tokens: draft.map((bankIndex) => question.wordBank[bankIndex]) };
    default:
      return {};
  }
}

function correctAnswerText(feedback) {
  if (feedback.correctOptions?.length) {
    return feedback.correctOptions.map((option) => option.text).join(', ');
  }
  if (feedback.acceptedAnswers?.length) {
    return feedback.acceptedAnswers.join(' / ');
  }
  return null;
}

function QuizFeedback({ feedback }) {
  const reveal = correctAnswerText(feedback);
  return (
    <div
      className={`quiz-feedback ${feedback.isCorrect ? 'quiz-feedback--correct' : 'quiz-feedback--wrong'}`}
      role="status"
      aria-live="polite"
    >
      <div className="quiz-feedback__head">
        <span className="quiz-feedback__icon" aria-hidden="true">
          {feedback.isCorrect ? <CheckCircle2 /> : <XCircle />}
        </span>
        <div>
          <p className="quiz-feedback__verdict">{feedback.isCorrect ? 'Correct!' : 'Not quite'}</p>
          <p className="quiz-feedback__points">
            {feedback.isCorrect
              ? `+${feedback.pointsEarned} ${feedback.pointsEarned === 1 ? 'point' : 'points'}`
              : 'No points this time — read the explanation and keep going.'}
          </p>
        </div>
      </div>
      {reveal && (
        <p className="quiz-feedback__answer">
          <strong>Correct answer:</strong> <span lang="de">{reveal}</span>
        </p>
      )}
      <div className="quiz-feedback__explanation">
        <p className="quiz-feedback__label">Why</p>
        <p>{feedback.explanation}</p>
      </div>
    </div>
  );
}

export default function QuizPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [reloadIndex, setReloadIndex] = useState(0);
  const cacheRef = useRef({ key: null, promise: null });
  const [loadState, setLoadState] = useState({ loading: true, error: null, lesson: null, attempt: null });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [draft, setDraft] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [fatalError, setFatalError] = useState('');

  useEffect(() => {
    let active = true;
    const key = `${slug}:${reloadIndex}`;
    if (cacheRef.current.key !== key) {
      cacheRef.current = { key, promise: loadQuiz(slug) };
    }
    setLoadState({ loading: true, error: null, lesson: null, attempt: null });
    cacheRef.current.promise
      .then(({ lesson, attempt }) => {
        if (active) setLoadState({ loading: false, error: null, lesson, attempt });
      })
      .catch((error) => {
        if (active) setLoadState({ loading: false, error, lesson: null, attempt: null });
      });
    return () => {
      active = false;
    };
  }, [slug, reloadIndex]);

  const attempt = loadState.attempt;
  const attemptId = attempt?.id ?? null;

  useEffect(() => {
    if (!attemptId || !attempt) return;
    setCurrentIndex(0);
    setAnswers({});
    setDraft(initialDraftFor(attempt.questions[0]));
    setChecking(false);
    setSubmitting(false);
    setActionError('');
    setFatalError('');
  }, [attemptId]);

  if (loadState.loading) return <LoadingBlock message="Preparing your quiz…" />;
  if (loadState.error) {
    return (
      <ErrorState
        title="We could not start this quiz"
        message={
          loadState.error.isQuizUnavailable
            ? loadState.error.message
            : getApiErrorMessage(loadState.error, 'Please try again in a moment.')
        }
        onRetry={() => setReloadIndex((index) => index + 1)}
      />
    );
  }

  const lesson = loadState.lesson;
  const questions = attempt?.questions || [];
  const total = questions.length;
  const question = questions[currentIndex];
  if (!attempt || !lesson || !question) return null;

  const feedback = answers[question.id] || null;
  const answeredCount = Object.keys(answers).length;
  const isLast = currentIndex === total - 1;
  const progressValue = total > 0 ? Math.round((answeredCount / total) * 100) : 0;

  function handleDraftChange(next) {
    setDraft(next);
    if (actionError) setActionError('');
  }

  async function handleCheck() {
    if (!question || feedback || checking || fatalError) return;
    if (!isDraftReady(question, draft)) {
      setActionError(DRAFT_MESSAGES[question.type] || 'Answer the question before checking it.');
      return;
    }

    setChecking(true);
    setActionError('');
    try {
      const response = await quizApi.answerQuestion(attempt.id, {
        questionId: question.id,
        response: buildResponse(question, draft),
      });
      setAnswers((current) => ({ ...current, [question.id]: response.data.answer }));
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const message = getApiErrorMessage(error, 'We could not check your answer. Please try again.');
      if (INACTIVE_CODES.has(code)) setFatalError(message);
      else setActionError(message);
    } finally {
      setChecking(false);
    }
  }

  async function handleContinue() {
    if (!feedback || submitting || fatalError) return;

    if (!isLast) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      setDraft(initialDraftFor(questions[nextIndex]));
      setActionError('');
      return;
    }

    setSubmitting(true);
    setActionError('');
    try {
      const response = await quizApi.submitAttempt(attempt.id);
      navigate(`/quiz/results/${response.data.attempt.id}`);
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const message = getApiErrorMessage(error, 'We could not submit your quiz. Please try again.');
      if (INACTIVE_CODES.has(code)) setFatalError(message);
      else setActionError(message);
      setSubmitting(false);
    }
  }

  return (
    <div className="quiz-page">
      <nav className="lesson-breadcrumb" aria-label="Breadcrumb">
        <Link to="/learn">Learning path</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/levels/${lesson.level.code}`}>
          {lesson.level.code} · {lesson.level.title}
        </Link>
        <span aria-hidden="true">/</span>
        <Link to={`/lessons/${lesson.slug}`}>{lesson.title}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Final quiz</span>
      </nav>

      <header className="quiz-header card">
        <div className="quiz-header__copy">
          <span className="eyebrow">
            <ListChecks aria-hidden="true" />
            Final quiz · {lesson.level.code}
          </span>
          <h1>{attempt.quiz.title}</h1>
          <p>{lesson.title}</p>
        </div>
        <div className="quiz-header__meta">
          <span className="badge badge--outline">
            <ListChecks aria-hidden="true" />
            {total} questions
          </span>
          <span className="badge badge--amber">Pass mark {attempt.quiz.passingScore}%</span>
          <span className="badge badge--outline">
            <Clock aria-hidden="true" />
            No time limit
          </span>
          <Link to={`/lessons/${lesson.slug}`} className="btn btn--ghost btn--sm">
            Exit quiz
          </Link>
        </div>
      </header>

      <section className="quiz-progress card card--padded" aria-label="Quiz progress">
        <ProgressBar
          value={progressValue}
          label="Quiz progress"
          hint={`${answeredCount} of ${total} answered`}
        />
        <ol className="quiz-steps" aria-label="Questions">
          {questions.map((item, index) => {
            const done = Boolean(answers[item.id]);
            const current = index === currentIndex;
            return (
              <li
                key={item.id}
                className={`quiz-step${done ? ' quiz-step--done' : ''}${current ? ' quiz-step--current' : ''}`}
                aria-current={current ? 'step' : undefined}
                aria-label={`Question ${index + 1}${done ? ', answered' : current ? ', current' : ''}`}
              >
                {done ? <CheckCircle2 aria-hidden="true" /> : <span>{index + 1}</span>}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="quiz-card card" aria-labelledby="quiz-question-title">
        <header className="quiz-card__head">
          <div className="quiz-card__meta">
            <span className="badge badge--green">{QUESTION_TYPE_LABELS[question.type] || 'Question'}</span>
            <span className="quiz-card__points">
              {question.points} {question.points === 1 ? 'point' : 'points'}
            </span>
          </div>
          <p className="quiz-card__counter">
            Question {currentIndex + 1} of {total}
          </p>
        </header>

        <h2 id="quiz-question-title" className="quiz-card__prompt">
          {question.prompt}
        </h2>
        {question.context && <p className="quiz-card__context">{question.context}</p>}
        <p className="quiz-card__hint">{QUESTION_TYPE_HINTS[question.type]}</p>

        <QuizQuestion
          key={question.id}
          question={question}
          draft={draft}
          onChange={handleDraftChange}
          disabled={checking || submitting || Boolean(feedback) || Boolean(fatalError)}
          feedback={feedback}
          onSubmit={handleCheck}
        />

        {actionError && (
          <div className="alert alert--error quiz-card__alert" role="alert">
            <AlertCircle aria-hidden="true" />
            <div className="alert__body">{actionError}</div>
          </div>
        )}

        {fatalError && (
          <div className="alert alert--error quiz-card__alert" role="alert">
            <AlertCircle aria-hidden="true" />
            <div className="alert__body">
              <p>{fatalError}</p>
              <p className="quiz-card__fatal-actions">
                <Link to={`/lessons/${lesson.slug}`} className="btn btn--secondary btn--sm">
                  Back to lesson
                </Link>
                <Link to="/learn" className="btn btn--ghost btn--sm">
                  Learning path
                </Link>
              </p>
            </div>
          </div>
        )}

        {feedback && <QuizFeedback feedback={feedback} />}

        <footer className="quiz-card__actions">
          {!feedback ? (
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={handleCheck}
              disabled={checking || Boolean(fatalError)}
            >
              {checking ? (
                <>
                  <span className="spinner spinner--light" aria-hidden="true" />
                  Checking…
                </>
              ) : (
                <>
                  <CheckCircle2 aria-hidden="true" />
                  Check answer
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={handleContinue}
              disabled={submitting || Boolean(fatalError)}
            >
              {submitting ? (
                <>
                  <span className="spinner spinner--light" aria-hidden="true" />
                  Submitting…
                </>
              ) : isLast ? (
                <>
                  <Flag aria-hidden="true" />
                  See my results
                </>
              ) : (
                <>
                  Next question
                  <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
          )}
          <span className="quiz-card__helper">
            {!feedback
              ? 'You will see the explanation right after checking your answer.'
              : isLast
                ? 'Your score and lesson progress are saved when you submit.'
                : 'Take your time — there is no countdown.'}
          </span>
        </footer>
      </section>
    </div>
  );
}
