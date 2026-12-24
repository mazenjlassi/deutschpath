import { Router } from 'express';
import { vocabularyController } from '../controllers/vocabulary.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  flashcardsQuerySchema,
  reviewBodySchema,
  vocabularyIdParamsSchema,
  vocabularyListQuerySchema,
} from '../validators/vocabulary.validator.js';

const router = Router();

router.get(
  '/',
  authenticate,
  validate(vocabularyListQuerySchema, 'query'),
  vocabularyController.list,
);

router.get('/summary', authenticate, vocabularyController.summary);

router.get(
  '/flashcards',
  authenticate,
  validate(flashcardsQuerySchema, 'query'),
  vocabularyController.flashcards,
);

router.post(
  '/:vocabularyId/review',
  authenticate,
  validate(vocabularyIdParamsSchema, 'params'),
  validate(reviewBodySchema, 'body'),
  vocabularyController.review,
);

export default router;
