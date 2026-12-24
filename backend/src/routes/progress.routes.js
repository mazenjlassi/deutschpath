import { Router } from 'express';
import { progressController } from '../controllers/progress.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { quizHistoryQuerySchema } from '../validators/progress.validator.js';

const router = Router();

router.get('/', authenticate, progressController.overview);
router.get('/quiz-history', authenticate, validate(quizHistoryQuerySchema, 'query'), progressController.quizHistory);

export default router;
