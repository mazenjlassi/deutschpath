import { z } from 'zod';

const WORD_TYPES = [
  'NOUN',
  'VERB',
  'ADJECTIVE',
  'ADVERB',
  'PHRASE',
  'PRONOUN',
  'PREPOSITION',
  'CONJUNCTION',
  'NUMBER',
  'INTERJECTION',
  'OTHER',
];

const emptyToUndefined = (value) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const levelSchema = z.preprocess(
  (value) => {
    const cleaned = emptyToUndefined(value);
    return typeof cleaned === 'string' ? cleaned.trim().toUpperCase() : cleaned;
  },
  z.enum(['A0', 'A1', 'A2'], {
    errorMap: () => ({ message: 'Level must be A0, A1 or A2' }),
  }),
);

const categorySchema = z.preprocess(emptyToUndefined, z.string().trim().max(80, 'Category is too long'));

const wordTypeSchema = z.preprocess(
  emptyToUndefined,
  z.enum(WORD_TYPES, {
    errorMap: () => ({ message: 'Unknown word type' }),
  }),
);

const searchSchema = z.preprocess(emptyToUndefined, z.string().trim().max(100, 'Search term is too long'));

const integerWithDefault = (fallback, min, max, label) =>
  z.preprocess(
    (value) => (value === undefined || value === null || value === '' ? fallback : value),
    z.coerce
      .number({ invalid_type_error: `${label} must be a number` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`),
  );

export const vocabularyListQuerySchema = z.object({
  search: searchSchema.optional(),
  level: levelSchema.optional(),
  category: categorySchema.optional(),
  wordType: wordTypeSchema.optional(),
  page: integerWithDefault(1, 1, 10000, 'Page'),
  pageSize: integerWithDefault(24, 1, 100, 'Page size'),
});

export const flashcardsQuerySchema = z.object({
  mode: z.preprocess(
    (value) => (value === undefined || value === null || value === '' ? 'smart' : value),
    z.enum(['smart', 'due', 'new'], {
      errorMap: () => ({ message: 'Mode must be smart, due or new' }),
    }),
  ),
  level: levelSchema.optional(),
  category: categorySchema.optional(),
  wordType: wordTypeSchema.optional(),
  limit: integerWithDefault(20, 1, 50, 'Limit'),
});

export const vocabularyIdParamsSchema = z.object({
  vocabularyId: z.coerce
    .number({ invalid_type_error: 'Vocabulary id must be a number' })
    .int('Vocabulary id must be a whole number')
    .positive('Vocabulary id must be positive'),
});

export const reviewBodySchema = z.object({
  rating: z.enum(['AGAIN', 'HARD', 'GOOD', 'EASY'], {
    errorMap: () => ({ message: 'Rating must be AGAIN, HARD, GOOD or EASY' }),
  }),
});
