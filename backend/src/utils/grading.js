import { AppError } from './AppError.js';

// Grading helpers for every quiz question type. Kept pure so they can be
// unit-tested and reused by the attempt review builder.

export function normalizeText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[.,!?;:„“”"'’()[\]\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTokens(tokens) {
  return tokens.map((token) => normalizeText(token)).filter(Boolean);
}

export function getAcceptedAnswers(question) {
  const stored = Array.isArray(question.acceptedAnswers) ? question.acceptedAnswers : [];
  const cleaned = stored.filter((answer) => typeof answer === 'string' && answer.trim().length > 0);
  if (cleaned.length > 0) return cleaned;
  return typeof question.correctAnswer === 'string' && question.correctAnswer.trim() ? [question.correctAnswer] : [];
}

export function getCorrectOptions(question) {
  return (question.options || [])
    .filter((option) => option.isCorrect)
    .map((option) => ({ id: option.id, text: option.text }));
}

function invalidResponse(message, path, issue) {
  return new AppError(400, message, {
    code: 'INVALID_RESPONSE',
    details: [{ path, message: issue }],
  });
}

/**
 * Grade one response against a question with its options.
 * Returns { isCorrect, pointsEarned, storedResponse, correctOptions, acceptedAnswers }.
 * Throws AppError(400, code INVALID_RESPONSE) when the response shape is invalid.
 */
export function gradeAnswer(question, response) {
  const correctOptions = getCorrectOptions(question);
  const acceptedAnswers = getAcceptedAnswers(question);
  const points = Number.isFinite(question.points) ? question.points : 1;

  switch (question.type) {
    case 'SINGLE_CHOICE': {
      if (!response || !Number.isInteger(response.optionId)) {
        throw invalidResponse('Select one option for this question.', 'response.optionId', 'optionId is required');
      }
      const option = (question.options || []).find((item) => item.id === response.optionId);
      if (!option) {
        throw invalidResponse(
          'The selected option does not belong to this question.',
          'response.optionId',
          'Unknown option',
        );
      }
      return {
        isCorrect: option.isCorrect === true,
        pointsEarned: option.isCorrect ? points : 0,
        storedResponse: { optionId: option.id, text: option.text },
        correctOptions,
        acceptedAnswers: [],
      };
    }

    case 'MULTIPLE_CHOICE': {
      if (!Array.isArray(response?.optionIds) || response.optionIds.length === 0) {
        throw invalidResponse('Select at least one option for this question.', 'response.optionIds', 'optionIds is required');
      }
      if (response.optionIds.some((id) => !Number.isInteger(id))) {
        throw invalidResponse('Option ids must be whole numbers.', 'response.optionIds', 'Invalid option id');
      }
      const selectedIds = [...new Set(response.optionIds)];
      const selected = selectedIds.map((id) => (question.options || []).find((item) => item.id === id));
      if (selected.some((option) => !option)) {
        throw invalidResponse(
          'One or more selected options do not belong to this question.',
          'response.optionIds',
          'Unknown option',
        );
      }
      const correctIds = correctOptions.map((option) => option.id);
      const isCorrect =
        selectedIds.length === correctIds.length && correctIds.every((id) => selectedIds.includes(id));
      return {
        isCorrect,
        pointsEarned: isCorrect ? points : 0,
        storedResponse: { optionIds: selectedIds, texts: selected.map((option) => option.text) },
        correctOptions,
        acceptedAnswers: [],
      };
    }

    case 'FILL_BLANK':
    case 'TRANSLATION_EN_DE': {
      if (typeof response?.text !== 'string' || response.text.trim().length === 0) {
        throw invalidResponse('Enter an answer for this question.', 'response.text', 'text is required');
      }
      const text = response.text.trim();
      const isCorrect = acceptedAnswers.some((answer) => normalizeText(answer) === normalizeText(text));
      return {
        isCorrect,
        pointsEarned: isCorrect ? points : 0,
        storedResponse: { text },
        correctOptions: [],
        acceptedAnswers,
      };
    }

    case 'SENTENCE_CONSTRUCTION': {
      if (
        !Array.isArray(response?.tokens) ||
        response.tokens.length === 0 ||
        response.tokens.some((token) => typeof token !== 'string' || token.trim().length === 0)
      ) {
        throw invalidResponse(
          'Arrange the words to build a sentence.',
          'response.tokens',
          'tokens must be a non-empty array of words',
        );
      }
      const tokens = response.tokens.map((token) => token.trim());
      const input = normalizeTokens(tokens).join(' ');
      const isCorrect = acceptedAnswers.some(
        (answer) => normalizeTokens(String(answer).split(/\s+/)).join(' ') === input,
      );
      return {
        isCorrect,
        pointsEarned: isCorrect ? points : 0,
        storedResponse: { tokens },
        correctOptions: [],
        acceptedAnswers,
      };
    }

    default:
      throw new AppError(400, 'Unsupported question type', { code: 'UNSUPPORTED_QUESTION_TYPE' });
  }
}
