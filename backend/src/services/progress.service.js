import { progressRepository } from '../repositories/progress.repository.js';
import { courseService } from './course.service.js';
import { vocabularyService } from './vocabulary.service.js';

const RECENT_ATTEMPT_LIMIT = 5;

function mapAttempt(attempt) {
  const lesson = attempt.quiz?.lesson ?? null;
  const startedMs = attempt.startedAt ? new Date(attempt.startedAt).getTime() : null;
  const completedMs = attempt.completedAt ? new Date(attempt.completedAt).getTime() : null;
  const durationSeconds =
    startedMs !== null && completedMs !== null && !Number.isNaN(startedMs) && !Number.isNaN(completedMs)
      ? Math.max(0, Math.round((completedMs - startedMs) / 1000))
      : null;

  return {
    id: attempt.id,
    quizId: attempt.quizId,
    quizTitle: attempt.quiz?.title ?? null,
    passingScore: attempt.quiz?.passingScore ?? null,
    lessonSlug: lesson?.slug ?? null,
    lessonTitle: lesson?.title ?? null,
    levelCode: lesson?.module?.level?.code ?? null,
    status: attempt.status,
    score: attempt.score,
    totalPoints: attempt.totalPoints,
    correctAnswers: attempt.correctAnswers,
    totalQuestions: attempt.totalQuestions,
    percentage: attempt.percentage ?? null,
    passed: attempt.passed ?? null,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt ?? null,
    durationSeconds,
  };
}

function pickNextLesson(levels) {
  const lessons = [];
  for (const level of levels) {
    for (const module of level.modules || []) {
      for (const lesson of module.lessons || []) {
        lessons.push({
          ...lesson,
          levelCode: level.code,
          levelTitle: level.title,
          moduleTitle: module.title,
        });
      }
    }
  }

  const next =
    lessons.find((lesson) => lesson.status === 'IN_PROGRESS') ||
    lessons.find((lesson) => lesson.status === 'NOT_STARTED') ||
    null;

  if (!next) return null;

  return {
    id: next.id,
    slug: next.slug,
    title: next.title,
    description: next.description,
    order: next.order,
    estimatedMinutes: next.estimatedMinutes,
    status: next.status,
    bestScore: next.bestScore ?? null,
    level: { code: next.levelCode, title: next.levelTitle },
    module: { title: next.moduleTitle },
    quiz: next.quiz
      ? { id: next.quiz.id, passingScore: next.quiz.passingScore, questionCount: next.quiz.questionCount }
      : null,
  };
}

function mapLevel(level) {
  const modules = level.modules || [];
  return {
    id: level.id,
    code: level.code,
    title: level.title,
    subtitle: level.subtitle,
    description: level.description,
    totalLessons: level.totalLessons,
    completedLessons: level.completedLessons,
    inProgressLessons: level.inProgressLessons,
    percentage: level.percentage,
    moduleCount: modules.length,
    nextLesson: level.nextLesson
      ? { slug: level.nextLesson.slug, title: level.nextLesson.title, status: level.nextLesson.status }
      : null,
  };
}

export const progressService = {
  async getOverview(userId, now = new Date()) {
    const [course, vocabulary, attemptStats, recentAttempts] = await Promise.all([
      courseService.getLevelsOverview(userId),
      vocabularyService.getSummary(userId, now),
      progressRepository.getAttemptStats(userId),
      progressRepository.findRecentCompletedAttempts(userId, RECENT_ATTEMPT_LIMIT),
    ]);

    const levels = (course.levels || []).map(mapLevel);
    const totalQuizzes = (course.levels || []).reduce(
      (sum, level) =>
        sum +
        (level.modules || []).reduce(
          (moduleSum, module) => moduleSum + (module.lessons || []).filter((lesson) => lesson.quiz).length,
          0,
        ),
      0,
    );
    const inProgressLessons = levels.reduce((sum, level) => sum + level.inProgressLessons, 0);
    const completedAttempts = attemptStats.completedAttempts;
    const passedAttempts = attemptStats.passedAttempts;

    return {
      summary: {
        totalLessons: course.overall.totalLessons,
        completedLessons: course.overall.completedLessons,
        inProgressLessons,
        lessonCompletionPercent: course.overall.percentage,
        totalQuizzes,
        totalAttempts: attemptStats.totalAttempts,
        completedAttempts,
        passedAttempts,
        averageScore: completedAttempts ? Math.round(attemptStats.averageScore * 10) / 10 : null,
        bestScore: attemptStats.bestScore ?? null,
        passRate: completedAttempts ? Math.round((passedAttempts / completedAttempts) * 100) : null,
        reviewedVocabulary: vocabulary.reviewedCount,
        masteredVocabulary: vocabulary.masteredCount,
        dueVocabulary: vocabulary.dueCount,
      },
      levels,
      vocabulary,
      nextLesson: pickNextLesson(course.levels || []),
      recentAttempts: recentAttempts.map(mapAttempt),
    };
  },

  async getQuizHistory(userId, query) {
    const { page, pageSize, status } = query;
    const [total, statusRows, attempts] = await Promise.all([
      progressRepository.countAttempts(userId, status),
      progressRepository.countAttemptsByStatus(userId),
      progressRepository.findAttemptHistory({
        userId,
        status,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const statusCounts = { all: 0, completed: 0, inProgress: 0, abandoned: 0 };
    for (const row of statusRows) {
      const count = row._count._all;
      statusCounts.all += count;
      if (row.status === 'COMPLETED') statusCounts.completed = count;
      else if (row.status === 'IN_PROGRESS') statusCounts.inProgress = count;
      else if (row.status === 'ABANDONED') statusCounts.abandoned = count;
    }

    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return {
      attempts: attempts.map(mapAttempt),
      meta: {
        page,
        pageSize,
        total,
        totalPages,
        hasNextPage: page * pageSize < total,
        hasPreviousPage: page > 1,
        status: status ?? null,
        statusCounts,
      },
    };
  },
};

export default progressService;
