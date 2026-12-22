// Level metadata. The CEFR descriptors are original summaries inspired by the
// public Goethe-Institut / CEFR "can-do" statements for A0–A2; wording is ours.
export const levels = [
  {
    code: 'A0',
    title: 'First Steps',
    subtitle: 'Sound German from day one',
    description:
      'Start from zero: greet people, introduce yourself, count, talk about family, order food and find your way around town.',
    cefrDescriptor:
      'A0 is DeutschPath’s on-ramp before CEFR A1. You recognise and use a small set of familiar words and very simple phrases for greetings, personal details, numbers, food and immediate surroundings.',
    order: 1,
  },
  {
    code: 'A1',
    title: 'Everyday Independence',
    subtitle: 'Handle daily life in German',
    description:
      'Describe your home, shop, talk about work and hobbies, make appointments, travel and tell people what you did last week.',
    cefrDescriptor:
      'At A1 you understand and use familiar everyday expressions and very basic phrases aimed at satisfying concrete needs. You introduce yourself and others, ask and answer questions about personal details, and interact simply when the other person speaks slowly and clearly.',
    order: 2,
  },
  {
    code: 'A2',
    title: 'Connected German',
    subtitle: 'Tell stories and share opinions',
    description:
      'Connect ideas with subordinate clauses, tell stories in the past, describe things precisely, make polite requests and understand passive instructions.',
    cefrDescriptor:
      'At A2 you understand sentences and frequently used expressions related to areas of most immediate relevance. You communicate in simple, routine tasks and describe in simple terms aspects of your background, immediate environment and matters of immediate need.',
    order: 3,
  },
];

export default levels;
