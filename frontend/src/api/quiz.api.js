import api from './client.js';

export const quizApi = {
  startAttempt(quizId) {
    return api.post(`/quizzes/${quizId}/attempts`);
  },
  answerQuestion(attemptId, payload) {
    return api.post(`/attempts/${attemptId}/answers`, payload);
  },
  submitAttempt(attemptId) {
    return api.post(`/attempts/${attemptId}/submit`);
  },
  getAttempt(attemptId) {
    return api.get(`/attempts/${attemptId}`);
  },
};

export default quizApi;
