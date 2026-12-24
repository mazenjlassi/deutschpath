import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import courseRoutes from './routes/course.routes.js';
import studyHubRoutes from './routes/studyHub.routes.js';
import quizRoutes from './routes/quiz.routes.js';
import vocabularyRoutes from './routes/vocabulary.routes.js';
import progressRoutes from './routes/progress.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/study-hub', studyHubRoutes);
  app.use('/api/vocabulary', vocabularyRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api', quizRoutes);
  app.use('/api', courseRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
