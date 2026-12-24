import { describe, expect, it } from 'vitest';
import { getAcceptedAnswers, gradeAnswer, normalizeText, normalizeTokens } from '../src/utils/grading.js';

const options = [
  { id: 1, text: 'der', isCorrect: true },
  { id: 2, text: 'die', isCorrect: false },
  { id: 3, text: 'das', isCorrect: false },
  { id: 4, text: 'den', isCorrect: false },
];

const multiOptions = [
  { id: 11, text: 'Tisch', isCorrect: true },
  { id: 12, text: 'Buch', isCorrect: true },
  { id: 13, text: 'gehen', isCorrect: false },
  { id: 14, text: 'schnell', isCorrect: false },
];

const single = { id: 100, type: 'SINGLE_CHOICE', points: 2, options };
const multi = { id: 101, type: 'MULTIPLE_CHOICE', points: 1, options: multiOptions };
const fill = {
  id: 102,
  type: 'FILL_BLANK',
  points: 1,
  acceptedAnswers: ['komme'],
  correctAnswer: 'komme',
  options: [],
};
const translate = {
  id: 103,
  type: 'TRANSLATION_EN_DE',
  points: 1,
  acceptedAnswers: ['Ich lerne Deutsch', 'Ich lerne Deutsch.'],
  options: [],
};
const sentence = {
  id: 104,
  type: 'SENTENCE_CONSTRUCTION',
  points: 1,
  acceptedAnswers: ['Ich trinke Wasser.'],
  correctAnswer: 'Ich trinke Wasser.',
  wordBank: ['Ich', 'trinke', 'Wasser'],
  options: [],
};

describe('normalizeText', () => {
  it('lowercases, expands umlauts and removes punctuation', () => {
    expect(normalizeText('  Ich MÖCHTE ein Brötchen, bitte! ')).toBe('ich moechte ein broetchen bitte');
    expect(normalizeText('Straße')).toBe('strasse');
    expect(normalizeText('„Guten Tag“')).toBe('guten tag');
  });

  it('normalizes tokens and drops empty ones', () => {
    expect(normalizeTokens(['Ich', 'trinke', 'Wasser.'])).toEqual(['ich', 'trinke', 'wasser']);
    expect(normalizeTokens(['', '  ', 'Hallo!'])).toEqual(['hallo']);
  });
});

describe('getAcceptedAnswers', () => {
  it('falls back to correctAnswer when acceptedAnswers is empty', () => {
    expect(getAcceptedAnswers({ acceptedAnswers: null, correctAnswer: 'dem' })).toEqual(['dem']);
    expect(getAcceptedAnswers({ acceptedAnswers: [], correctAnswer: null })).toEqual([]);
  });
});

describe('gradeAnswer – single choice', () => {
  it('grades the correct and a wrong option', () => {
    const right = gradeAnswer(single, { optionId: 1 });
    expect(right).toMatchObject({ isCorrect: true, pointsEarned: 2, acceptedAnswers: [] });
    expect(right.storedResponse).toEqual({ optionId: 1, text: 'der' });
    expect(right.correctOptions).toEqual([{ id: 1, text: 'der' }]);

    const wrong = gradeAnswer(single, { optionId: 2 });
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.pointsEarned).toBe(0);
    expect(wrong.storedResponse).toEqual({ optionId: 2, text: 'die' });
  });

  it('rejects missing or unknown options', () => {
    expect(() => gradeAnswer(single, {})).toThrow(/Select one option/);
    expect(() => gradeAnswer(single, { optionId: 999 })).toThrow(/does not belong/);
    expect(() => gradeAnswer(single, { optionId: '1' })).toThrow(/Select one option/);
  });
});

describe('gradeAnswer – multiple choice', () => {
  it('requires exactly the set of correct options', () => {
    expect(gradeAnswer(multi, { optionIds: [11, 12] })).toMatchObject({ isCorrect: true, pointsEarned: 1 });
    expect(gradeAnswer(multi, { optionIds: [12, 11, 12] }).isCorrect).toBe(true);
    expect(gradeAnswer(multi, { optionIds: [11] }).isCorrect).toBe(false);
    expect(gradeAnswer(multi, { optionIds: [11, 12, 13] }).isCorrect).toBe(false);
    expect(gradeAnswer(multi, { optionIds: [13, 14] }).isCorrect).toBe(false);
  });

  it('stores selected option ids and texts and rejects invalid input', () => {
    const graded = gradeAnswer(multi, { optionIds: [11, 12] });
    expect(graded.storedResponse).toEqual({ optionIds: [11, 12], texts: ['Tisch', 'Buch'] });
    expect(() => gradeAnswer(multi, { optionIds: [] })).toThrow(/Select at least one/);
    expect(() => gradeAnswer(multi, { optionIds: [11, 999] })).toThrow(/do not belong/);
  });
});

describe('gradeAnswer – fill in the blank and translation', () => {
  it('accepts case, punctuation and umlaut spelling variants', () => {
    expect(gradeAnswer(fill, { text: '  KOMME ' })).toMatchObject({ isCorrect: true, pointsEarned: 1 });
    expect(gradeAnswer(translate, { text: 'ich lerne deutsch' }).isCorrect).toBe(true);
    expect(gradeAnswer(translate, { text: 'Ich lerne Deutsch!' }).isCorrect).toBe(true);
  });

  it('uses umlaut expansion so moechte matches möchte', () => {
    const question = {
      id: 105,
      type: 'FILL_BLANK',
      points: 1,
      acceptedAnswers: ['möchte'],
      options: [],
    };
    expect(gradeAnswer(question, { text: 'moechte' }).isCorrect).toBe(true);
    expect(gradeAnswer(question, { text: 'mochte' }).isCorrect).toBe(false);
  });

  it('marks wrong answers incorrect and rejects empty text', () => {
    const wrong = gradeAnswer(fill, { text: 'kommst' });
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.pointsEarned).toBe(0);
    expect(wrong.acceptedAnswers).toEqual(['komme']);
    expect(() => gradeAnswer(fill, { text: '   ' })).toThrow(/Enter an answer/);
    expect(() => gradeAnswer(fill, {})).toThrow(/Enter an answer/);
  });
});

describe('gradeAnswer – sentence construction', () => {
  it('requires the tokens in the correct order', () => {
    expect(gradeAnswer(sentence, { tokens: ['Ich', 'trinke', 'Wasser'] }).isCorrect).toBe(true);
    expect(gradeAnswer(sentence, { tokens: ['ich', 'trinke', 'Wasser.'] }).isCorrect).toBe(true);
    expect(gradeAnswer(sentence, { tokens: ['Wasser', 'trinke', 'Ich'] }).isCorrect).toBe(false);
    expect(gradeAnswer(sentence, { tokens: ['Ich', 'trinke'] }).isCorrect).toBe(false);
  });

  it('stores the submitted tokens and rejects invalid token arrays', () => {
    const graded = gradeAnswer(sentence, { tokens: ['Ich', 'trinke', 'Wasser'] });
    expect(graded.storedResponse).toEqual({ tokens: ['Ich', 'trinke', 'Wasser'] });
    expect(graded.acceptedAnswers).toEqual(['Ich trinke Wasser.']);
    expect(() => gradeAnswer(sentence, { tokens: [] })).toThrow(/Arrange the words/);
    expect(() => gradeAnswer(sentence, { tokens: ['Ich', ' '] })).toThrow(/Arrange the words/);
  });
});
