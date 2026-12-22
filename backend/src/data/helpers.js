// Compact builders for structured lesson content and quiz questions.
// Keeping the authoring format small makes 40 lessons of content maintainable
// while the seed still writes fully normalised rows to PostgreSQL.

export function single(prompt, options, answer, explanation) {
  return { type: 'SINGLE_CHOICE', prompt, options, correct: [answer], explanation };
}

export function multi(prompt, options, answers, explanation) {
  return { type: 'MULTIPLE_CHOICE', prompt, options, correct: answers, explanation };
}

export function fill(prompt, answers, explanation) {
  return { type: 'FILL_BLANK', prompt, answers: [].concat(answers), explanation };
}

export function translate(prompt, answers, explanation) {
  return { type: 'TRANSLATION_EN_DE', prompt, answers: [].concat(answers), explanation };
}

export function sentence(prompt, wordBank, answers, explanation) {
  return { type: 'SENTENCE_CONSTRUCTION', prompt, wordBank, answers: [].concat(answers), explanation };
}

// Lesson builder: keeps the authored curriculum declarative and compact while
// the seed normalises it into Lesson / LessonSection / Quiz / Question rows.
export function lesson({
  slug,
  title,
  description,
  minutes = 25,
  objectives,
  grammar,
  examples,
  mistakes,
  practice,
  vocabulary,
  quiz,
}) {
  return {
    slug,
    title,
    description,
    estimatedMinutes: minutes,
    objectives,
    grammar,
    examples,
    mistakes,
    practice,
    vocabulary,
    quiz,
  };
}

// Vocabulary tuple:
// [german, english, article, plural, pronunciation, category, wordType, exampleDe, exampleEn]
export function buildVocabulary(levelCode, tuples) {
  return tuples.map(
    ([german, english, article, plural, pronunciation, category, wordType, exampleDe, exampleEn]) => ({
      german,
      english,
      article: article || null,
      plural: plural || null,
      pronunciation,
      category,
      wordType,
      exampleDe: exampleDe || null,
      exampleEn: exampleEn || null,
      levelCode,
    }),
  );
}
