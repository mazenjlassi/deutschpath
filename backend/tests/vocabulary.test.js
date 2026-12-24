import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import prisma from '../src/config/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const app = createApp();
const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

let primaryAgent;
let secondAgent;
let primaryUser;
let secondUser;
let hallo;
let courtesyWords;
let totalVocabulary;
let countsByLevel;
const createdEmails = [];

async function register(label) {
  const email = `vocab.${label}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@vocab-test.example`;
  createdEmails.push(email);
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/register').send({
    name: `Vocab ${label}`,
    email,
    password: 'German123',
  });
  expect(response.status).toBe(201);
  return { agent, user: response.body.user };
}

function makeProgressData(vocabularyId, userId, overrides = {}) {
  const now = Date.now();
  return {
    userId,
    vocabularyId,
    repetitions: 1,
    intervalDays: 1,
    easeFactor: 2.5,
    dueAt: new Date(now - 30 * MINUTE),
    lastReviewedAt: new Date(now - DAY),
    lastRating: 'GOOD',
    lapses: 0,
    timesReviewed: 1,
    ...overrides,
  };
}

beforeAll(async () => {
  await seedDatabase();

  const primary = await register('primary');
  const second = await register('second');
  primaryAgent = primary.agent;
  primaryUser = primary.user;
  secondAgent = second.agent;
  secondUser = second.user;

  hallo = await prisma.vocabulary.findFirst({ where: { german: 'Hallo', wordType: 'INTERJECTION' } });
  expect(hallo).toBeTruthy();

  courtesyWords = await prisma.vocabulary.findMany({
    where: { level: { code: 'A0' }, category: 'courtesy' },
    orderBy: [{ german: 'asc' }, { id: 'asc' }],
  });
  expect(courtesyWords).toHaveLength(7);

  totalVocabulary = await prisma.vocabulary.count();
  countsByLevel = {
    A0: await prisma.vocabulary.count({ where: { level: { code: 'A0' } } }),
    A1: await prisma.vocabulary.count({ where: { level: { code: 'A1' } } }),
    A2: await prisma.vocabulary.count({ where: { level: { code: 'A2' } } }),
  };
});

beforeEach(async () => {
  await prisma.vocabularyProgress.deleteMany({
    where: { userId: { in: [primaryUser.id, secondUser.id] } },
  });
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

describe('vocabulary API validation', () => {
  it('requires authentication for every endpoint', async () => {
    const list = await request(app).get('/api/vocabulary');
    expect(list.status).toBe(401);
    const summary = await request(app).get('/api/vocabulary/summary');
    expect(summary.status).toBe(401);
    const flashcards = await request(app).get('/api/vocabulary/flashcards');
    expect(flashcards.status).toBe(401);
    const review = await request(app).post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'GOOD' });
    expect(review.status).toBe(401);
  });

  it('rejects invalid query parameters, ids and ratings', async () => {
    const cases = [
      ['/api/vocabulary?level=B2', 'level'],
      ['/api/vocabulary?wordType=banana', 'wordType'],
      ['/api/vocabulary?page=0', 'page'],
      ['/api/vocabulary?page=abc', 'page'],
      ['/api/vocabulary?pageSize=101', 'pageSize'],
      ['/api/vocabulary/flashcards?mode=weird', 'mode'],
      ['/api/vocabulary/flashcards?limit=0', 'limit'],
      ['/api/vocabulary/flashcards?limit=51', 'limit'],
      ['/api/vocabulary/flashcards?level=Z9', 'level'],
    ];
    for (const [url, path] of cases) {
      const response = await primaryAgent.get(url);
      expect(response.status, url).toBe(400);
      expect(response.body.error.code, url).toBe('VALIDATION_ERROR');
      expect(response.body.error.details[0].path, url).toBe(path);
    }

    const badId = await primaryAgent.post('/api/vocabulary/not-an-id/review').send({ rating: 'GOOD' });
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('VALIDATION_ERROR');

    const badRating = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'PERFECT' });
    expect(badRating.status).toBe(400);
    expect(badRating.body.error.details[0].path).toBe('rating');

    const missingRating = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({});
    expect(missingRating.status).toBe(400);

    const unknownWord = await primaryAgent.post('/api/vocabulary/9999999/review').send({ rating: 'GOOD' });
    expect(unknownWord.status).toBe(404);
    expect(unknownWord.body.error.code).toBe('VOCABULARY_NOT_FOUND');
  });
});

describe('vocabulary dictionary', () => {
  it('returns paginated words with filter options and learner state', async () => {
    const response = await primaryAgent.get('/api/vocabulary');
    expect(response.status).toBe(200);
    expect(response.body.vocabulary).toHaveLength(24);
    expect(response.body.meta).toMatchObject({
      total: totalVocabulary,
      page: 1,
      pageSize: 24,
      totalPages: Math.ceil(totalVocabulary / 24),
      hasNextPage: true,
      hasPreviousPage: false,
      query: { search: null, level: null, category: null, wordType: null },
    });

    const options = response.body.meta.filterOptions;
    expect(options.levels.map((level) => level.code)).toEqual(['A0', 'A1', 'A2']);
    expect(options.categories).toContain('food');
    expect(options.categories).toContain('courtesy');
    expect(options.wordTypes).toContain('NOUN');
    expect(options.wordTypes).toHaveLength(11);
    expect([...options.categories].sort()).toEqual(options.categories);

    const first = response.body.vocabulary[0];
    expect(first).toEqual(
      expect.objectContaining({
        id: expect.any(Number),
        german: expect.any(String),
        english: expect.any(String),
        pronunciation: expect.any(String),
        levelCode: expect.any(String),
        levelTitle: expect.any(String),
        category: expect.any(String),
        wordType: expect.any(String),
        state: 'NEW',
        isNew: true,
        isDue: false,
        progress: null,
      }),
    );
    expect(first).toHaveProperty('article');
    expect(first).toHaveProperty('plural');
    expect(first).toHaveProperty('exampleDe');
    expect(first).toHaveProperty('exampleEn');
  });

  it('searches German and English and shows full words', async () => {
    const response = await primaryAgent.get('/api/vocabulary?search=Hallo');
    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBeGreaterThanOrEqual(1);
    const item = response.body.vocabulary.find((word) => word.id === hallo.id);
    expect(item).toMatchObject({
      german: 'Hallo',
      english: 'hello',
      article: null,
      plural: null,
      levelCode: 'A0',
      category: 'greetings',
      wordType: 'INTERJECTION',
      state: 'NEW',
      progress: null,
    });
    expect(item.pronunciation).toBeTruthy();
    expect(item.exampleDe).toContain('Hallo');
    expect(item.exampleEn).toBeTruthy();
    for (const word of response.body.vocabulary) {
      expect(`${word.german} ${word.english}`.toLowerCase()).toContain('hallo');
    }

    const englishSearch = await primaryAgent.get('/api/vocabulary?search=HELLO');
    expect(englishSearch.body.meta.query.search).toBe('HELLO');
    expect(englishSearch.body.vocabulary.some((word) => word.id === hallo.id)).toBe(true);

    const empty = await primaryAgent.get('/api/vocabulary?search=zzzz-no-such-word');
    expect(empty.status).toBe(200);
    expect(empty.body.vocabulary).toEqual([]);
    expect(empty.body.meta).toMatchObject({ total: 0, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
  });

  it('filters by level, category, word type and combines them', async () => {
    for (const code of ['A0', 'A1', 'A2']) {
      const response = await primaryAgent.get(`/api/vocabulary?level=${code.toLowerCase()}&pageSize=100`);
      expect(response.status).toBe(200);
      expect(response.body.meta.total).toBe(countsByLevel[code]);
      expect(response.body.meta.query.level).toBe(code);
      expect(response.body.vocabulary).toHaveLength(100);
      expect(response.body.vocabulary.every((word) => word.levelCode === code)).toBe(true);
    }

    const categoryCount = await prisma.vocabulary.count({ where: { category: 'food' } });
    const food = await primaryAgent.get('/api/vocabulary?category=food&pageSize=100');
    expect(food.body.meta.total).toBe(categoryCount);
    expect(food.body.vocabulary.every((word) => word.category === 'food')).toBe(true);
    expect(food.body.vocabulary.some((word) => word.article)).toBe(true);

    const nounsCount = await prisma.vocabulary.count({ where: { wordType: 'NOUN' } });
    const nouns = await primaryAgent.get('/api/vocabulary?wordType=NOUN&pageSize=50');
    expect(nouns.body.meta.total).toBe(nounsCount);
    expect(nouns.body.vocabulary).toHaveLength(50);
    expect(nouns.body.vocabulary.every((word) => word.wordType === 'NOUN')).toBe(true);

    const combinedCount = await prisma.vocabulary.count({
      where: { level: { code: 'A0' }, category: 'food', wordType: 'NOUN' },
    });
    const combined = await primaryAgent.get('/api/vocabulary?level=A0&category=food&wordType=NOUN');
    expect(combined.body.meta.total).toBe(combinedCount);
    expect(
      combined.body.vocabulary.every(
        (word) => word.levelCode === 'A0' && word.category === 'food' && word.wordType === 'NOUN',
      ),
    ).toBe(true);

    const none = await primaryAgent.get('/api/vocabulary?level=A1&category=courtesy');
    expect(none.body.meta.total).toBe(0);
    expect(none.body.vocabulary).toEqual([]);
  });

  it('paginates without overlaps', async () => {
    const pageOne = await primaryAgent.get('/api/vocabulary?page=1&pageSize=10');
    const pageTwo = await primaryAgent.get('/api/vocabulary?page=2&pageSize=10');
    expect(pageOne.body.vocabulary).toHaveLength(10);
    expect(pageTwo.body.vocabulary).toHaveLength(10);
    expect(pageTwo.body.meta).toMatchObject({ page: 2, hasPreviousPage: true, hasNextPage: true });

    const idsOne = new Set(pageOne.body.vocabulary.map((word) => word.id));
    expect(pageTwo.body.vocabulary.every((word) => !idsOne.has(word.id))).toBe(true);

    const beyond = await primaryAgent.get('/api/vocabulary?page=999&pageSize=24');
    expect(beyond.status).toBe(200);
    expect(beyond.body.vocabulary).toEqual([]);
    expect(beyond.body.meta).toMatchObject({
      total: totalVocabulary,
      page: 999,
      hasNextPage: false,
      hasPreviousPage: true,
    });
  });
});

describe('SRS reviews and summary', () => {
  it('schedules reviews, returns updated card and summary and keeps progress per user', async () => {
    const initial = await primaryAgent.get('/api/vocabulary/summary');
    expect(initial.status).toBe(200);
    expect(initial.body.summary).toEqual({
      total: totalVocabulary,
      reviewedCount: 0,
      newCount: totalVocabulary,
      dueCount: 0,
      learningCount: 0,
      masteredCount: 0,
    });

    const good = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'GOOD' });
    expect(good.status).toBe(200);
    expect(good.body.card).toMatchObject({
      id: hallo.id,
      state: 'LEARNING',
      isNew: false,
      isDue: false,
      progress: {
        repetitions: 1,
        intervalDays: 1,
        easeFactor: 2.5,
        lapses: 0,
        timesReviewed: 1,
        lastRating: 'GOOD',
        isDue: false,
        state: 'LEARNING',
      },
    });
    const firstProgress = good.body.card.progress;
    expect(new Date(firstProgress.dueAt).getTime() - new Date(firstProgress.lastReviewedAt).getTime()).toBe(DAY);
    expect(good.body.summary).toMatchObject({
      total: totalVocabulary,
      reviewedCount: 1,
      newCount: totalVocabulary - 1,
      dueCount: 0,
      learningCount: 1,
      masteredCount: 0,
    });

    const summary = await primaryAgent.get('/api/vocabulary/summary');
    expect(summary.body.summary).toEqual(good.body.summary);

    const listed = await primaryAgent.get('/api/vocabulary?search=Hallo');
    const listedHallo = listed.body.vocabulary.find((word) => word.id === hallo.id);
    expect(listedHallo).toMatchObject({
      state: 'LEARNING',
      isNew: false,
      isDue: false,
      progress: { repetitions: 1, timesReviewed: 1, lastRating: 'GOOD' },
    });

    // Second review: EASY after one GOOD → 7 days, ease 2.65.
    const easy = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'EASY' });
    expect(easy.status).toBe(200);
    expect(easy.body.card.progress).toMatchObject({
      repetitions: 2,
      intervalDays: 7,
      easeFactor: 2.65,
      lapses: 0,
      timesReviewed: 2,
      lastRating: 'EASY',
      state: 'LEARNING',
    });

    // Third review: AGAIN resets and schedules a 10-minute relearn step.
    const again = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'AGAIN' });
    expect(again.status).toBe(200);
    expect(again.body.card.progress).toMatchObject({
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.45,
      lapses: 1,
      timesReviewed: 3,
      lastRating: 'AGAIN',
      isDue: false,
      state: 'LEARNING',
    });
    const againProgress = again.body.card.progress;
    expect(new Date(againProgress.dueAt).getTime() - new Date(againProgress.lastReviewedAt).getTime()).toBe(
      10 * MINUTE,
    );

    // Climb the EASY ladder until the interval reaches the mastered threshold (21+ days).
    for (let i = 0; i < 3; i += 1) {
      const response = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'EASY' });
      expect(response.status).toBe(200);
    }
    const mastered = await primaryAgent.get('/api/vocabulary/summary');
    expect(mastered.body.summary).toMatchObject({
      reviewedCount: 1,
      newCount: totalVocabulary - 1,
      dueCount: 0,
      learningCount: 0,
      masteredCount: 1,
    });
    const masteredList = await primaryAgent.get('/api/vocabulary?search=Hallo');
    const masteredHallo = masteredList.body.vocabulary.find((word) => word.id === hallo.id);
    expect(masteredHallo).toMatchObject({
      state: 'MASTERED',
      isDue: false,
      progress: { intervalDays: 26, easeFactor: 2.9, timesReviewed: 6, lastRating: 'EASY' },
    });

    // Force the card due and check state priority, due queue and recovery after GOOD.
    await prisma.vocabularyProgress.update({
      where: { userId_vocabularyId: { userId: primaryUser.id, vocabularyId: hallo.id } },
      data: { dueAt: new Date(Date.now() - MINUTE) },
    });

    const dueSummary = await primaryAgent.get('/api/vocabulary/summary');
    expect(dueSummary.body.summary).toMatchObject({ dueCount: 1, masteredCount: 1, learningCount: 0 });

    const dueList = await primaryAgent.get('/api/vocabulary?search=Hallo');
    expect(dueList.body.vocabulary.find((word) => word.id === hallo.id)).toMatchObject({
      state: 'DUE',
      isDue: true,
      progress: { isDue: true, state: 'DUE' },
    });

    const dueQueue = await primaryAgent.get('/api/vocabulary/flashcards?mode=due');
    expect(dueQueue.status).toBe(200);
    expect(dueQueue.body.meta).toMatchObject({ mode: 'due', dueCount: 1, returned: 1 });
    expect(dueQueue.body.cards[0]).toMatchObject({ id: hallo.id, state: 'DUE', isDue: true });

    const recovered = await primaryAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'GOOD' });
    expect(recovered.status).toBe(200);
    expect(recovered.body.card).toMatchObject({
      state: 'MASTERED',
      isDue: false,
      progress: { repetitions: 4, intervalDays: 75, easeFactor: 2.9, timesReviewed: 7, lastRating: 'GOOD' },
    });
    expect(recovered.body.summary).toMatchObject({ dueCount: 0, masteredCount: 1 });

    // Another learner has completely separate progress.
    const secondSummary = await secondAgent.get('/api/vocabulary/summary');
    expect(secondSummary.body.summary).toMatchObject({
      reviewedCount: 0,
      newCount: totalVocabulary,
      dueCount: 0,
    });
    const secondList = await secondAgent.get('/api/vocabulary?search=Hallo');
    expect(secondList.body.vocabulary.find((word) => word.id === hallo.id)).toMatchObject({
      state: 'NEW',
      progress: null,
    });

    const secondReview = await secondAgent.post(`/api/vocabulary/${hallo.id}/review`).send({ rating: 'AGAIN' });
    expect(secondReview.body.card.progress).toMatchObject({ repetitions: 0, lapses: 1, timesReviewed: 1 });
    const primaryListAfter = await primaryAgent.get('/api/vocabulary?search=Hallo');
    expect(primaryListAfter.body.vocabulary.find((word) => word.id === hallo.id)).toMatchObject({
      state: 'MASTERED',
      progress: { timesReviewed: 7 },
    });
  });
});

describe('flashcard queues', () => {
  it('filters decks by level and category and reports meta counts', async () => {
    const a0 = await primaryAgent.get('/api/vocabulary/flashcards?level=A0&limit=3');
    expect(a0.status).toBe(200);
    expect(a0.body.cards).toHaveLength(3);
    expect(a0.body.cards.every((card) => card.levelCode === 'A0' && card.state === 'NEW')).toBe(true);
    expect(a0.body.meta).toMatchObject({
      mode: 'smart',
      limit: 3,
      returned: 3,
      total: countsByLevel.A0,
      dueCount: 0,
      newCount: countsByLevel.A0,
    });
    expect(a0.body.meta.filterOptions.categories).toContain('courtesy');

    const none = await primaryAgent.get('/api/vocabulary/flashcards?level=A1&category=courtesy');
    expect(none.body.cards).toEqual([]);
    expect(none.body.meta).toMatchObject({ total: 0, dueCount: 0, newCount: 0, returned: 0 });

    const invalid = await primaryAgent.get('/api/vocabulary/flashcards?category=food&limit=2');
    expect(invalid.body.cards).toHaveLength(2);
    expect(invalid.body.cards.every((card) => card.category === 'food')).toBe(true);
    expect(invalid.body.meta.total).toBe(await prisma.vocabulary.count({ where: { category: 'food' } }));
  });

  it('orders smart queues due → new → upcoming, and keeps due/new filters strict', async () => {
    const now = Date.now();
    const first = courtesyWords[0];
    const last = courtesyWords[6];

    await prisma.vocabularyProgress.createMany({
      data: [
        makeProgressData(first.id, primaryUser.id, {
          dueAt: new Date(now - 30 * MINUTE),
          lastReviewedAt: new Date(now - DAY),
        }),
        makeProgressData(last.id, primaryUser.id, {
          repetitions: 2,
          intervalDays: 3,
          dueAt: new Date(now + 2 * DAY),
          lastReviewedAt: new Date(now - DAY),
          timesReviewed: 2,
        }),
      ],
    });

    const deckUrl = '/api/vocabulary/flashcards?level=A0&category=courtesy&limit=10';

    const smart = await primaryAgent.get(`${deckUrl}&mode=smart`);
    expect(smart.status).toBe(200);
    expect(smart.body.cards).toHaveLength(7);
    expect(smart.body.meta).toMatchObject({
      mode: 'smart',
      total: 7,
      dueCount: 1,
      newCount: 5,
      returned: 7,
    });
    expect(smart.body.cards[0]).toMatchObject({ id: first.id, state: 'DUE', isDue: true });
    expect(smart.body.cards[6]).toMatchObject({ id: last.id, state: 'LEARNING', isDue: false });
    expect(smart.body.cards.slice(1, 6).every((card) => card.state === 'NEW' && card.isNew)).toBe(true);
    const expectedNewIds = courtesyWords
      .filter((word) => word.id !== first.id && word.id !== last.id)
      .map((word) => word.id)
      .sort((a, b) => a - b);
    expect(smart.body.cards.slice(1, 6).map((card) => card.id).sort((a, b) => a - b)).toEqual(expectedNewIds);

    const due = await primaryAgent.get(`${deckUrl}&mode=due`);
    expect(due.body.cards).toHaveLength(1);
    expect(due.body.cards[0]).toMatchObject({ id: first.id, state: 'DUE' });
    expect(due.body.meta).toMatchObject({ mode: 'due', dueCount: 1, newCount: 5 });

    const fresh = await primaryAgent.get(`${deckUrl}&mode=new`);
    expect(fresh.body.cards).toHaveLength(5);
    expect(fresh.body.cards.every((card) => card.state === 'NEW' && card.progress === null)).toBe(true);
    expect(fresh.body.cards.some((card) => card.id === last.id)).toBe(false);
    expect(fresh.body.meta).toMatchObject({ mode: 'new', dueCount: 1, newCount: 5 });

    // Scenario B: every card is scheduled; two are due (earliest first), five are upcoming.
    await prisma.vocabularyProgress.deleteMany({
      where: { userId: primaryUser.id, vocabularyId: { in: courtesyWords.map((word) => word.id) } },
    });
    await prisma.vocabularyProgress.createMany({
      data: courtesyWords.map((word, index) => {
        if (index === 0) {
          return makeProgressData(word.id, primaryUser.id, {
            repetitions: 2,
            intervalDays: 5,
            dueAt: new Date(now - 60 * MINUTE),
            timesReviewed: 2,
          });
        }
        if (index === 1) {
          return makeProgressData(word.id, primaryUser.id, {
            repetitions: 2,
            intervalDays: 5,
            dueAt: new Date(now - 3 * 60 * MINUTE),
            timesReviewed: 2,
          });
        }
        return makeProgressData(word.id, primaryUser.id, {
          repetitions: 3,
          intervalDays: 7,
          dueAt: new Date(now + (index - 1) * DAY),
          timesReviewed: 3,
        });
      }),
    });

    const scheduled = await primaryAgent.get(`${deckUrl}&mode=smart`);
    expect(scheduled.body.cards).toHaveLength(7);
    expect(scheduled.body.cards.map((card) => card.id)).toEqual([
      courtesyWords[1].id,
      courtesyWords[0].id,
      courtesyWords[2].id,
      courtesyWords[3].id,
      courtesyWords[4].id,
      courtesyWords[5].id,
      courtesyWords[6].id,
    ]);
    expect(scheduled.body.cards.slice(0, 2).every((card) => card.state === 'DUE')).toBe(true);
    expect(scheduled.body.cards.slice(2).every((card) => card.state === 'LEARNING')).toBe(true);
    expect(scheduled.body.meta).toMatchObject({ dueCount: 2, newCount: 0, total: 7 });

    // Reviewing the earliest due card clears it from the due queue.
    const reviewed = await primaryAgent.post(`/api/vocabulary/${courtesyWords[1].id}/review`).send({ rating: 'GOOD' });
    expect(reviewed.status).toBe(200);
    const afterReview = await primaryAgent.get(`${deckUrl}&mode=due`);
    expect(afterReview.body.cards).toHaveLength(1);
    expect(afterReview.body.cards[0].id).toBe(courtesyWords[0].id);
    expect(afterReview.body.meta.dueCount).toBe(1);
  });
});
