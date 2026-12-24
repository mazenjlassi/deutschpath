import { quizService } from '../services/quiz.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const quizController = {
  startAttempt: asyncHandler(async (req, res) => {
    const data = await quizService.startAttempt(req.user.id, req.params.quizId);
    res.status(201).json(data);
  }),

  answerQuestion: asyncHandler(async (req, res) => {
    const data = await quizService.answerQuestion(req.user.id, req.params.attemptId, req.body);
    res.json(data);
  }),

  submitAttempt: asyncHandler(async (req, res) => {
    const data = await quizService.submitAttempt(req.user.id, req.params.attemptId);
    res.json(data);
  }),

  getAttempt: asyncHandler(async (req, res) => {
    const data = await quizService.getAttempt(req.user.id, req.params.attemptId);
    res.json(data);
  }),
};

export default quizController;
