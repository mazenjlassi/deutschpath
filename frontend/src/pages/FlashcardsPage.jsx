import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { vocabularyApi } from '../api/vocabulary.api.js';
import FlashcardStudy from '../components/vocabulary/FlashcardStudy.jsx';
import { formatCategoryLabel, formatNumber } from '../utils/vocabulary.js';

const MODES = [
  { value: 'smart', label: 'Smart mix', hint: 'Due first, then new words, then upcoming reviews.' },
  { value: 'new', label: 'New words', hint: 'Words you have not reviewed yet.' },
  { value: 'due', label: 'Due now', hint: 'Cards whose review time has arrived.' },
];

const LIMITS = [10, 20, 30, 50];

const DEFAULT_DECK = { mode: 'smart', level: '', category: '', limit: 20 };

function SummaryStrip({ summary }) {
  if (!summary) return null;
  const items = [
    { label: 'Due now', value: summary.dueCount, icon: RotateCcw, tone: 'icon-tile--red' },
    { label: 'New', value: summary.newCount, icon: Sparkles, tone: 'icon-tile--amber' },
    { label: 'Learning', value: summary.learningCount, icon: Layers, tone: 'icon-tile--blue' },
    { label: 'Mastered', value: summary.masteredCount, icon: CheckCircle2, tone: '' },
  ];

  return (
    <section className="vocab-stats vocab-stats--compact" aria-label="Your flashcard progress">
      {items.map((item) => {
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
  );
}

export default function FlashcardsPage() {
  const [draft, setDraft] = useState(DEFAULT_DECK);
  const [deck, setDeck] = useState(DEFAULT_DECK);
  const [deckNonce, setDeckNonce] = useState(0);
  const [filterOptions, setFilterOptions] = useState({ categories: [] });
  const [summary, setSummary] = useState(null);
  const [summaryError, setSummaryError] = useState(false);

  useEffect(() => {
    let active = true;

    vocabularyApi
      .list({ pageSize: 1 })
      .then((response) => {
        if (active) {
          setFilterOptions(response.data.meta.filterOptions || { categories: [] });
        }
      })
      .catch(() => {});

    vocabularyApi
      .getSummary()
      .then((response) => {
        if (active) setSummary(response.data.summary);
      })
      .catch(() => {
        if (active) setSummaryError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    function refreshSummary() {
      vocabularyApi
        .getSummary()
        .then((response) => {
          if (active) {
            setSummary(response.data.summary);
            setSummaryError(false);
          }
        })
        .catch(() => {});
    }

    window.addEventListener('deutschpath:vocab-updated', refreshSummary);
    return () => {
      active = false;
      window.removeEventListener('deutschpath:vocab-updated', refreshSummary);
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    setDeck({ ...draft });
    setDeckNonce((value) => value + 1);
  }

  const modeMeta = MODES.find((mode) => mode.value === draft.mode) || MODES[0];

  return (
    <div className="flashcards-page">
      <header className="page-header">
        <div className="page-header__copy">
          <span className="eyebrow">
            <Layers aria-hidden="true" />
            Flashcards
          </span>
          <h1 className="page-header__title">Learn words with spaced repetition</h1>
          <p className="page-header__subtitle">
            Flip each card, test yourself honestly and rate how it felt. DeutschPath schedules the next review so
            words come back right before you would forget them.
          </p>
        </div>
        <div className="page-header__actions">
          <Link to="/vocabulary" className="btn btn--secondary">
            <BookOpen aria-hidden="true" />
            Browse dictionary
          </Link>
          {summary?.dueCount > 0 && (
            <Link to="/review" className="btn btn--primary">
              <RotateCcw aria-hidden="true" />
              Review {summary.dueCount} due
            </Link>
          )}
        </div>
      </header>

      <SummaryStrip summary={summary} />
      {summaryError && (
        <div className="alert alert--info" role="status">
          <div className="alert__body">Your review totals are unavailable right now, but you can still study cards.</div>
        </div>
      )}

      <form className="deck-builder card" onSubmit={handleSubmit} aria-label="Build a flashcard deck">
        <div className="deck-builder__modes">
          <span className="form-field__label">Deck mode</span>
          <div className="tabs" role="group" aria-label="Deck mode">
            {MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                className={`tabs__button${draft.mode === mode.value ? ' is-active' : ''}`.trim()}
                aria-pressed={draft.mode === mode.value}
                onClick={() => setDraft((current) => ({ ...current, mode: mode.value }))}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <p className="deck-builder__hint">{modeMeta.hint}</p>
        </div>

        <div className="deck-builder__filters">
          <div className="form-field">
            <label className="form-field__label" htmlFor="deck-level">
              Level
            </label>
            <select
              id="deck-level"
              className="select"
              value={draft.level}
              onChange={(event) => setDraft((current) => ({ ...current, level: event.target.value }))}
            >
              <option value="">All levels</option>
              <option value="A0">A0 — First Steps</option>
              <option value="A1">A1 — Everyday Life</option>
              <option value="A2">A2 — Growing Independence</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-field__label" htmlFor="deck-category">
              Category
            </label>
            <select
              id="deck-category"
              className="select"
              value={draft.category}
              onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
            >
              <option value="">All categories</option>
              {(filterOptions.categories || []).map((category) => (
                <option key={category} value={category}>
                  {formatCategoryLabel(category)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-field__label" htmlFor="deck-limit">
              Cards per session
            </label>
            <select
              id="deck-limit"
              className="select"
              value={draft.limit}
              onChange={(event) =>
                setDraft((current) => ({ ...current, limit: Number(event.target.value) }))
              }
            >
              {LIMITS.map((limit) => (
                <option key={limit} value={limit}>
                  {limit} cards
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn--primary deck-builder__submit">
            <Play aria-hidden="true" />
            Load deck
          </button>
        </div>
      </form>

      <FlashcardStudy
        key={deckNonce}
        mode={deck.mode}
        level={deck.level}
        category={deck.category}
        limit={deck.limit}
        emptyTitle="No cards in this deck"
        emptyText="Try another level, category or deck mode, then load the deck again."
        emptyActions={
          <>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setDraft(DEFAULT_DECK);
                setDeck(DEFAULT_DECK);
                setDeckNonce((value) => value + 1);
              }}
            >
              Reset to smart deck
            </button>
            <Link to="/vocabulary" className="btn btn--secondary">
              <BookOpen aria-hidden="true" />
              Browse dictionary
            </Link>
          </>
        }
        finishActions={
          <Link to="/review" className="btn btn--secondary">
            <RotateCcw aria-hidden="true" />
            Go to due reviews
          </Link>
        }
      />
    </div>
  );
}
