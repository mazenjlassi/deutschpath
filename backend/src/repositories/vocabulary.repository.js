import prisma from '../config/prisma.js';

const vocabularySelect = {
  id: true,
  german: true,
  english: true,
  article: true,
  plural: true,
  pronunciation: true,
  category: true,
  wordType: true,
  exampleDe: true,
  exampleEn: true,
  level: { select: { code: true, title: true } },
};

const progressSelect = {
  id: true,
  repetitions: true,
  intervalDays: true,
  easeFactor: true,
  dueAt: true,
  lastReviewedAt: true,
  lastRating: true,
  lapses: true,
  timesReviewed: true,
};

export const vocabularyRepository = {
  async listVocabulary({ where, skip, take, userId }) {
    const [total, items] = await prisma.$transaction([
      prisma.vocabulary.count({ where }),
      prisma.vocabulary.findMany({
        where,
        orderBy: [{ german: 'asc' }, { id: 'asc' }],
        skip,
        take,
        select: {
          ...vocabularySelect,
          progress: { where: { userId }, take: 1, select: progressSelect },
        },
      }),
    ]);
    return { total, items };
  },

  async getFilterOptions() {
    const [levels, categoryRows, typeRows] = await prisma.$transaction([
      prisma.level.findMany({ orderBy: { order: 'asc' }, select: { code: true, title: true } }),
      prisma.vocabulary.findMany({
        distinct: ['category'],
        orderBy: { category: 'asc' },
        select: { category: true },
      }),
      prisma.vocabulary.findMany({
        distinct: ['wordType'],
        orderBy: { wordType: 'asc' },
        select: { wordType: true },
      }),
    ]);
    return {
      levels,
      categories: categoryRows.map((row) => row.category),
      wordTypes: typeRows.map((row) => row.wordType),
    };
  },

  findById(id) {
    return prisma.vocabulary.findUnique({
      where: { id },
      select: vocabularySelect,
    });
  },

  findProgress(userId, vocabularyId) {
    return prisma.vocabularyProgress.findUnique({
      where: { userId_vocabularyId: { userId, vocabularyId } },
      select: { ...progressSelect, vocabularyId: true, userId: true },
    });
  },

  upsertProgress(userId, vocabularyId, data) {
    const payload = {
      repetitions: data.repetitions,
      intervalDays: data.intervalDays,
      easeFactor: data.easeFactor,
      dueAt: data.dueAt,
      lastReviewedAt: data.lastReviewedAt,
      lastRating: data.lastRating,
      lapses: data.lapses,
      timesReviewed: data.timesReviewed,
    };
    return prisma.vocabularyProgress.upsert({
      where: { userId_vocabularyId: { userId, vocabularyId } },
      update: payload,
      create: { userId, vocabularyId, ...payload },
      select: progressSelect,
    });
  },

  countVocabulary(where) {
    return prisma.vocabulary.count({ where });
  },

  countNewVocabulary({ where, userId }) {
    return prisma.vocabulary.count({
      where: { ...where, progress: { none: { userId } } },
    });
  },

  countDueVocabulary({ where, userId, now }) {
    return prisma.vocabulary.count({
      where: { ...where, progress: { some: { userId, dueAt: { lte: now } } } },
    });
  },

  findDueProgress({ where, userId, now, take }) {
    return prisma.vocabularyProgress.findMany({
      where: {
        userId,
        dueAt: { lte: now },
        ...(Object.keys(where).length > 0 ? { vocabulary: where } : {}),
      },
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take,
      select: { ...progressSelect, vocabulary: { select: vocabularySelect } },
    });
  },

  findUpcomingProgress({ where, userId, now, take }) {
    return prisma.vocabularyProgress.findMany({
      where: {
        userId,
        dueAt: { gt: now },
        ...(Object.keys(where).length > 0 ? { vocabulary: where } : {}),
      },
      orderBy: [{ dueAt: 'asc' }, { id: 'asc' }],
      take,
      select: { ...progressSelect, vocabulary: { select: vocabularySelect } },
    });
  },

  findNewVocabulary({ where, userId, take }) {
    return prisma.vocabulary.findMany({
      where: { ...where, progress: { none: { userId } } },
      orderBy: [{ german: 'asc' }, { id: 'asc' }],
      take,
      select: vocabularySelect,
    });
  },

  findProgressRows(userId) {
    return prisma.vocabularyProgress.findMany({
      where: { userId },
      select: { id: true, vocabularyId: true, repetitions: true, intervalDays: true, easeFactor: true, dueAt: true, lastReviewedAt: true, lastRating: true, lapses: true, timesReviewed: true },
    });
  },

  countAllVocabulary() {
    return prisma.vocabulary.count();
  },
};

export default vocabularyRepository;
