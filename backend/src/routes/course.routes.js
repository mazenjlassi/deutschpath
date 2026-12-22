import { Router } from 'express';
import { courseController } from '../controllers/course.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { lessonSlugParamsSchema, levelCodeParamsSchema } from '../validators/course.validator.js';

const router = Router();

router.get('/levels', authenticate, courseController.listLevels);
router.get('/levels/:code', authenticate, validate(levelCodeParamsSchema, 'params'), courseController.getLevel);
router.get('/lessons/:slug', authenticate, validate(lessonSlugParamsSchema, 'params'), courseController.getLesson);
router.post(
  '/lessons/:slug/complete',
  authenticate,
  validate(lessonSlugParamsSchema, 'params'),
  courseController.completeLesson,
);

export default router;
