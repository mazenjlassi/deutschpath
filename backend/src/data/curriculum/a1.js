import { a1Module1 } from './a1/m1.js';
import { a1Module2 } from './a1/m2.js';
import { a1Module3 } from './a1/m3.js';
import { a1Module4 } from './a1/m4.js';
import { a1Module5Past } from './a1/m5.js';
import { a1Module5Review } from './a1/m5-review.js';

// A1 · Everyday Independence — 15 lessons in 5 modules.
export const a1Curriculum = {
  code: 'A1',
  modules: [
    {
      slug: 'a1-home-and-shopping',
      title: 'Home and everyday life',
      description: 'Describe where you live, go shopping for clothes and talk through your daily routine.',
      lessons: a1Module1,
    },
    {
      slug: 'a1-free-time-and-work',
      title: 'Free time, food and work',
      description: 'Talk about hobbies, order a full meal and describe jobs and working life with modal verbs.',
      lessons: a1Module2,
    },
    {
      slug: 'a1-city-health-and-contact',
      title: 'Getting around, health and contact',
      description: 'Use public transport, describe symptoms at the doctor’s and manage appointments and messages.',
      lessons: a1Module3,
    },
    {
      slug: 'a1-weather-and-travel',
      title: 'Weather, seasons and travel',
      description: 'Talk about the weather and seasons, plan a holiday and celebrate festivals.',
      lessons: a1Module4,
    },
    {
      slug: 'a1-past-and-review',
      title: 'Talking about the past and looking ahead',
      description: 'Tell stories in the Perfekt, compare people and things, and consolidate your A1 toolkit.',
      lessons: [...a1Module5Past, ...a1Module5Review],
    },
  ],
};

export default a1Curriculum;
