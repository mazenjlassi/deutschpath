import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const app = createApp();

let quiz;
let level;
let primaryAgent;
let secondAgent;
let primaryUser;
let secondUser;
const createdEmails = [];

function optionByText(question, text) {
  const option = question.options.find((item) => item.text === text);
  if (!option) throw new Error(`Option not found: ${text}`);
  return option;
}

function questionOfType(attempt, type) {
  return attempt.questions.find((question) => question.type === type);
}

async function register(label) {
  const email = `quiz.${label}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@quiz-test.example`;
  createdEmails.push(email);
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/register').send({
    name: `Quiz ${label}`,
    email,
    password: 'German123',
  });
  expect(response.status).toBe(201);
  return { agent, user: response.body.user };
}

async function startAttempt(agent) {
  const response = await agent.post(`/api/quizzes/${quiz.id}/attempts`);
  expect(response.status).toBe(201);
  return response.body.attempt;
}

function sendAnswer(agent, attemptId, questionId, response) {
  return agent.post(`/api/attempts/${attemptId}/answers`).send({ questionId, response });
}

function collectKeys(value, keys = new Set()) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectKeys(item, keys));
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, nested]) => {
      keys.add(key);
      collectKeys(nested, keys);
    });
  }
  return keys;
}

beforeAll(async () => {
  // Seed real content first so we can also verify a seeded quiz stays intact.
  await seedDatabase();

  level = await prisma.level.create({
    data: {
      code: 'QZ1',
      title: 'Quiz Test Level',
      subtitle: 'Fixture level',
      description: 'Fixture level for quiz engine tests',
      cefrDescriptor: 'Test descriptor',
      order: 99,
    },
  });

  const module = await prisma.module.create({
    data: {
      slug: 'quiz-test-module',
      levelId: level.id,
      title: 'Quiz Test Module',
      description: 'Fixture module',
      order: 1,
    },
  });

  const lesson = await prisma.lesson.create({
    data: {
      moduleId: module.id,
      slug: 'quiz-test-lesson',
      title: 'Quiz Test Lesson',
      description: 'Fixture lesson',
      order: 900,
      position: 1,
      estimatedMinutes: 10,
    },
  });

  quiz = await prisma.quiz.create({
    data: {
      lessonId: lesson.id,
      title: 'Quiz Engine Test',
      description: 'Five questions, one of each type.',
      passingScore: 70,
      questions: {
        create: [
          {
            type: 'SINGLE_CHOICE',
            prompt: 'Choose the correct article: ___ Tisch.',
            explanation: 'Tisch is masculine, so the article is der.',
            order: 1,
            points: 1,
            options: {
              create: [
                { text: 'der', isCorrect: true, order: 1 },
                { text: 'die', isCorrect: false, order: 2 },
                { text: 'das', isCorrect: false, order: 3 },
                { text: 'den', isCorrect: false, order: 4 },
              ],
            },
          },
          {
            type: 'MULTIPLE_CHOICE',
            prompt: 'Which words are nouns?',
            explanation: 'Tisch and Buch are nouns; gehen is a verb and schnell is an adjective.',
            order: 2,
            points: 1,
            options: {
              create: [
                { text: 'Tisch', isCorrect: true, order: 1 },
                { text: 'Buch', isCorrect: true, order: 2 },
                { text: 'gehen', isCorrect: false, order: 3 },
                { text: 'schnell', isCorrect: false, order: 4 },
              ],
            },
          },
          {
            type: 'FILL_BLANK',
            prompt: 'Ich ___ aus Tunesien. (kommen)',
            correctAnswer: 'komme',
            acceptedAnswers: ['komme'],
            explanation: 'The ich-form of kommen is komme.',
            order: 3,
            points: 1,
          },
          {
            type: 'TRANSLATION_EN_DE',
            prompt: 'I am learning German.',
            correctAnswer: 'Ich lerne Deutsch',
            acceptedAnswers: ['Ich lerne Deutsch', 'Ich lerne Deutsch.'],
            explanation: 'Use the present tense: Ich lerne Deutsch.',
            order: 4,
            points: 1,
          },
          {
            type: 'SENTENCE_CONSTRUCTION',
            prompt: 'Build the sentence: “I drink water.”',
            correctAnswer: 'Ich trinke Wasser.',
            acceptedAnswers: ['Ich trinke Wasser.'],
            wordBank: ['Ich', 'trinke', 'Wasser'],
            explanation: 'Subject + verb + object: Ich trinke Wasser.',
            order: 5,
            points: 1,
          },
        ],
      },
    },
    include: {
      questions: {
        orderBy: { order: 'asc' },
        include: { options: { orderBy: { order: 'asc' } } },
      },
    },
  });

  const primary = await register('primary');
  const second = await register('second');
  primaryAgent = primary.agent;
  primaryUser = primary.user;
  secondAgent = second.agent;
  secondUser = second.user;
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
  await prisma.level.deleteMany({ where: { code: 'QZ1' } });
  // Remove seeded content so later test files can set up their own fixtures.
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

describe('quiz attempt start', () => {
  it('requires authentication and validates the quiz id', async () => {
    const anonymous = await request(app).post(`/api/quizzes/${quiz.id}/attempts`);
    expect(anonymous.status).toBe(401);

    const invalid = await primaryAgent.post('/api/quizzes/not-a-number/attempts');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');

    const missing = await primaryAgent.post('/api/quizzes/999999/attempts');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('QUIZ_NOT_FOUND');
  });

  it('returns sanitized questions and never exposes answers or explanations', async () => {
    const attempt = await startAttempt(primaryAgent);

    expect(attempt).toMatchObject({
      quizId: quiz.id,
      status: 'IN_PROGRESS',
      totalQuestions: 5,
      totalPoints: 5,
      percentage: null,
      passed: null,
    });
    expect(attempt.quiz).toMatchObject({
      id: quiz.id,
      title: 'Quiz Engine Test',
      passingScore: 70,
      lesson: { slug: 'quiz-test-lesson', title: 'Quiz Test Lesson' },
    });
    expect(attempt.questions).toHaveLength(5);
    expect(attempt.questions.map((question) => question.type)).toEqual([
      'SINGLE_CHOICE',
      'MULTIPLE_CHOICE',
      'FILL_BLANK',
      'TRANSLATION_EN_DE',
      'SENTENCE_CONSTRUCTION',
    ]);

    const keys = collectKeys(attempt);
    for (const forbidden of ['isCorrect', 'explanation', 'acceptedAnswers', 'correctAnswer', 'correctOptions']) {
      expect(keys.has(forbidden)).toBe(false);
    }

    const singleQuestion = questionOfType(attempt, 'SINGLE_CHOICE');
    expect(Object.keys(singleQuestion).sort()).toEqual(
      ['context', 'id', 'options', 'order', 'points', 'prompt', 'type'].sort(),
    );
    expect(singleQuestion.options.map((option) => option.text)).toEqual(['der', 'die', 'das', 'den']);
    singleQuestion.options.forEach((option) => {
      expect(Object.keys(option).sort()).toEqual(['id', 'order', 'text']);
    });

    const sentenceQuestion = questionOfType(attempt, 'SENTENCE_CONSTRUCTION');
    expect(sentenceQuestion.wordBank).toEqual(['Ich', 'trinke', 'Wasser']);
    expect(sentenceQuestion.options).toBeUndefined();

    const fillQuestion = questionOfType(attempt, 'FILL_BLANK');
    expect(fillQuestion.options).toBeUndefined();
    expect(fillQuestion.wordBank).toBeUndefined();
  });

  it('abandons a previous in-progress attempt when a new one starts', async () => {
    const first = await startAttempt(primaryAgent);
    const second = await startAttempt(primaryAgent);
    expect(second.id).not.toBe(first.id);

    const storedFirst = await prisma.quizAttempt.findUnique({ where: { id: first.id } });
    expect(storedFirst.status).toBe('ABANDONED');

    const question = questionOfType(first, 'SINGLE_CHOICE');
    const correctOption = optionByText(question, 'der');
    const stale = await sendAnswer(primaryAgent, first.id, question.id, { optionId: correctOption.id });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('ATTEMPT_NOT_ACTIVE');
  });
});

describe('answering questions', () => {
  it('grades single choice, supports re-answering and reveals feedback only after answering', async () => {
    const attempt = await startAttempt(primaryAgent);
    const question = questionOfType(attempt, 'SINGLE_CHOICE');
    const wrongOption = optionByText(question, 'die');
    const rightOption = optionByText(question, 'der');

    const wrong = await sendAnswer(primaryAgent, attempt.id, question.id, { optionId: wrongOption.id });
    expect(wrong.status).toBe(200);
    expect(wrong.body.answer).toMatchObject({
      questionId: question.id,
      isCorrect: false,
      pointsEarned: 0,
      explanation: 'Tisch is masculine, so the article is der.',
      correctOptions: [{ id: rightOption.id, text: 'der' }],
      acceptedAnswers: [],
    });
    expect(wrong.body.progress).toEqual({ answered: 1, total: 5 });

    const right = await sendAnswer(primaryAgent, attempt.id, question.id, { optionId: rightOption.id });
    expect(right.status).toBe(200);
    expect(right.body.answer).toMatchObject({ isCorrect: true, pointsEarned: 1 });
    expect(right.body.progress).toEqual({ answered: 1, total: 5 });
  });

  it('grades multiple choice by exact set and text answers flexibly', async () => {
    const attempt = await startAttempt(primaryAgent);

    const multiQuestion = questionOfType(attempt, 'MULTIPLE_CHOICE');
    const tisch = optionByText(multiQuestion, 'Tisch');
    const buch = optionByText(multiQuestion, 'Buch');
    const gehen = optionByText(multiQuestion, 'gehen');

    const partial = await sendAnswer(primaryAgent, attempt.id, multiQuestion.id, {
      optionIds: [tisch.id],
    });
    expect(partial.body.answer.isCorrect).toBe(false);

    const extra = await sendAnswer(primaryAgent, attempt.id, multiQuestion.id, {
      optionIds: [tisch.id, buch.id, gehen.id],
    });
    expect(extra.body.answer.isCorrect).toBe(false);

    const full = await sendAnswer(primaryAgent, attempt.id, multiQuestion.id, {
      optionIds: [buch.id, tisch.id],
    });
    expect(full.body.answer).toMatchObject({ isCorrect: true, pointsEarned: 1 });
    expect(full.body.answer.response.optionIds.sort()).toEqual([tisch.id, buch.id].sort());

    const fillQuestion = questionOfType(attempt, 'FILL_BLANK');
    const fill = await sendAnswer(primaryAgent, attempt.id, fillQuestion.id, { text: '  KOMME ' });
    expect(fill.body.answer).toMatchObject({
      isCorrect: true,
      pointsEarned: 1,
      acceptedAnswers: ['komme'],
    });

    const translationQuestion = questionOfType(attempt, 'TRANSLATION_EN_DE');
    const translation = await sendAnswer(primaryAgent, attempt.id, translationQuestion.id, {
      text: 'ich lerne deutsch!',
    });
    expect(translation.body.answer.isCorrect).toBe(true);
  });

  it('grades sentence construction by token order and stores the submission', async () => {
    const attempt = await startAttempt(primaryAgent);
    const question = questionOfType(attempt, 'SENTENCE_CONSTRUCTION');

    const wrong = await sendAnswer(primaryAgent, attempt.id, question.id, {
      tokens: ['Wasser', 'trinke', 'Ich'],
    });
    expect(wrong.body.answer).toMatchObject({
      isCorrect: false,
      pointsEarned: 0,
      acceptedAnswers: ['Ich trinke Wasser.'],
    });
    expect(wrong.body.answer.response).toEqual({ tokens: ['Wasser', 'trinke', 'Ich'] });

    const right = await sendAnswer(primaryAgent, attempt.id, question.id, {
      tokens: ['Ich', 'trinke', 'Wasser'],
    });
    expect(right.body.answer).toMatchObject({ isCorrect: true, pointsEarned: 1 });
  });

  it('rejects invalid responses, foreign questions and attempts of other users', async () => {
    const attempt = await startAttempt(primaryAgent);
    const singleQuestion = questionOfType(attempt, 'SINGLE_CHOICE');

    const missing = await sendAnswer(primaryAgent, attempt.id, singleQuestion.id, {});
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('INVALID_RESPONSE');

    const unknownOption = await sendAnswer(primaryAgent, attempt.id, singleQuestion.id, { optionId: 999999 });
    expect(unknownOption.status).toBe(400);
    expect(unknownOption.body.error.code).toBe('INVALID_RESPONSE');

    const unknownQuestion = await sendAnswer(primaryAgent, attempt.id, 999999, { text: 'etwas' });
    expect(unknownQuestion.status).toBe(404);
    expect(unknownQuestion.body.error.code).toBe('QUESTION_NOT_FOUND');

    const emptyText = await sendAnswer(primaryAgent, attempt.id, questionOfType(attempt, 'FILL_BLANK').id, {
      text: '   ',
    });
    expect(emptyText.status).toBe(400);
    expect(emptyText.body.error.code).toBe('VALIDATION_ERROR');

    const foreign = await sendAnswer(secondAgent, attempt.id, singleQuestion.id, {
      optionId: optionByText(singleQuestion, 'der').id,
    });
    expect(foreign.status).toBe(404);
    expect(foreign.body.error.code).toBe('ATTEMPT_NOT_FOUND');
  });
});

describe('submitting attempts and progress', () => {
  async function answerAll(agent, attempt, correctness) {
    for (const question of attempt.questions) {
      const correct = correctness[question.type];
      let response;
      if (question.type === 'SINGLE_CHOICE') {
        response = { optionId: optionByText(question, correct ? 'der' : 'die').id };
      } else if (question.type === 'MULTIPLE_CHOICE') {
        response = {
          optionIds: correct
            ? [optionByText(question, 'Tisch').id, optionByText(question, 'Buch').id]
            : [optionByText(question, 'gehen').id],
        };
      } else if (question.type === 'FILL_BLANK') {
        response = { text: correct ? 'komme' : 'kommst' };
      } else if (question.type === 'TRANSLATION_EN_DE') {
        response = { text: correct ? 'Ich lerne Deutsch' : 'Ich lernen Deutsch' };
      } else {
        response = { tokens: correct ? ['Ich', 'trinke', 'Wasser'] : ['Wasser', 'Ich', 'trinke'] };
      }
      const result = await sendAnswer(agent, attempt.id, question.id, response);
      expect(result.status).toBe(200);
      expect(result.body.answer.isCorrect).toBe(correct);
    }
  }

  it('rejects incomplete submissions, then completes, passes and updates progress', async () => {
    const attempt = await startAttempt(primaryAgent);
    const singleQuestion = questionOfType(attempt, 'SINGLE_CHOICE');
    await sendAnswer(primaryAgent, attempt.id, singleQuestion.id, {
      optionId: optionByText(singleQuestion, 'der').id,
    });

    const incomplete = await primaryAgent.post(`/api/attempts/${attempt.id}/submit`);
    expect(incomplete.status).toBe(400);
    expect(incomplete.body.error.code).toBe('INCOMPLETE_ATTEMPT');
    expect(incomplete.body.error.details).toEqual({ answered: 1, total: 5 });

    // Answer the remaining four: four correct out of five = 80%.
    for (const question of attempt.questions.filter((item) => item.id !== singleQuestion.id)) {
      let response;
      if (question.type === 'MULTIPLE_CHOICE') {
        response = {
          optionIds: [optionByText(question, 'Tisch').id, optionByText(question, 'Buch').id],
        };
      } else if (question.type === 'FILL_BLANK') {
        response = { text: 'komme' };
      } else if (question.type === 'TRANSLATION_EN_DE') {
        response = { text: 'Ich lerne Deutsch' };
      } else {
        response = { tokens: ['Wasser', 'trinke', 'Ich'] };
      }
      const result = await sendAnswer(primaryAgent, attempt.id, question.id, response);
      expect(result.status).toBe(200);
    }

    const submit = await primaryAgent.post(`/api/attempts/${attempt.id}/submit`);
    expect(submit.status).toBe(200);
    expect(submit.body.attempt).toMatchObject({
      id: attempt.id,
      status: 'COMPLETED',
      score: 4,
      totalPoints: 5,
      correctAnswers: 4,
      totalQuestions: 5,
      percentage: 80,
      passed: true,
      passingScore: 70,
    });
    expect(submit.body.attempt.completedAt).toBeTruthy();
    expect(submit.body.attempt.progress).toMatchObject({
      status: 'COMPLETED',
      bestScore: 80,
      attemptsCount: 1,
    });
    expect(submit.body.attempt.progress.completedAt).toBeTruthy();
    expect(submit.body.attempt.quiz.lesson).toMatchObject({ slug: 'quiz-test-lesson' });

    // Submitting or answering again is rejected.
    const resubmit = await primaryAgent.post(`/api/attempts/${attempt.id}/submit`);
    expect(resubmit.status).toBe(409);
    expect(resubmit.body.error.code).toBe('ATTEMPT_COMPLETED');

    const lateAnswer = await sendAnswer(primaryAgent, attempt.id, singleQuestion.id, {
      optionId: optionByText(singleQuestion, 'der').id,
    });
    expect(lateAnswer.status).toBe(409);
    expect(lateAnswer.body.error.code).toBe('ATTEMPT_COMPLETED');

    // Result review endpoint returns answers, explanations and model answers.
    const review = await primaryAgent.get(`/api/attempts/${attempt.id}`);
    expect(review.status).toBe(200);
    expect(review.body.attempt).toMatchObject({ id: attempt.id, status: 'COMPLETED', percentage: 80, passed: true });
    expect(review.body.attempt.review).toHaveLength(5);
    const singleReview = review.body.attempt.review.find((item) => item.question.type === 'SINGLE_CHOICE');
    expect(singleReview).toMatchObject({ isCorrect: true, pointsEarned: 1 });
    expect(singleReview.correctOptions[0].text).toBe('der');
    expect(singleReview.explanation).toContain('Tisch is masculine');
    const sentenceReview = review.body.attempt.review.find(
      (item) => item.question.type === 'SENTENCE_CONSTRUCTION',
    );
    expect(sentenceReview).toMatchObject({ isCorrect: false, pointsEarned: 0 });
    expect(sentenceReview.response).toEqual({ tokens: ['Wasser', 'trinke', 'Ich'] });
    expect(sentenceReview.acceptedAnswers).toEqual(['Ich trinke Wasser.']);

    // Another user cannot read the attempt.
    const foreignReview = await secondAgent.get(`/api/attempts/${attempt.id}`);
    expect(foreignReview.status).toBe(404);
    expect(foreignReview.body.error.code).toBe('ATTEMPT_NOT_FOUND');

    const missingReview = await primaryAgent.get('/api/attempts/999999');
    expect(missingReview.status).toBe(404);
  });

  it('keeps the best score and completion when a later attempt fails', async () => {
    const attempt = await startAttempt(primaryAgent);
    // Only one correct answer out of five = 20%.
    await answerAll(primaryAgent, attempt, {
      SINGLE_CHOICE: true,
      MULTIPLE_CHOICE: false,
      FILL_BLANK: false,
      TRANSLATION_EN_DE: false,
      SENTENCE_CONSTRUCTION: false,
    });

    const submit = await primaryAgent.post(`/api/attempts/${attempt.id}/submit`);
    expect(submit.status).toBe(200);
    expect(submit.body.attempt).toMatchObject({ percentage: 20, passed: false });
    expect(submit.body.attempt.progress).toMatchObject({
      status: 'COMPLETED',
      bestScore: 80,
      attemptsCount: 2,
    });
  });

  it('tracks a failing first attempt as in progress and completes it after a pass', async () => {
    const failing = await startAttempt(secondAgent);
    // Two correct out of five = 40%.
    await answerAll(secondAgent, failing, {
      SINGLE_CHOICE: true,
      MULTIPLE_CHOICE: true,
      FILL_BLANK: false,
      TRANSLATION_EN_DE: false,
      SENTENCE_CONSTRUCTION: false,
    });

    const failSubmit = await secondAgent.post(`/api/attempts/${failing.id}/submit`);
    expect(failSubmit.status).toBe(200);
    expect(failSubmit.body.attempt).toMatchObject({ percentage: 40, passed: false });
    expect(failSubmit.body.attempt.progress).toMatchObject({
      status: 'IN_PROGRESS',
      bestScore: 40,
      attemptsCount: 1,
      completedAt: null,
    });

    const passing = await startAttempt(secondAgent);
    await answerAll(secondAgent, passing, {
      SINGLE_CHOICE: true,
      MULTIPLE_CHOICE: true,
      FILL_BLANK: true,
      TRANSLATION_EN_DE: true,
      SENTENCE_CONSTRUCTION: true,
    });
    const passSubmit = await secondAgent.post(`/api/attempts/${passing.id}/submit`);
    expect(passSubmit.status).toBe(200);
    expect(passSubmit.body.attempt).toMatchObject({ percentage: 100, passed: true, score: 5 });
    expect(passSubmit.body.attempt.progress).toMatchObject({
      status: 'COMPLETED',
      bestScore: 100,
      attemptsCount: 2,
    });
    expect(passSubmit.body.attempt.progress.completedAt).toBeTruthy();

    // The lesson overview now reflects the completed lesson for the second user.
    const overview = await secondAgent.get('/api/levels');
    const lessonSummary = overview.body.levels
      .find((item) => item.code === 'QZ1')
      .modules[0].lessons.find((item) => item.slug === 'quiz-test-lesson');
    expect(lessonSummary).toMatchObject({ status: 'COMPLETED', bestScore: 100, attemptsCount: 2 });
  });
});
