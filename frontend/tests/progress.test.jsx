import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { progressApi } from '../src/api/progress.api.js';
import DashboardPage from '../src/pages/DashboardPage.jsx';
import ProgressPage from '../src/pages/ProgressPage.jsx';

vi.mock('../src/api/progress.api.js', () => ({
  progressApi: {
    getOverview: vi.fn(),
    getQuizHistory: vi.fn(),
  },
}));

vi.mock('../src/context/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { id: 1, name: 'Mara Vogel', email: 'mara@example.com' } }),
}));

const passedAttempt = {
  id: 101,
  quizId: 11,
  quizTitle: 'Hallo! Greetings quiz',
  passingScore: 70,
  lessonSlug: 'hallo-greetings',
  lessonTitle: 'Hallo! Greetings & goodbyes',
  levelCode: 'A0',
  status: 'COMPLETED',
  score: 9,
  totalPoints: 10,
  correctAnswers: 9,
  totalQuestions: 10,
  percentage: 90,
  passed: true,
  startedAt: '2026-03-10T09:00:00.000Z',
  completedAt: '2026-03-10T09:04:30.000Z',
  durationSeconds: 270,
};

const failedAttempt = {
  id: 102,
  quizId: 22,
  quizTitle: 'Zahlen quiz',
  passingScore: 70,
  lessonSlug: 'zahlen-und-daten',
  lessonTitle: 'Zahlen und Daten',
  levelCode: 'A0',
  status: 'COMPLETED',
  score: 5,
  totalPoints: 10,
  correctAnswers: 5,
  totalQuestions: 10,
  percentage: 50,
  passed: false,
  startedAt: '2026-03-09T18:00:00.000Z',
  completedAt: '2026-03-09T18:02:10.000Z',
  durationSeconds: 130,
};

const inProgressAttempt = {
  id: 103,
  quizId: 33,
  quizTitle: 'Im Café quiz',
  passingScore: 70,
  lessonSlug: 'im-cafe',
  lessonTitle: 'Im Café',
  levelCode: 'A1',
  status: 'IN_PROGRESS',
  score: 0,
  totalPoints: 10,
  correctAnswers: 0,
  totalQuestions: 10,
  percentage: null,
  passed: null,
  startedAt: '2026-03-11T08:00:00.000Z',
  completedAt: null,
  durationSeconds: null,
};

const nextLesson = {
  id: 4,
  slug: 'mein-tag',
  title: 'Mein Tag',
  description: 'Describe your daily routine from morning to night.',
  order: 4,
  estimatedMinutes: 25,
  status: 'IN_PROGRESS',
  bestScore: 80,
  level: { code: 'A0', title: 'First Steps' },
  module: { title: 'Alltag' },
  quiz: { id: 4, passingScore: 70, questionCount: 10 },
};

const levels = [
  {
    id: 1,
    code: 'A0',
    title: 'First Steps',
    subtitle: 'Start from zero',
    description: 'Your first German words and sentences.',
    totalLessons: 10,
    completedLessons: 8,
    inProgressLessons: 1,
    percentage: 80,
    moduleCount: 3,
    nextLesson: { slug: 'mein-tag', title: 'Mein Tag', status: 'IN_PROGRESS' },
  },
  {
    id: 2,
    code: 'A1',
    title: 'Everyday Life',
    subtitle: 'Handle daily life',
    description: 'Everyday situations at home, in shops and at work.',
    totalLessons: 15,
    completedLessons: 4,
    inProgressLessons: 0,
    percentage: 27,
    moduleCount: 4,
    nextLesson: { slug: 'einkaufen', title: 'Einkaufen', status: 'NOT_STARTED' },
  },
  {
    id: 3,
    code: 'A2',
    title: 'Growing Independence',
    subtitle: 'Go further',
    description: 'Longer conversations, opinions and plans.',
    totalLessons: 15,
    completedLessons: 0,
    inProgressLessons: 0,
    percentage: 0,
    moduleCount: 5,
    nextLesson: { slug: 'reisen', title: 'Reisen', status: 'NOT_STARTED' },
  },
];

const vocabulary = {
  total: 1132,
  reviewedCount: 40,
  newCount: 1092,
  dueCount: 3,
  learningCount: 25,
  masteredCount: 12,
};

const overview = {
  summary: {
    totalLessons: 40,
    completedLessons: 12,
    inProgressLessons: 1,
    lessonCompletionPercent: 30,
    totalQuizzes: 40,
    totalAttempts: 9,
    completedAttempts: 8,
    passedAttempts: 6,
    averageScore: 75,
    bestScore: 100,
    passRate: 75,
    reviewedVocabulary: 40,
    masteredVocabulary: 12,
    dueVocabulary: 3,
  },
  levels,
  vocabulary,
  nextLesson,
  recentAttempts: [passedAttempt, failedAttempt],
};

const historyMeta = {
  page: 1,
  pageSize: 10,
  total: 3,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
  status: null,
  statusCounts: { all: 3, completed: 2, inProgress: 1, abandoned: 0 },
};

const historyResponse = {
  attempts: [passedAttempt, inProgressAttempt, failedAttempt],
  meta: historyMeta,
};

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

function statCard(regionName, label) {
  const region = screen.getByRole('region', { name: regionName });
  return within(region).getByText(label).closest('.stat-card');
}

function buildManyAttempts(count) {
  return Array.from({ length: count }, (_, index) => ({
    ...passedAttempt,
    id: 300 + index,
    quizTitle: `Practice quiz ${index + 1}`,
    percentage: Math.max(40, 100 - index * 5),
    passed: index < 8,
    score: Math.max(4, 10 - Math.floor(index / 2)),
    correctAnswers: Math.max(4, 10 - Math.floor(index / 2)),
    completedAt: `2026-03-${String(20 - index).padStart(2, '0')}T10:00:00.000Z`,
    startedAt: `2026-03-${String(20 - index).padStart(2, '0')}T09:55:00.000Z`,
  }));
}

beforeEach(() => {
  vi.clearAllMocks();
  progressApi.getOverview.mockResolvedValue({ data: overview });
  progressApi.getQuizHistory.mockResolvedValue({ data: historyResponse });
});

describe('DashboardPage', () => {
  it('shows the next lesson, learning stats, level progress, vocabulary and recent attempts', async () => {
    renderAt('/dashboard', <DashboardPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /welcome back, mara/i })).toBeInTheDocument();
    expect(screen.getByText(/you have completed 12 of 40 lessons/i)).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /review 3 due cards/i })).toHaveAttribute('href', '/review');
    expect(screen.getByRole('link', { name: /open learning path/i })).toHaveAttribute('href', '/learn');
    expect(screen.getByRole('link', { name: /study hub/i })).toHaveAttribute('href', '/study-hub');

    const upNext = screen.getByRole('complementary', { name: /mein tag/i });
    expect(within(upNext).getByText('A0')).toBeInTheDocument();
    expect(within(upNext).getByText('Alltag')).toBeInTheDocument();
    expect(within(upNext).getByText('In progress')).toBeInTheDocument();
    expect(within(upNext).getByText('25 min')).toBeInTheDocument();
    expect(within(upNext).getByText('10-question quiz')).toBeInTheDocument();
    expect(within(upNext).getByText('Best 80%')).toBeInTheDocument();
    expect(within(upNext).getByRole('link', { name: /continue lesson/i })).toHaveAttribute(
      'href',
      '/lessons/mein-tag',
    );

    const lessonsCard = statCard('Learning summary', 'Lessons completed');
    expect(within(lessonsCard).getByText('12 of 40')).toBeInTheDocument();
    expect(within(lessonsCard).getByText('30% of the course · 1 in progress')).toBeInTheDocument();

    const averageCard = statCard('Learning summary', 'Quiz average');
    expect(within(averageCard).getByText('75%')).toBeInTheDocument();
    expect(within(averageCard).getByText('8 completed · best 100%')).toBeInTheDocument();

    const dueCard = statCard('Learning summary', 'Cards due now');
    expect(within(dueCard).getByText('3')).toBeInTheDocument();
    expect(within(dueCard).getByText('40 words reviewed')).toBeInTheDocument();

    const masteredCard = statCard('Learning summary', 'Words mastered');
    expect(within(masteredCard).getByText('12')).toBeInTheDocument();
    expect(within(masteredCard).getByText('of 1,132 dictionary words')).toBeInTheDocument();

    const levelPanel = screen.getByRole('region', { name: /level progress/i });
    expect(within(levelPanel).getByRole('link', { name: 'First Steps' })).toHaveAttribute('href', '/levels/A0');
    expect(within(levelPanel).getByText('8 of 10 lessons completed · 1 in progress')).toBeInTheDocument();
    expect(within(levelPanel).getByText('4 of 15 lessons completed · 4 modules')).toBeInTheDocument();
    expect(within(levelPanel).getByText('0 of 15 lessons completed · 5 modules')).toBeInTheDocument();
    const levelBars = within(levelPanel).getAllByRole('progressbar');
    expect(levelBars).toHaveLength(3);
    expect(levelBars[0]).toHaveAttribute('aria-valuenow', '80');
    expect(levelBars[1]).toHaveAttribute('aria-valuenow', '27');
    expect(levelBars[2]).toHaveAttribute('aria-valuenow', '0');

    const vocabPanel = screen.getByRole('region', { name: /^vocabulary$/i });
    expect(within(vocabPanel).getByText('cards due now').previousElementSibling).toHaveTextContent('3');
    expect(within(vocabPanel).getByText('40 of 1,132 words reviewed')).toBeInTheDocument();
    expect(within(vocabPanel).getByRole('progressbar', { name: /words reviewed/i })).toHaveAttribute(
      'aria-valuenow',
      '4',
    );
    expect(within(vocabPanel).getByText('New').closest('li')).toHaveTextContent('1,092');
    expect(within(vocabPanel).getByText('Learning').closest('li')).toHaveTextContent('25');
    expect(within(vocabPanel).getByText('Mastered').closest('li')).toHaveTextContent('12');
    expect(within(vocabPanel).getByRole('link', { name: /review due/i })).toHaveAttribute('href', '/review');
    expect(within(vocabPanel).getByRole('link', { name: /flashcards/i })).toHaveAttribute('href', '/flashcards');
    expect(within(vocabPanel).getByRole('link', { name: /dictionary/i })).toHaveAttribute('href', '/vocabulary');

    const passedArticle = screen.getByRole('article', { name: 'Hallo! Greetings quiz attempt' });
    expect(within(passedArticle).getByText('90%')).toBeInTheDocument();
    expect(within(passedArticle).getByText('Passed')).toBeInTheDocument();
    expect(within(passedArticle).getByText('Hallo! Greetings & goodbyes')).toBeInTheDocument();
    expect(
      within(passedArticle).getByText('9 of 10 correct · 9/10 points'),
    ).toBeInTheDocument();
    expect(within(passedArticle).getByText('4 min 30 sec')).toBeInTheDocument();
    expect(within(passedArticle).getByRole('link', { name: /review answers for hallo! greetings quiz/i })).toHaveAttribute(
      'href',
      '/quiz/results/101',
    );

    const failedArticle = screen.getByRole('article', { name: 'Zahlen quiz attempt' });
    expect(within(failedArticle).getByText('50%')).toBeInTheDocument();
    expect(within(failedArticle).getByText('Not passed')).toBeInTheDocument();
    expect(within(failedArticle).getByRole('link', { name: /review answers for zahlen quiz/i })).toHaveAttribute(
      'href',
      '/quiz/results/102',
    );

    expect(screen.getByRole('link', { name: /view all progress/i })).toHaveAttribute('href', '/progress');
    expect(progressApi.getQuizHistory).not.toHaveBeenCalled();
  });

  it('shows a start state for a brand-new learner with no quiz attempts or due cards', async () => {
    progressApi.getOverview.mockResolvedValue({
      data: {
        ...overview,
        summary: {
          ...overview.summary,
          completedLessons: 0,
          inProgressLessons: 0,
          lessonCompletionPercent: 0,
          totalAttempts: 0,
          completedAttempts: 0,
          passedAttempts: 0,
          averageScore: null,
          bestScore: null,
          passRate: null,
          reviewedVocabulary: 0,
          masteredVocabulary: 0,
          dueVocabulary: 0,
        },
        vocabulary: {
          total: 1132,
          reviewedCount: 0,
          newCount: 1132,
          dueCount: 0,
          learningCount: 0,
          masteredCount: 0,
        },
        nextLesson: {
          ...nextLesson,
          status: 'NOT_STARTED',
          bestScore: null,
        },
        recentAttempts: [],
      },
    });

    renderAt('/dashboard', <DashboardPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /welcome back, mara/i })).toBeInTheDocument();
    expect(screen.getByText(/your a0 path is ready when you are/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /due cards/i })).not.toBeInTheDocument();

    const upNext = screen.getByRole('complementary', { name: /mein tag/i });
    expect(within(upNext).getByText('Up next')).toBeInTheDocument();
    expect(within(upNext).queryByText('In progress')).not.toBeInTheDocument();
    expect(within(upNext).getByRole('link', { name: /start next lesson/i })).toHaveAttribute(
      'href',
      '/lessons/mein-tag',
    );

    expect(statCard('Learning summary', 'Quiz average')).toHaveTextContent('—');
    expect(statCard('Learning summary', 'Quiz average')).toHaveTextContent('No completed quizzes yet');
    expect(statCard('Learning summary', 'Cards due now')).toHaveTextContent('0');

    const vocabPanel = screen.getByRole('region', { name: /^vocabulary$/i });
    expect(within(vocabPanel).getByText('cards due now').previousElementSibling).toHaveTextContent('0');

    expect(screen.getByText('No quiz attempts yet')).toBeInTheDocument();
    expect(
      screen.getByText(/every lesson ends with a short quiz/i),
    ).toBeInTheDocument();
  });

  it('celebrates a completed path when no next lesson remains', async () => {
    progressApi.getOverview.mockResolvedValue({
      data: {
        ...overview,
        summary: {
          ...overview.summary,
          completedLessons: 40,
          inProgressLessons: 0,
          lessonCompletionPercent: 100,
          dueVocabulary: 0,
        },
        vocabulary: { ...vocabulary, dueCount: 0 },
        nextLesson: null,
        levels: levels.map((level) => ({
          ...level,
          completedLessons: level.totalLessons,
          inProgressLessons: 0,
          percentage: 100,
          nextLesson: null,
        })),
      },
    });

    renderAt('/dashboard', <DashboardPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /welcome back, mara/i })).toBeInTheDocument();
    expect(screen.getByText(/you have completed every lesson from a0 to a2/i)).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: /every lesson is complete/i })).toBeInTheDocument();
    expect(screen.getByText(/you have finished the whole a0 → a2 path/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /start next lesson/i })).not.toBeInTheDocument();

    const learnLinks = screen.getAllByRole('link', { name: /open learning path/i });
    expect(learnLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of learnLinks) {
      expect(link).toHaveAttribute('href', '/learn');
    }
  });

  it('shows an error state and retries loading the dashboard', async () => {
    const browser = userEvent.setup();
    progressApi.getOverview.mockRejectedValueOnce({
      response: { data: { error: { message: 'Dashboard service unavailable' } } },
    });

    renderAt('/dashboard', <DashboardPage />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('We could not load your dashboard')).toBeInTheDocument();
    expect(within(alert).getByText('Dashboard service unavailable')).toBeInTheDocument();

    await browser.click(within(alert).getByRole('button', { name: /try again/i }));

    expect(await screen.findByRole('heading', { level: 1, name: /welcome back, mara/i })).toBeInTheDocument();
    expect(progressApi.getOverview).toHaveBeenCalledTimes(2);
  });
});

describe('ProgressPage', () => {
  it('shows course, quiz and vocabulary overview with quiz history', async () => {
    renderAt('/progress', <ProgressPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /your progress/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /learning path/i })).toHaveAttribute('href', '/learn');

    const lessonsCard = statCard('Progress summary', 'Lessons completed');
    expect(within(lessonsCard).getByText('12 of 40')).toBeInTheDocument();
    expect(within(lessonsCard).getByText('30% of the course · 1 in progress')).toBeInTheDocument();

    const averageCard = statCard('Progress summary', 'Quiz average');
    expect(within(averageCard).getByText('75%')).toBeInTheDocument();
    expect(within(averageCard).getByText('Best 100% · 8 completed')).toBeInTheDocument();

    const passCard = statCard('Progress summary', 'Quiz pass rate');
    expect(within(passCard).getByText('75%')).toBeInTheDocument();
    expect(within(passCard).getByText('6 of 8 attempts passed')).toBeInTheDocument();

    const masteredCard = statCard('Progress summary', 'Words mastered');
    expect(within(masteredCard).getByText('12')).toBeInTheDocument();
    expect(within(masteredCard).getByText('40 of 1,132 words reviewed')).toBeInTheDocument();

    const levelPanel = screen.getByRole('region', { name: /lesson progress by level/i });
    expect(within(levelPanel).getByRole('heading', { name: 'First Steps' })).toBeInTheDocument();
    expect(within(levelPanel).getByRole('heading', { name: 'Everyday Life' })).toBeInTheDocument();
    expect(within(levelPanel).getByRole('heading', { name: 'Growing Independence' })).toBeInTheDocument();
    expect(within(levelPanel).getByRole('progressbar', { name: '8 of 10 lessons completed' })).toHaveAttribute(
      'aria-valuenow',
      '80',
    );
    expect(within(levelPanel).getByText('In progress:')).toBeInTheDocument();
    expect(within(levelPanel).getByRole('link', { name: /continue lesson/i })).toHaveAttribute(
      'href',
      '/lessons/mein-tag',
    );
    const nextLessonLinks = within(levelPanel).getAllByRole('link', { name: /open next lesson/i });
    expect(nextLessonLinks).toHaveLength(2);
    expect(nextLessonLinks[0]).toHaveAttribute('href', '/lessons/einkaufen');
    expect(nextLessonLinks[1]).toHaveAttribute('href', '/lessons/reisen');
    expect(within(levelPanel).getAllByRole('link', { name: /level overview/i })).toHaveLength(3);

    const vocabPanel = screen.getByRole('region', { name: /vocabulary mastery/i });
    expect(within(vocabPanel).getByText('4%')).toBeInTheDocument();
    expect(within(vocabPanel).getByText('40 of 1,132 dictionary words reviewed')).toBeInTheDocument();
    expect(within(vocabPanel).getByRole('progressbar', { name: 'Words reviewed' })).toHaveAttribute(
      'aria-valuenow',
      '4',
    );
    expect(within(vocabPanel).getByText('Due now').closest('li')).toHaveTextContent('3');
    expect(within(vocabPanel).getByText('Learning').closest('li')).toHaveTextContent('25');
    expect(within(vocabPanel).getByText('Mastered').closest('li')).toHaveTextContent('12');
    expect(within(vocabPanel).getByText('New').closest('li')).toHaveTextContent('1,092');
    expect(within(vocabPanel).getByRole('link', { name: /review due/i })).toHaveAttribute('href', '/review');
    expect(within(vocabPanel).getByRole('link', { name: /flashcards/i })).toHaveAttribute('href', '/flashcards');
    expect(within(vocabPanel).getByRole('link', { name: /dictionary/i })).toHaveAttribute('href', '/vocabulary');

    expect(progressApi.getQuizHistory).toHaveBeenCalledWith({ page: 1, pageSize: 10 });

    const historyPanel = screen.getByRole('region', { name: /quiz history/i });
    expect(within(historyPanel).getByRole('tab', { name: /all/i })).toHaveAttribute('aria-selected', 'true');
    expect(within(historyPanel).getByRole('tab', { name: /completed/i })).toHaveTextContent('2');
    expect(within(historyPanel).getByRole('tab', { name: /in progress/i })).toHaveTextContent('1');
    expect(within(historyPanel).getByRole('tab', { name: /abandoned/i })).toHaveTextContent('0');

    const passedArticle = within(historyPanel).getByRole('article', { name: 'Hallo! Greetings quiz attempt' });
    expect(within(passedArticle).getByText('Passed')).toBeInTheDocument();
    expect(within(passedArticle).getByRole('link', { name: /review answers for hallo! greetings quiz/i })).toHaveAttribute(
      'href',
      '/quiz/results/101',
    );

    const progressArticle = within(historyPanel).getByRole('article', { name: 'Im Café quiz attempt' });
    expect(within(progressArticle).getByText('In progress')).toBeInTheDocument();
    expect(within(progressArticle).getByText('—')).toBeInTheDocument();
    expect(within(progressArticle).getByRole('link', { name: /view details for im café quiz/i })).toHaveAttribute(
      'href',
      '/quiz/results/103',
    );

    expect(within(historyPanel).getByText('Showing 1–3 of 3 attempts')).toBeInTheDocument();
    expect(within(historyPanel).getByText('Page 1 of 1')).toBeInTheDocument();
    expect(within(historyPanel).getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(within(historyPanel).getByRole('button', { name: /next/i })).toBeDisabled();
  });

  it('paginates quiz history and filters by status, resetting to page one', async () => {
    const browser = userEvent.setup();
    const manyAttempts = buildManyAttempts(12);
    let requestLog = [];

    progressApi.getQuizHistory.mockImplementation((params = {}) => {
      requestLog.push(params);
      const status = params.status || 'ALL';
      const page = params.page || 1;
      const statusCounts = { all: 12, completed: 10, inProgress: 1, abandoned: 1 };
      const metaBase = { page, pageSize: 10, status: status === 'ALL' ? null : status, statusCounts };

      if (status === 'COMPLETED') {
        return Promise.resolve({
          data: {
            attempts: manyAttempts.slice(0, 10).map((attempt) => ({ ...attempt, status: 'COMPLETED' })),
            meta: { ...metaBase, total: 10, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
          },
        });
      }
      if (status === 'IN_PROGRESS') {
        return Promise.resolve({
          data: {
            attempts: [],
            meta: { ...metaBase, total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
          },
        });
      }
      if (status === 'ABANDONED') {
        return Promise.resolve({
          data: {
            attempts: [],
            meta: { ...metaBase, total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
          },
        });
      }

      const items = page === 1 ? manyAttempts.slice(0, 10) : manyAttempts.slice(10);
      return Promise.resolve({
        data: {
          attempts: items,
          meta: {
            ...metaBase,
            total: 12,
            totalPages: 2,
            hasNextPage: page < 2,
            hasPreviousPage: page > 1,
          },
        },
      });
    });

    renderAt('/progress', <ProgressPage />);
    await screen.findByRole('heading', { level: 1, name: /your progress/i });

    const historyPanel = screen.getByRole('region', { name: /quiz history/i });
    expect(await within(historyPanel).findByText('Showing 1–10 of 12 attempts')).toBeInTheDocument();
    expect(within(historyPanel).getByText('Page 1 of 2')).toBeInTheDocument();
    expect(within(historyPanel).getByRole('button', { name: /previous/i })).toBeDisabled();
    expect(within(historyPanel).getByRole('button', { name: /next/i })).toBeEnabled();
    expect(within(historyPanel).getByRole('article', { name: 'Practice quiz 1 attempt' })).toBeInTheDocument();

    await browser.click(within(historyPanel).getByRole('button', { name: /next/i }));

    expect(await within(historyPanel).findByText('Showing 11–12 of 12 attempts')).toBeInTheDocument();
    expect(within(historyPanel).getByText('Page 2 of 2')).toBeInTheDocument();
    expect(within(historyPanel).getByRole('button', { name: /previous/i })).toBeEnabled();
    expect(within(historyPanel).getByRole('button', { name: /next/i })).toBeDisabled();
    expect(within(historyPanel).getByRole('article', { name: 'Practice quiz 11 attempt' })).toBeInTheDocument();
    expect(progressApi.getQuizHistory).toHaveBeenLastCalledWith({ page: 2, pageSize: 10 });

    await browser.click(within(historyPanel).getByRole('tab', { name: /completed/i }));

    await waitFor(() => {
      expect(progressApi.getQuizHistory).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 10,
        status: 'COMPLETED',
      });
    });
    expect(within(historyPanel).getByRole('tab', { name: /completed/i })).toHaveAttribute('aria-selected', 'true');
    expect(await within(historyPanel).findByText('Showing 1–10 of 10 attempts')).toBeInTheDocument();
    expect(within(historyPanel).getByText('Page 1 of 1')).toBeInTheDocument();

    await browser.click(within(historyPanel).getByRole('tab', { name: /in progress/i }));

    expect(await within(historyPanel).findByText('No in progress attempts')).toBeInTheDocument();
    expect(
      within(historyPanel).getByText(/nothing matches this filter right now/i),
    ).toBeInTheDocument();
    expect(progressApi.getQuizHistory).toHaveBeenLastCalledWith({
      page: 1,
      pageSize: 10,
      status: 'IN_PROGRESS',
    });

    await browser.click(within(historyPanel).getByRole('button', { name: /show all attempts/i }));

    expect(await within(historyPanel).findByText('Showing 1–10 of 12 attempts')).toBeInTheDocument();
    expect(progressApi.getQuizHistory).toHaveBeenLastCalledWith({ page: 1, pageSize: 10 });
    expect(within(historyPanel).getByRole('tab', { name: /all/i })).toHaveAttribute('aria-selected', 'true');

    const nonAllRequests = requestLog.filter((params) => params.status);
    expect(nonAllRequests.every((params) => params.page === 1)).toBe(true);
  });

  it('shows an empty history state for a new learner with a link to the first lesson', async () => {
    progressApi.getOverview.mockResolvedValue({
      data: {
        ...overview,
        summary: {
          ...overview.summary,
          completedLessons: 0,
          inProgressLessons: 0,
          lessonCompletionPercent: 0,
          totalAttempts: 0,
          completedAttempts: 0,
          passedAttempts: 0,
          averageScore: null,
          bestScore: null,
          passRate: null,
          reviewedVocabulary: 0,
          masteredVocabulary: 0,
          dueVocabulary: 0,
        },
        vocabulary: {
          total: 1132,
          reviewedCount: 0,
          newCount: 1132,
          dueCount: 0,
          learningCount: 0,
          masteredCount: 0,
        },
        nextLesson: { ...nextLesson, slug: 'hallo-greetings', title: 'Hallo! Greetings & goodbyes', status: 'NOT_STARTED' },
      },
    });
    progressApi.getQuizHistory.mockResolvedValue({
      data: {
        attempts: [],
        meta: {
          page: 1,
          pageSize: 10,
          total: 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
          status: null,
          statusCounts: { all: 0, completed: 0, inProgress: 0, abandoned: 0 },
        },
      },
    });

    renderAt('/progress', <ProgressPage />);

    expect(await screen.findByRole('heading', { level: 1, name: /your progress/i })).toBeInTheDocument();
    const historyPanel = screen.getByRole('region', { name: /quiz history/i });
    expect(await within(historyPanel).findByText('No quiz attempts yet')).toBeInTheDocument();
    expect(within(historyPanel).getByText(/every lesson ends with a short quiz/i)).toBeInTheDocument();
    expect(within(historyPanel).getByRole('link', { name: /start your first lesson/i })).toHaveAttribute(
      'href',
      '/lessons/hallo-greetings',
    );

    expect(statCard('Progress summary', 'Quiz average')).toHaveTextContent('—');
    expect(statCard('Progress summary', 'Quiz pass rate')).toHaveTextContent('—');
    expect(statCard('Progress summary', 'Quiz pass rate')).toHaveTextContent('Pass mark is 70%');
  });

  it('recovers from overview and history errors using retry buttons', async () => {
    const browser = userEvent.setup();
    progressApi.getOverview.mockRejectedValueOnce({
      response: { data: { error: { message: 'Progress service unavailable' } } },
    });

    const view = renderAt('/progress', <ProgressPage />);
    const overviewAlert = await screen.findByRole('alert');
    expect(within(overviewAlert).getByText('We could not load your progress')).toBeInTheDocument();
    expect(within(overviewAlert).getByText('Progress service unavailable')).toBeInTheDocument();

    await browser.click(within(overviewAlert).getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { level: 1, name: /your progress/i })).toBeInTheDocument();

    view.unmount();

    progressApi.getOverview.mockResolvedValue({ data: overview });
    progressApi.getQuizHistory.mockClear();
    progressApi.getQuizHistory.mockRejectedValueOnce({
      response: { data: { error: { message: 'History service unavailable' } } },
    });

    renderAt('/progress', <ProgressPage />);
    expect(await screen.findByRole('heading', { level: 1, name: /your progress/i })).toBeInTheDocument();

    const historyPanel = screen.getByRole('region', { name: /quiz history/i });
    const historyAlert = await within(historyPanel).findByRole('alert');
    expect(within(historyAlert).getByText('We could not load your quiz history')).toBeInTheDocument();
    expect(within(historyAlert).getByText('History service unavailable')).toBeInTheDocument();

    await browser.click(within(historyAlert).getByRole('button', { name: /try again/i }));

    expect(await within(historyPanel).findByRole('article', { name: 'Hallo! Greetings quiz attempt' })).toBeInTheDocument();
    expect(progressApi.getQuizHistory).toHaveBeenCalledTimes(2);
  });
});
