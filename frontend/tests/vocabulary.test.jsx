import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { vocabularyApi } from '../src/api/vocabulary.api.js';
import VocabularyPage from '../src/pages/VocabularyPage.jsx';
import FlashcardsPage from '../src/pages/FlashcardsPage.jsx';
import ReviewPage from '../src/pages/ReviewPage.jsx';

vi.mock('../src/api/vocabulary.api.js', () => ({
  vocabularyApi: {
    list: vi.fn(),
    getSummary: vi.fn(),
    getFlashcards: vi.fn(),
    review: vi.fn(),
  },
}));

function makeWord(overrides) {
  return {
    id: 1,
    german: 'Hallo',
    english: 'hello',
    article: null,
    plural: null,
    pronunciation: 'HAH-loh',
    levelCode: 'A0',
    levelTitle: 'First Steps',
    category: 'greetings',
    wordType: 'INTERJECTION',
    exampleDe: 'Hallo, ich bin Mara.',
    exampleEn: 'Hello, I am Mara.',
    state: 'NEW',
    isNew: true,
    isDue: false,
    progress: null,
    ...overrides,
  };
}

const hallo = makeWord({ id: 1 });

const tisch = makeWord({
  id: 2,
  german: 'Tisch',
  english: 'table',
  article: 'der',
  plural: 'die Tische',
  pronunciation: 'TISH',
  category: 'home',
  wordType: 'NOUN',
  exampleDe: 'Der Tisch ist groß.',
  exampleEn: 'The table is big.',
  state: 'LEARNING',
  isNew: false,
  progress: { repetitions: 1, intervalDays: 3, timesReviewed: 2, lastRating: 'GOOD', isDue: false, state: 'LEARNING' },
});

const wohnung = makeWord({
  id: 3,
  german: 'Wohnung',
  english: 'flat, apartment',
  article: 'die',
  plural: 'die Wohnungen',
  pronunciation: 'VOH-noong',
  levelCode: 'A1',
  levelTitle: 'Everyday Life',
  category: 'home',
  wordType: 'NOUN',
  exampleDe: 'Meine Wohnung ist klein.',
  exampleEn: 'My flat is small.',
  state: 'DUE',
  isNew: false,
  isDue: true,
  progress: { repetitions: 2, intervalDays: 3, timesReviewed: 3, lastRating: 'GOOD', isDue: true, state: 'DUE' },
});

const apfel = makeWord({
  id: 4,
  german: 'Apfel',
  english: 'apple',
  article: 'der',
  plural: 'die Äpfel',
  pronunciation: 'AHP-fel',
  category: 'food',
  wordType: 'NOUN',
  exampleDe: 'Ich esse einen Apfel.',
  exampleEn: 'I am eating an apple.',
  state: 'MASTERED',
  isNew: false,
  progress: {
    repetitions: 4,
    intervalDays: 21,
    timesReviewed: 5,
    lastRating: 'EASY',
    isDue: false,
    state: 'MASTERED',
  },
});

const fillers = Array.from({ length: 27 }, (_, index) =>
  makeWord({
    id: 10 + index,
    german: `Zettel ${index + 1}`,
    english: `note ${index + 1}`,
    article: 'der',
    plural: 'die Zettel',
    pronunciation: 'TSEH-tel',
    levelCode: 'A2',
    levelTitle: 'Growing Independence',
    category: 'misc',
    wordType: 'NOUN',
    exampleDe: `Das ist Zettel ${index + 1}.`,
    exampleEn: `That is note ${index + 1}.`,
  }),
);

const allWords = [hallo, tisch, wohnung, apfel, ...fillers];

const filterOptions = {
  levels: [
    { code: 'A0', title: 'First Steps' },
    { code: 'A1', title: 'Everyday Life' },
    { code: 'A2', title: 'Growing Independence' },
  ],
  categories: ['food', 'greetings', 'home', 'misc'],
  wordTypes: ['INTERJECTION', 'NOUN'],
};

const summary = {
  total: allWords.length,
  reviewedCount: 11,
  newCount: 20,
  dueCount: 2,
  learningCount: 6,
  masteredCount: 5,
};

const deckCardHallo = { ...hallo };
const deckCardTisch = { ...tisch };

const deckResponse = {
  data: {
    cards: [deckCardHallo, deckCardTisch],
    meta: { mode: 'smart', limit: 20, returned: 2, total: 2, dueCount: 1, newCount: 1, filterOptions },
  },
};

function mockDictionaryList() {
  vocabularyApi.list.mockImplementation((params = {}) => {
    const { search = '', level = '', category = '', wordType = '', page = 1, pageSize = 24 } = params;
    const needle = String(search).toLowerCase();
    const items = allWords
      .filter((word) => {
        if (level && word.levelCode !== level) return false;
        if (category && word.category !== category) return false;
        if (wordType && word.wordType !== wordType) return false;
        if (needle) {
          return `${word.german} ${word.english}`.toLowerCase().includes(needle);
        }
        return true;
      })
      .sort((a, b) => a.german.localeCompare(b.german, 'de'));

    const total = items.length;
    const start = (page - 1) * pageSize;
    return Promise.resolve({
      data: {
        vocabulary: items.slice(start, start + pageSize),
        meta: {
          total,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
          hasNextPage: page * pageSize < total,
          hasPreviousPage: page > 1,
          query: {
            search: search || null,
            level: level || null,
            category: category || null,
            wordType: wordType || null,
          },
          filterOptions,
        },
      },
    });
  });
}

function renderAt(path, element) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path={path} element={element} />
        <Route path="*" element={<div>Other page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function statCard(label) {
  const stats = document.querySelector('.vocab-stats');
  return within(stats).getByText(label).closest('.vocab-stat');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockDictionaryList();
  vocabularyApi.getSummary.mockResolvedValue({ data: { summary } });
  vocabularyApi.getFlashcards.mockResolvedValue(deckResponse);
  vocabularyApi.review.mockResolvedValue({
    data: {
      card: deckCardHallo,
      summary: { ...summary, dueCount: 1, newCount: 0, learningCount: 1, masteredCount: 0 },
    },
  });
});

describe('VocabularyPage', () => {
  it('shows summary stats, word details, filters and pagination', async () => {
    const browser = userEvent.setup();
    renderAt('/vocabulary', <VocabularyPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /german vocabulary, all in one place/i })).toBeInTheDocument();

    const tischCard = await screen.findByRole('article', { name: 'der Tisch' });
    expect(within(tischCard).getByText('table')).toBeInTheDocument();
    expect(within(tischCard).getByText('der')).toHaveClass('vocab-article', 'vocab-article--der');
    expect(within(tischCard).getByText('TISH')).toBeInTheDocument();
    expect(within(tischCard).getByText('die Tische')).toBeInTheDocument();
    expect(within(tischCard).getByText('A0')).toBeInTheDocument();
    expect(within(tischCard).getByText('Home')).toBeInTheDocument();
    expect(within(tischCard).getByText('Noun')).toBeInTheDocument();
    expect(within(tischCard).getByText('Learning')).toBeInTheDocument();
    expect(within(tischCard).getByText('Der Tisch ist groß.')).toBeInTheDocument();
    expect(within(tischCard).getByText('The table is big.')).toBeInTheDocument();

    const wohnungCard = screen.getByRole('article', { name: 'die Wohnung' });
    expect(within(wohnungCard).getByText('die')).toHaveClass('vocab-article--die');
    expect(within(wohnungCard).getByText('Due now')).toBeInTheDocument();

    await waitFor(() => {
      expect(within(statCard('Words in dictionary')).getByText('31')).toBeInTheDocument();
    });
    expect(within(statCard('New for you')).getByText('20')).toBeInTheDocument();
    expect(within(statCard('Due now')).getByText('2')).toBeInTheDocument();
    expect(within(statCard('Learning')).getByText('6')).toBeInTheDocument();
    expect(within(statCard('Mastered')).getByText('5')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /review 2 due/i })).toHaveAttribute('href', '/review');
    expect(screen.getByRole('link', { name: /study flashcards/i })).toHaveAttribute('href', '/flashcards');

    expect(screen.getByText('Showing 1–24 of 31 words')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();

    expect(screen.getByLabelText(/level/i)).toHaveValue('');
    expect(screen.getByLabelText(/word type/i)).toHaveValue('');

    await browser.click(screen.getByRole('button', { name: /next/i }));
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument();
    expect(await screen.findByRole('article', { name: 'der Zettel 3' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'der Tisch' })).not.toBeInTheDocument();
    expect(vocabularyApi.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 24 }));

    await browser.click(screen.getByRole('button', { name: /previous/i }));
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument();
    expect(await screen.findByRole('article', { name: 'der Tisch' })).toBeInTheDocument();
  });

  it('searches German and English with debounce and clears an empty state', async () => {
    const browser = userEvent.setup();
    renderAt('/vocabulary', <VocabularyPage />);
    await screen.findByRole('article', { name: 'der Tisch' });

    const searchInput = screen.getByLabelText(/search german or english/i);
    await browser.type(searchInput, 'wohn');

    expect(await screen.findByRole('article', { name: 'die Wohnung' })).toBeInTheDocument();
    await waitFor(() => {
      expect(vocabularyApi.list).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'wohn', page: 1 }),
      );
    });
    expect(screen.getByText('Showing 1–1 of 1 words')).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Hallo' })).not.toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => {
      expect(searchInput).toHaveValue('');
    });
    await screen.findByRole('article', { name: 'Hallo' });

    await browser.type(searchInput, 'zzzz');
    expect(await screen.findByRole('heading', { name: /no words match your search/i })).toBeInTheDocument();

    const clearButtons = screen.getAllByRole('button', { name: /clear search and filters/i });
    await browser.click(clearButtons[clearButtons.length - 1]);

    expect(await screen.findByRole('article', { name: 'Hallo' })).toBeInTheDocument();
    expect(screen.getByText('Showing 1–24 of 31 words')).toBeInTheDocument();
  });

  it('combines level, category and word-type filters', async () => {
    const browser = userEvent.setup();
    renderAt('/vocabulary', <VocabularyPage />);
    await screen.findByRole('article', { name: 'Hallo' });

    await browser.selectOptions(screen.getByLabelText(/^level$/i), 'A0');
    await screen.findByText('Showing 1–3 of 3 words');
    expect(screen.getByRole('article', { name: 'der Apfel' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'der Tisch' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'die Wohnung' })).not.toBeInTheDocument();

    await browser.selectOptions(screen.getByLabelText(/^category$/i), 'home');
    await screen.findByText('Showing 1–1 of 1 words');
    expect(screen.getByRole('article', { name: 'der Tisch' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'der Apfel' })).not.toBeInTheDocument();

    await browser.selectOptions(screen.getByLabelText(/^category$/i), 'food');
    await screen.findByText('Showing 1–1 of 1 words');
    expect(screen.getByRole('article', { name: 'der Apfel' })).toBeInTheDocument();

    await browser.selectOptions(screen.getByLabelText(/word type/i), 'INTERJECTION');
    expect(await screen.findByRole('heading', { name: /no words match your search/i })).toBeInTheDocument();

    await browser.click(screen.getAllByRole('button', { name: /clear search and filters/i })[0]);
    expect(await screen.findByText('Showing 1–24 of 31 words')).toBeInTheDocument();
    expect(screen.getByLabelText(/^level$/i)).toHaveValue('');
    expect(screen.getByLabelText(/^category$/i)).toHaveValue('');
    expect(screen.getByLabelText(/word type/i)).toHaveValue('');
  });

  it('shows an error state and retries', async () => {
    const browser = userEvent.setup();
    vocabularyApi.list.mockRejectedValueOnce({
      response: { data: { error: { message: 'Dictionary is offline' } } },
    });
    renderAt('/vocabulary', <VocabularyPage />);

    expect(await screen.findByText('We could not load the vocabulary dictionary')).toBeInTheDocument();
    expect(screen.getByText('Dictionary is offline')).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('article', { name: 'Hallo' })).toBeInTheDocument();
  });
});

describe('FlashcardsPage', () => {
  it('runs a full study session with reveal, rating, progress and completion', async () => {
    const browser = userEvent.setup();
    vocabularyApi.review
      .mockResolvedValueOnce({
        data: {
          card: deckCardHallo,
          summary: { dueCount: 1, newCount: 0, learningCount: 1, masteredCount: 0 },
        },
      })
      .mockResolvedValueOnce({
        data: {
          card: deckCardTisch,
          summary: { dueCount: 1, newCount: 0, learningCount: 1, masteredCount: 1 },
        },
      });

    renderAt('/flashcards', <FlashcardsPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /learn words with spaced repetition/i })).toBeInTheDocument();
    const revealHallo = await screen.findByRole('button', { name: /reveal answer for hallo/i });
    expect(vocabularyApi.getFlashcards).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'smart', limit: 20 }),
    );
    expect(screen.getByText('Card 1 of 2')).toBeInTheDocument();

    await browser.click(revealHallo);
    expect(screen.getByText('hello')).toBeInTheDocument();
    expect(screen.getByText('Hallo, ich bin Mara.')).toBeInTheDocument();
    expect(screen.getByText('Hello, I am Mara.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /again forgot it/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /hard tough/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /good got it/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /easy too easy/i })).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: /good got it/i }));
    await waitFor(() => expect(vocabularyApi.review).toHaveBeenCalledWith(1, 'GOOD'));
    await waitFor(() => expect(vocabularyApi.getSummary).toHaveBeenCalledTimes(2));

    const revealTisch = await screen.findByRole('button', { name: /reveal answer for der Tisch/i });
    expect(screen.getByText('Card 2 of 2')).toBeInTheDocument();
    await browser.click(revealTisch);
    expect(screen.getByText('table')).toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: /easy too easy/i }));
    await waitFor(() => expect(vocabularyApi.review).toHaveBeenCalledWith(2, 'EASY'));

    expect(await screen.findByRole('heading', { name: /you reviewed 2 cards/i })).toBeInTheDocument();
    expect(document.querySelector('.flashcard-finish__summary')).toHaveTextContent('Due now: 1');
    expect(document.querySelector('.flashcard-finish__summary')).toHaveTextContent('Mastered: 1');
    expect(screen.getByRole('link', { name: /go to due reviews/i })).toHaveAttribute('href', '/review');

    await browser.click(screen.getByRole('button', { name: /start another session/i }));
    expect(await screen.findByRole('button', { name: /reveal answer for hallo/i })).toBeInTheDocument();
    expect(vocabularyApi.getFlashcards).toHaveBeenCalledTimes(2);
  });

  it('builds a deck from mode, level, category and card limit', async () => {
    const browser = userEvent.setup();
    renderAt('/flashcards', <FlashcardsPage />);
    await screen.findByRole('button', { name: /reveal answer for hallo/i });
    await screen.findByRole('option', { name: 'Home' });

    await browser.click(screen.getByRole('button', { name: 'New words' }));
    expect(screen.getByText('Words you have not reviewed yet.')).toBeInTheDocument();
    await browser.selectOptions(screen.getByLabelText(/^level$/i), 'A1');
    await browser.selectOptions(screen.getByLabelText(/^category$/i), 'home');
    await browser.selectOptions(screen.getByLabelText(/cards per session/i), '10');
    await browser.click(screen.getByRole('button', { name: /load deck/i }));

    await waitFor(() => {
      expect(vocabularyApi.getFlashcards).toHaveBeenLastCalledWith({
        mode: 'new',
        level: 'A1',
        category: 'home',
        limit: 10,
      });
    });
  });

  it('shows an empty deck and can reset back to the smart deck', async () => {
    const browser = userEvent.setup();
    vocabularyApi.getFlashcards.mockResolvedValueOnce({
      data: {
        cards: [],
        meta: { mode: 'smart', limit: 20, returned: 0, total: 0, dueCount: 0, newCount: 0 },
      },
    });

    renderAt('/flashcards', <FlashcardsPage />);
    expect(await screen.findByRole('heading', { name: /no cards in this deck/i })).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: /reset to smart deck/i }));
    expect(await screen.findByRole('button', { name: /reveal answer for hallo/i })).toBeInTheDocument();
    expect(vocabularyApi.getFlashcards).toHaveBeenCalledTimes(2);
  });
});

describe('ReviewPage', () => {
  it('renders the due queue, the scheduler guide and clears due cards', async () => {
    const browser = userEvent.setup();
    let currentSummary = { ...summary, dueCount: 2, learningCount: 1, masteredCount: 0 };
    vocabularyApi.getSummary.mockImplementation(() => Promise.resolve({ data: { summary: currentSummary } }));
    vocabularyApi.getFlashcards.mockResolvedValue({
      data: {
        cards: [wohnung, deckCardTisch],
        meta: { mode: 'due', limit: 20, returned: 2, total: 2, dueCount: 2, newCount: 0 },
      },
    });
    vocabularyApi.review.mockImplementation(() => {
      currentSummary = { ...summary, dueCount: 0, learningCount: 2, masteredCount: 0, newCount: 29 };
      return Promise.resolve({ data: { card: wohnung, summary: currentSummary } });
    });

    renderAt('/review', <ReviewPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /review due cards/i })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /reveal answer for die Wohnung/i })).toBeInTheDocument();
    expect(vocabularyApi.getFlashcards).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'due', limit: 20 }),
    );

    await waitFor(() => {
      expect(within(statCard('Due now')).getByText('2')).toBeInTheDocument();
    });
    expect(within(statCard('Reviewed words')).getByText('11')).toBeInTheDocument();

    for (const rating of ['Again', 'Hard', 'Good', 'Easy']) {
      expect(screen.getByText(rating, { selector: 'strong' })).toBeInTheDocument();
    }
    expect(screen.getAllByText('10 minutes').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1 → 3 → ease')).toBeInTheDocument();

    // Rate the first card, then complete the deck.
    await browser.click(screen.getByRole('button', { name: /reveal answer for die Wohnung/i }));
    await browser.click(screen.getByRole('button', { name: /good got it/i }));
    expect(await screen.findByRole('button', { name: /reveal answer for der Tisch/i })).toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: /reveal answer for der Tisch/i }));
    await browser.click(screen.getByRole('button', { name: /good got it/i }));

    expect(await screen.findByRole('heading', { name: /you reviewed 2 cards/i })).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: /check for more due cards/i }));
    expect(await screen.findByRole('heading', { name: /nothing due right now/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /study new words/i })).toHaveAttribute('href', '/flashcards');
    expect(screen.getByRole('link', { name: /browse dictionary/i })).toHaveAttribute('href', '/vocabulary');
  });

  it('shows a caught-up state and loads a deck when cards become due', async () => {
    const browser = userEvent.setup();
    let currentSummary = { ...summary, dueCount: 0, learningCount: 0, masteredCount: 0, reviewedCount: 0 };
    vocabularyApi.getSummary.mockImplementation(() => Promise.resolve({ data: { summary: currentSummary } }));

    renderAt('/review', <ReviewPage />);

    expect(await screen.findByRole('heading', { name: /nothing due right now/i })).toBeInTheDocument();
    expect(vocabularyApi.getFlashcards).not.toHaveBeenCalled();

    currentSummary = { ...summary, dueCount: 1 };
    vocabularyApi.getFlashcards.mockResolvedValue({
      data: {
        cards: [deckCardHallo],
        meta: { mode: 'due', limit: 20, returned: 1, total: 1, dueCount: 1, newCount: 0 },
      },
    });
    await browser.click(screen.getByRole('button', { name: /check again/i }));

    expect(await screen.findByRole('button', { name: /reveal answer for hallo/i })).toBeInTheDocument();
    expect(vocabularyApi.getFlashcards).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'due', limit: 20 }),
    );
  });

  it('shows an error state when the summary cannot be loaded', async () => {
    const browser = userEvent.setup();
    vocabularyApi.getSummary.mockRejectedValueOnce({
      response: { data: { error: { message: 'Review queue unavailable' } } },
    });

    renderAt('/review', <ReviewPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Review queue unavailable');

    await browser.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /review due cards/i })).toBeInTheDocument();
  });
});
