import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { courseApi } from '../src/api/course.api.js';
import LearnPage from '../src/pages/LearnPage.jsx';
import LevelPage from '../src/pages/LevelPage.jsx';
import LessonPage from '../src/pages/LessonPage.jsx';

vi.mock('../src/api/course.api.js', () => ({
  courseApi: {
    getLevels: vi.fn(),
    getLevel: vi.fn(),
    getLesson: vi.fn(),
    completeLesson: vi.fn(),
  },
}));

vi.mock('../src/context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { id: 1, name: 'Mara Vogel', email: 'mara@example.com' } }),
}));

const quiz = { id: 11, title: 'Quiz', description: '', passingScore: 70, questionCount: 10 };

const lessonSummary = {
  id: 1,
  slug: 'hallo-greetings',
  title: 'Hallo! Greetings & goodbyes',
  description: 'Say hello and goodbye at any time of day.',
  order: 1,
  position: 1,
  estimatedMinutes: 20,
  status: 'NOT_STARTED',
  bestScore: null,
  attemptsCount: 0,
  completedAt: null,
  quiz,
};

const levelA0 = {
  id: 1,
  code: 'A0',
  title: 'First Steps',
  subtitle: 'Start from zero',
  description: 'Your first German words and sentences.',
  cefrDescriptor: 'You can greet people and introduce yourself.',
  order: 1,
  totalLessons: 2,
  completedLessons: 1,
  inProgressLessons: 0,
  percentage: 50,
  nextLesson: { ...lessonSummary, slug: 'introducing-yourself', title: 'Introducing yourself', order: 2, position: 2 },
  modules: [
    {
      id: 1,
      slug: 'a0-first-words',
      title: 'First Words',
      description: 'Greet people and say who you are.',
      order: 1,
      lessons: [
        { ...lessonSummary, status: 'COMPLETED', bestScore: 90 },
        {
          ...lessonSummary,
          id: 2,
          slug: 'introducing-yourself',
          title: 'Introducing yourself',
          order: 2,
          position: 2,
          description: 'Say your name and where you come from.',
        },
      ],
    },
  ],
};

const levelsOverview = {
  levels: [
    levelA0,
    {
      ...levelA0,
      id: 2,
      code: 'A1',
      title: 'Everyday Independence',
      subtitle: 'Handle daily life',
      order: 2,
      totalLessons: 15,
      completedLessons: 0,
      percentage: 0,
      nextLesson: null,
      modules: [],
    },
  ],
  nextLesson: { ...lessonSummary, slug: 'introducing-yourself', title: 'Introducing yourself', status: 'IN_PROGRESS', levelCode: 'A0' },
  overall: { totalLessons: 40, completedLessons: 1, percentage: 3 },
};

const fullLesson = {
  id: 1,
  slug: 'hallo-greetings',
  title: 'Hallo! Greetings & goodbyes',
  description: 'Say hello and goodbye at any time of day.',
  order: 1,
  position: 1,
  estimatedMinutes: 20,
  level: { id: 1, code: 'A0', title: 'First Steps' },
  module: { id: 1, slug: 'a0-first-words', title: 'First Words', order: 1 },
  sections: [
    { id: 101, type: 'OBJECTIVES', title: 'What you will learn', order: 1, content: { items: ['Greet someone at any time of day.'] } },
    {
      id: 102,
      type: 'GRAMMAR',
      title: 'Formal and informal greetings',
      order: 2,
      content: {
        paragraphs: ['Use “Hallo” with friends and “Guten Tag” in formal situations.'],
        keyPoints: ['“Guten Tag” works from late morning until evening.'],
        tables: [
          { caption: 'Greetings by time of day', headers: ['German', 'English'], rows: [['Guten Morgen', 'Good morning']] },
        ],
      },
    },
    {
      id: 103,
      type: 'EXAMPLES',
      title: 'Greetings in action',
      order: 3,
      content: { items: [{ de: 'Guten Morgen, Frau Weber!', en: 'Good morning, Mrs Weber!' }] },
    },
    {
      id: 104,
      type: 'COMMON_MISTAKES',
      title: 'Avoid these slips',
      order: 4,
      content: { items: [{ wrong: 'Guten Morgen am Abend.', right: 'Guten Abend.', why: 'Use the greeting that matches the time of day.' }] },
    },
    {
      id: 105,
      type: 'PRACTICE',
      title: 'Quick check',
      order: 5,
      content: {
        exercises: [
          {
            title: 'Complete the dialogue',
            instruction: 'Choose the right greeting.',
            items: [{ prompt: 'It is 8 p.m. You enter a restaurant. Say: ___', hint: 'Evening greeting', answer: 'Guten Abend.' }],
          },
        ],
      },
    },
  ],
  vocabulary: [
    {
      id: 201,
      german: 'Morgen',
      english: 'morning',
      article: 'der',
      plural: 'die Morgen',
      pronunciation: 'MOR-gen',
      category: 'greetings',
      wordType: 'NOUN',
      exampleDe: 'Guten Morgen!',
      exampleEn: 'Good morning!',
    },
  ],
  quiz: { ...quiz, description: 'Test your greetings.' },
  progress: { status: 'IN_PROGRESS', bestScore: null, attemptsCount: 0, completedAt: null, lastAccessedAt: '2026-01-01T10:00:00.000Z' },
  navigation: {
    previous: null,
    next: { slug: 'introducing-yourself', title: 'Introducing yourself', order: 2 },
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  courseApi.getLevels.mockResolvedValue({ data: levelsOverview });
  courseApi.getLevel.mockResolvedValue({ data: { level: levelA0 } });
  courseApi.getLesson.mockResolvedValue({ data: { lesson: fullLesson } });
  courseApi.completeLesson.mockResolvedValue({
    data: { progress: { ...fullLesson.progress, status: 'COMPLETED', completedAt: '2026-01-02T10:00:00.000Z' } },
  });
});

function renderAt(path, routePath, element) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path={routePath} element={element} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LearnPage', () => {
  it('shows overall progress, the next lesson and all levels', async () => {
    renderAt('/learn', '/learn', <LearnPage />);

    expect(await screen.findByRole('heading', { name: /your learning path, mara/i })).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar', { name: /completed/i })[0]).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByRole('heading', { name: /introducing yourself/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /continue lesson/i })).toHaveAttribute('href', '/lessons/introducing-yourself');

    const a0Card = document.querySelector('.learn-level[data-level="A0"]');
    expect(within(a0Card).getByText('1 of 2 lessons completed')).toBeInTheDocument();
    expect(within(a0Card).getByText('First Words')).toBeInTheDocument();
    expect(within(a0Card).getByRole('link', { name: /open level/i })).toHaveAttribute('href', '/levels/A0');
    expect(document.querySelector('.learn-level[data-level="A1"]')).toBeInTheDocument();
  });

  it('shows a retry state when the path cannot be loaded', async () => {
    const browser = userEvent.setup();
    courseApi.getLevels.mockRejectedValueOnce({ response: { data: { error: { message: 'Server unavailable' } } } });
    renderAt('/learn', '/learn', <LearnPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable');
    courseApi.getLevels.mockResolvedValue({ data: levelsOverview });
    await browser.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { name: /your learning path/i })).toBeInTheDocument();
  });
});

describe('LevelPage', () => {
  it('renders the level overview, modules and lesson statuses', async () => {
    renderAt('/levels/A0', '/levels/:code', <LevelPage />);

    expect(await screen.findByRole('heading', { level: 1, name: 'First Steps' })).toBeInTheDocument();
    expect(screen.getByText(/you can greet people and introduce yourself/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'First Words' })).toBeInTheDocument();
    expect(document.querySelector('.level-hero__side-value')).toHaveTextContent('1 / 2 lessons');

    const firstLesson = screen.getByRole('link', { name: /hallo! greetings & goodbyes/i });
    expect(firstLesson).toHaveAttribute('href', '/lessons/hallo-greetings');
    expect(within(firstLesson).getByText('Completed')).toBeInTheDocument();
    expect(within(firstLesson).getByText(/best score: 90%/i)).toBeInTheDocument();

    const secondLesson = document.querySelector('.level-lesson[href="/lessons/introducing-yourself"]');
    expect(secondLesson).not.toBeNull();
    expect(within(secondLesson).getByText('Introducing yourself')).toBeInTheDocument();
    expect(within(secondLesson).getByText('10 quiz questions')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /start · introducing yourself/i })).toHaveAttribute(
      'href',
      '/lessons/introducing-yourself',
    );
  });
});

describe('LessonPage', () => {
  it('renders lesson sections, vocabulary, table of contents and quiz link', async () => {
    renderAt('/lessons/hallo-greetings', '/lessons/:slug', <LessonPage />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Hallo! Greetings & goodbyes' })).toBeInTheDocument();
    expect(screen.getByText('Greet someone at any time of day.')).toBeInTheDocument();
    expect(screen.getByText('“Guten Tag” works from late morning until evening.')).toBeInTheDocument();
    expect(screen.getByRole('table')).toHaveTextContent('Guten Morgen');
    expect(screen.getByText('Guten Morgen, Frau Weber!')).toBeInTheDocument();
    expect(screen.getByText('Guten Abend.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Words from this lesson' })).toBeInTheDocument();
    expect(screen.getByText(/MOR-gen/)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /take the final quiz/i })).toHaveAttribute(
      'href',
      '/lessons/hallo-greetings/quiz',
    );
    expect(screen.getByRole('navigation', { name: /lesson contents/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /next lesson introducing yourself/i })).toHaveAttribute(
      'href',
      '/lessons/introducing-yourself',
    );
  });

  it('reveals practice answers on demand', async () => {
    const browser = userEvent.setup();
    renderAt('/lessons/hallo-greetings', '/lessons/:slug', <LessonPage />);

    const toggle = await screen.findByRole('button', { name: /show answer/i });
    expect(screen.queryByText(/sample answer/i)).not.toBeInTheDocument();

    await browser.click(toggle);
    expect(document.querySelector('.practice-item__answer')).toHaveTextContent('Guten Abend.');
    expect(screen.getByRole('button', { name: /hide answer/i })).toHaveAttribute('aria-expanded', 'true');
  });

  it('marks a lesson as read and updates the page state', async () => {
    const browser = userEvent.setup();
    renderAt('/lessons/hallo-greetings', '/lessons/:slug', <LessonPage />);

    await browser.click(await screen.findByRole('button', { name: /mark as read without quiz/i }));

    await waitFor(() => expect(courseApi.completeLesson).toHaveBeenCalledWith('hallo-greetings'));
    expect(await screen.findByRole('status')).toHaveTextContent(/marked as complete/i);
    expect(screen.getByRole('heading', { name: /lesson complete/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /retake the final quiz/i })).toBeInTheDocument();
  });
});
