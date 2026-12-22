// Idempotent database seed for DeutschPath.
// Content lives in backend/src/data as structured data; this script validates
// it first and then upserts levels, vocabulary, curriculum, quizzes, study
// plans and quick tips into PostgreSQL.

import { pathToFileURL } from 'node:url';
import prisma from '../src/config/prisma.js';
import {
  curriculum,
  levels,
  quickTips,
  resolveVocabularyRef,
  studyPlans,
  validateContent,
  vocabulary,
} from '../src/data/index.js';

const SECTION_TITLES = {
  OBJECTIVES: 'Learning objectives',
  EXAMPLES: 'Example sentences',
  COMMON_MISTAKES: 'Common mistakes',
  PRACTICE: 'Practice',
};

const VOCAB_BATCH_SIZE = 150;

async function runInBatches(items, batchSize, handler) {
  const results = [];
  for (let start = 0; start < items.length; start += batchSize) {
    const batch = items.slice(start, start + batchSize);
    const batchResults = await prisma.$transaction(batch.map(handler));
    results.push(...batchResults);
  }
  return results;
}

function buildSectionRows(lesson) {
  return [
    {
      type: 'OBJECTIVES',
      title: SECTION_TITLES.OBJECTIVES,
      order: 1,
      content: { items: lesson.objectives },
    },
    {
      type: 'GRAMMAR',
      title: lesson.grammar.title,
      order: 2,
      content: {
        title: lesson.grammar.title,
        paragraphs: lesson.grammar.paragraphs,
        keyPoints: lesson.grammar.keyPoints,
        tables: lesson.grammar.tables,
      },
    },
    {
      type: 'EXAMPLES',
      title: SECTION_TITLES.EXAMPLES,
      order: 3,
      content: { title: SECTION_TITLES.EXAMPLES, items: lesson.examples },
    },
    {
      type: 'COMMON_MISTAKES',
      title: SECTION_TITLES.COMMON_MISTAKES,
      order: 4,
      content: { title: SECTION_TITLES.COMMON_MISTAKES, items: lesson.mistakes },
    },
    {
      type: 'PRACTICE',
      title: SECTION_TITLES.PRACTICE,
      order: 5,
      content: { title: SECTION_TITLES.PRACTICE, exercises: lesson.practice },
    },
  ];
}

function questionRow(question, order) {
  const isChoice = question.type === 'SINGLE_CHOICE' || question.type === 'MULTIPLE_CHOICE';
  let correctAnswer = null;
  let acceptedAnswers = null;

  if (question.type === 'SINGLE_CHOICE') {
    correctAnswer = question.correct[0];
    acceptedAnswers = question.correct;
  } else if (question.type === 'MULTIPLE_CHOICE') {
    acceptedAnswers = question.correct;
  } else {
    correctAnswer = question.answers[0];
    acceptedAnswers = question.answers;
  }

  return {
    type: question.type,
    prompt: question.prompt,
    context: null,
    correctAnswer,
    acceptedAnswers,
    wordBank: question.type === 'SENTENCE_CONSTRUCTION' ? question.wordBank : null,
    explanation: question.explanation,
    points: 1,
    order,
    isChoice,
  };
}

/**
 * Seed all structured content. Safe to run repeatedly: rows are matched by
 * natural keys (level code, vocabulary [german, wordType], module/lesson slug,
 * quiz per lesson, question order, plan/tip slug).
 */
export async function seedDatabase() {
  const validation = validateContent();
  if (!validation.valid) {
    const details = validation.errors.slice(0, 25).join('\n  - ');
    throw new Error(
      `Content validation failed with ${validation.errors.length} error(s):\n  - ${details}`,
    );
  }

  const summary = {
    levels: 0,
    vocabulary: 0,
    modules: 0,
    lessons: 0,
    sections: 0,
    quizzes: 0,
    questions: 0,
    options: 0,
    studyPlans: 0,
    quickTips: 0,
  };

  // 1. Levels -----------------------------------------------------------------
  const levelIdByCode = new Map();
  for (const level of levels) {
    const row = await prisma.level.upsert({
      where: { code: level.code },
      update: {
        title: level.title,
        subtitle: level.subtitle,
        description: level.description,
        cefrDescriptor: level.cefrDescriptor,
        order: level.order,
      },
      create: {
        code: level.code,
        title: level.title,
        subtitle: level.subtitle,
        description: level.description,
        cefrDescriptor: level.cefrDescriptor,
        order: level.order,
      },
    });
    levelIdByCode.set(level.code, row.id);
    summary.levels += 1;
  }

  // 2. Vocabulary -------------------------------------------------------------
  const vocabularyIdByKey = new Map();
  const vocabularyRows = await runInBatches(vocabulary, VOCAB_BATCH_SIZE, (word) => {
    const levelId = levelIdByCode.get(word.levelCode);
    const data = {
      english: word.english,
      article: word.article,
      plural: word.plural,
      pronunciation: word.pronunciation,
      levelId,
      category: word.category,
      exampleDe: word.exampleDe,
      exampleEn: word.exampleEn,
    };
    return prisma.vocabulary.upsert({
      where: { german_wordType: { german: word.german, wordType: word.wordType } },
      update: data,
      create: { german: word.german, wordType: word.wordType, ...data },
    });
  });

  vocabularyRows.forEach((row, index) => {
    const word = vocabulary[index];
    vocabularyIdByKey.set(`${word.levelCode}::${word.german}::${word.wordType}`, row.id);
  });
  summary.vocabulary = vocabularyRows.length;

  // 3. Modules, lessons, sections, quizzes and questions -----------------------
  let globalLessonOrder = 0;
  const lessonRecords = [];

  for (const levelCurriculum of curriculum) {
    const levelId = levelIdByCode.get(levelCurriculum.code);

    for (let moduleIndex = 0; moduleIndex < levelCurriculum.modules.length; moduleIndex += 1) {
      const moduleContent = levelCurriculum.modules[moduleIndex];
      const moduleRow = await prisma.module.upsert({
        where: { slug: moduleContent.slug },
        update: {
          levelId,
          title: moduleContent.title,
          description: moduleContent.description,
          order: moduleIndex + 1,
        },
        create: {
          slug: moduleContent.slug,
          levelId,
          title: moduleContent.title,
          description: moduleContent.description,
          order: moduleIndex + 1,
        },
      });
      summary.modules += 1;

      for (let position = 0; position < moduleContent.lessons.length; position += 1) {
        const lesson = moduleContent.lessons[position];
        globalLessonOrder += 1;

        const vocabularyIds = lesson.vocabulary.map((ref) => {
          const word = resolveVocabularyRef(levelCurriculum.code, ref);
          if (!word) {
            throw new Error(`Lesson ${lesson.slug}: unresolved vocabulary reference "${ref}"`);
          }
          const id = vocabularyIdByKey.get(`${levelCurriculum.code}::${word.german}::${word.wordType}`);
          if (!id) {
            throw new Error(`Lesson ${lesson.slug}: vocabulary "${ref}" was not seeded`);
          }
          return id;
        });

        const lessonData = {
          moduleId: moduleRow.id,
          title: lesson.title,
          description: lesson.description,
          order: globalLessonOrder,
          position: position + 1,
          estimatedMinutes: lesson.estimatedMinutes,
        };

        const lessonRow = await prisma.lesson.upsert({
          where: { slug: lesson.slug },
          update: {
            ...lessonData,
            vocabulary: { set: vocabularyIds.map((id) => ({ id })) },
          },
          create: {
            slug: lesson.slug,
            ...lessonData,
            vocabulary: { connect: vocabularyIds.map((id) => ({ id })) },
          },
        });
        summary.lessons += 1;

        // Sections
        for (const section of buildSectionRows(lesson)) {
          await prisma.lessonSection.upsert({
            where: { lessonId_type: { lessonId: lessonRow.id, type: section.type } },
            update: { title: section.title, content: section.content, order: section.order },
            create: {
              lessonId: lessonRow.id,
              type: section.type,
              title: section.title,
              content: section.content,
              order: section.order,
            },
          });
          summary.sections += 1;
        }

        // Quiz
        const quizRow = await prisma.quiz.upsert({
          where: { lessonId: lessonRow.id },
          update: {
            title: `${lesson.title} — Quiz`,
            description: `Check your understanding of “${lesson.title}” with 10 questions.`,
            passingScore: 70,
          },
          create: {
            lessonId: lessonRow.id,
            title: `${lesson.title} — Quiz`,
            description: `Check your understanding of “${lesson.title}” with 10 questions.`,
            passingScore: 70,
          },
        });
        summary.quizzes += 1;

        const questionRows = lesson.quiz.map((question, index) => questionRow(question, index + 1));
        const storedQuestions = [];
        for (const row of questionRows) {
          const { isChoice, ...data } = row;
          const questionRowResult = await prisma.question.upsert({
            where: { quizId_order: { quizId: quizRow.id, order: row.order } },
            update: data,
            create: { quizId: quizRow.id, ...data },
          });
          storedQuestions.push({ question: lesson.quiz[row.order - 1], id: questionRowResult.id });
          summary.questions += 1;
        }

        // Remove stale questions if a quiz ever shrinks.
        await prisma.question.deleteMany({
          where: { quizId: quizRow.id, order: { gt: questionRows.length } },
        });

        lessonRecords.push({ lesson, quizId: quizRow.id, storedQuestions });
      }
    }
  }

  // 4. Replace quiz options in bulk (options are leaf rows with no incoming
  // references, so this keeps question IDs — and any attempt answers — intact).
  const allQuestionIds = lessonRecords.flatMap((record) =>
    record.storedQuestions.map((stored) => stored.id),
  );
  if (allQuestionIds.length > 0) {
    await prisma.answerOption.deleteMany({ where: { questionId: { in: allQuestionIds } } });
  }

  const optionRows = [];
  for (const record of lessonRecords) {
    for (const stored of record.storedQuestions) {
      const question = stored.question;
      if (question.type !== 'SINGLE_CHOICE' && question.type !== 'MULTIPLE_CHOICE') continue;
      question.options.forEach((option, index) => {
        optionRows.push({
          questionId: stored.id,
          text: option,
          isCorrect: question.correct.includes(option),
          order: index + 1,
        });
      });
    }
  }
  for (let start = 0; start < optionRows.length; start += 500) {
    await prisma.answerOption.createMany({ data: optionRows.slice(start, start + 500) });
  }
  summary.options = optionRows.length;

  // 5. Study Hub: learning plans and quick tips --------------------------------
  for (const plan of studyPlans) {
    const data = {
      title: plan.title,
      subtitle: plan.subtitle,
      levelCode: plan.levelCode,
      durationWeeks: plan.durationWeeks,
      weeklyHours: plan.weeklyHours,
      description: plan.description,
      focus: plan.focus,
      schedule: plan.schedule,
      dailyRoutine: plan.dailyRoutine,
      sourceNote: plan.sourceNote,
      order: plan.order,
    };
    await prisma.learningPlan.upsert({
      where: { slug: plan.slug },
      update: data,
      create: { slug: plan.slug, ...data },
    });
    summary.studyPlans += 1;
  }

  for (const tip of quickTips) {
    const data = {
      title: tip.title,
      category: tip.category,
      summary: tip.summary,
      points: tip.points,
      examples: tip.examples,
      sourceNote: tip.sourceNote,
      order: tip.order,
    };
    await prisma.quickTip.upsert({
      where: { slug: tip.slug },
      update: data,
      create: { slug: tip.slug, ...data },
    });
    summary.quickTips += 1;
  }

  return summary;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  seedDatabase()
    .then((summary) => {
      console.log('DeutschPath seed complete:');
      console.table(summary);
    })
    .catch((error) => {
      console.error(error.message || error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

export default seedDatabase;
