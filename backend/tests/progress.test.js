import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const app = createApp();
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;

let primaryAgent;
let secondAgent;
let primaryUser;
let secondUser;
const createdEmails = [];
let lessons;
let levels;
let totalVocabulary;
let halloWord;

async function register(label) {
  const email = `progress.${label}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@progress-test.example`;
  createdEmails.push(email);
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/register').send({
    name: `Progress ${label}`,
    email,
    password: 'German123',
  });
  expect(response.status).toBe(201);
  return { agent, user: response.body.user };
}

async function resetLearnerData() {
  const userIds = [primaryUser.id, secondUser.id];
  await prisma.quizAttemptAnswer.deleteMany({ where: { attempt: { userId: { in: userIds } } } });
  await prisma.quizAttempt.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userProgress.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.vocabularyProgress.deleteMany({ where: { userId: { in: userIds } } });
}

function makeAttempt({ userId, quizId, status = 'COMPLETED', percentage, passed, startedAt, completedAt, durationSeconds = 120 }) {
  const completed = status === 'COMPLETED';
  const start = completedAt ? new Date(completedAt.getTime() - durationSeconds * 1000) : startedAt;
  return prisma.quizAttempt.create({
    data: {
      userId,
      quizId,
      status,
      score: completed ? Math.round(percentage / 10) : 0,
      totalPoints: 10,
      correctAnswers: completed ? Math.round(percentage / 10) : 0,
      totalQuestions: 10,
      percentage: completed ? percentage : null,
      passed: completed ? passed : null,
      startedAt: start,
      completedAt: completed ? completedAt : null,
    },
  });
}

const PROJECTED_ATTEMPT_KEYS = [
  'completedAt',
  'correctAnswers',
  'durationSeconds',
  'id',
  'lessonSlug',
  'lessonTitle',
  'levelCode',
  'passed',
  'passingScore',
  'percentage',
  'quizId',
  'quizTitle',
  'score',
  'startedAt',
  'status',
  'totalPoints',
  'totalQuestions',
];

beforeAll(async () => {
  await seedDatabase();

  const primary = await register('primary');
  const second = await register('second');
  primaryAgent = primary.agent;
  primaryUser = primary.user;
  secondAgent = second.agent;
  secondUser = second.user;

  lessons = await prisma.lesson.findMany({
    orderBy: { order: 'asc' },
    include: {
      quiz: true,
      module: { include: { level: true } },
    },
  });
  levels = await prisma.level.findMany({
    orderBy: { order: 'asc' },
    include: {
      modules: {
        orderBy: { order: 'asc' },
        include: { lessons: { orderBy: { order: 'asc' }, include: { quiz: true } } },
      },
    },
  });
  totalVocabulary = await prisma.vocabulary.count();
  halloWord = await prisma.vocabulary.findFirst({ where: { german: 'Hallo', wordType: 'INTERJECTION' } });

  expect(lessons).toHaveLength(40);
  expect(levels.map((level) => level.code)).toEqual(['A0', 'A1', 'A2']);
  expect(halloWord).toBeTruthy();
});

beforeEach(async () => {
  await resetLearnerData();
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  await prisma.$transaction([
    prisma.quizAttemptAnswer.deleteMany(),
    prisma.quizAttempt.deleteMany(),
    prisma.userProgress.deleteMany(),
    prisma.vocabularyProgress.deleteMany(),
    prisma.answerOption.deleteMany(),
    prisma.question.deleteMany(),
    prisma.quiz.deleteMany(),
    prisma.lessonSection.deleteMany(),
    prisma.lesson.deleteMany(),
    prisma.module.deleteMany(),
    prisma.vocabulary.deleteMany(),
    prisma.learningPlan.deleteMany(),
    prisma.quickTip.deleteMany(),
    prisma.level.deleteMany(),
  ]);
  await prisma.$disconnect();
});

describe('progress API validation', () => {
  it('requires authentication and validates history query parameters', async () => {
    const overview = await request(app).get('/api/progress');
    expect(overview.status).toBe(401);
    const history = await request(app).get('/api/progress/quiz-history');
    expect(history.status).toBe(401);

    const cases = [
      ['/api/progress/quiz-history?page=0', 'page'],
      ['/api/progress/quiz-history?page=abc', 'page'],
      ['/api/progress/quiz-history?pageSize=0', 'pageSize'],
      ['/api/progress/quiz-history?pageSize=51', 'pageSize'],
      ['/api/progress/quiz-history?status=WEIRD', 'status'],
      ['/api/progress/quiz-history?status=done', 'status'],
    ];
    for (const [url, path] of cases) {
      const response = await primaryAgent.get(url);
      expect(response.status, url).toBe(400);
      expect(response.body.error.code, url).toBe('VALIDATION_ERROR');
      expect(response.body.error.details[0].path, url).toBe(path);
    }

    const lower = await primaryAgent.get('/api/progress/quiz-history?status=completed');
    expect(lower.status).toBe(200);
    expect(lower.body.meta.status).toBe('COMPLETED');
  });
});

describe('progress overview for a fresh learner', () => {
  it('returns zeroed summary, all levels, the first lesson and empty vocabulary history', async () => {
    const response = await primaryAgent.get('/api/progress');
    expect(response.status).toBe(200);

    expect(response.body.summary).toEqual({
      totalLessons: 40,
      completedLessons: 0,
      inProgressLessons: 0,
      lessonCompletionPercent: 0,
      totalQuizzes: 40,
      totalAttempts: 0,
      completedAttempts: 0,
      passedAttempts: 0,
      averageScore: null,
      bestScore: null,
      passRate: null,
      reviewedVocabulary: 0,
      masteredVocabulary: 0,
      dueVocabulary: 0,
    });

    expect(response.body.levels).toHaveLength(3);
    const expectedTotals = { A0: 10, A1: 15, A2: 15 };
    for (const level of response.body.levels) {
      expect(level).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          code: expect.any(String),
          title: expect.any(String),
          subtitle: expect.any(String),
          description: expect.any(String),
          totalLessons: expectedTotals[level.code],
          completedLessons: 0,
          inProgressLessons: 0,
          percentage: 0,
          moduleCount: expect.any(Number),
        }),
      );
      expect(level.moduleCount).toBeGreaterThan(0);
      expect(level.nextLesson).toEqual(
        expect.objectContaining({ slug: expect.any(String), title: expect.any(String), status: 'NOT_STARTED' }),
      );
    }
    const a0 = response.body.levels.find((level) => level.code === 'A0');
    expect(a0.totalLessons).toBe(10);
    expect(a0.nextLesson.slug).toBe('hallo-und-guten-tag');

    const firstLesson = lessons[0];
    expect(firstLesson.slug).toBe('hallo-und-guten-tag');
    expect(response.body.nextLesson).toEqual({
      id: firstLesson.id,
      slug: firstLesson.slug,
      title: firstLesson.title,
      description: firstLesson.description,
      order: firstLesson.order,
      estimatedMinutes: firstLesson.estimatedMinutes,
      status: 'NOT_STARTED',
      bestScore: null,
      level: { code: 'A0', title: firstLesson.module.level.title },
      module: { title: firstLesson.module.title },
      quiz: { id: firstLesson.quiz.id, passingScore: 70, questionCount: 10 },
    });

    expect(response.body.vocabulary).toEqual({
      total: totalVocabulary,
      reviewedCount: 0,
      newCount: totalVocabulary,
      dueCount: 0,
      learningCount: 0,
      masteredCount: 0,
    });
    expect(response.body.recentAttempts).toEqual([]);

    const second = await secondAgent.get('/api/progress');
    expect(second.status).toBe(200);
    expect(second.body.summary).toEqual(response.body.summary);
    expect(second.body.nextLesson.slug).toBe('hallo-und-guten-tag');
  });
});

describe('lesson completion and next-lesson selection', () => {
  it('tracks completed and in-progress lessons per level and keeps learner data isolated', async () => {
    const completeFirst = await primaryAgent.post('/api/lessons/hallo-und-guten-tag/complete');
    expect(completeFirst.status).toBe(200);

    let overview = await primaryAgent.get('/api/progress');
    expect(overview.body.summary).toMatchObject({
      totalLessons: 40,
      completedLessons: 1,
      inProgressLessons: 0,
      lessonCompletionPercent: 3,
    });
    let a0 = overview.body.levels.find((level) => level.code === 'A0');
    expect(a0).toMatchObject({
      totalLessons: 10,
      completedLessons: 1,
      inProgressLessons: 0,
      percentage: 10,
    });
    expect(a0.nextLesson).toMatchObject({ slug: 'das-bin-ich', status: 'NOT_STARTED' });
    expect(overview.body.nextLesson).toMatchObject({
      slug: 'das-bin-ich',
      status: 'NOT_STARTED',
      level: { code: 'A0' },
      module: { title: expect.any(String) },
    });

    // Opening a lesson marks it IN_PROGRESS, which becomes the next lesson.
    const openSecond = await primaryAgent.get('/api/lessons/das-bin-ich');
    expect(openSecond.status).toBe(200);

    overview = await primaryAgent.get('/api/progress');
    expect(overview.body.summary).toMatchObject({
      completedLessons: 1,
      inProgressLessons: 1,
      lessonCompletionPercent: 3,
    });
    a0 = overview.body.levels.find((level) => level.code === 'A0');
    expect(a0).toMatchObject({ completedLessons: 1, inProgressLessons: 1, percentage: 10 });
    expect(a0.nextLesson).toMatchObject({ slug: 'das-bin-ich', status: 'IN_PROGRESS' });
    expect(overview.body.nextLesson).toMatchObject({ slug: 'das-bin-ich', status: 'IN_PROGRESS' });

    const completeSecond = await primaryAgent.post('/api/lessons/das-bin-ich/complete');
    expect(completeSecond.status).toBe(200);

    overview = await primaryAgent.get('/api/progress');
    expect(overview.body.summary).toMatchObject({
      completedLessons: 2,
      inProgressLessons: 0,
      lessonCompletionPercent: 5,
    });
    a0 = overview.body.levels.find((level) => level.code === 'A0');
    expect(a0).toMatchObject({ completedLessons: 2, inProgressLessons: 0, percentage: 20 });
    expect(a0.nextLesson).toMatchObject({ slug: 'zahlen-und-daten', status: 'NOT_STARTED' });
    expect(overview.body.nextLesson.slug).toBe('zahlen-und-daten');

    const otherA1 = overview.body.levels.find((level) => level.code === 'A1');
    expect(otherA1).toMatchObject({ completedLessons: 0, inProgressLessons: 0, percentage: 0 });

    const second = await secondAgent.get('/api/progress');
    expect(second.body.summary).toMatchObject({ completedLessons: 0, inProgressLessons: 0 });
    expect(second.body.nextLesson.slug).toBe('hallo-und-guten-tag');
  });
});

describe('quiz statistics, recent attempts and history', () => {
  it('aggregates completed attempts, keeps the five most recent and paginates/filters history', async () => {
    const now = Date.now();
    const lessonIndexes = [0, 1, 10, 11, 25, 26];
    const percentages = [50, 60, 70, 80, 90, 100];
    const created = [];

    for (let i = 0; i < percentages.length; i += 1) {
      const lesson = lessons[lessonIndexes[i]];
      const completedAt = new Date(now - (6 - i) * HOUR);
      const attempt = await makeAttempt({
        userId: primaryUser.id,
        quizId: lesson.quiz.id,
        percentage: percentages[i],
        passed: percentages[i] >= 70,
        completedAt,
        durationSeconds: 60 * (i + 1),
      });
      created.push({ attempt, lesson });
    }

    const latestLesson = lessons[2];
    const inProgress = await makeAttempt({
      userId: primaryUser.id,
      quizId: latestLesson.quiz.id,
      status: 'IN_PROGRESS',
      startedAt: new Date(now - 10 * MINUTE),
    });
    const abandoned = await makeAttempt({
      userId: primaryUser.id,
      quizId: lessons[3].quiz.id,
      status: 'ABANDONED',
      startedAt: new Date(now - 7 * HOUR),
    });

    const overview = await primaryAgent.get('/api/progress');
    expect(overview.status).toBe(200);
    expect(overview.body.summary).toMatchObject({
      totalAttempts: 8,
      completedAttempts: 6,
      passedAttempts: 4,
      averageScore: 75,
      bestScore: 100,
      passRate: 67,
    });

    expect(overview.body.recentAttempts).toHaveLength(5);
    expect(overview.body.recentAttempts.map((attempt) => attempt.percentage)).toEqual([100, 90, 80, 70, 60]);
    expect(overview.body.recentAttempts.map((attempt) => attempt.id)).not.toContain(created[0].attempt.id);
    expect(overview.body.recentAttempts.every((attempt) => attempt.status === 'COMPLETED')).toBe(true);

    const latest = overview.body.recentAttempts[0];
    const latestLessonData = created[5].lesson;
    expect(Object.keys(latest).sort()).toEqual(PROJECTED_ATTEMPT_KEYS);
    expect(latest).toMatchObject({
      id: created[5].attempt.id,
      quizId: latestLessonData.quiz.id,
      quizTitle: latestLessonData.quiz.title,
      passingScore: latestLessonData.quiz.passingScore,
      lessonSlug: latestLessonData.slug,
      lessonTitle: latestLessonData.title,
      levelCode: latestLessonData.module.level.code,
      status: 'COMPLETED',
      score: 10,
      totalPoints: 10,
      correctAnswers: 10,
      totalQuestions: 10,
      percentage: 100,
      passed: true,
      durationSeconds: 360,
    });
    expect(new Date(latest.completedAt).getTime()).toBe(new Date(now - HOUR).getTime());
    expect(new Date(latest.startedAt).getTime()).toBe(new Date(now - HOUR).getTime() - 360 * 1000);

    const fifth = overview.body.recentAttempts[4];
    expect(fifth).toMatchObject({
      id: created[1].attempt.id,
      percentage: 60,
      passed: false,
      score: 6,
      durationSeconds: 120,
    });

    const defaultHistory = await primaryAgent.get('/api/progress/quiz-history');
    expect(defaultHistory.status).toBe(200);
    expect(defaultHistory.body.meta).toEqual({
      page: 1,
      pageSize: 10,
      total: 8,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      status: null,
      statusCounts: { all: 8, completed: 6, inProgress: 1, abandoned: 1 },
    });
    expect(defaultHistory.body.attempts).toHaveLength(8);
    expect(defaultHistory.body.attempts[0].id).toBe(inProgress.id);
    expect(defaultHistory.body.attempts[0].status).toBe('IN_PROGRESS');
    expect(defaultHistory.body.attempts[0]).toMatchObject({
      percentage: null,
      passed: null,
      completedAt: null,
      durationSeconds: null,
    });
    expect(defaultHistory.body.attempts[1].id).toBe(created[5].attempt.id);
    expect(defaultHistory.body.attempts[7].id).toBe(abandoned.id);
    expect(defaultHistory.body.attempts[7].status).toBe('ABANDONED');

    const completedPageOne = await primaryAgent.get(
      '/api/progress/quiz-history?status=COMPLETED&page=1&pageSize=3',
    );
    expect(completedPageOne.status).toBe(200);
    expect(completedPageOne.body.meta).toEqual({
      page: 1,
      pageSize: 3,
      total: 6,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
      status: 'COMPLETED',
      statusCounts: { all: 8, completed: 6, inProgress: 1, abandoned: 1 },
    });
    expect(completedPageOne.body.attempts.map((attempt) => attempt.percentage)).toEqual([100, 90, 80]);
    expect(completedPageOne.body.attempts.every((attempt) => attempt.status === 'COMPLETED')).toBe(true);

    const completedPageTwo = await primaryAgent.get(
      '/api/progress/quiz-history?status=COMPLETED&page=2&pageSize=3',
    );
    expect(completedPageTwo.body.meta).toMatchObject({
      page: 2,
      totalPages: 2,
      hasNextPage: false,
      hasPreviousPage: true,
    });
    expect(completedPageTwo.body.attempts.map((attempt) => attempt.percentage)).toEqual([70, 60, 50]);
    const pageIds = new Set(completedPageOne.body.attempts.map((attempt) => attempt.id));
    expect(completedPageTwo.body.attempts.every((attempt) => !pageIds.has(attempt.id))).toBe(true);

    const inProgressOnly = await primaryAgent.get('/api/progress/quiz-history?status=in_progress');
    expect(inProgressOnly.status).toBe(200);
    expect(inProgressOnly.body.meta).toMatchObject({ total: 1, status: 'IN_PROGRESS' });
    expect(inProgressOnly.body.attempts[0].id).toBe(inProgress.id);

    const abandonedOnly = await primaryAgent.get('/api/progress/quiz-history?status=ABANDONED');
    expect(abandonedOnly.body.meta).toMatchObject({ total: 1, status: 'ABANDONED' });
    expect(abandonedOnly.body.attempts[0].id).toBe(abandoned.id);

    const beyond = await primaryAgent.get('/api/progress/quiz-history?page=99&pageSize=5');
    expect(beyond.status).toBe(200);
    expect(beyond.body.attempts).toEqual([]);
    expect(beyond.body.meta).toMatchObject({
      page: 99,
      total: 8,
      totalPages: 2,
      hasNextPage: false,
      hasPreviousPage: true,
    });

    const second = await secondAgent.get('/api/progress');
    expect(second.body.summary).toMatchObject({
      totalAttempts: 0,
      completedAttempts: 0,
      averageScore: null,
      bestScore: null,
      passRate: null,
    });
    expect(second.body.recentAttempts).toEqual([]);
    const secondHistory = await secondAgent.get('/api/progress/quiz-history');
    expect(secondHistory.body.attempts).toEqual([]);
    expect(secondHistory.body.meta).toMatchObject({
      total: 0,
      totalPages: 1,
      statusCounts: { all: 0, completed: 0, inProgress: 0, abandoned: 0 },
    });
  });

  it('includes flashcard progress in the overview and updates due counts', async () => {
    const reviewed = await primaryAgent.post(`/api/vocabulary/${halloWord.id}/review`).send({ rating: 'GOOD' });
    expect(reviewed.status).toBe(200);

    let overview = await primaryAgent.get('/api/progress');
    expect(overview.body.summary).toMatchObject({
      reviewedVocabulary: 1,
      masteredVocabulary: 0,
      dueVocabulary: 0,
    });
    expect(overview.body.vocabulary).toEqual({
      total: totalVocabulary,
      reviewedCount: 1,
      newCount: totalVocabulary - 1,
      dueCount: 0,
      learningCount: 1,
      masteredCount: 0,
    });

    await prisma.vocabularyProgress.update({
      where: { userId_vocabularyId: { userId: primaryUser.id, vocabularyId: halloWord.id } },
      data: { dueAt: new Date(Date.now() - MINUTE) },
    });

    overview = await primaryAgent.get('/api/progress');
    expect(overview.body.summary).toMatchObject({
      reviewedVocabulary: 1,
      masteredVocabulary: 0,
      dueVocabulary: 1,
    });
    expect(overview.body.vocabulary).toMatchObject({ dueCount: 1, learningCount: 1, masteredCount: 0 });

    const second = await secondAgent.get('/api/progress');
    expect(second.body.summary).toMatchObject({
      reviewedVocabulary: 0,
      dueVocabulary: 0,
      masteredVocabulary: 0,
    });
  });
});
