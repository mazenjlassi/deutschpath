import { describe, expect, it } from 'vitest';
import {
  AGAIN_DELAY_MINUTES,
  DEFAULT_EASE_FACTOR,
  MAX_EASE_FACTOR,
  MIN_EASE_FACTOR,
  getCardState,
  initialState,
  scheduleReview,
} from '../src/utils/srs.js';

const NOW = new Date('2026-12-22T10:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;
const MINUTE = 60 * 1000;

function daysFromNow(date) {
  return (date.getTime() - NOW.getTime()) / DAY;
}

describe('initialState', () => {
  it('returns a fresh default state for a new card', () => {
    const state = initialState();
    expect(state).toEqual({
      repetitions: 0,
      intervalDays: 0,
      easeFactor: DEFAULT_EASE_FACTOR,
      lapses: 0,
      timesReviewed: 0,
    });
    expect(initialState()).not.toBe(state);
  });
});

describe('scheduleReview – GOOD', () => {
  it('expands intervals 1 → 3 → interval × ease', () => {
    const first = scheduleReview(null, 'GOOD', NOW);
    expect(first).toMatchObject({
      repetitions: 1,
      intervalDays: 1,
      easeFactor: 2.5,
      lapses: 0,
      timesReviewed: 1,
      lastRating: 'GOOD',
      lastReviewedAt: NOW,
    });
    expect(first.dueAt.getTime()).toBe(NOW.getTime() + DAY);

    const second = scheduleReview(first, 'GOOD', NOW);
    expect(second).toMatchObject({ repetitions: 2, intervalDays: 3, easeFactor: 2.5, timesReviewed: 2 });
    expect(daysFromNow(second.dueAt)).toBe(3);

    const third = scheduleReview(second, 'GOOD', NOW);
    expect(third.intervalDays).toBe(8); // round(3 × 2.5)
    expect(daysFromNow(third.dueAt)).toBe(8);

    const fourth = scheduleReview(third, 'GOOD', NOW);
    expect(fourth).toMatchObject({ repetitions: 4, intervalDays: 20, easeFactor: 2.5 }); // round(8 × 2.5)

    const fifth = scheduleReview(fourth, 'GOOD', NOW);
    expect(fifth.intervalDays).toBe(50); // round(20 × 2.5)
  });

  it('uses a larger interval after a harder card lowered the ease factor', () => {
    const hard = scheduleReview(null, 'HARD', NOW); // 1 day, ease 2.35
    const good = scheduleReview(hard, 'GOOD', NOW); // reps 1 → 3 days
    expect(good.intervalDays).toBe(3);
    const next = scheduleReview(good, 'GOOD', NOW); // round(3 × 2.35) = 7
    expect(next.intervalDays).toBe(7);
    expect(next.easeFactor).toBeCloseTo(2.35, 5);
  });
});

describe('scheduleReview – HARD', () => {
  it('uses a modest interval and lowers ease by 0.15', () => {
    const first = scheduleReview(null, 'HARD', NOW);
    expect(first).toMatchObject({
      repetitions: 1,
      intervalDays: 1,
      easeFactor: 2.35,
      lapses: 0,
      timesReviewed: 1,
      lastRating: 'HARD',
    });
    expect(daysFromNow(first.dueAt)).toBe(1);

    const previous = { repetitions: 2, intervalDays: 8, easeFactor: 2.5, lapses: 0, timesReviewed: 2 };
    const next = scheduleReview(previous, 'HARD', NOW);
    expect(next).toMatchObject({ repetitions: 3, intervalDays: 10, easeFactor: 2.35, timesReviewed: 3 });
    expect(daysFromNow(next.dueAt)).toBe(10);
  });

  it('never drops ease below the minimum', () => {
    let state = null;
    for (let i = 0; i < 15; i += 1) {
      state = scheduleReview(state, 'HARD', NOW);
    }
    expect(state.easeFactor).toBe(MIN_EASE_FACTOR);
  });
});

describe('scheduleReview – EASY', () => {
  it('gives longer intervals and raises ease by 0.15', () => {
    const first = scheduleReview(null, 'EASY', NOW);
    expect(first).toMatchObject({
      repetitions: 1,
      intervalDays: 3,
      easeFactor: 2.65,
      lapses: 0,
      timesReviewed: 1,
      lastRating: 'EASY',
    });
    expect(daysFromNow(first.dueAt)).toBe(3);

    const second = scheduleReview(first, 'EASY', NOW);
    expect(second).toMatchObject({ repetitions: 2, intervalDays: 7, easeFactor: 2.8 });

    const third = scheduleReview(second, 'EASY', NOW);
    // ease rises to 2.95 and interval = max(7 + 1, round(7 × 2.95 × 1.3)) = 27
    expect(third.intervalDays).toBe(27);
    expect(third.easeFactor).toBe(2.95);
    expect(daysFromNow(third.dueAt)).toBe(27);
  });

  it('caps ease at the maximum', () => {
    let state = null;
    for (let i = 0; i < 10; i += 1) {
      state = scheduleReview(state, 'EASY', NOW);
    }
    expect(state.easeFactor).toBe(MAX_EASE_FACTOR);
  });
});

describe('scheduleReview – AGAIN', () => {
  it('resets the streak, records a lapse and schedules a 10-minute relearn step', () => {
    const previous = {
      repetitions: 4,
      intervalDays: 20,
      easeFactor: 2.5,
      lapses: 1,
      timesReviewed: 5,
    };
    const next = scheduleReview(previous, 'AGAIN', NOW);
    expect(next).toMatchObject({
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.3,
      lapses: 2,
      timesReviewed: 6,
      lastRating: 'AGAIN',
      lastReviewedAt: NOW,
    });
    expect(next.dueAt.getTime()).toBe(NOW.getTime() + AGAIN_DELAY_MINUTES * MINUTE);
    // The input object is not mutated.
    expect(previous).toMatchObject({ repetitions: 4, intervalDays: 20, lapses: 1, timesReviewed: 5 });
  });

  it('does not reduce ease below the minimum', () => {
    const next = scheduleReview(
      { repetitions: 0, intervalDays: 0, easeFactor: 1.3, lapses: 0, timesReviewed: 0 },
      'AGAIN',
      NOW,
    );
    expect(next.easeFactor).toBe(MIN_EASE_FACTOR);
  });

  it('restarts the GOOD ladder after a lapse', () => {
    const lapsed = scheduleReview(
      { repetitions: 4, intervalDays: 20, easeFactor: 2.5, lapses: 0, timesReviewed: 4 },
      'AGAIN',
      NOW,
    );
    const relearned = scheduleReview(lapsed, 'GOOD', NOW);
    expect(relearned).toMatchObject({
      repetitions: 1,
      intervalDays: 1,
      easeFactor: 2.3,
      lapses: 1,
      timesReviewed: 6,
      lastRating: 'GOOD',
    });
  });
});

describe('scheduleReview – validation', () => {
  it('rejects unknown ratings and invalid dates', () => {
    expect(() => scheduleReview(null, 'PERFECT', NOW)).toThrow(/Unknown review rating/);
    expect(() => scheduleReview(null, 'GOOD', new Date('not a date'))).toThrow(/valid Date/);
    expect(() => scheduleReview(null, 'GOOD', '2026-12-22')).toThrow(/valid Date/);
  });

  it('fills defaults when previous progress fields are missing', () => {
    const next = scheduleReview({ repetitions: null, intervalDays: null, easeFactor: null }, 'GOOD', NOW);
    expect(next).toMatchObject({
      repetitions: 1,
      intervalDays: 1,
      easeFactor: DEFAULT_EASE_FACTOR,
      lapses: 0,
      timesReviewed: 1,
    });
  });
});

describe('getCardState', () => {
  it('returns NEW for cards without progress', () => {
    expect(getCardState(null, NOW)).toBe('NEW');
    expect(getCardState(undefined, NOW)).toBe('NEW');
  });

  it('returns DUE when the due date has passed or is exactly now', () => {
    expect(getCardState({ dueAt: new Date(NOW.getTime() - MINUTE), intervalDays: 1 }, NOW)).toBe('DUE');
    expect(getCardState({ dueAt: new Date(NOW.getTime()), intervalDays: 1 }, NOW)).toBe('DUE');
    expect(getCardState({ dueAt: new Date(NOW.getTime() - DAY), intervalDays: 30 }, NOW)).toBe('DUE');
  });

  it('distinguishes LEARNING from MASTERED for future cards', () => {
    expect(getCardState({ dueAt: new Date(NOW.getTime() + DAY), intervalDays: 3 }, NOW)).toBe('LEARNING');
    expect(getCardState({ dueAt: new Date(NOW.getTime() + DAY), intervalDays: 20 }, NOW)).toBe('LEARNING');
    expect(getCardState({ dueAt: new Date(NOW.getTime() + DAY), intervalDays: 21 }, NOW)).toBe('MASTERED');
    expect(getCardState({ dueAt: new Date(NOW.getTime() + 30 * DAY), intervalDays: 30 }, NOW)).toBe('MASTERED');
  });

  it('accepts ISO date strings for dueAt', () => {
    expect(getCardState({ dueAt: new Date(NOW.getTime() - MINUTE).toISOString(), intervalDays: 1 }, NOW)).toBe('DUE');
    expect(getCardState({ dueAt: new Date(NOW.getTime() + DAY).toISOString(), intervalDays: 3 }, NOW)).toBe('LEARNING');
  });
});
