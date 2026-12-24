// Spaced-repetition scheduler for vocabulary flashcards.
// Pure functions only: the service layer loads/saves progress and passes `now`.

export const REVIEW_RATINGS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];

export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;
export const MAX_EASE_FACTOR = 3.2;
export const AGAIN_DELAY_MINUTES = 10;
export const MASTERED_INTERVAL_DAYS = 21;

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MINUTE_IN_MS = 60 * 1000;

export function initialState() {
  return {
    repetitions: 0,
    intervalDays: 0,
    easeFactor: DEFAULT_EASE_FACTOR,
    lapses: 0,
    timesReviewed: 0,
  };
}

function clampEase(value) {
  const rounded = Math.round(value * 100) / 100;
  return Math.min(MAX_EASE_FACTOR, Math.max(MIN_EASE_FACTOR, rounded));
}

function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_IN_MS);
}

function readPrevious(previous) {
  const base = initialState();
  if (!previous) return base;
  return {
    repetitions: Number.isInteger(previous.repetitions) && previous.repetitions > 0 ? previous.repetitions : 0,
    intervalDays: Number.isFinite(previous.intervalDays) && previous.intervalDays > 0 ? previous.intervalDays : 0,
    easeFactor: Number.isFinite(previous.easeFactor) ? previous.easeFactor : base.easeFactor,
    lapses: Number.isInteger(previous.lapses) && previous.lapses > 0 ? previous.lapses : 0,
    timesReviewed:
      Number.isInteger(previous.timesReviewed) && previous.timesReviewed > 0 ? previous.timesReviewed : 0,
  };
}

/**
 * Schedule the next review for a card.
 *
 * - AGAIN: reset the streak, subtract ease, review again in 10 minutes.
 * - HARD: shorter interval, slightly lower ease.
 * - GOOD: standard expanding interval (1 day → 3 days → interval × ease).
 * - EASY: longer interval, slightly higher ease.
 *
 * @param {object|null} previous existing progress fields (or null for a new card)
 * @param {'AGAIN'|'HARD'|'GOOD'|'EASY'} rating difficulty rating chosen by the learner
 * @param {Date} [now] review time
 */
export function scheduleReview(previous, rating, now = new Date()) {
  if (!REVIEW_RATINGS.includes(rating)) {
    throw new Error(`Unknown review rating: ${rating}`);
  }
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new Error('scheduleReview requires a valid Date');
  }

  const prev = readPrevious(previous);
  const base = {
    repetitions: prev.repetitions,
    intervalDays: prev.intervalDays,
    easeFactor: prev.easeFactor,
    lapses: prev.lapses,
    timesReviewed: prev.timesReviewed + 1,
    lastRating: rating,
    lastReviewedAt: new Date(now.getTime()),
  };

  switch (rating) {
    case 'AGAIN': {
      const easeFactor = clampEase(prev.easeFactor - 0.2);
      const dueAt = new Date(now.getTime() + AGAIN_DELAY_MINUTES * MINUTE_IN_MS);
      return {
        ...base,
        repetitions: 0,
        intervalDays: 0,
        easeFactor,
        lapses: prev.lapses + 1,
        dueAt,
      };
    }

    case 'HARD': {
      const easeFactor = clampEase(prev.easeFactor - 0.15);
      const intervalDays =
        prev.repetitions === 0 ? 1 : Math.max(1, Math.round(prev.intervalDays * 1.2));
      return {
        ...base,
        repetitions: prev.repetitions + 1,
        intervalDays,
        easeFactor,
        dueAt: addDays(now, intervalDays),
      };
    }

    case 'GOOD': {
      let intervalDays;
      if (prev.repetitions === 0) intervalDays = 1;
      else if (prev.repetitions === 1) intervalDays = 3;
      else intervalDays = Math.max(1, Math.round(prev.intervalDays * prev.easeFactor));
      return {
        ...base,
        repetitions: prev.repetitions + 1,
        intervalDays,
        dueAt: addDays(now, intervalDays),
      };
    }

    case 'EASY': {
      const easeFactor = clampEase(prev.easeFactor + 0.15);
      let intervalDays;
      if (prev.repetitions === 0) intervalDays = 3;
      else if (prev.repetitions === 1) intervalDays = 7;
      else {
        intervalDays = Math.max(
          prev.intervalDays + 1,
          Math.round(prev.intervalDays * easeFactor * 1.3),
        );
      }
      return {
        ...base,
        repetitions: prev.repetitions + 1,
        intervalDays,
        easeFactor,
        dueAt: addDays(now, intervalDays),
      };
    }

    default:
      return { ...base, dueAt: addDays(now, 1) };
  }
}

/**
 * Learner-facing state of a card for badges and filters.
 * - NEW: never reviewed
 * - DUE: reviewed before and due now (takes priority over MASTERED)
 * - MASTERED: long interval (21+ days)
 * - LEARNING: seen before and scheduled in the future
 */
export function getCardState(progress, now = new Date()) {
  if (!progress) return 'NEW';
  const dueTime = new Date(progress.dueAt).getTime();
  if (!Number.isNaN(dueTime) && dueTime <= now.getTime()) return 'DUE';
  if ((progress.intervalDays || 0) >= MASTERED_INTERVAL_DAYS) return 'MASTERED';
  return 'LEARNING';
}

export default { scheduleReview, getCardState, initialState, REVIEW_RATINGS };
