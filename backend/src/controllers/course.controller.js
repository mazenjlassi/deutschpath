import { courseService } from '../services/course.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const courseController = {
  listLevels: asyncHandler(async (req, res) => {
    const data = await courseService.getLevelsOverview(req.user.id);
    res.json(data);
  }),

  getLevel: asyncHandler(async (req, res) => {
    const data = await courseService.getLevelByCode(req.user.id, req.params.code);
    res.json(data);
  }),

  getLesson: asyncHandler(async (req, res) => {
    const data = await courseService.getLessonBySlug(req.user.id, req.params.slug);
    res.json(data);
  }),

  completeLesson: asyncHandler(async (req, res) => {
    const data = await courseService.completeLesson(req.user.id, req.params.slug);
    res.json(data);
  }),
};

export default courseController;
