import { vocabularyService } from '../services/vocabulary.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const vocabularyController = {
  list: asyncHandler(async (req, res) => {
    const data = await vocabularyService.listVocabulary(req.user.id, req.query);
    res.json(data);
  }),

  summary: asyncHandler(async (req, res) => {
    const summary = await vocabularyService.getSummary(req.user.id);
    res.json({ summary });
  }),

  flashcards: asyncHandler(async (req, res) => {
    const data = await vocabularyService.getFlashcards(req.user.id, req.query);
    res.json(data);
  }),

  review: asyncHandler(async (req, res) => {
    const data = await vocabularyService.reviewCard(req.user.id, req.params.vocabularyId, req.body.rating);
    res.json(data);
  }),
};

export default vocabularyController;
