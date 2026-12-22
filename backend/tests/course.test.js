import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import prisma from '../src/config/prisma.js';

const app = createApp();

let level;
let lessonOne;
let lessonTwo;
let agent;
const testEmail = `course.${Date.now()}@course-test.example`;

beforeAll(async () => {
  await prisma.level.deleteMany({ where: { code: 'A0' } });

  level = await prisma.level.create({
    data: {
      code: 'A0',
      title: 'First Steps',
      subtitle: 'Start from zero',
      description: 'Test level description',
      cefrDescriptor: 'Can understand and use familiar everyday expressions.',
      order: 1,
    },
  });

  const module = await prisma.module.create({
    data: {
      slug: 'a0-test-module',
      levelId: level.id,
      title: 'Getting Started',
      description: 'Test module description',
      order: 1,
    },
  });

  lessonOne = await prisma.lesson.create({
    data: {
      moduleId: module.id,
      slug: 'test-lesson-one',
      title: 'Test Lesson One',
      description: 'First test lesson',
      order: 1,
      position: 1,
      estimatedMinutes: 20,
      sections: {
        create: [
          {
            type: 'OBJECTIVES',
            title: 'What you will learn',
            order: 1,
            content: { items: ['Greet someone in German'] },
          },
          {
            type: 'GRAMMAR',
            title: 'Greetings',
            order: 2,
            content: { paragraphs: ['German has formal and informal greetings.'] },
          },
        ],
      },
    },
  });

  lessonTwo = await prisma.lesson.create({
    data: {
      moduleId: module.id,
      slug: 'test-lesson-two',
      title: 'Test Lesson Two',
      description: 'Second test lesson',
      order: 2,
      position: 2,
      estimatedMinutes: 25,
    },
  });

  agent = request.agent(app);
  const register = await agent.post('/api/auth/register').send({
    name: 'Course Tester',
    email: testEmail,
    password: 'German123',
  });
  expect(register.status).toBe(201);
});

afterAll(async () => {
  await prisma.level.deleteMany({ where: { code: 'A0' } });
  await prisma.user.deleteMany({ where: { email: testEmail } });
  await prisma.$disconnect();
});

describe('course endpoints', () => {
  it('requires authentication', async () => {
    const response = await request(app).get('/api/levels');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('lists levels, modules and lessons with fresh progress', async () => {
    const response = await agent.get('/api/levels');

    expect(response.status).toBe(200);
    expect(response.body.overall).toEqual({ totalLessons: 2, completedLessons: 0, percentage: 0 });

    const a0 = response.body.levels.find((item) => item.code === 'A0');
    expect(a0).toMatchObject({ title: 'First Steps', totalLessons: 2, completedLessons: 0, percentage: 0 });
    expect(a0.modules).toHaveLength(1);
    expect(a0.modules[0].lessons.map((lesson) => lesson.slug)).toEqual(['test-lesson-one', 'test-lesson-two']);
    expect(a0.modules[0].lessons[0].status).toBe('NOT_STARTED');
    expect(response.body.nextLesson.slug).toBe('test-lesson-one');
  });

  it('returns a level path by code (case-insensitive)', async () => {
    const response = await agent.get('/api/levels/a0');
    expect(response.status).toBe(200);
    expect(response.body.level.code).toBe('A0');
    expect(response.body.level.modules[0].lessons).toHaveLength(2);
  });

  it('returns a full lesson, marks it in progress and exposes neighbours', async () => {
    const response = await agent.get('/api/lessons/test-lesson-one');

    expect(response.status).toBe(200);
    const { lesson } = response.body;
    expect(lesson.title).toBe('Test Lesson One');
    expect(lesson.level.code).toBe('A0');
    expect(lesson.sections.map((section) => section.type)).toEqual(['OBJECTIVES', 'GRAMMAR']);
    expect(lesson.sections[0].content.items).toEqual(['Greet someone in German']);
    expect(lesson.progress.status).toBe('IN_PROGRESS');
    expect(lesson.navigation.previous).toBeNull();
    expect(lesson.navigation.next).toMatchObject({ slug: 'test-lesson-two', title: 'Test Lesson Two' });

    const overview = await agent.get('/api/levels');
    const a0 = overview.body.levels.find((item) => item.code === 'A0');
    expect(a0.inProgressLessons).toBe(1);
    expect(a0.nextLesson.slug).toBe('test-lesson-one');
  });

  it('marks a lesson complete and keeps completion after revisiting', async () => {
    const complete = await agent.post('/api/lessons/test-lesson-one/complete');
    expect(complete.status).toBe(200);
    expect(complete.body.progress.status).toBe('COMPLETED');
    expect(complete.body.progress.completedAt).toBeTruthy();

    const overview = await agent.get('/api/levels');
    const a0 = overview.body.levels.find((item) => item.code === 'A0');
    expect(a0.completedLessons).toBe(1);
    expect(a0.percentage).toBe(50);
    expect(overview.body.overall).toEqual({ totalLessons: 2, completedLessons: 1, percentage: 50 });
    expect(overview.body.nextLesson.slug).toBe('test-lesson-two');

    const revisit = await agent.get('/api/lessons/test-lesson-one');
    expect(revisit.body.lesson.progress.status).toBe('COMPLETED');
  });

  it('returns 404 for unknown lessons and levels, and 400 for invalid level codes', async () => {
    const missingLesson = await agent.get('/api/lessons/not-a-real-lesson');
    expect(missingLesson.status).toBe(404);
    expect(missingLesson.body.error.code).toBe('LESSON_NOT_FOUND');

    const missingLevel = await agent.get('/api/levels/A1');
    expect(missingLevel.status).toBe(404);
    expect(missingLevel.body.error.code).toBe('LEVEL_NOT_FOUND');

    const invalidLevel = await agent.get('/api/levels/B2');
    expect(invalidLevel.status).toBe(400);
    expect(invalidLevel.body.error.code).toBe('VALIDATION_ERROR');

    const invalidSlug = await agent.get('/api/lessons/Not_A_Slug');
    expect(invalidSlug.status).toBe(400);
  });
});
