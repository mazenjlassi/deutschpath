import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { validateContent } from '../src/data/index.js';
import { seedDatabase } from '../prisma/seed.js';

const app = createApp();
const testEmail = `studyhub.${Date.now()}@content-test.example`;

async function cleanContent() {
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
}

describe('structured content validation', () => {
  it('passes all curriculum, vocabulary, quiz and study-hub checks', () => {
    const result = validateContent();
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(result.stats).toMatchObject({
      levels: 3,
      vocabulary: 1132,
      vocabularyByLevel: { A0: 347, A1: 400, A2: 385 },
      modules: 13,
      lessons: 40,
      lessonsByLevel: { A0: 10, A1: 15, A2: 15 },
      quizQuestions: 400,
      studyPlans: 4,
      quickTips: 15,
    });
  });
});

describe('database seed and study hub', () => {
  let firstSeed;
  let secondSeed;
  let agent;

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await cleanContent();

    firstSeed = await seedDatabase();
    secondSeed = await seedDatabase();

    agent = request.agent(app);
    const register = await agent.post('/api/auth/register').send({
      name: 'Study Hub Tester',
      email: testEmail,
      password: 'German123',
    });
    expect(register.status).toBe(201);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await cleanContent();
    await prisma.$disconnect();
  });

  it('seeds every content table with the expected counts', async () => {
    expect(firstSeed).toEqual(secondSeed);

    const counts = {
      levels: await prisma.level.count(),
      modules: await prisma.module.count(),
      lessons: await prisma.lesson.count(),
      sections: await prisma.lessonSection.count(),
      vocabulary: await prisma.vocabulary.count(),
      quizzes: await prisma.quiz.count(),
      questions: await prisma.question.count(),
      options: await prisma.answerOption.count(),
      plans: await prisma.learningPlan.count(),
      tips: await prisma.quickTip.count(),
    };

    expect(counts).toEqual({
      levels: 3,
      modules: 13,
      lessons: 40,
      sections: 200,
      vocabulary: 1132,
      quizzes: 40,
      questions: 400,
      options: 800,
      plans: 4,
      tips: 15,
    });
  });

  it('is idempotent: re-seeding does not duplicate rows or create orphans', async () => {
    const lessons = await prisma.lesson.findMany({
      include: { _count: { select: { vocabulary: true, sections: true } } },
    });
    expect(lessons).toHaveLength(40);
    for (const lesson of lessons) {
      expect(lesson._count.sections).toBe(5);
      expect(lesson._count.vocabulary).toBeGreaterThanOrEqual(8);
    }

    const orders = lessons.map((lesson) => lesson.order).sort((a, b) => a - b);
    expect(orders).toEqual(Array.from({ length: 40 }, (_, index) => index + 1));

    const quizzes = await prisma.quiz.findMany({
      include: { _count: { select: { questions: true } } },
    });
    expect(quizzes.every((quiz) => quiz._count.questions === 10)).toBe(true);

    const questionTypes = await prisma.question.groupBy({
      by: ['type'],
      _count: { _all: true },
    });
    const byType = Object.fromEntries(questionTypes.map((row) => [row.type, row._count._all]));
    expect(byType).toEqual({
      SINGLE_CHOICE: 120,
      MULTIPLE_CHOICE: 80,
      FILL_BLANK: 80,
      TRANSLATION_EN_DE: 80,
      SENTENCE_CONSTRUCTION: 40,
    });
  });

  it('requires authentication for the study hub', async () => {
    const response = await request(app).get('/api/study-hub');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns learning plans and easy points from the study hub', async () => {
    const response = await agent.get('/api/study-hub');
    expect(response.status).toBe(200);
    expect(response.body.plans).toHaveLength(4);
    expect(response.body.tips).toHaveLength(15);
    expect(response.body.meta).toMatchObject({ planCount: 4, tipCount: 15 });
    expect(response.body.meta.tipCategories.length).toBeGreaterThanOrEqual(5);

    const a0Plan = response.body.plans.find((plan) => plan.slug === 'a0-two-week-starter');
    expect(a0Plan).toMatchObject({ levelCode: 'A0', durationWeeks: 2 });
    expect(a0Plan.schedule).toHaveLength(2);
    expect(a0Plan.dailyRoutine.length).toBeGreaterThanOrEqual(2);
    expect(a0Plan.sourceNote).toBeTruthy();

    const a2Plan = response.body.plans.find((plan) => plan.slug === 'a2-twelve-week-fluency');
    expect(a2Plan.schedule).toHaveLength(12);
    expect(a2Plan.schedule[11].checkpoint).toBeTruthy();

    const tip = response.body.tips.find((item) => item.slug === 'umlaute-aussprechen');
    expect(tip.category).toBe('Pronunciation');
    expect(tip.points.length).toBeGreaterThanOrEqual(4);
    expect(tip.examples.length).toBeGreaterThanOrEqual(2);
  });
});
