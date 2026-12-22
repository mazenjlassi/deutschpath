import { levels } from './levels.js';
import { a0Vocabulary } from './vocabulary/a0.js';
import { a1Vocabulary } from './vocabulary/a1.js';
import { a2Vocabulary } from './vocabulary/a2.js';
import { a0Curriculum } from './curriculum/a0.js';
import { a1Curriculum } from './curriculum/a1.js';
import { a2Curriculum } from './curriculum/a2.js';
import { studyPlans } from './studyPlans.js';
import { quickTips } from './quickTips.js';

export const WORD_TYPES = [
  'NOUN',
  'VERB',
  'ADJECTIVE',
  'ADVERB',
  'PHRASE',
  'PRONOUN',
  'PREPOSITION',
  'CONJUNCTION',
  'NUMBER',
  'INTERJECTION',
  'OTHER',
];

export const QUESTION_TYPES = [
  'SINGLE_CHOICE',
  'MULTIPLE_CHOICE',
  'FILL_BLANK',
  'TRANSLATION_EN_DE',
  'SENTENCE_CONSTRUCTION',
];

export const QUIZ_DISTRIBUTION = {
  SINGLE_CHOICE: 3,
  MULTIPLE_CHOICE: 2,
  FILL_BLANK: 2,
  TRANSLATION_EN_DE: 2,
  SENTENCE_CONSTRUCTION: 1,
};

export const vocabulary = [...a0Vocabulary, ...a1Vocabulary, ...a2Vocabulary];
export const curriculum = [a0Curriculum, a1Curriculum, a2Curriculum];
export { levels, studyPlans, quickTips, a0Curriculum, a1Curriculum, a2Curriculum };

export function getCurriculum(levelCode) {
  return curriculum.find((level) => level.code === levelCode) || null;
}

export function getLevelVocabulary(levelCode) {
  return vocabulary.filter((word) => word.levelCode === levelCode);
}

export function normalizeAnswer(value) {
  return String(value)
    .toLowerCase()
    .replace(/[.,!?;:„“”"'’()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sentenceTokens(value) {
  return normalizeAnswer(value).split(' ').filter(Boolean).sort();
}

/**
 * Resolve a lesson vocabulary reference within one level.
 * Plain "Haus" matches by German string; "VERB:essen" disambiguates by word type.
 */
export function resolveVocabularyRef(levelCode, ref) {
  const words = getLevelVocabulary(levelCode);
  const [maybeType, ...rest] = String(ref).split(':');
  if (rest.length > 0) {
    const german = rest.join(':');
    return words.find((word) => word.wordType === maybeType && word.german === german) || null;
  }
  return words.find((word) => word.german === ref) || null;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateVocabulary(errors) {
  const validTypes = new Set(WORD_TYPES);
  const seen = new Set();
  const counts = {};

  vocabulary.forEach((word, index) => {
    const label = `vocabulary[${index}] (${word.german || '?'})`;
    for (const field of ['german', 'english', 'pronunciation', 'category', 'levelCode', 'wordType']) {
      if (!isNonEmptyString(word[field])) errors.push(`${label}: missing ${field}`);
    }
    if (!validTypes.has(word.wordType)) errors.push(`${label}: invalid wordType ${word.wordType}`);
    if (word.wordType === 'NOUN') {
      if (!['der', 'die', 'das'].includes(word.article)) {
        errors.push(`${label}: noun must have article der/die/das`);
      }
      // Mass and abstract nouns such as Wasser, Musik or Stress have no
      // plural form; null marks them explicitly as singular-only.
      if (word.plural !== null && !isNonEmptyString(word.plural)) {
        errors.push(`${label}: noun plural must be a non-empty string or null`);
      }
    } else if (word.article !== null && word.article !== undefined) {
      errors.push(`${label}: non-noun should not have an article`);
    }
    if (!isNonEmptyString(word.exampleDe) || !isNonEmptyString(word.exampleEn)) {
      errors.push(`${label}: missing example sentence`);
    }
    const key = `${word.german}::${word.wordType}`;
    if (seen.has(key)) errors.push(`${label}: duplicate [german, wordType]`);
    seen.add(key);
    counts[word.levelCode] = (counts[word.levelCode] || 0) + 1;
  });

  return counts;
}

function validateLesson(lesson, levelCode, errors) {
  const label = `${levelCode}/${lesson.slug || '?'}`;
  for (const field of ['slug', 'title', 'description']) {
    if (!isNonEmptyString(lesson[field])) errors.push(`${label}: missing ${field}`);
  }
  if (!Number.isFinite(lesson.estimatedMinutes) || lesson.estimatedMinutes <= 0) {
    errors.push(`${label}: invalid estimatedMinutes`);
  }

  if (!Array.isArray(lesson.objectives) || lesson.objectives.length < 3) {
    errors.push(`${label}: needs at least 3 objectives`);
  }

  const grammar = lesson.grammar || {};
  if (!isNonEmptyString(grammar.title)) errors.push(`${label}: grammar title missing`);
  if (!Array.isArray(grammar.paragraphs) || grammar.paragraphs.length < 2) {
    errors.push(`${label}: grammar needs at least 2 paragraphs`);
  }
  if (!Array.isArray(grammar.keyPoints) || grammar.keyPoints.length < 3) {
    errors.push(`${label}: grammar needs at least 3 key points`);
  }
  if (!Array.isArray(grammar.tables) || grammar.tables.length < 1) {
    errors.push(`${label}: grammar needs at least 1 table`);
  } else {
    grammar.tables.forEach((table, i) => {
      if (!isNonEmptyString(table.caption)) errors.push(`${label}: table ${i} caption missing`);
      if (!Array.isArray(table.headers) || table.headers.length < 2) errors.push(`${label}: table ${i} headers invalid`);
      if (!Array.isArray(table.rows) || table.rows.length < 1) errors.push(`${label}: table ${i} rows missing`);
      (table.rows || []).forEach((row, r) => {
        if (!Array.isArray(row) || row.length !== table.headers.length) {
          errors.push(`${label}: table ${i} row ${r} does not match headers`);
        }
      });
    });
  }

  if (!Array.isArray(lesson.examples) || lesson.examples.length < 4) {
    errors.push(`${label}: needs at least 4 examples`);
  } else {
    lesson.examples.forEach((example, i) => {
      if (!isNonEmptyString(example.de) || !isNonEmptyString(example.en)) {
        errors.push(`${label}: example ${i} incomplete`);
      }
    });
  }

  if (!Array.isArray(lesson.mistakes) || lesson.mistakes.length < 3) {
    errors.push(`${label}: needs at least 3 common mistakes`);
  } else {
    lesson.mistakes.forEach((mistake, i) => {
      for (const field of ['wrong', 'right', 'why']) {
        if (!isNonEmptyString(mistake[field])) errors.push(`${label}: mistake ${i} missing ${field}`);
      }
    });
  }

  if (!Array.isArray(lesson.practice) || lesson.practice.length < 1) {
    errors.push(`${label}: needs at least 1 practice exercise`);
  } else {
    lesson.practice.forEach((exercise, i) => {
      if (!isNonEmptyString(exercise.title) || !isNonEmptyString(exercise.instruction)) {
        errors.push(`${label}: practice ${i} missing title/instruction`);
      }
      if (!Array.isArray(exercise.items) || exercise.items.length < 2) {
        errors.push(`${label}: practice ${i} needs at least 2 items`);
      } else {
        exercise.items.forEach((item, j) => {
          for (const field of ['prompt', 'answer']) {
            if (!isNonEmptyString(item[field])) errors.push(`${label}: practice ${i} item ${j} missing ${field}`);
          }
          if (!isNonEmptyString(item.hint)) errors.push(`${label}: practice ${i} item ${j} missing hint`);
        });
      }
    });
  }

  if (!Array.isArray(lesson.vocabulary) || lesson.vocabulary.length < 8) {
    errors.push(`${label}: needs at least 8 vocabulary references`);
  } else {
    const seenRefs = new Set();
    lesson.vocabulary.forEach((ref) => {
      const word = resolveVocabularyRef(levelCode, ref);
      if (!word) errors.push(`${label}: vocabulary reference not found: ${ref}`);
      if (seenRefs.has(ref)) errors.push(`${label}: duplicate vocabulary reference: ${ref}`);
      seenRefs.add(ref);
    });
  }

  validateQuiz(lesson, label, errors);
}

function validateQuiz(lesson, label, errors) {
  if (!Array.isArray(lesson.quiz) || lesson.quiz.length !== 10) {
    errors.push(`${label}: quiz must contain exactly 10 questions`);
    return;
  }
  const counts = {};
  lesson.quiz.forEach((question, index) => {
    const qLabel = `${label} quiz[${index}]`;
    counts[question.type] = (counts[question.type] || 0) + 1;
    if (!QUESTION_TYPES.includes(question.type)) errors.push(`${qLabel}: invalid type ${question.type}`);
    if (!isNonEmptyString(question.prompt)) errors.push(`${qLabel}: prompt missing`);
    if (!isNonEmptyString(question.explanation)) errors.push(`${qLabel}: explanation missing`);

    if (question.type === 'SINGLE_CHOICE') {
      if (!Array.isArray(question.options) || question.options.length !== 4) {
        errors.push(`${qLabel}: single choice needs 4 options`);
      } else {
        if (new Set(question.options).size !== question.options.length) errors.push(`${qLabel}: duplicate options`);
        if (question.options.some((option) => !isNonEmptyString(option))) errors.push(`${qLabel}: empty option`);
      }
      if (!Array.isArray(question.correct) || question.correct.length !== 1) {
        errors.push(`${qLabel}: single choice needs exactly one correct answer`);
      } else if (!question.options.includes(question.correct[0])) {
        errors.push(`${qLabel}: correct answer is not one of the options`);
      }
    }

    if (question.type === 'MULTIPLE_CHOICE') {
      if (!Array.isArray(question.options) || question.options.length !== 4) {
        errors.push(`${qLabel}: multiple choice needs 4 options`);
      } else {
        if (new Set(question.options).size !== question.options.length) errors.push(`${qLabel}: duplicate options`);
        if (question.options.some((option) => !isNonEmptyString(option))) errors.push(`${qLabel}: empty option`);
      }
      if (!Array.isArray(question.correct) || question.correct.length < 2) {
        errors.push(`${qLabel}: multiple choice needs at least two correct answers`);
      } else {
        if (question.correct.length >= (question.options || []).length) {
          errors.push(`${qLabel}: multiple choice must have at least one distractor`);
        }
        if (new Set(question.correct).size !== question.correct.length) errors.push(`${qLabel}: duplicate correct answers`);
        question.correct.forEach((answer) => {
          if (!question.options.includes(answer)) errors.push(`${qLabel}: correct answer not in options: ${answer}`);
        });
      }
    }

    if (question.type === 'FILL_BLANK' || question.type === 'TRANSLATION_EN_DE') {
      if (!Array.isArray(question.answers) || question.answers.length < 1) {
        errors.push(`${qLabel}: needs at least one accepted answer`);
      } else if (question.answers.some((answer) => !isNonEmptyString(answer))) {
        errors.push(`${qLabel}: empty accepted answer`);
      }
    }

    if (question.type === 'SENTENCE_CONSTRUCTION') {
      if (!Array.isArray(question.wordBank) || question.wordBank.length < 4) {
        errors.push(`${qLabel}: word bank needs at least 4 tokens`);
      }
      if (!Array.isArray(question.answers) || question.answers.length < 1) {
        errors.push(`${qLabel}: sentence needs at least one answer`);
      } else if (Array.isArray(question.wordBank)) {
        const bankTokens = sentenceTokens(question.wordBank.join(' '));
        question.answers.forEach((answer) => {
          const answerTokens = sentenceTokens(answer);
          if (answerTokens.length !== bankTokens.length || answerTokens.join(' ') !== bankTokens.join(' ')) {
            errors.push(`${qLabel}: sentence answer cannot be built from word bank: ${answer}`);
          }
        });
      }
    }
  });

  for (const [type, expected] of Object.entries(QUIZ_DISTRIBUTION)) {
    if ((counts[type] || 0) !== expected) {
      errors.push(`${label}: expected ${expected} ${type} questions, found ${counts[type] || 0}`);
    }
  }
}

function validateCurriculum(errors) {
  const levelCodes = new Set(levels.map((level) => level.code));
  const expectedLessons = { A0: 10, A1: 15, A2: 15 };
  const allSlugs = new Set();
  const allModules = new Set();
  const lessonCounts = {};

  curriculum.forEach((level) => {
    if (!levelCodes.has(level.code)) errors.push(`curriculum: unknown level code ${level.code}`);
    if (!Array.isArray(level.modules) || level.modules.length === 0) {
      errors.push(`curriculum ${level.code}: no modules`);
      return;
    }
    let count = 0;
    level.modules.forEach((module) => {
      if (!isNonEmptyString(module.slug)) errors.push(`curriculum ${level.code}: module slug missing`);
      if (allModules.has(module.slug)) errors.push(`curriculum: duplicate module slug ${module.slug}`);
      allModules.add(module.slug);
      if (!isNonEmptyString(module.title)) errors.push(`module ${module.slug}: title missing`);
      if (!isNonEmptyString(module.description)) errors.push(`module ${module.slug}: description missing`);
      if (!Array.isArray(module.lessons) || module.lessons.length === 0) {
        errors.push(`module ${module.slug}: no lessons`);
        return;
      }
      module.lessons.forEach((lesson) => {
        count += 1;
        if (!isNonEmptyString(lesson.slug)) errors.push(`module ${module.slug}: lesson slug missing`);
        if (allSlugs.has(lesson.slug)) errors.push(`curriculum: duplicate lesson slug ${lesson.slug}`);
        allSlugs.add(lesson.slug);
        validateLesson(lesson, level.code, errors);
      });
    });
    lessonCounts[level.code] = count;
    if (count !== expectedLessons[level.code]) {
      errors.push(`curriculum ${level.code}: expected ${expectedLessons[level.code]} lessons, found ${count}`);
    }
  });

  if (curriculum.length !== levels.length) {
    errors.push('curriculum: level count does not match levels metadata');
  }
  return lessonCounts;
}

function validateStudyHub(errors) {
  const validLevels = new Set(levels.map((level) => level.code));
  const planSlugs = new Set();
  if (!Array.isArray(studyPlans) || studyPlans.length < 4) errors.push('studyPlans: expected at least 4 plans');
  studyPlans.forEach((plan, index) => {
    const label = `studyPlan[${index}] (${plan.slug || '?'})`;
    for (const field of ['slug', 'title', 'subtitle', 'weeklyHours', 'description', 'focus']) {
      if (!isNonEmptyString(plan[field])) errors.push(`${label}: missing ${field}`);
    }
    if (planSlugs.has(plan.slug)) errors.push(`${label}: duplicate slug`);
    planSlugs.add(plan.slug);
    if (plan.levelCode !== null && !validLevels.has(plan.levelCode)) errors.push(`${label}: invalid levelCode`);
    if (!Number.isInteger(plan.durationWeeks) || plan.durationWeeks < 1) errors.push(`${label}: invalid durationWeeks`);
    if (!Array.isArray(plan.schedule) || plan.schedule.length !== plan.durationWeeks) {
      errors.push(`${label}: schedule must have one entry per week (${plan.durationWeeks})`);
    } else {
      plan.schedule.forEach((week, w) => {
        if (week.week !== w + 1) errors.push(`${label}: week ${w + 1} has wrong week number`);
        for (const field of ['title', 'goal', 'checkpoint']) {
          if (!isNonEmptyString(week[field])) errors.push(`${label}: week ${w + 1} missing ${field}`);
        }
        if (!Array.isArray(week.tasks) || week.tasks.length < 2) errors.push(`${label}: week ${w + 1} needs at least 2 tasks`);
      });
    }
    if (!Array.isArray(plan.dailyRoutine) || plan.dailyRoutine.length < 2) {
      errors.push(`${label}: dailyRoutine needs at least 2 items`);
    } else {
      plan.dailyRoutine.forEach((item, i) => {
        if (!isNonEmptyString(item.label) || !isNonEmptyString(item.detail)) errors.push(`${label}: dailyRoutine ${i} incomplete`);
        if (!Number.isFinite(item.minutes) || item.minutes <= 0) errors.push(`${label}: dailyRoutine ${i} invalid minutes`);
      });
    }
    if (!Number.isInteger(plan.order)) errors.push(`${label}: order must be an integer`);
  });

  const tipSlugs = new Set();
  if (!Array.isArray(quickTips) || quickTips.length < 12) errors.push('quickTips: expected at least 12 tips');
  quickTips.forEach((tip, index) => {
    const label = `quickTip[${index}] (${tip.slug || '?'})`;
    for (const field of ['slug', 'title', 'category', 'summary']) {
      if (!isNonEmptyString(tip[field])) errors.push(`${label}: missing ${field}`);
    }
    if (tipSlugs.has(tip.slug)) errors.push(`${label}: duplicate slug`);
    tipSlugs.add(tip.slug);
    if (!Array.isArray(tip.points) || tip.points.length < 4) errors.push(`${label}: needs at least 4 points`);
    if (!Array.isArray(tip.examples) || tip.examples.length < 2) errors.push(`${label}: needs at least 2 examples`);
    if (!Number.isInteger(tip.order)) errors.push(`${label}: order must be an integer`);
  });
}

/**
 * Validate all structured content before it is written to PostgreSQL.
 * Returns { valid, errors, stats } so the seed and tests can inspect details.
 */
export function validateContent() {
  const errors = [];
  const seenLevels = new Set();
  const levelOrders = new Set();

  if (!Array.isArray(levels) || levels.length !== 3) errors.push('levels: expected exactly 3 levels (A0, A1, A2)');
  levels.forEach((level, index) => {
    const label = `level[${index}] (${level.code || '?'})`;
    for (const field of ['code', 'title', 'subtitle', 'description', 'cefrDescriptor']) {
      if (!isNonEmptyString(level[field])) errors.push(`${label}: missing ${field}`);
    }
    if (seenLevels.has(level.code)) errors.push(`${label}: duplicate code`);
    seenLevels.add(level.code);
    if (levelOrders.has(level.order)) errors.push(`${label}: duplicate order`);
    levelOrders.add(level.order);
    if (!Number.isInteger(level.order)) errors.push(`${label}: order must be an integer`);
  });
  for (const code of ['A0', 'A1', 'A2']) {
    if (!seenLevels.has(code)) errors.push(`levels: missing ${code}`);
  }

  const vocabularyCounts = validateVocabulary(errors);
  const lessonCounts = validateCurriculum(errors);
  validateStudyHub(errors);

  const quizQuestionCount = curriculum.reduce(
    (sum, level) => sum + level.modules.reduce((mSum, module) => mSum + module.lessons.reduce((lSum, lesson) => lSum + (lesson.quiz?.length || 0), 0), 0),
    0,
  );
  const lessonTotal = Object.values(lessonCounts).reduce((sum, count) => sum + count, 0);

  const stats = {
    levels: levels.length,
    vocabulary: vocabulary.length,
    vocabularyByLevel: vocabularyCounts,
    modules: curriculum.reduce((sum, level) => sum + level.modules.length, 0),
    lessons: lessonTotal,
    lessonsByLevel: lessonCounts,
    quizQuestions: quizQuestionCount,
    studyPlans: studyPlans.length,
    quickTips: quickTips.length,
  };

  return { valid: errors.length === 0, errors, stats };
}

export default {
  levels,
  vocabulary,
  curriculum,
  studyPlans,
  quickTips,
  validateContent,
};
