import api from './client.js';

export const progressApi = {
  getOverview() {
    return api.get('/progress');
  },
  getQuizHistory(params = {}) {
    return api.get('/progress/quiz-history', { params });
  },
};

export default progressApi;
