import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { vocabularyApi } from '../api/vocabulary.api.js';
import { getApiErrorMessage } from '../api/client.js';
import FlashcardStudy from '../components/vocabulary/FlashcardStudy.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import { formatNumber } from '../utils/vocabulary.js';

const REVIEW_GUIDE = [
  { rating: 'Again', interval: '10 minutes', detail: 'Forgot it — the streak resets and you see the card again soon.' },
  { rating: 'Hard', interval: '1+ days', detail: 'Remembered with effort — a shorter interval and a slightly lower ease factor.' },
  { rating: 'Good', interval: '1 → 3 → ease', detail: 'Standard ladder: 1 day, then 3 days, then the interval grows by the ease factor.' },
  { rating: 'Easy', interval: '3 → 7 → longer', detail: 'Effortless — a longer interval and a small ease bonus.' },
];

export default function ReviewPage() {
  const [summaryState, setSummaryState] = useState({ loading: true, error: null, summary: null });
  const [reloadIndex, setReloadIndex] = useState(0);
  const [showDeck, setShowDeck] = useState(null);
  const [deckNonce, setDeckNonce] = useState(0);

  useEffect(() => {
    let active = true;
    setSummaryState((current) => ({ ...current, loading: current.summary == null, error: null }));

    vocabularyApi
      .getSummary()
      .then((response) => {
        if (!active) return;
        const nextSummary = response.data.summary;
        setSummaryState({ loading: false, error: null, summary: nextSummary });
        setShowDeck((current) => (current === null ? nextSummary.dueCount > 0 : current));
      })
      .catch((error) => {
        if (!active) return;
        setSummaryState({ loading: false, error, summary: null });
      });

    return () => {
      active = false;
    };
  }, [reloadIndex]);

  useEffect(() => {
    let active = true;

    function refreshSummary() {
      vocabularyApi
        .getSummary()
        .then((response) => {
          if (!active) return;
          setSummaryState({ loading: false, error: null, summary: response.data.summary });
        })
        .catch(() => {});
    }

    window.addEventListener('deutschpath:vocab-updated', refreshSummary);
    return () => {
      active = false;
      window.removeEventListener('deutschpath:vocab-updated', refreshSummary);
    };
  }, []);

  function checkForMoreDue() {
    setShowDeck(null);
    setDeckNonce((value) => value + 1);
    setReloadIndex((value) => value + 1);
  }

  if (summaryState.loading && !summaryState.summary) {
    return <LoadingBlock message="Checking which cards are due…" />;
  }

  if (summaryState.error && !summaryState.summary) {
    return (
      <ErrorState
        title="We could not load your review queue"
        message={getApiErrorMessage(summaryState.error)}
        onRetry={() => setReloadIndex((value) => value + 1)}
      />
    );
  }

  const summary = summaryState.summary;
  const dueCount = summary?.dueCount ?? 0;

  const stats = [
    { label: 'Due now', value: summary?.dueCount ?? 0, icon: RotateCcw, tone: 'icon-tile--red' },
    { label: 'Learning', value: summary?.learningCount ?? 0, icon: Layers, tone: 'icon-tile--blue' },
    { label: 'Mastered', value: summary?.masteredCount ?? 0, icon: CheckCircle2, tone: '' },
    { label: 'Reviewed words', value: summary?.reviewedCount ?? 0, icon: Sparkles, tone: 'icon-tile--amber' },
  ];

  return (
    <div className="review-page">
      <header className="page-header">
        <div className="page-header__copy">
          <span className="eyebrow">
            <RotateCcw aria-hidden="true" />
            Spaced repetition
          </span>
          <h1 className="page-header__title">Review due cards</h1>
          <p className="page-header__subtitle">
            Clear the cards the scheduler has marked due. A short review today is worth more than a long cram
            tomorrow — rate each card honestly and let the algorithm plan the next step.
          </p>
        </div>
        <div className="page-header__actions">
          <Link to="/flashcards" className="btn btn--secondary">
            <Layers aria-hidden="true" />
            Study new cards
          </Link>
        </div>
      </header>

      <section className="vocab-stats vocab-stats--compact" aria-label="Review summary">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div className="vocab-stat card" key={item.label}>
              <span className={`icon-tile ${item.tone}`.trim()} aria-hidden="true">
                <Icon />
              </span>
              <div>
                <p className="vocab-stat__value">{formatNumber(item.value)}</p>
                <p className="vocab-stat__label">{item.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      {showDeck ? (
        <FlashcardStudy
          key={deckNonce}
          mode="due"
          limit={20}
          emptyTitle="Nothing due right now"
          emptyText="You have cleared every due card. Come back later or study new words in the meantime."
          emptyActions={
            <>
              <Link to="/flashcards" className="btn btn--primary">
                <Layers aria-hidden="true" />
                Study new words
              </Link>
              <button type="button" className="btn btn--secondary" onClick={checkForMoreDue}>
                Check again
              </button>
            </>
          }
          finishActions={
            <button type="button" className="btn btn--secondary" onClick={checkForMoreDue}>
              Check for more due cards
            </button>
          }
        />
      ) : (
        <div className="empty-state card">
          <span className="empty-state__icon" aria-hidden="true">
            <CheckCircle2 />
          </span>
          <h2 className="empty-state__title">Nothing due right now</h2>
          <p className="empty-state__text">
            {dueCount === 0
              ? 'You are all caught up. The scheduler will bring cards back when they are ready — or you can learn some new words now.'
              : 'Your review queue is ready. Check again to load your due cards.'}
          </p>
          <div className="empty-state__actions">
            <Link to="/flashcards" className="btn btn--primary">
              <Layers aria-hidden="true" />
              Study new words
            </Link>
            <Link to="/vocabulary" className="btn btn--secondary">
              <BookOpen aria-hidden="true" />
              Browse dictionary
            </Link>
            <button type="button" className="btn btn--ghost" onClick={checkForMoreDue}>
              Check again
            </button>
          </div>
        </div>
      )}

      <section className="review-guide card" aria-labelledby="review-guide-title">
        <div className="review-guide__head">
          <span className="icon-tile icon-tile--amber" aria-hidden="true">
            <Clock />
          </span>
          <div>
            <h2 id="review-guide-title">How the scheduler works</h2>
            <p>Four buttons, one simple idea: review each word just before it fades.</p>
          </div>
        </div>
        <ul className="review-guide__list" role="list">
          {REVIEW_GUIDE.map((item) => (
            <li key={item.rating}>
              <strong>{item.rating}</strong>
              <span className="badge badge--outline">{item.interval}</span>
              <p>{item.detail}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
