import prisma from '../config/prisma.js';

export const studyHubRepository = {
  findPlans() {
    return prisma.learningPlan.findMany({ orderBy: { order: 'asc' } });
  },

  findTips() {
    return prisma.quickTip.findMany({ orderBy: { order: 'asc' } });
  },
};

export default studyHubRepository;
