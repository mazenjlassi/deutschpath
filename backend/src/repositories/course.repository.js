import prisma from '../config/prisma.js';

const lessonQuizSelect = {
  id: true,
  passingScore: true,
  _count: { select: { questions: true } },
};

export const courseRepository = {
  findLevelsWithModules() {
    return prisma.level.findMany({
      orderBy: { order: 'asc' },
      include: {
        modules: {
          orderBy: { order: 'asc' },
          include: {
            lessons: {
              orderBy: { order: 'asc' },
              include: {
                quiz: { select: lessonQuizSelect },
              },
            },
          },
        },
      },
    });
  },

  findLessonBySlug(slug) {
    return prisma.lesson.findUnique({
      where: { slug },
      include: {
        module: {
          include: { level: true },
        },
        sections: { orderBy: { order: 'asc' } },
        vocabulary: { orderBy: { german: 'asc' } },
        quiz: {
          select: {
            id: true,
            title: true,
            description: true,
            passingScore: true,
            _count: { select: { questions: true } },
          },
        },
      },
    });
  },

  findLessonSummaries() {
    return prisma.lesson.findMany({
      orderBy: { order: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        order: true,
        estimatedMinutes: true,
      },
    });
  },
};

export default courseRepository;
