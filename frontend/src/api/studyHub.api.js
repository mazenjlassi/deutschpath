import api from './client.js';

export const studyHubApi = {
  getStudyHub() {
    return api.get('/study-hub');
  },
};

export default studyHubApi;
