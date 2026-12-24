import { z } from 'zod';

const emptyToUndefined = (value) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const integerWithDefault = (fallback, min, max, label) =>
  z.preprocess(
    (value) => (value === undefined || value === null || value === '' ? fallback : value),
    z.coerce
      .number({ invalid_type_error: `${label} must be a number` })
      .int(`${label} must be a whole number`)
      .min(min, `${label} must be at least ${min}`)
      .max(max, `${label} must be at most ${max}`),
  );

export const quizHistoryQuerySchema = z.object({
  status: z.preprocess(
    (value) => {
      const cleaned = emptyToUndefined(value);
      return typeof cleaned === 'string' ? cleaned.trim().toUpperCase() : cleaned;
    },
    z
      .enum(['COMPLETED', 'IN_PROGRESS', 'ABANDONED'], {
        errorMap: () => ({ message: 'Status must be COMPLETED, IN_PROGRESS or ABANDONED' }),
      })
      .optional(),
  ),
  page: integerWithDefault(1, 1, 10000, 'Page'),
  pageSize: integerWithDefault(10, 1, 50, 'Page size'),
});
