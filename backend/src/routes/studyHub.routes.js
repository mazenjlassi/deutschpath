import { Router } from 'express';
import { studyHubController } from '../controllers/studyHub.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, studyHubController.getStudyHub);

export default router;
