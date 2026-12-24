import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { authApi } from '../src/api/auth.api.js';
import { vocabularyApi } from '../src/api/vocabulary.api.js';
import { progressApi } from '../src/api/progress.api.js';

vi.mock('../src/api/auth.api.js', () => ({
  authApi: {
    getMe: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../src/api/vocabulary.api.js', () => ({
  vocabularyApi: {
    getSummary: vi.fn(),
  },
}));

vi.mock('../src/api/progress.api.js', () => ({
  progressApi: {
    getOverview: vi.fn(),
    getQuizHistory: vi.fn(),
  },
}));

const learner = {
  id: 7,
  name: 'Mara Vogel',
  email: 'mara@example.com',
  createdAt: '2026-01-01T10:00:00.000Z',
};

const emptyOverview = {
  summary: {
    totalLessons: 40,
    completedLessons: 0,
    inProgressLessons: 0,
    lessonCompletionPercent: 0,
    totalQuizzes: 40,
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
  levels: [],
  vocabulary: {
    total: 1132,
    reviewedCount: 0,
    newCount: 1132,
    dueCount: 0,
    learningCount: 0,
    masteredCount: 0,
  },
  nextLesson: null,
  recentAttempts: [],
};

function renderApp(initialPath = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialPath]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  authApi.getMe.mockRejectedValue({ response: { status: 401 } });
  authApi.logout.mockResolvedValue({ data: { message: 'Signed out successfully' } });
  vocabularyApi.getSummary.mockResolvedValue({ data: { summary: { dueCount: 0 } } });
  progressApi.getOverview.mockResolvedValue({ data: emptyOverview });
});

describe('authentication flow', () => {
  it('redirects anonymous visitors away from protected pages', async () => {
    renderApp('/dashboard');

    expect(await screen.findByRole('heading', { name: /log in to deutschpath/i })).toBeInTheDocument();
  });

  it('restores a session from the cookie and renders the dashboard', async () => {
    authApi.getMe.mockResolvedValue({ data: { user: learner } });
    renderApp('/dashboard');

    expect(await screen.findByRole('heading', { name: /welcome back, mara/i })).toBeInTheDocument();
    expect(screen.getByText('Mara Vogel')).toBeInTheDocument();
  });

  it('logs in with email and password and opens the dashboard', async () => {
    const browser = userEvent.setup();
    authApi.login.mockResolvedValue({ data: { user: learner } });
    renderApp('/login');

    await browser.type(await screen.findByLabelText(/email address/i), 'mara@example.com');
    await browser.type(screen.getByLabelText(/^password$/i), 'German123');
    await browser.click(screen.getByRole('button', { name: /^log in$/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({ email: 'mara@example.com', password: 'German123' });
    });
    expect(await screen.findByRole('heading', { name: /welcome back, mara/i })).toBeInTheDocument();
  });

  it('shows the server error when credentials are rejected', async () => {
    const browser = userEvent.setup();
    authApi.login.mockRejectedValue({
      response: { status: 401, data: { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } } },
    });
    renderApp('/login');

    await browser.type(await screen.findByLabelText(/email address/i), 'mara@example.com');
    await browser.type(screen.getByLabelText(/^password$/i), 'Wrong1234');
    await browser.click(screen.getByRole('button', { name: /^log in$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('validates the registration form before calling the API', async () => {
    const browser = userEvent.setup();
    renderApp('/register');

    await browser.type(await screen.findByLabelText(/your name/i), 'Mara Vogel');
    await browser.type(screen.getByLabelText(/email address/i), 'mara@example.com');
    await browser.type(screen.getByLabelText(/^password$/i), 'German123');
    await browser.type(screen.getByLabelText(/confirm password/i), 'German124');
    await browser.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('registers a new learner and opens the dashboard', async () => {
    const browser = userEvent.setup();
    authApi.register.mockResolvedValue({ data: { user: learner } });
    renderApp('/register');

    await browser.type(await screen.findByLabelText(/your name/i), '  Mara Vogel  ');
    await browser.type(screen.getByLabelText(/email address/i), 'mara@example.com');
    await browser.type(screen.getByLabelText(/^password$/i), 'German123');
    await browser.type(screen.getByLabelText(/confirm password/i), 'German123');
    await browser.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith({
        name: 'Mara Vogel',
        email: 'mara@example.com',
        password: 'German123',
      });
    });
    expect(await screen.findByRole('heading', { name: /welcome back, mara/i })).toBeInTheDocument();
  });

  it('redirects signed-in users away from public-only pages', async () => {
    authApi.getMe.mockResolvedValue({ data: { user: learner } });
    renderApp('/login');

    expect(await screen.findByRole('heading', { name: /welcome back, mara/i })).toBeInTheDocument();
  });

  it('shows the due review count in the layout and refreshes it after reviews', async () => {
    authApi.getMe.mockResolvedValue({ data: { user: learner } });
    vocabularyApi.getSummary.mockResolvedValue({ data: { summary: { dueCount: 3 } } });
    renderApp('/dashboard');

    expect(await screen.findByLabelText('3 cards due')).toHaveTextContent('3');
    expect(screen.getByRole('link', { name: /review due: 3 cards/i })).toHaveAttribute('href', '/review');

    vocabularyApi.getSummary.mockResolvedValue({ data: { summary: { dueCount: 0 } } });
    act(() => {
      window.dispatchEvent(new CustomEvent('deutschpath:vocab-updated'));
    });

    await waitFor(() => {
      expect(screen.queryByLabelText(/cards due/i)).not.toBeInTheDocument();
    });
    const reviewLinks = screen.getAllByRole('link', { name: /^review due$/i });
    expect(reviewLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of reviewLinks) {
      expect(link).toHaveAttribute('href', '/review');
    }
  });

  it('signs out, clears the session and returns to the login page', async () => {
    const browser = userEvent.setup();
    authApi.getMe.mockResolvedValue({ data: { user: learner } });
    renderApp('/dashboard');

    await browser.click(await screen.findByRole('button', { name: /sign out/i }));

    await waitFor(() => expect(authApi.logout).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: /log in to deutschpath/i })).toBeInTheDocument();
  });
});
