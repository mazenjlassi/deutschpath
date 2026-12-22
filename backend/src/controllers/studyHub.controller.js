import { studyHubService } from '../services/studyHub.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const studyHubController = {
  getStudyHub: asyncHandler(async (req, res) => {
    const data = await studyHubService.getStudyHub();
    res.json(data);
  }),
};

export default studyHubController;
