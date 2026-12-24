import api from './client.js';

export const vocabularyApi = {
  list(params = {}) {
    return api.get('/vocabulary', { params });
  },
  getSummary() {
    return api.get('/vocabulary/summary');
  },
  getFlashcards(params = {}) {
    return api.get('/vocabulary/flashcards', { params });
  },
  review(vocabularyId, rating) {
    return api.post(`/vocabulary/${vocabularyId}/review`, { rating });
  },
};

export default vocabularyApi;
