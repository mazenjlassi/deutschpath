import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { vocabularyApi } from '../api/vocabulary.api.js';
import { getApiErrorMessage } from '../api/client.js';
import ErrorState from '../components/ui/ErrorState.jsx';
import LoadingBlock from '../components/ui/LoadingBlock.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { titleCase } from '../utils/format.js';
import {
  LEVEL_TONES,
  STATE_META,
  formatCategoryLabel,
  formatNumber,
  formatWord,
} from '../utils/vocabulary.js';

const PAGE_SIZE = 24;

const EMPTY_FILTERS = { level: '', category: '', wordType: '' };

function WordCard({ word }) {
  const stateMeta = STATE_META[word.state] || STATE_META.NEW;

  return (
    <article className="vocab-card card" aria-label={formatWord(word)}>
      <header className="vocab-card__head">
        <div className="vocab-card__heading">
          <h3 className="vocab-card__word">
            {word.article && (
              <span className={`vocab-article vocab-article--${word.article}`}>{word.article}</span>
            )}{' '}
            <span lang="de">{word.german}</span>
          </h3>
          {word.pronunciation && <p className="vocab-card__pron">{word.pronunciation}</p>}
        </div>
        <span className={`badge badge--${stateMeta.tone}`}>{stateMeta.label}</span>
      </header>

      <p className="vocab-card__english">{word.english}</p>
      {word.plural && (
        <p className="vocab-card__plural">
          Plural: <span lang="de">{word.plural}</span>
        </p>
      )}

      <div className="vocab-card__tags">
        <span className={`level-pill level-pill--${LEVEL_TONES[word.levelCode] || 'green'}`}>
          {word.levelCode}
        </span>
        <span className="badge badge--outline">{formatCategoryLabel(word.category)}</span>
        <span className="badge badge--outline">{titleCase(word.wordType)}</span>
      </div>

      {word.exampleDe && (
        <div className="vocab-card__example">
          <p lang="de">{word.exampleDe}</p>
          {word.exampleEn && <p>{word.exampleEn}</p>}
        </div>
      )}
    </article>
  );
}

function SummaryStats({ summary }) {
  const items = [
    { label: 'Words in dictionary', value: summary.total, icon: BookOpen, tone: '' },
    { label: 'New for you', value: summary.newCount, icon: Sparkles, tone: 'icon-tile--amber' },
    { label: 'Due now', value: summary.dueCount, icon: RotateCcw, tone: 'icon-tile--red' },
    { label: 'Learning', value: summary.learningCount, icon: Layers, tone: 'icon-tile--blue' },
    { label: 'Mastered', value: summary.masteredCount, icon: CheckCircle2, tone: '' },
  ];

  return (
    <section className="vocab-stats" aria-label="Your vocabulary at a glance">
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

export default function VocabularyPage() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    function loadSummary() {
      vocabularyApi
        .getSummary()
        .then((response) => {
          if (active) setSummary(response.data.summary);
        })
        .catch(() => {});
    }
    loadSummary();
    window.addEventListener('deutschpath:vocab-updated', loadSummary);
    return () => {
      active = false;
      window.removeEventListener('deutschpath:vocab-updated', loadSummary);
    };
  }, []);

  const fetchVocabulary = useCallback(
    () =>
      vocabularyApi
        .list({
          search: search || undefined,
          level: filters.level || undefined,
          category: filters.category || undefined,
          wordType: filters.wordType || undefined,
          page,
          pageSize: PAGE_SIZE,
        })
        .then((response) => response.data),
    [search, filters.level, filters.category, filters.wordType, page],
  );

  const { data, loading, error, reload } = useApiResource(fetchVocabulary);

  const filterOptions = data?.meta?.filterOptions || { levels: [], categories: [], wordTypes: [] };

  const hasActiveFilters = Boolean(searchInput.trim() || filters.level || filters.category || filters.wordType);

  const rangeLabel = useMemo(() => {
    if (!data) return '';
    const { total, page: currentPage, pageSize } = data.meta;
    if (total === 0) return 'No words found';
    const start = (currentPage - 1) * pageSize + 1;
    const end = Math.min(total, currentPage * pageSize);
    return `Showing ${formatNumber(start)}–${formatNumber(end)} of ${formatNumber(total)} words`;
  }, [data]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }

  function clearFilters() {
    setSearchInput('');
    setSearch('');
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  if (loading && !data) return <LoadingBlock message="Loading the vocabulary dictionary…" />;

  if (error && !data) {
    return (
      <ErrorState
        title="We could not load the vocabulary dictionary"
        message={getApiErrorMessage(error)}
        onRetry={reload}
      />
    );
  }

  const vocabulary = data?.vocabulary || [];
  const meta = data?.meta;

  return (
    <div className="vocab-page">
      <header className="page-header">
        <div className="page-header__copy">
          <span className="eyebrow">
            <BookOpen aria-hidden="true" />
            Dictionary
          </span>
          <h1 className="page-header__title">German vocabulary, all in one place</h1>
          <p className="page-header__subtitle">
            Search {formatNumber(summary?.total)} words and phrases across A0–A2. Every entry includes the article,
            plural, pronunciation guide and an example sentence, so you learn each word in context.
          </p>
        </div>
        <div className="page-header__actions">
          {summary?.dueCount > 0 && (
            <Link to="/review" className="btn btn--secondary">
              <RotateCcw aria-hidden="true" />
              Review {summary.dueCount} due
            </Link>
          )}
          <Link to="/flashcards" className="btn btn--primary">
            <Layers aria-hidden="true" />
            Study flashcards
          </Link>
        </div>
      </header>

      {summary && <SummaryStats summary={summary} />}

      <section className="vocab-toolbar card" aria-label="Search and filter vocabulary">
        <div className="vocab-toolbar__search form-field">
          <label className="form-field__label" htmlFor="vocab-search">
            Search German or English
          </label>
          <div className="input-wrap">
            <Search aria-hidden="true" />
            <input
              id="vocab-search"
              type="search"
              className="input"
              placeholder="Try “Bahnhof”, “hello” or “Apfel”…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              autoComplete="off"
            />
            {searchInput && (
              <button
                type="button"
                className="input-wrap__action"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="vocab-toolbar__filters">
          <div className="form-field">
            <label className="form-field__label" htmlFor="vocab-level">
              Level
            </label>
            <select
              id="vocab-level"
              className="select"
              value={filters.level}
              onChange={(event) => updateFilter('level', event.target.value)}
            >
              <option value="">All levels</option>
              {filterOptions.levels.map((level) => (
                <option key={level.code} value={level.code}>
                  {level.code} — {level.title}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-field__label" htmlFor="vocab-category">
              Category
            </label>
            <select
              id="vocab-category"
              className="select"
              value={filters.category}
              onChange={(event) => updateFilter('category', event.target.value)}
            >
              <option value="">All categories</option>
              {filterOptions.categories.map((category) => (
                <option key={category} value={category}>
                  {formatCategoryLabel(category)}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-field__label" htmlFor="vocab-type">
              Word type
            </label>
            <select
              id="vocab-type"
              className="select"
              value={filters.wordType}
              onChange={(event) => updateFilter('wordType', event.target.value)}
            >
              <option value="">All word types</option>
              {filterOptions.wordTypes.map((wordType) => (
                <option key={wordType} value={wordType}>
                  {titleCase(wordType)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="vocab-toolbar__footer">
          <p className="vocab-toolbar__count" aria-live="polite">
            {loading ? 'Updating results…' : rangeLabel}
          </p>
          {hasActiveFilters && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={clearFilters}>
              <X aria-hidden="true" />
              Clear search and filters
            </button>
          )}
        </div>
      </section>

      {error && data && (
        <div className="alert alert--error" role="alert">
          <div className="alert__body">{getApiErrorMessage(error)}</div>
        </div>
      )}

      {vocabulary.length === 0 ? (
        <div className="empty-state card">
          <span className="empty-state__icon" aria-hidden="true">
            <Search />
          </span>
          <h2 className="empty-state__title">No words match your search</h2>
          <p className="empty-state__text">
            Try a shorter search term or clear one of the filters to see more of the dictionary.
          </p>
          {hasActiveFilters && (
            <div className="empty-state__actions">
              <button type="button" className="btn btn--secondary" onClick={clearFilters}>
                Clear search and filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          <section
            className={`vocab-grid${loading ? ' is-loading' : ''}`.trim()}
            aria-label="Vocabulary words"
            aria-busy={loading}
          >
            {vocabulary.map((word) => (
              <WordCard key={word.id} word={word} />
            ))}
          </section>

          {meta && meta.totalPages > 1 && (
            <nav className="vocab-pagination" aria-label="Vocabulary pages">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || !meta.hasPreviousPage}
              >
                <ChevronLeft aria-hidden="true" />
                Previous
              </button>
              <span className="vocab-pagination__status">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setPage((current) => current + 1)}
                disabled={loading || !meta.hasNextPage}
              >
                Next
                <ChevronRight aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
