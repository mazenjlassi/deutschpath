import { useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ListChecks,
  Map,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { quizApi } from '../api/quiz.api.js';
import { getApiErrorMessage } from '../api/client.js';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { QUESTION_TYPE_LABELS } from '../components/quiz/QuizQuestion.jsx';
import { formatDateTime } from '../utils/format.js';

function formatDuration(startedAt, completedAt) {
  if (!startedAt || !completedAt) return '—';
  const seconds = Math.max(0, Math.round((new Date(completedAt).getTime() - new Date(startedAt).getTime()) / 1000));
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return rest ? `${minutes} min ${rest} sec` : `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `${hours} h ${remainingMinutes} min` : `${hours} h`;
}

function formatResponse(response) {
  if (!response) return 'No answer';
  if (typeof response.text === 'string' && response.text.trim()) return response.text;
  if (Array.isArray(response.texts) && response.texts.length > 0) return response.texts.join(', ');
  if (Array.isArray(response.tokens) && response.tokens.length > 0) return response.tokens.join(' ');
  return 'No answer';
}

function formatCorrectAnswer(item) {
  const optionTexts = (item.correctOptions || []).map((option) => option.text).filter(Boolean);
  if (optionTexts.length > 0) return optionTexts.join(', ');
  const accepted = (item.acceptedAnswers || []).filter(Boolean);
  if (accepted.length > 0) return accepted.join(' / ');
  return '—';
}

function ReviewItem({ item, index }) {
  const typeLabel = QUESTION_TYPE_LABELS[item.question.type] || 'Question';
  return (
    <article className={`review-item card ${item.isCorrect ? 'review-item--correct' : 'review-item--wrong'}`}>
      <header className="review-item__head">
        <span className="review-item__number" aria-hidden="true">
          {index + 1}
        </span>
        <div className="review-item__titles">
          <span className="badge badge--outline">{typeLabel}</span>
          <h3>{item.question.prompt}</h3>
        </div>
        <span className={`badge ${item.isCorrect ? 'badge--green' : 'badge--red'}`}>
          {item.isCorrect ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}
          {item.isCorrect ? 'Correct' : 'Incorrect'}
        </span>
      </header>

      <dl className="review-item__answers">
        <div>
          <dt>Your answer</dt>
          <dd lang="de">{formatResponse(item.response)}</dd>
        </div>
        <div>
          <dt>Correct answer</dt>
          <dd lang="de">{formatCorrectAnswer(item)}</dd>
        </div>
      </dl>

      {item.explanation && (
        <p className="review-item__explanation">
          <strong>Why:</strong> {item.explanation}
        </p>
      )}
    </article>
  );
}

export default function ResultPage() {
  const { attemptId } = useParams();
  const fetchAttempt = useCallback(
    () => quizApi.getAttempt(attemptId).then((response) => response.data),
    [attemptId],
  );
  const { data, loading, error, reload } = useApiResource(fetchAttempt);

  if (loading) return <LoadingBlock message="Loading your quiz results…" />;
  if (error) {
    return (
      <ErrorState
        title="We could not load these quiz results"
        message={getApiErrorMessage(error, 'The attempt may not exist or may belong to another account.')}
        onRetry={reload}
      />
    );
  }

  const attempt = data?.attempt;
  if (!attempt) return null;

  const lesson = attempt.quiz?.lesson || null;
  const lessonLink = lesson ? `/lessons/${lesson.slug}` : '/learn';
  const retakeLink = lesson ? `/lessons/${lesson.slug}/quiz` : '/learn';

  if (attempt.status !== 'COMPLETED') {
    const abandoned = attempt.status === 'ABANDONED';
    return (
      <div className="result-page">
        <div className="empty-state card">
          <span className="empty-state__icon" aria-hidden="true">
            <Clock />
          </span>
          <h1 className="empty-state__title">
            {abandoned ? 'This quiz attempt was replaced' : 'This quiz attempt is not finished yet'}
          </h1>
          <p className="empty-state__text">
            {abandoned
              ? 'A newer attempt was started for this quiz, so this one was closed. Start the quiz again whenever you are ready.'
              : 'Answer every question and submit the quiz to see your score and review the explanations.'}
          </p>
          <div className="empty-state__actions">
            <Link to={retakeLink} className="btn btn--primary">
              <RotateCcw aria-hidden="true" />
              {abandoned ? 'Start a new attempt' : 'Restart the quiz'}
            </Link>
            <Link to={lessonLink} className="btn btn--secondary">
              <ArrowLeft aria-hidden="true" />
              Back to lesson
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const review = attempt.review || [];
  const wrongCount = review.filter((item) => !item.isCorrect).length;

  return (
    <div className="result-page">
      <nav className="lesson-breadcrumb" aria-label="Breadcrumb">
        <Link to="/learn">Learning path</Link>
        <span aria-hidden="true">/</span>
        {lesson && (
          <>
            <Link to={`/lessons/${lesson.slug}`}>{lesson.title}</Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span aria-current="page">Quiz results</span>
      </nav>

      <header className={`result-hero card ${attempt.passed ? 'result-hero--pass' : 'result-hero--fail'}`}>
        <div className="result-hero__score" aria-label={`Score ${attempt.percentage}%`}>
          <span className="result-hero__percent">{attempt.percentage}%</span>
          <span className="result-hero__score-label">Score</span>
        </div>

        <div className="result-hero__copy">
          <span className="eyebrow">
            {attempt.passed ? <Award aria-hidden="true" /> : <Target aria-hidden="true" />}
            Quiz results
          </span>
          <h1>{attempt.passed ? 'Passed — gut gemacht!' : 'Almost there — keep practising'}</h1>
          <p className="result-hero__quiz">
            {attempt.quiz.title}
            {lesson ? ` · ${lesson.title}` : ''}
          </p>

          <div className="result-hero__badges">
            <span className={`badge ${attempt.passed ? 'badge--green' : 'badge--amber'}`}>
              {attempt.passed ? 'Passed' : 'Not passed yet'}
            </span>
            <span className="badge badge--outline">Pass mark {attempt.passingScore}%</span>
            <span className="badge badge--outline">
              <CheckCircle2 aria-hidden="true" />
              {attempt.correctAnswers} of {attempt.totalQuestions} correct
            </span>
            <span className="badge badge--outline">
              {attempt.score} / {attempt.totalPoints} points
            </span>
            <span className="badge badge--outline">
              <Clock aria-hidden="true" />
              {formatDuration(attempt.startedAt, attempt.completedAt)}
            </span>
          </div>

          <p className="result-hero__note">
            {attempt.passed
              ? 'This lesson is marked complete and your best score is saved. Review the explanations below or retake the quiz any time to aim even higher.'
              : `You need ${attempt.passingScore}% to complete this lesson. Read the explanations below, revisit the lesson and try again — your best score is always kept.`}
          </p>

          {attempt.completedAt && (
            <p className="result-hero__date">Completed {formatDateTime(attempt.completedAt)}</p>
          )}

          <div className="result-hero__actions">
            <Link to={retakeLink} className="btn btn--primary">
              <RotateCcw aria-hidden="true" />
              Retake quiz
            </Link>
            <Link to={lessonLink} className="btn btn--secondary">
              <ArrowLeft aria-hidden="true" />
              Back to lesson
            </Link>
            <Link to="/learn" className="btn btn--ghost">
              <Map aria-hidden="true" />
              Learning path
            </Link>
          </div>
        </div>
      </header>

      <section className="result-review" aria-labelledby="result-review-title">
        <div className="result-review__head">
          <div>
            <h2 id="result-review-title">Question review</h2>
            <p>
              {review.length} questions
              {wrongCount > 0 ? ` · ${wrongCount} to revisit` : ' · every answer was correct'}
            </p>
          </div>
          {lesson && (
            <Link to={retakeLink} className="btn btn--secondary btn--sm">
              <ListChecks aria-hidden="true" />
              Try again
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </div>

        <div className="review-list">
          {review.map((item, index) => (
            <ReviewItem key={item.question.id} item={item} index={index} />
          ))}
        </div>
      </section>
    </div>
  );
}
