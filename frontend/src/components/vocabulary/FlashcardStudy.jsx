import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { vocabularyApi } from '../../api/vocabulary.api.js';
import { getApiErrorMessage } from '../../api/client.js';
import ErrorState from '../ui/ErrorState.jsx';
import LoadingBlock from '../ui/LoadingBlock.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';
import { LEVEL_TONES, formatCategoryLabel, formatWord } from '../../utils/vocabulary.js';
import { titleCase } from '../../utils/format.js';

const RATINGS = [
  { value: 'AGAIN', label: 'Again', hint: 'Forgot it', tone: 'again' },
  { value: 'HARD', label: 'Hard', hint: 'Tough', tone: 'hard' },
  { value: 'GOOD', label: 'Good', hint: 'Got it', tone: 'good' },
  { value: 'EASY', label: 'Easy', hint: 'Too easy', tone: 'easy' },
];

const EMPTY_SESSION = { reviewed: 0, again: 0, hard: 0, good: 0, easy: 0 };

function FlashcardTags({ card }) {
  return (
    <span className="flashcard__tags">
      <span className={`level-pill level-pill--${LEVEL_TONES[card.levelCode] || 'green'}`}>{card.levelCode}</span>
      <span className="badge badge--outline">{formatCategoryLabel(card.category)}</span>
      <span className="badge badge--outline">{titleCase(card.wordType)}</span>
      {card.isDue && <span className="badge badge--red">Due now</span>}
      {card.isNew && <span className="badge badge--green">New</span>}
    </span>
  );
}

function WordDisplay({ card, size = 'lg' }) {
  return (
    <span className={`flashcard__word flashcard__word--${size}`}>
      {card.article && (
        <span className={`vocab-article vocab-article--${card.article}`}>{card.article}</span>
      )}
      <span lang="de">{card.german}</span>
    </span>
  );
}

export default function FlashcardStudy({
  mode = 'smart',
  level = '',
  category = '',
  limit = 20,
  emptyTitle = 'No cards in this deck',
  emptyText = 'Try another level, category or queue.',
  emptyActions = null,
  finishActions = null,
}) {
  const [deckState, setDeckState] = useState({ loading: true, error: null, cards: [], meta: null });
  const [reloadIndex, setReloadIndex] = useState(0);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [session, setSession] = useState(EMPTY_SESSION);
  const [finished, setFinished] = useState(false);
  const [ratingInFlight, setRatingInFlight] = useState(null);
  const [rateError, setRateError] = useState('');
  const [latestSummary, setLatestSummary] = useState(null);

  useEffect(() => {
    let active = true;
    setDeckState({ loading: true, error: null, cards: [], meta: null });
    setRateError('');
    setRatingInFlight(null);

    vocabularyApi
      .getFlashcards({
        mode,
        level: level || undefined,
        category: category || undefined,
        limit,
      })
      .then((response) => {
        if (!active) return;
        setDeckState({
          loading: false,
          error: null,
          cards: response.data.cards || [],
          meta: response.data.meta || null,
        });
        setIndex(0);
        setRevealed(false);
        setFinished(false);
        setSession(EMPTY_SESSION);
      })
      .catch((error) => {
        if (!active) return;
        setDeckState({ loading: false, error, cards: [], meta: null });
      });

    return () => {
      active = false;
    };
  }, [mode, level, category, limit, reloadIndex]);

  if (deckState.loading) return <LoadingBlock message="Loading flashcards…" />;

  if (deckState.error) {
    return (
      <ErrorState
        title="We could not load your flashcards"
        message={getApiErrorMessage(deckState.error, 'Please try again in a moment.')}
        onRetry={() => setReloadIndex((value) => value + 1)}
      />
    );
  }

  const { cards, meta } = deckState;

  if (cards.length === 0) {
    return (
      <div className="empty-state card">
        <span className="empty-state__icon" aria-hidden="true">
          <Layers />
        </span>
        <h2 className="empty-state__title">{emptyTitle}</h2>
        <p className="empty-state__text">{emptyText}</p>
        {emptyActions && <div className="empty-state__actions">{emptyActions}</div>}
      </div>
    );
  }

  if (finished) {
    return (
      <section className="flashcard-finish card" aria-labelledby="flashcard-finish-title">
        <span className="icon-tile" aria-hidden="true">
          <CheckCircle2 />
        </span>
        <span className="eyebrow">Session complete</span>
        <h2 id="flashcard-finish-title">
          You reviewed {session.reviewed} {session.reviewed === 1 ? 'card' : 'cards'}
        </h2>
        <p className="flashcard-finish__text">
          Every rating is saved. The scheduler now knows exactly when to show each word again.
        </p>
        <ul className="flashcard-finish__stats" role="list">
          <li>
            <span>Again</span>
            <strong>{session.again}</strong>
          </li>
          <li>
            <span>Hard</span>
            <strong>{session.hard}</strong>
          </li>
          <li>
            <span>Good</span>
            <strong>{session.good}</strong>
          </li>
          <li>
            <span>Easy</span>
            <strong>{session.easy}</strong>
          </li>
        </ul>
        {latestSummary && (
          <p className="flashcard-finish__summary">
            Due now: <strong>{latestSummary.dueCount}</strong> · Learning:{' '}
            <strong>{latestSummary.learningCount}</strong> · Mastered:{' '}
            <strong>{latestSummary.masteredCount}</strong>
          </p>
        )}
        <div className="flashcard-finish__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setReloadIndex((value) => value + 1)}
          >
            <RotateCcw aria-hidden="true" />
            Start another session
          </button>
          {finishActions}
        </div>
      </section>
    );
  }

  const card = cards[index];
  const wordLabel = formatWord(card);

  async function handleRate(value) {
    if (ratingInFlight) return;
    setRatingInFlight(value);
    setRateError('');
    try {
      const response = await vocabularyApi.review(card.id, value);
      window.dispatchEvent(new CustomEvent('deutschpath:vocab-updated'));
      setSession((current) => ({
        reviewed: current.reviewed + 1,
        again: current.again + (value === 'AGAIN' ? 1 : 0),
        hard: current.hard + (value === 'HARD' ? 1 : 0),
        good: current.good + (value === 'GOOD' ? 1 : 0),
        easy: current.easy + (value === 'EASY' ? 1 : 0),
      }));
      if (response?.data?.summary) setLatestSummary(response.data.summary);
      if (index + 1 < cards.length) {
        setIndex(index + 1);
        setRevealed(false);
      } else {
        setFinished(true);
      }
    } catch (error) {
      setRateError(getApiErrorMessage(error, 'We could not save that review. Please try again.'));
    } finally {
      setRatingInFlight(null);
    }
  }

  return (
    <section className="flashcard-study" aria-label="Flashcard study session">
      <div className="flashcard-study__bar">
        <ProgressBar
          value={Math.round(((index + 1) / cards.length) * 100)}
          label="Session progress"
          hint={`Card ${index + 1} of ${cards.length}`}
        />
        {meta && (
          <p className="flashcard-study__meta">
            {meta.dueCount} due · {meta.newCount} new in this deck
          </p>
        )}
      </div>

      {!revealed ? (
        <button
          type="button"
          className="flashcard flashcard--front"
          onClick={() => setRevealed(true)}
          aria-label={`Reveal answer for ${wordLabel}`}
        >
          <FlashcardTags card={card} />
          <WordDisplay card={card} />
          {card.pronunciation && <span className="flashcard__pronunciation">{card.pronunciation}</span>}
          {card.article && card.plural && (
            <span className="flashcard__plural">
              Plural: <span lang="de">{card.plural}</span>
            </span>
          )}
          <span className="flashcard__cta">
            <Eye aria-hidden="true" />
            Show answer
          </span>
          <span className="flashcard__hint">Tap the card to reveal the meaning and an example.</span>
        </button>
      ) : (
        <article className="flashcard flashcard--back" aria-label={`Flashcard for ${wordLabel}`}>
          <header className="flashcard__back-head">
            <FlashcardTags card={card} />
            <WordDisplay card={card} size="md" />
            {card.pronunciation && <p className="flashcard__pronunciation">{card.pronunciation}</p>}
          </header>

          <div className="flashcard__answer">
            <p className="flashcard__english">{card.english}</p>
            {card.exampleDe && (
              <div className="flashcard__example">
                <p lang="de">{card.exampleDe}</p>
                {card.exampleEn && <p>{card.exampleEn}</p>}
              </div>
            )}
          </div>

          <div className="flashcard__rating" role="group" aria-label="How well did you know this word?">
            {RATINGS.map((rating) => (
              <button
                key={rating.value}
                type="button"
                className={`rating-btn rating-btn--${rating.tone}`}
                onClick={() => handleRate(rating.value)}
                disabled={Boolean(ratingInFlight)}
              >
                <span className="rating-btn__label">
                  {ratingInFlight === rating.value ? 'Saving…' : rating.label}
                </span>
                <span className="rating-btn__hint">{rating.hint}</span>
              </button>
            ))}
          </div>

          {rateError && (
            <div className="alert alert--error" role="alert">
              <AlertCircle aria-hidden="true" />
              <div className="alert__body">{rateError}</div>
            </div>
          )}
        </article>
      )}
    </section>
  );
}
