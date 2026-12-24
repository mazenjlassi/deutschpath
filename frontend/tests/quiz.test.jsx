import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { courseApi } from '../src/api/course.api.js';
import { quizApi } from '../src/api/quiz.api.js';
import QuizPage from '../src/pages/QuizPage.jsx';
import ResultPage from '../src/pages/ResultPage.jsx';

vi.mock('../src/api/course.api.js', () => ({
  courseApi: {
    getLesson: vi.fn(),
  },
}));

vi.mock('../src/api/quiz.api.js', () => ({
  quizApi: {
    startAttempt: vi.fn(),
    answerQuestion: vi.fn(),
    submitAttempt: vi.fn(),
    getAttempt: vi.fn(),
  },
}));

const lesson = {
  id: 1,
  slug: 'hallo-und-guten-tag',
  title: 'Hallo! Greetings and goodbyes',
  level: { id: 1, code: 'A0', title: 'First Steps' },
  quiz: {
    id: 11,
    title: 'Hallo! — Final quiz',
    description: 'Greetings, introductions and polite phrases.',
    passingScore: 70,
    questionCount: 5,
  },
};

const quizSummary = {
  id: 11,
  title: 'Hallo! — Final quiz',
  description: 'Greetings, introductions and polite phrases.',
  passingScore: 70,
  lesson: { id: 1, slug: 'hallo-und-guten-tag', title: 'Hallo! Greetings and goodbyes' },
};

const questions = [
  {
    id: 101,
    type: 'SINGLE_CHOICE',
    prompt: 'Choose the correct article: ___ Tisch.',
    context: null,
    points: 1,
    order: 1,
    options: [
      { id: 1, text: 'der', order: 1 },
      { id: 2, text: 'die', order: 2 },
      { id: 3, text: 'das', order: 3 },
      { id: 4, text: 'den', order: 4 },
    ],
  },
  {
    id: 102,
    type: 'MULTIPLE_CHOICE',
    prompt: 'Which words are nouns?',
    context: null,
    points: 1,
    order: 2,
    options: [
      { id: 11, text: 'Tisch', order: 1 },
      { id: 12, text: 'Buch', order: 2 },
      { id: 13, text: 'gehen', order: 3 },
      { id: 14, text: 'schnell', order: 4 },
    ],
  },
  {
    id: 103,
    type: 'FILL_BLANK',
    prompt: 'Ich ___ aus Tunesien. (kommen)',
    context: null,
    points: 1,
    order: 3,
  },
  {
    id: 104,
    type: 'TRANSLATION_EN_DE',
    prompt: 'I am learning German.',
    context: null,
    points: 1,
    order: 4,
  },
  {
    id: 105,
    type: 'SENTENCE_CONSTRUCTION',
    prompt: 'Build the sentence: “I drink water.”',
    context: null,
    points: 1,
    order: 5,
    wordBank: ['Ich', 'trinke', 'Wasser'],
  },
];

const attempt = {
  id: 42,
  quizId: 11,
  status: 'IN_PROGRESS',
  score: null,
  totalPoints: 5,
  correctAnswers: null,
  totalQuestions: 5,
  percentage: null,
  passed: null,
  startedAt: '2026-12-22T10:00:00.000Z',
  completedAt: null,
  quiz: quizSummary,
  questions,
};

const feedbackByQuestion = {
  101: {
    questionId: 101,
    isCorrect: false,
    pointsEarned: 0,
    explanation: 'Tisch is masculine, so the article is der.',
    correctOptions: [{ id: 1, text: 'der' }],
    acceptedAnswers: [],
    response: { optionId: 2, text: 'die' },
  },
  102: {
    questionId: 102,
    isCorrect: true,
    pointsEarned: 1,
    explanation: 'Tisch and Buch are nouns; gehen is a verb and schnell is an adjective.',
    correctOptions: [
      { id: 11, text: 'Tisch' },
      { id: 12, text: 'Buch' },
    ],
    acceptedAnswers: [],
    response: { optionIds: [11, 12], texts: ['Tisch', 'Buch'] },
  },
  103: {
    questionId: 103,
    isCorrect: true,
    pointsEarned: 1,
    explanation: 'The ich-form of kommen is komme.',
    correctOptions: [],
    acceptedAnswers: ['komme'],
    response: { text: 'komme' },
  },
  104: {
    questionId: 104,
    isCorrect: true,
    pointsEarned: 1,
    explanation: 'Use the present tense: Ich lerne Deutsch.',
    correctOptions: [],
    acceptedAnswers: ['Ich lerne Deutsch', 'Ich lerne Deutsch.'],
    response: { text: 'Ich lerne Deutsch' },
  },
  105: {
    questionId: 105,
    isCorrect: true,
    pointsEarned: 1,
    explanation: 'Subject + verb + object: Ich trinke Wasser.',
    correctOptions: [],
    acceptedAnswers: ['Ich trinke Wasser.'],
    response: { tokens: ['Ich', 'trinke', 'Wasser'] },
  },
};

const completedAttempt = {
  id: 42,
  quizId: 11,
  status: 'COMPLETED',
  score: 4,
  totalPoints: 5,
  correctAnswers: 4,
  totalQuestions: 5,
  percentage: 80,
  passed: true,
  passingScore: 70,
  startedAt: '2026-12-22T10:00:00.000Z',
  completedAt: '2026-12-22T10:04:30.000Z',
  quiz: quizSummary,
  review: questions.map((question) => ({
    question: {
      id: question.id,
      order: question.order,
      type: question.type,
      prompt: question.prompt,
      points: question.points,
      wordBank: question.wordBank || null,
    },
    response: feedbackByQuestion[question.id].response,
    isCorrect: feedbackByQuestion[question.id].isCorrect,
    pointsEarned: feedbackByQuestion[question.id].pointsEarned,
    explanation: feedbackByQuestion[question.id].explanation,
    correctOptions: feedbackByQuestion[question.id].correctOptions,
    acceptedAnswers: feedbackByQuestion[question.id].acceptedAnswers,
  })),
};

function renderQuizRoutes(initialEntry = '/lessons/hallo-und-guten-tag/quiz') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/lessons/:slug/quiz" element={<QuizPage />} />
        <Route path="/quiz/results/:attemptId" element={<ResultPage />} />
        <Route path="/lessons/:slug" element={<p>Lesson page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  courseApi.getLesson.mockResolvedValue({ data: { lesson } });
  quizApi.startAttempt.mockResolvedValue({ data: { attempt } });
  quizApi.answerQuestion.mockImplementation((attemptId, payload) =>
    Promise.resolve({
      data: {
        answer: feedbackByQuestion[payload.questionId],
        progress: { answered: 1, total: 5 },
      },
    }),
  );
  quizApi.submitAttempt.mockResolvedValue({ data: { attempt: completedAttempt } });
  quizApi.getAttempt.mockResolvedValue({ data: { attempt: completedAttempt } });
});

describe('QuizPage', () => {
  it('walks through all five question types, shows feedback and lands on the result review', async () => {
    const browser = userEvent.setup();
    renderQuizRoutes();

    expect(await screen.findByRole('heading', { level: 1, name: 'Hallo! — Final quiz' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: /choose the correct article/i })).toBeInTheDocument();
    expect(quizApi.startAttempt).toHaveBeenCalledWith(11);
    expect(screen.getByText('Question 1 of 5')).toBeInTheDocument();

    // 1. Single choice – answer wrongly, then read the explanation.
    await browser.click(screen.getByRole('radio', { name: 'die' }));
    await browser.click(screen.getByRole('button', { name: /check answer/i }));

    expect(await screen.findByText('Not quite')).toBeInTheDocument();
    expect(screen.getByText('Tisch is masculine, so the article is der.')).toBeInTheDocument();
    expect(screen.getByText(/Correct answer:/).closest('p')).toHaveTextContent('Correct answer: der');
    expect(quizApi.answerQuestion).toHaveBeenCalledWith(42, {
      questionId: 101,
      response: { optionId: 2 },
    });
    expect(screen.getByRole('radio', { name: 'der' })).toBeDisabled();

    await browser.click(screen.getByRole('button', { name: /next question/i }));

    // 2. Multiple choice.
    expect(await screen.findByRole('heading', { level: 2, name: 'Which words are nouns?' })).toBeInTheDocument();
    await browser.click(screen.getByRole('checkbox', { name: 'Tisch' }));
    await browser.click(screen.getByRole('checkbox', { name: 'Buch' }));
    await browser.click(screen.getByRole('button', { name: /check answer/i }));

    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(screen.getByText('+1 point')).toBeInTheDocument();
    expect(quizApi.answerQuestion).toHaveBeenLastCalledWith(42, {
      questionId: 102,
      response: { optionIds: [11, 12] },
    });
    await browser.click(screen.getByRole('button', { name: /next question/i }));

    // 3. Fill in the blank.
    expect(await screen.findByRole('heading', { level: 2, name: /Ich ___ aus Tunesien/i })).toBeInTheDocument();
    await browser.type(screen.getByLabelText('Your answer'), '  komme ');
    await browser.click(screen.getByRole('button', { name: /check answer/i }));

    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(quizApi.answerQuestion).toHaveBeenLastCalledWith(42, {
      questionId: 103,
      response: { text: 'komme' },
    });
    await browser.click(screen.getByRole('button', { name: /next question/i }));

    // 4. Translation into German.
    expect(await screen.findByRole('heading', { level: 2, name: 'I am learning German.' })).toBeInTheDocument();
    await browser.type(screen.getByLabelText('Your German translation'), 'Ich lerne Deutsch');
    await browser.click(screen.getByRole('button', { name: /check answer/i }));

    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(screen.getByText(/Ich lerne Deutsch \/ Ich lerne Deutsch\./)).toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: /next question/i }));

    // 5. Sentence construction.
    expect(await screen.findByRole('heading', { level: 2, name: /I drink water/i })).toBeInTheDocument();
    const wordBank = screen.getByRole('group', { name: 'Word bank' });
    await browser.click(within(wordBank).getByRole('button', { name: 'Ich' }));
    await browser.click(within(wordBank).getByRole('button', { name: 'trinke' }));
    await browser.click(within(wordBank).getByRole('button', { name: 'Wasser' }));
    expect(screen.getByRole('button', { name: 'Remove “Ich” from position 1' })).toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: /check answer/i }));

    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(quizApi.answerQuestion).toHaveBeenLastCalledWith(42, {
      questionId: 105,
      response: { tokens: ['Ich', 'trinke', 'Wasser'] },
    });

    // Submit and navigate to the results page.
    await browser.click(screen.getByRole('button', { name: /see my results/i }));
    await waitFor(() => expect(quizApi.submitAttempt).toHaveBeenCalledWith(42));

    expect(await screen.findByRole('heading', { level: 1, name: 'Passed — gut gemacht!' })).toBeInTheDocument();
    expect(quizApi.getAttempt).toHaveBeenCalledWith('42');
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('4 of 5 correct')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(screen.getByText(/Tisch is masculine, so the article is der\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /retake quiz/i })).toHaveAttribute(
      'href',
      '/lessons/hallo-und-guten-tag/quiz',
    );
  });

  it('lets learners remove and re-add sentence tokens before checking', async () => {
    const browser = userEvent.setup();
    const sentenceOnlyAttempt = {
      ...attempt,
      totalQuestions: 1,
      totalPoints: 1,
      questions: [questions[4]],
    };
    quizApi.startAttempt.mockResolvedValue({ data: { attempt: sentenceOnlyAttempt } });
    renderQuizRoutes();

    const wordBank = await screen.findByRole('group', { name: 'Word bank' });
    await browser.click(within(wordBank).getByRole('button', { name: 'Wasser' }));
    await browser.click(within(wordBank).getByRole('button', { name: 'Ich' }));
    expect(screen.getByRole('button', { name: 'Remove “Wasser” from position 1' })).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: 'Remove “Wasser” from position 1' }));
    expect(screen.queryByRole('button', { name: /Remove “Wasser”/ })).not.toBeInTheDocument();

    await browser.click(within(wordBank).getByRole('button', { name: 'trinke' }));
    await browser.click(within(wordBank).getByRole('button', { name: 'Wasser' }));
    await browser.click(screen.getByRole('button', { name: /check answer/i }));

    expect(await screen.findByText('Correct!')).toBeInTheDocument();
    expect(quizApi.answerQuestion).toHaveBeenCalledWith(42, {
      questionId: 105,
      response: { tokens: ['Ich', 'trinke', 'Wasser'] },
    });
  });

  it('validates empty answers locally and retries starting the quiz after an error', async () => {
    const browser = userEvent.setup();
    quizApi.startAttempt.mockRejectedValueOnce({
      response: { data: { error: { message: 'The quiz service is taking a short break.' } } },
    });
    renderQuizRoutes();

    expect(await screen.findByRole('alert')).toHaveTextContent('The quiz service is taking a short break.');
    await browser.click(screen.getByRole('button', { name: /try again/i }));

    expect(
      await screen.findByRole('heading', { level: 2, name: /choose the correct article/i }),
    ).toBeInTheDocument();
    expect(courseApi.getLesson).toHaveBeenCalledTimes(2);
    expect(quizApi.startAttempt).toHaveBeenCalledTimes(2);

    await browser.click(screen.getByRole('button', { name: /check answer/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose one option before checking your answer.');
    expect(quizApi.answerQuestion).not.toHaveBeenCalled();

    await browser.click(screen.getByRole('radio', { name: 'die' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await browser.click(screen.getByRole('button', { name: /check answer/i }));
    expect(await screen.findByText('Not quite')).toBeInTheDocument();
    expect(quizApi.answerQuestion).toHaveBeenCalledTimes(1);
  });

  it('keeps the learner on the last question when submitting fails and lets them retry', async () => {
    const browser = userEvent.setup();
    const singleAttempt = {
      ...attempt,
      totalQuestions: 1,
      totalPoints: 1,
      questions: [questions[0]],
    };
    quizApi.startAttempt.mockResolvedValue({ data: { attempt: singleAttempt } });
    quizApi.answerQuestion.mockResolvedValue({
      data: {
        answer: {
          questionId: 101,
          isCorrect: true,
          pointsEarned: 1,
          explanation: 'Tisch is masculine, so the article is der.',
          correctOptions: [{ id: 1, text: 'der' }],
          acceptedAnswers: [],
          response: { optionId: 1, text: 'der' },
        },
        progress: { answered: 1, total: 1 },
      },
    });
    quizApi.submitAttempt.mockRejectedValueOnce({
      response: { data: { error: { message: 'We could not save the attempt. Please retry.' } } },
    });
    quizApi.submitAttempt.mockResolvedValueOnce({ data: { attempt: { ...completedAttempt, id: 77 } } });
    quizApi.getAttempt.mockResolvedValue({
      data: { attempt: { ...completedAttempt, id: 77, percentage: 100, score: 1, correctAnswers: 1 } },
    });

    renderQuizRoutes();

    await browser.click(await screen.findByRole('radio', { name: 'der' }));
    await browser.click(screen.getByRole('button', { name: /check answer/i }));
    expect(await screen.findByText('Correct!')).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: /see my results/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not save the attempt. Please retry.');
    expect(screen.getByRole('heading', { level: 2, name: /choose the correct article/i })).toBeInTheDocument();

    await browser.click(screen.getByRole('button', { name: /see my results/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Passed — gut gemacht!' })).toBeInTheDocument();
    expect(quizApi.submitAttempt).toHaveBeenCalledTimes(2);
  });
});

describe('ResultPage', () => {
  it('shows a fail summary with the pass mark and a retake link', async () => {
    const failedAttempt = {
      ...completedAttempt,
      percentage: 40,
      passed: false,
      score: 2,
      correctAnswers: 2,
      review: completedAttempt.review.map((item) => ({ ...item, isCorrect: false, pointsEarned: 0 })),
    };
    quizApi.getAttempt.mockResolvedValue({ data: { attempt: failedAttempt } });
    renderQuizRoutes('/quiz/results/42');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Almost there — keep practising' }),
    ).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByText('Not passed yet')).toBeInTheDocument();
    expect(screen.getByText('Pass mark 70%')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /retake quiz/i })).toHaveAttribute(
      'href',
      '/lessons/hallo-und-guten-tag/quiz',
    );
    expect(screen.getByRole('link', { name: /back to lesson/i })).toHaveAttribute(
      'href',
      '/lessons/hallo-und-guten-tag',
    );
    expect(screen.getAllByText('Incorrect')).toHaveLength(5);
  });

  it('explains when an attempt is still in progress and offers a restart', async () => {
    quizApi.getAttempt.mockResolvedValue({
      data: { attempt: { ...attempt, review: [] } },
    });
    renderQuizRoutes('/quiz/results/42');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'This quiz attempt is not finished yet' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /restart the quiz/i })).toHaveAttribute(
      'href',
      '/lessons/hallo-und-guten-tag/quiz',
    );
  });

  it('shows an error state with retry when the attempt cannot be loaded', async () => {
    const browser = userEvent.setup();
    quizApi.getAttempt.mockRejectedValueOnce({
      response: { data: { error: { message: 'Quiz attempt not found' } } },
    });
    renderQuizRoutes('/quiz/results/999');

    expect(await screen.findByRole('alert')).toHaveTextContent('Quiz attempt not found');

    quizApi.getAttempt.mockResolvedValue({ data: { attempt: completedAttempt } });
    await browser.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Passed — gut gemacht!' })).toBeInTheDocument();
  });
});
