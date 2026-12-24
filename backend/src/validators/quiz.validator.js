import { z } from 'zod';

const idSchema = z.coerce
  .number({ invalid_type_error: 'Must be a number' })
  .int('Must be a whole number')
  .positive('Must be positive');

export const quizIdParamsSchema = z.object({
  quizId: idSchema,
});

export const attemptIdParamsSchema = z.object({
  attemptId: idSchema,
});

export const answerBodySchema = z.object({
  questionId: idSchema,
  response: z
    .object({
      optionId: idSchema.optional(),
      optionIds: z.array(idSchema).max(10).optional(),
      text: z.string().trim().min(1, 'Answer cannot be empty').max(500, 'Answer is too long').optional(),
      tokens: z.array(z.string().trim().min(1).max(80)).min(1).max(40).optional(),
    })
    .strict()
    .default({}),
});
