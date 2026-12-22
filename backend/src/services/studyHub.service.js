import { studyHubRepository } from '../repositories/studyHub.repository.js';

function mapPlan(plan) {
  return {
    id: plan.id,
    slug: plan.slug,
    title: plan.title,
    subtitle: plan.subtitle,
    levelCode: plan.levelCode,
    durationWeeks: plan.durationWeeks,
    weeklyHours: plan.weeklyHours,
    description: plan.description,
    focus: plan.focus,
    schedule: plan.schedule,
    dailyRoutine: plan.dailyRoutine,
    sourceNote: plan.sourceNote,
    order: plan.order,
  };
}

function mapTip(tip) {
  return {
    id: tip.id,
    slug: tip.slug,
    title: tip.title,
    category: tip.category,
    summary: tip.summary,
    points: tip.points,
    examples: tip.examples || [],
    sourceNote: tip.sourceNote,
    order: tip.order,
  };
}

export const studyHubService = {
  async getStudyHub() {
    const [plans, tips] = await Promise.all([
      studyHubRepository.findPlans(),
      studyHubRepository.findTips(),
    ]);

    const categories = [...new Set(tips.map((tip) => tip.category))];

    return {
      plans: plans.map(mapPlan),
      tips: tips.map(mapTip),
      meta: {
        planCount: plans.length,
        tipCount: tips.length,
        tipCategories: categories,
      },
    };
  },
};

export default studyHubService;
