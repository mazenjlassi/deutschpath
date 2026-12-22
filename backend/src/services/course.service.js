import { courseRepository } from '../repositories/course.repository.js';
import { progressRepository } from '../repositories/progress.repository.js';
import { AppError } from '../utils/AppError.js';

function mapQuizSummary(quiz) {
  if (!quiz) return null;
  return {
    id: quiz.id,
    passingScore: quiz.passingScore,
    questionCount: quiz._count?.questions ?? 0,
  };
}

function mapLessonSummary(lesson, progressByLesson) {
  const progress = progressByLesson.get(lesson.id);
  return {
    id: lesson.id,
    slug: lesson.slug,
    title: lesson.title,
    description: lesson.description,
    order: lesson.order,
    position: lesson.position,
    estimatedMinutes: lesson.estimatedMinutes,
    status: progress?.status || 'NOT_STARTED',
    bestScore: progress?.bestScore ?? null,
    attemptsCount: progress?.attemptsCount ?? 0,
    completedAt: progress?.completedAt ?? null,
    quiz: mapQuizSummary(lesson.quiz),
  };
}

function percentage(completed, total) {
  if (!total) return 0;
  return Math.round((completed / total) * 100);
}

function pickNextLesson(lessons) {
  return (
    lessons.find((lesson) => lesson.status === 'IN_PROGRESS') ||
    lessons.find((lesson) => lesson.status === 'NOT_STARTED') ||
    null
  );
}

function mapLevel(level, progressByLesson) {
  const lessons = level.modules.flatMap((module) =>
    module.lessons.map((lesson) => mapLessonSummary(lesson, progressByLesson)),
  );
  const completedLessons = lessons.filter((lesson) => lesson.status === 'COMPLETED').length;
  const inProgressLessons = lessons.filter((lesson) => lesson.status === 'IN_PROGRESS').length;

  return {
    id: level.id,
    code: level.code,
    title: level.title,
    subtitle: level.subtitle,
    description: level.description,
    cefrDescriptor: level.cefrDescriptor,
    order: level.order,
    totalLessons: lessons.length,
    completedLessons,
    inProgressLessons,
    percentage: percentage(completedLessons, lessons.length),
    nextLesson: pickNextLesson(lessons),
    modules: level.modules.map((module) => ({
      id: module.id,
      slug: module.slug,
      title: module.title,
      description: module.description,
      order: module.order,
      lessons: module.lessons.map((lesson) => mapLessonSummary(lesson, progressByLesson)),
    })),
  };
}

export const courseService = {
  async getLevelsOverview(userId) {
    const [levels, progressRecords] = await Promise.all([
      courseRepository.findLevelsWithModules(),
      progressRepository.findByUser(userId),
    ]);

    const progressByLesson = new Map(progressRecords.map((record) => [record.lessonId, record]));
    const mappedLevels = levels.map((level) => mapLevel(level, progressByLesson));

    const allLessons = mappedLevels.flatMap((level) =>
      level.modules.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, levelCode: level.code }))),
    );
    const totalLessons = allLessons.length;
    const completedLessons = allLessons.filter((lesson) => lesson.status === 'COMPLETED').length;
    const nextLesson = pickNextLesson(allLessons);

    return {
      levels: mappedLevels,
      nextLesson,
      overall: {
        totalLessons,
        completedLessons,
        percentage: percentage(completedLessons, totalLessons),
      },
    };
  },

  async getLevelByCode(userId, code) {
    const normalizedCode = code.trim().toUpperCase();
    const overview = await this.getLevelsOverview(userId);
    const level = overview.levels.find((item) => item.code === normalizedCode);

    if (!level) {
      throw new AppError(404, 'Level not found', { code: 'LEVEL_NOT_FOUND' });
    }

    return { level };
  },

  async getLessonBySlug(userId, slug) {
    const lesson = await courseRepository.findLessonBySlug(slug);

    if (!lesson) {
      throw new AppError(404, 'Lesson not found', { code: 'LESSON_NOT_FOUND' });
    }

    const progress = await progressRepository.upsertLessonAccess(userId, lesson.id);
    const summaries = await courseRepository.findLessonSummaries();
    const currentIndex = summaries.findIndex((item) => item.id === lesson.id);
    const previous = currentIndex > 0 ? summaries[currentIndex - 1] : null;
    const next = currentIndex >= 0 && currentIndex < summaries.length - 1 ? summaries[currentIndex + 1] : null;

    return {
      lesson: {
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        description: lesson.description,
        order: lesson.order,
        position: lesson.position,
        estimatedMinutes: lesson.estimatedMinutes,
        level: {
          id: lesson.module.level.id,
          code: lesson.module.level.code,
          title: lesson.module.level.title,
        },
        module: {
          id: lesson.module.id,
          slug: lesson.module.slug,
          title: lesson.module.title,
          order: lesson.module.order,
        },
        sections: lesson.sections.map((section) => ({
          id: section.id,
          type: section.type,
          title: section.title,
          content: section.content,
          order: section.order,
        })),
        vocabulary: lesson.vocabulary.map((word) => ({
          id: word.id,
          german: word.german,
          english: word.english,
          article: word.article,
          plural: word.plural,
          pronunciation: word.pronunciation,
          category: word.category,
          wordType: word.wordType,
          exampleDe: word.exampleDe,
          exampleEn: word.exampleEn,
        })),
        quiz: lesson.quiz
          ? {
              id: lesson.quiz.id,
              title: lesson.quiz.title,
              description: lesson.quiz.description,
              passingScore: lesson.quiz.passingScore,
              questionCount: lesson.quiz._count.questions,
            }
          : null,
        progress: {
          status: progress.status,
          bestScore: progress.bestScore ?? null,
          attemptsCount: progress.attemptsCount,
          completedAt: progress.completedAt ?? null,
          lastAccessedAt: progress.lastAccessedAt,
        },
        navigation: {
          previous: previous
            ? { slug: previous.slug, title: previous.title, order: previous.order }
            : null,
          next: next ? { slug: next.slug, title: next.title, order: next.order } : null,
        },
      },
    };
  },

  async completeLesson(userId, slug) {
    const lesson = await courseRepository.findLessonBySlug(slug);
    if (!lesson) {
      throw new AppError(404, 'Lesson not found', { code: 'LESSON_NOT_FOUND' });
    }

    const progress = await progressRepository.markLessonCompleted(userId, lesson.id);
    return {
      progress: {
        status: progress.status,
        bestScore: progress.bestScore ?? null,
        attemptsCount: progress.attemptsCount,
        completedAt: progress.completedAt ?? null,
        lastAccessedAt: progress.lastAccessedAt,
      },
    };
  },
};

export default courseService;
