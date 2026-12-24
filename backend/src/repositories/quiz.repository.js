import prisma from '../config/prisma.js';

const questionInclude = { options: { orderBy: { order: 'asc' } } };

const attemptMetaSelect = {
  id: true,
  userId: true,
  quizId: true,
  status: true,
  score: true,
  totalPoints: true,
  correctAnswers: true,
  totalQuestions: true,
  percentage: true,
  passed: true,
  startedAt: true,
  completedAt: true,
};

export const quizRepository = {
  findQuizWithQuestions(quizId) {
    return prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        lesson: { select: { id: true, slug: true, title: true } },
        questions: { orderBy: { order: 'asc' }, include: questionInclude },
      },
    });
  },

  createAttemptReplacingActive({ userId, quizId, totalQuestions, totalPoints }) {
    return prisma.$transaction(async (tx) => {
      await tx.quizAttempt.updateMany({
        where: { userId, quizId, status: 'IN_PROGRESS' },
        data: { status: 'ABANDONED' },
      });
      return tx.quizAttempt.create({
        data: { userId, quizId, totalQuestions, totalPoints },
      });
    });
  },

  findAttemptForUser(userId, attemptId) {
    return prisma.quizAttempt.findFirst({
      where: { id: attemptId, userId },
      include: {
        quiz: {
          include: {
            lesson: { select: { id: true, slug: true, title: true } },
          },
        },
      },
    });
  },

  findQuestionInQuiz(quizId, questionId) {
    return prisma.question.findFirst({
      where: { id: questionId, quizId },
      include: questionInclude,
    });
  },

  upsertAnswer({ attemptId, questionId, response, isCorrect, pointsEarned }) {
    const data = { response, isCorrect, pointsEarned };
    return prisma.quizAttemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId } },
      update: data,
      create: { attemptId, questionId, ...data },
    });
  },

  countAnswers(attemptId) {
    return prisma.quizAttemptAnswer.count({ where: { attemptId } });
  },

  findAnswers(attemptId) {
    return prisma.quizAttemptAnswer.findMany({ where: { attemptId } });
  },

  completeAttemptWithProgress({
    attemptId,
    userId,
    lessonId,
    score,
    totalPoints,
    correctAnswers,
    totalQuestions,
    percentage,
    passed,
  }) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const attempt = await tx.quizAttempt.update({
        where: { id: attemptId },
        data: {
          status: 'COMPLETED',
          score,
          totalPoints,
          correctAnswers,
          totalQuestions,
          percentage,
          passed,
          completedAt: now,
        },
      });

      const existing = await tx.userProgress.findUnique({
        where: { userId_lessonId: { userId, lessonId } },
      });

      const progress = existing
        ? await tx.userProgress.update({
            where: { id: existing.id },
            data: {
              status: passed ? 'COMPLETED' : existing.status,
              bestScore: Math.max(existing.bestScore ?? 0, percentage),
              attemptsCount: existing.attemptsCount + 1,
              lastAccessedAt: now,
              completedAt: existing.completedAt ?? (passed ? now : null),
            },
          })
        : await tx.userProgress.create({
            data: {
              userId,
              lessonId,
              status: passed ? 'COMPLETED' : 'IN_PROGRESS',
              bestScore: percentage,
              attemptsCount: 1,
              lastAccessedAt: now,
              completedAt: passed ? now : null,
            },
          });

      return { attempt, progress };
    });
  },

  findAttemptReview(userId, attemptId) {
    return prisma.quizAttempt.findFirst({
      where: { id: attemptId, userId },
      include: {
        quiz: {
          include: {
            lesson: { select: { id: true, slug: true, title: true } },
            questions: { orderBy: { order: 'asc' }, include: questionInclude },
          },
        },
        answers: true,
      },
    });
  },

  findCompletedAttemptsForUser(userId, { limit = 20 } = {}) {
    return prisma.quizAttempt.findMany({
      where: { userId, status: 'COMPLETED' },
      orderBy: { completedAt: 'desc' },
      take: limit,
      select: {
        ...attemptMetaSelect,
        quiz: {
          select: {
            id: true,
            title: true,
            lesson: { select: { slug: true, title: true } },
          },
        },
      },
    });
  },
};

export default quizRepository;
