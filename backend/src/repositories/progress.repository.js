import prisma from '../config/prisma.js';

const attemptSelect = {
  id: true,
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
  quiz: {
    select: {
      id: true,
      title: true,
      passingScore: true,
      lesson: {
        select: {
          slug: true,
          title: true,
          module: { select: { level: { select: { code: true } } } },
        },
      },
    },
  },
};

export const progressRepository = {
  findByUser(userId) {
    return prisma.userProgress.findMany({ where: { userId } });
  },

  findLessonProgress(userId, lessonId) {
    return prisma.userProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
    });
  },

  upsertLessonAccess(userId, lessonId) {
    const now = new Date();
    return prisma.userProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: {
        userId,
        lessonId,
        status: 'IN_PROGRESS',
        lastAccessedAt: now,
      },
      update: {
        lastAccessedAt: now,
      },
    });
  },

  async markLessonCompleted(userId, lessonId) {
    const existing = await prisma.userProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
    });
    const now = new Date();

    if (!existing) {
      return prisma.userProgress.create({
        data: {
          userId,
          lessonId,
          status: 'COMPLETED',
          completedAt: now,
          lastAccessedAt: now,
        },
      });
    }

    return prisma.userProgress.update({
      where: { userId_lessonId: { userId, lessonId } },
      data: {
        status: 'COMPLETED',
        completedAt: existing.completedAt || now,
        lastAccessedAt: now,
      },
    });
  },

  findRecentCompletedAttempts(userId, limit = 5) {
    return prisma.quizAttempt.findMany({
      where: { userId, status: 'COMPLETED' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      take: limit,
      select: attemptSelect,
    });
  },

  async getAttemptStats(userId) {
    const completedWhere = { userId, status: 'COMPLETED' };
    const [totalAttempts, aggregate, passedAttempts] = await prisma.$transaction([
      prisma.quizAttempt.count({ where: { userId } }),
      prisma.quizAttempt.aggregate({
        where: completedWhere,
        _count: { _all: true },
        _avg: { percentage: true },
        _max: { percentage: true },
      }),
      prisma.quizAttempt.count({ where: { ...completedWhere, passed: true } }),
    ]);

    return {
      totalAttempts,
      completedAttempts: aggregate._count._all,
      passedAttempts,
      averageScore: aggregate._avg.percentage,
      bestScore: aggregate._max.percentage,
    };
  },

  findAttemptHistory({ userId, status, skip, take }) {
    return prisma.quizAttempt.findMany({
      where: { userId, ...(status ? { status } : {}) },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
      select: attemptSelect,
    });
  },

  countAttempts(userId, status) {
    return prisma.quizAttempt.count({
      where: { userId, ...(status ? { status } : {}) },
    });
  },

  countAttemptsByStatus(userId) {
    return prisma.quizAttempt.groupBy({
      by: ['status'],
      where: { userId },
      _count: { _all: true },
    });
  },
};

export default progressRepository;
