import { quizRepository } from '../repositories/quiz.repository.js';
import { AppError } from '../utils/AppError.js';
import { getAcceptedAnswers, gradeAnswer } from '../utils/grading.js';

const CHOICE_TYPES = new Set(['SINGLE_CHOICE', 'MULTIPLE_CHOICE']);

function mapAttemptBase(attempt) {
  return {
    id: attempt.id,
    quizId: attempt.quizId,
    status: attempt.status,
    score: attempt.score,
    totalPoints: attempt.totalPoints,
    correctAnswers: attempt.correctAnswers,
    totalQuestions: attempt.totalQuestions,
    percentage: attempt.percentage ?? null,
    passed: attempt.passed ?? null,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt ?? null,
  };
}

function mapQuizSummary(quiz) {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    passingScore: quiz.passingScore,
    lesson: quiz.lesson
      ? { id: quiz.lesson.id, slug: quiz.lesson.slug, title: quiz.lesson.title }
      : null,
  };
}

function mapProgress(progress) {
  return {
    status: progress.status,
    bestScore: progress.bestScore ?? null,
    attemptsCount: progress.attemptsCount,
    completedAt: progress.completedAt ?? null,
  };
}

/**
 * Strip everything that could reveal an answer before the learner responds:
 * no isCorrect flags, no correctAnswer/acceptedAnswers and no explanation.
 */
function sanitizeQuestion(question) {
  const base = {
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    context: question.context ?? null,
    points: question.points,
    order: question.order,
  };

  if (CHOICE_TYPES.has(question.type)) {
    base.options = (question.options || []).map((option) => ({
      id: option.id,
      text: option.text,
      order: option.order,
    }));
  }

  if (question.type === 'SENTENCE_CONSTRUCTION') {
    base.wordBank = Array.isArray(question.wordBank) ? question.wordBank : [];
  }

  return base;
}

function ensureActiveAttempt(attempt) {
  if (attempt.status === 'COMPLETED') {
    throw new AppError(409, 'This quiz attempt has already been submitted.', { code: 'ATTEMPT_COMPLETED' });
  }
  if (attempt.status !== 'IN_PROGRESS') {
    throw new AppError(409, 'This quiz attempt is no longer active. Please start a new attempt.', {
      code: 'ATTEMPT_NOT_ACTIVE',
    });
  }
}

export const quizService = {
  async startAttempt(userId, quizId) {
    const quiz = await quizRepository.findQuizWithQuestions(quizId);
    if (!quiz) {
      throw new AppError(404, 'Quiz not found', { code: 'QUIZ_NOT_FOUND' });
    }
    if (quiz.questions.length === 0) {
      throw new AppError(400, 'This quiz does not have any questions yet.', { code: 'QUIZ_EMPTY' });
    }

    const totalQuestions = quiz.questions.length;
    const totalPoints = quiz.questions.reduce((sum, question) => sum + (question.points || 1), 0);

    const attempt = await quizRepository.createAttemptReplacingActive({
      userId,
      quizId,
      totalQuestions,
      totalPoints,
    });

    return {
      attempt: {
        ...mapAttemptBase(attempt),
        quiz: mapQuizSummary(quiz),
        questions: quiz.questions.map(sanitizeQuestion),
      },
    };
  },

  async answerQuestion(userId, attemptId, { questionId, response }) {
    const attempt = await quizRepository.findAttemptForUser(userId, attemptId);
    if (!attempt) {
      throw new AppError(404, 'Quiz attempt not found', { code: 'ATTEMPT_NOT_FOUND' });
    }
    ensureActiveAttempt(attempt);

    const question = await quizRepository.findQuestionInQuiz(attempt.quizId, questionId);
    if (!question) {
      throw new AppError(404, 'Question not found in this quiz', { code: 'QUESTION_NOT_FOUND' });
    }

    const graded = gradeAnswer(question, response);
    const saved = await quizRepository.upsertAnswer({
      attemptId: attempt.id,
      questionId: question.id,
      response: graded.storedResponse,
      isCorrect: graded.isCorrect,
      pointsEarned: graded.pointsEarned,
    });
    const answered = await quizRepository.countAnswers(attempt.id);

    return {
      answer: {
        questionId: question.id,
        isCorrect: graded.isCorrect,
        pointsEarned: graded.pointsEarned,
        explanation: question.explanation,
        correctOptions: graded.correctOptions,
        acceptedAnswers: graded.acceptedAnswers,
        response: saved.response,
        answeredAt: saved.createdAt,
      },
      progress: { answered, total: attempt.totalQuestions },
    };
  },

  async submitAttempt(userId, attemptId) {
    const attempt = await quizRepository.findAttemptForUser(userId, attemptId);
    if (!attempt) {
      throw new AppError(404, 'Quiz attempt not found', { code: 'ATTEMPT_NOT_FOUND' });
    }
    ensureActiveAttempt(attempt);

    const answers = await quizRepository.findAnswers(attempt.id);
    if (answers.length < attempt.totalQuestions) {
      throw new AppError(
        400,
        `Answer all ${attempt.totalQuestions} questions before submitting the quiz.`,
        {
          code: 'INCOMPLETE_ATTEMPT',
          details: { answered: answers.length, total: attempt.totalQuestions },
        },
      );
    }

    const score = answers.reduce((sum, answer) => sum + answer.pointsEarned, 0);
    const correctAnswers = answers.filter((answer) => answer.isCorrect).length;
    const percentage = attempt.totalPoints > 0 ? Math.round((score / attempt.totalPoints) * 100) : 0;
    const passed = percentage >= attempt.quiz.passingScore;

    const { attempt: updated, progress } = await quizRepository.completeAttemptWithProgress({
      attemptId: attempt.id,
      userId,
      lessonId: attempt.quiz.lesson.id,
      score,
      totalPoints: attempt.totalPoints,
      correctAnswers,
      totalQuestions: attempt.totalQuestions,
      percentage,
      passed,
    });

    return {
      attempt: {
        ...mapAttemptBase(updated),
        passingScore: attempt.quiz.passingScore,
        quiz: mapQuizSummary(attempt.quiz),
        progress: mapProgress(progress),
      },
    };
  },

  async getAttempt(userId, attemptId) {
    const attempt = await quizRepository.findAttemptReview(userId, attemptId);
    if (!attempt) {
      throw new AppError(404, 'Quiz attempt not found', { code: 'ATTEMPT_NOT_FOUND' });
    }

    const base = {
      ...mapAttemptBase(attempt),
      passingScore: attempt.quiz.passingScore,
      quiz: mapQuizSummary(attempt.quiz),
    };

    if (attempt.status !== 'COMPLETED') {
      return { attempt: { ...base, review: [] } };
    }

    const answersByQuestion = new Map(attempt.answers.map((answer) => [answer.questionId, answer]));
    const review = attempt.quiz.questions.map((question) => {
      const answer = answersByQuestion.get(question.id);
      return {
        question: {
          id: question.id,
          order: question.order,
          type: question.type,
          prompt: question.prompt,
          points: question.points,
          wordBank: Array.isArray(question.wordBank) ? question.wordBank : null,
        },
        response: answer?.response ?? null,
        isCorrect: answer?.isCorrect ?? false,
        pointsEarned: answer?.pointsEarned ?? 0,
        explanation: question.explanation,
        correctOptions: (question.options || [])
          .filter((option) => option.isCorrect)
          .map((option) => ({ id: option.id, text: option.text })),
        acceptedAnswers: getAcceptedAnswers(question),
      };
    });

    return { attempt: { ...base, review } };
  },
};

export default quizService;
