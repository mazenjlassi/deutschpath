import { progressService } from '../services/progress.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const progressController = {
  overview: asyncHandler(async (req, res) => {
    const data = await progressService.getOverview(req.user.id);
    res.json(data);
  }),

  quizHistory: asyncHandler(async (req, res) => {
    const data = await progressService.getQuizHistory(req.user.id, req.query);
    res.json(data);
  }),
};

export default progressController;
