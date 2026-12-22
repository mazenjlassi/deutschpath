import api from './client.js';

export const courseApi = {
  getLevels() {
    return api.get('/levels');
  },
  getLevel(code) {
    return api.get(`/levels/${encodeURIComponent(code)}`);
  },
  getLesson(slug) {
    return api.get(`/lessons/${encodeURIComponent(slug)}`);
  },
  completeLesson(slug) {
    return api.post(`/lessons/${encodeURIComponent(slug)}/complete`);
  },
};

export default courseApi;
