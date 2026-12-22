import prisma from '../config/prisma.js';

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
};

export default progressRepository;
