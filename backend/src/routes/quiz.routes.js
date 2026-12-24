import { Router } from 'express';
import { quizController } from '../controllers/quiz.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  answerBodySchema,
  attemptIdParamsSchema,
  quizIdParamsSchema,
} from '../validators/quiz.validator.js';

const router = Router();

router.post(
  '/quizzes/:quizId/attempts',
  authenticate,
  validate(quizIdParamsSchema, 'params'),
  quizController.startAttempt,
);

router.post(
  '/attempts/:attemptId/answers',
  authenticate,
  validate(attemptIdParamsSchema, 'params'),
  validate(answerBodySchema, 'body'),
  quizController.answerQuestion,
);

router.post(
  '/attempts/:attemptId/submit',
  authenticate,
  validate(attemptIdParamsSchema, 'params'),
  quizController.submitAttempt,
);

router.get(
  '/attempts/:attemptId',
  authenticate,
  validate(attemptIdParamsSchema, 'params'),
  quizController.getAttempt,
);

export default router;
