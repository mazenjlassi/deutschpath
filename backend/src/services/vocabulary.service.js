import { vocabularyRepository } from '../repositories/vocabulary.repository.js';
import { AppError } from '../utils/AppError.js';
import { getCardState, initialState, MASTERED_INTERVAL_DAYS, scheduleReview } from '../utils/srs.js';

function mapProgress(progress, now) {
  if (!progress) return null;
  return {
    repetitions: progress.repetitions,
    intervalDays: progress.intervalDays,
    easeFactor: progress.easeFactor,
    dueAt: progress.dueAt,
    lastReviewedAt: progress.lastReviewedAt ?? null,
    lastRating: progress.lastRating ?? null,
    lapses: progress.lapses,
    timesReviewed: progress.timesReviewed,
    isDue: new Date(progress.dueAt).getTime() <= now.getTime(),
    state: getCardState(progress, now),
  };
}

function mapVocabulary(vocabulary, progress, now) {
  const state = getCardState(progress, now);
  return {
    id: vocabulary.id,
    german: vocabulary.german,
    english: vocabulary.english,
    article: vocabulary.article ?? null,
    plural: vocabulary.plural ?? null,
    pronunciation: vocabulary.pronunciation,
    levelCode: vocabulary.level.code,
    levelTitle: vocabulary.level.title,
    category: vocabulary.category,
    wordType: vocabulary.wordType,
    exampleDe: vocabulary.exampleDe ?? null,
    exampleEn: vocabulary.exampleEn ?? null,
    state,
    isNew: !progress,
    isDue: state === 'DUE',
    progress: mapProgress(progress, now),
  };
}

function buildScopeWhere({ search, level, category, wordType }) {
  const where = {};
  if (level) where.level = { code: level };
  if (category) where.category = category;
  if (wordType) where.wordType = wordType;
  if (search) {
    where.OR = [
      { german: { contains: search, mode: 'insensitive' } },
      { english: { contains: search, mode: 'insensitive' } },
    ];
  }
  return where;
}

export const vocabularyService = {
  async listVocabulary(userId, query) {
    const now = new Date();
    const where = buildScopeWhere(query);
    const page = query.page;
    const pageSize = query.pageSize;

    const [{ total, items }, filterOptions] = await Promise.all([
      vocabularyRepository.listVocabulary({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        userId,
      }),
      vocabularyRepository.getFilterOptions(),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return {
      vocabulary: items.map((item) => mapVocabulary(item, item.progress?.[0] ?? null, now)),
      meta: {
        total,
        page,
        pageSize,
        totalPages,
        hasNextPage: page * pageSize < total,
        hasPreviousPage: page > 1,
        query: {
          search: query.search ?? null,
          level: query.level ?? null,
          category: query.category ?? null,
          wordType: query.wordType ?? null,
        },
        filterOptions,
      },
    };
  },

  async getSummary(userId, now = new Date()) {
    const [total, rows] = await Promise.all([
      vocabularyRepository.countAllVocabulary(),
      vocabularyRepository.findProgressRows(userId),
    ]);

    let dueCount = 0;
    let learningCount = 0;
    let masteredCount = 0;
    for (const row of rows) {
      if (new Date(row.dueAt).getTime() <= now.getTime()) dueCount += 1;
      if ((row.intervalDays || 0) >= MASTERED_INTERVAL_DAYS) masteredCount += 1;
      else learningCount += 1;
    }

    return {
      total,
      reviewedCount: rows.length,
      newCount: Math.max(0, total - rows.length),
      dueCount,
      learningCount,
      masteredCount,
    };
  },

  async getFlashcards(userId, query) {
    const now = new Date();
    const where = buildScopeWhere(query);
    const limit = query.limit;
    const mode = query.mode;
    const rows = [];

    if (mode === 'due' || mode === 'smart') {
      const dueRows = await vocabularyRepository.findDueProgress({ where, userId, now, take: limit });
      dueRows.forEach((progress) => rows.push({ vocabulary: progress.vocabulary, progress }));
    }

    if ((mode === 'new' || mode === 'smart') && rows.length < limit) {
      const newRows = await vocabularyRepository.findNewVocabulary({
        where,
        userId,
        take: limit - rows.length,
      });
      newRows.forEach((vocabulary) => rows.push({ vocabulary, progress: null }));
    }

    if (mode === 'smart' && rows.length < limit) {
      const upcomingRows = await vocabularyRepository.findUpcomingProgress({
        where,
        userId,
        now,
        take: limit - rows.length,
      });
      upcomingRows.forEach((progress) => rows.push({ vocabulary: progress.vocabulary, progress }));
    }

    const [total, dueCount, newCount, filterOptions] = await Promise.all([
      vocabularyRepository.countVocabulary(where),
      vocabularyRepository.countDueVocabulary({ where, userId, now }),
      vocabularyRepository.countNewVocabulary({ where, userId }),
      vocabularyRepository.getFilterOptions(),
    ]);

    const cards = rows.slice(0, limit).map(({ vocabulary, progress }) => mapVocabulary(vocabulary, progress, now));

    return {
      cards,
      meta: {
        mode,
        limit,
        returned: cards.length,
        total,
        dueCount,
        newCount,
        query: {
          level: query.level ?? null,
          category: query.category ?? null,
          wordType: query.wordType ?? null,
        },
        filterOptions,
      },
    };
  },

  async reviewCard(userId, vocabularyId, rating) {
    const vocabulary = await vocabularyRepository.findById(vocabularyId);
    if (!vocabulary) {
      throw new AppError(404, 'Vocabulary word not found', { code: 'VOCABULARY_NOT_FOUND' });
    }

    const existing = await vocabularyRepository.findProgress(userId, vocabularyId);
    const now = new Date();
    const scheduled = scheduleReview(existing ?? initialState(), rating, now);
    const saved = await vocabularyRepository.upsertProgress(userId, vocabularyId, scheduled);
    const summary = await this.getSummary(userId, now);

    return {
      card: mapVocabulary(vocabulary, saved, now),
      summary,
    };
  },
};

export default vocabularyService;
