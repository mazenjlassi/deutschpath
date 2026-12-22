import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { studyHubApi } from '../src/api/studyHub.api.js';
import StudyHubPage from '../src/pages/StudyHubPage.jsx';

vi.mock('../src/api/studyHub.api.js', () => ({
  studyHubApi: {
    getStudyHub: vi.fn(),
  },
}));

const plans = [
  {
    id: 1,
    slug: 'a0-two-week-starter',
    title: 'A0 Starter: Your First Two Weeks',
    subtitle: 'A gentle on-ramp for absolute beginners.',
    levelCode: 'A0',
    durationWeeks: 2,
    weeklyHours: '3–4 hours per week',
    description: 'Start with greetings, numbers and café orders.',
    focus: 'Survival German for everyday situations.',
    schedule: [
      {
        week: 1,
        title: 'First words and people',
        goal: 'Introduce yourself and count to 100.',
        tasks: ['Lesson “Hallo” + greetings flashcards.', 'Write a six-line self-introduction.'],
        checkpoint: 'Record a one-minute audio introduction.',
      },
      {
        week: 2,
        title: 'Everyday situations',
        goal: 'Order food and ask for directions.',
        tasks: ['Lesson “Im Café” + quiz.', 'Practise asking for directions.'],
        checkpoint: 'Role-play a café order without notes.',
      },
    ],
    dailyRoutine: [
      { label: 'Flashcards', minutes: 10, detail: 'Review due vocabulary first.' },
      { label: 'Lesson', minutes: 20, detail: 'Read the grammar and write one example.' },
    ],
    sourceNote: 'Original DeutschPath study plan.',
  },
  {
    id: 2,
    slug: 'a1-twelve-week-core',
    title: 'A1 Core: Twelve Weeks',
    subtitle: 'A steady route through the whole A1 level.',
    levelCode: 'A1',
    durationWeeks: 2,
    weeklyHours: '4–5 hours per week',
    description: 'Cover home, shopping, work and travel.',
    focus: 'Everyday A1 German.',
    schedule: [
      {
        week: 1,
        title: 'Your home',
        goal: 'Describe your flat.',
        tasks: ['Lesson “Wohnen” + quiz.', 'Learn 20 home words.'],
        checkpoint: 'Describe your home in 60 seconds.',
      },
      {
        week: 2,
        title: 'Shopping and your day',
        goal: 'Buy clothes and describe your routine.',
        tasks: ['Lesson “Einkaufen” + quiz.', 'Practise separable verbs.'],
        checkpoint: 'Role-play trying on a jacket.',
      },
    ],
    dailyRoutine: [
      { label: 'Vocabulary warm-up', minutes: 10, detail: 'Clear due flashcards.' },
      { label: 'Active practice', minutes: 15, detail: 'Write 3–5 sentences.' },
    ],
    sourceNote: 'Original DeutschPath study plan.',
  },
];

const tips = [
  {
    id: 11,
    slug: 'umlaute-aussprechen',
    title: 'Say the umlauts without fear',
    category: 'Pronunciation',
    summary: 'ä, ö and ü are just vowels made further forward.',
    points: ['ä sounds close to the “e” in “bed”.', 'ö: round your lips as for “o”.', 'ü: say “ee” and round your lips.'],
    examples: [{ de: 'Ich möchte ein Glas Milch.', en: 'I would like a glass of milk.' }],
    sourceNote: 'Original DeutschPath tip.',
  },
  {
    id: 12,
    slug: 'spaced-repetition',
    title: 'Review on the day you are about to forget',
    category: 'Vocabulary',
    summary: 'Reviewing just before a word slips away works best.',
    points: ['Rate honestly.', 'Test yourself before turning the card.'],
    examples: [{ de: 'Ich wiederhole meine Vokabeln.', en: 'I review my vocabulary.' }],
    sourceNote: 'Original DeutschPath tip.',
  },
  {
    id: 13,
    slug: 'verb-zweite-position',
    title: 'The verb loves second place',
    category: 'Grammar hack',
    summary: 'In a statement the conjugated verb sits in position 2.',
    points: ['Heute lerne ich Deutsch.', 'Weil ich Deutsch brauche, lerne ich jeden Tag.'],
    examples: [{ de: 'Heute lerne ich Deutsch.', en: 'Today I am learning German.' }],
    sourceNote: 'Original DeutschPath tip.',
  },
];

const studyHubData = {
  plans,
  tips,
  meta: {
    planCount: plans.length,
    tipCount: tips.length,
    tipCategories: ['Pronunciation', 'Vocabulary', 'Grammar hack'],
  },
};

function renderStudyHub() {
  return render(
    <MemoryRouter initialEntries={['/study-hub']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/study-hub" element={<StudyHubPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  studyHubApi.getStudyHub.mockResolvedValue({ data: studyHubData });
});

describe('StudyHubPage', () => {
  it('shows study plans, the active plan schedule and daily routine', async () => {
    renderStudyHub();

    expect(await screen.findByRole('heading', { level: 1, name: /plans and easy points/i })).toBeInTheDocument();
    expect(screen.getByText('4–5 hours per week')).toBeInTheDocument();

    const starterButton = screen.getByRole('button', { name: /a0 starter: your first two weeks/i });
    expect(starterButton).toHaveAttribute('aria-pressed', 'true');

    const detail = screen.getByRole('article', { name: /a0 starter: your first two weeks/i });
    expect(within(detail).getByText('Week 1')).toBeInTheDocument();
    expect(within(detail).getByText('First words and people')).toBeInTheDocument();
    expect(within(detail).getByText(/record a one-minute audio introduction/i)).toBeInTheDocument();
    expect(within(detail).getByText('Flashcards')).toBeInTheDocument();
    expect(within(detail).getByText('10 min')).toBeInTheDocument();
    expect(within(detail).getByText(/original deutschpath study plan/i)).toBeInTheDocument();
  });

  it('switches to another study plan when selected', async () => {
    const browser = userEvent.setup();
    renderStudyHub();

    const coreButton = await screen.findByRole('button', { name: /a1 core: twelve weeks/i });
    expect(coreButton).toHaveAttribute('aria-pressed', 'false');

    await browser.click(coreButton);

    expect(coreButton).toHaveAttribute('aria-pressed', 'true');
    const detail = screen.getByRole('article', { name: /a1 core: twelve weeks/i });
    expect(within(detail).getByText('Your home')).toBeInTheDocument();
    expect(within(detail).getByText(/describe your home in 60 seconds/i)).toBeInTheDocument();
    expect(screen.queryByText('First words and people')).not.toBeInTheDocument();
  });

  it('filters easy points by category', async () => {
    const browser = userEvent.setup();
    renderStudyHub();

    expect(await screen.findByRole('heading', { name: 'Say the umlauts without fear' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The verb loves second place' })).toBeInTheDocument();

    const filters = screen.getByRole('group', { name: /filter easy points by category/i });
    await browser.click(within(filters).getByRole('button', { name: 'Vocabulary' }));

    expect(screen.getByRole('heading', { name: 'Review on the day you are about to forget' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Say the umlauts without fear' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'The verb loves second place' })).not.toBeInTheDocument();

    await browser.click(within(filters).getByRole('button', { name: 'All' }));
    expect(screen.getByRole('heading', { name: 'Say the umlauts without fear' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The verb loves second place' })).toBeInTheDocument();
  });

  it('shows a retry state when the Study Hub cannot be loaded', async () => {
    const browser = userEvent.setup();
    studyHubApi.getStudyHub.mockRejectedValueOnce({ response: { data: { error: { message: 'Server unavailable' } } } });
    renderStudyHub();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable');

    studyHubApi.getStudyHub.mockResolvedValue({ data: studyHubData });
    await browser.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /plans and easy points/i })).toBeInTheDocument();
  });
});
