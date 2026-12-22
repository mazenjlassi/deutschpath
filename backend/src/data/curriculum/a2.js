import { a2Module1Past } from './a2/m1a.js';
import { a2Module1People } from './a2/m1b.js';
import { a2Module2Describing } from './a2/m2a.js';
import { a2Module2Connectors } from './a2/m2b.js';
import { a2Module3Feelings } from './a2/m3a.js';
import { a2Module3People } from './a2/m3b.js';
import { a2Module4Celebrate } from './a2/m4a.js';
import { a2Module4Review } from './a2/m4b.js';

const [damals, seitWann] = a2Module1Past;
const [wemGehoert, woIstWas] = a2Module1People;
const [adjektivendungen, weilDassOb] = a2Module2Describing;
const [wennDennDeshalb, plaeneUndPrognosen] = a2Module2Connectors;
const [gefuehleUndAlltag, verbenMitPraepositionen] = a2Module3Feelings;
const [personenBeschreiben, hoeflichFragen] = a2Module3People;
const [wirFeiern, wieWirdDasGemacht] = a2Module4Celebrate;
const [a2Wiederholung] = a2Module4Review;

// A2 · Building Independence — 15 lessons in 5 modules.
export const a2Curriculum = {
  code: 'A2',
  modules: [
    {
      slug: 'a2-past-and-people',
      title: 'Talking about the past and about people',
      description: 'Tell childhood stories, talk about time spans and master the dative case for people and things.',
      lessons: [damals, seitWann, wemGehoert],
    },
    {
      slug: 'a2-describing-and-connecting',
      title: 'Describing places and connecting ideas',
      description: 'Use two-way prepositions and adjective endings, and connect main and subordinate clauses with weil, dass and ob.',
      lessons: [woIstWas, adjektivendungen, weilDassOb],
    },
    {
      slug: 'a2-plans-feelings-and-opinions',
      title: 'Plans, feelings and opinions',
      description: 'Connect conditions and consequences, talk about future plans and describe feelings with reflexive verbs.',
      lessons: [wennDennDeshalb, plaeneUndPrognosen, gefuehleUndAlltag],
    },
    {
      slug: 'a2-people-politeness-and-celebrations',
      title: 'People, politeness and celebrations',
      description: 'Use verbs with fixed prepositions, describe people with relative clauses and make polite requests with Konjunktiv II.',
      lessons: [verbenMitPraepositionen, personenBeschreiben, hoeflichFragen],
    },
    {
      slug: 'a2-celebrations-processes-and-review',
      title: 'Celebrations, processes and next steps',
      description: 'Celebrate with friends, explain processes with the passive voice and consolidate your A2 toolkit.',
      lessons: [wirFeiern, wieWirdDasGemacht, a2Wiederholung],
    },
  ],
};

export default a2Curriculum;
