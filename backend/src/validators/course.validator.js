import { z } from 'zod';

export const levelCodeParamsSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .refine((value) => ['A0', 'A1', 'A2'].includes(value), 'Unknown level code'),
});

export const lessonSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, 'Lesson slug is required')
    .max(140, 'Lesson slug is too long')
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid lesson slug'),
});
