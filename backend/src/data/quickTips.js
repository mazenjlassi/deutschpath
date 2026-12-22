// "Easy Points" — short, actionable tips that give learners quick wins.
// Each tip is original DeutschPath wording, grounded in widely documented
// CEFR study skills and German-learning pedagogy; sources are noted per tip.

const SOURCE = 'Original DeutschPath “Easy Points” tip, grounded in common CEFR A1–A2 study-skills guidance and standard German reference grammar; wording and examples are our own.';

export const quickTips = [
  {
    slug: 'umlaute-aussprechen',
    title: 'Say the umlauts without fear',
    category: 'Pronunciation',
    summary:
      'German ä, ö and ü are not exotic — they are just vowels made with the tongue further forward. A few physical tricks make them much easier to hear and produce.',
    points: [
      'ä sounds close to the “e” in “bed”: Käse, Mädchen, spät. Open your mouth a little wider than for a.',
      'ö: say “ay” as in “say”, then round your lips without moving your tongue: schön, hören, können.',
      'ü: say “ee” as in “see”, then round your lips tightly: über, müde, fünf.',
      'ei is pronounced “eye” (Wein, mein), while ie is a long “ee” (Bier, wie). Read the letters in pairs, not one by one.',
      'ch has two sounds: soft after e/i (ich, nicht, Bücher) and raspy after a/o/u (Bach, Buch, noch).',
      'sp at the start of a word sounds like “shp” (sprechen, Sport), and st like “sht” (Stadt, Straße). z is always “ts” (Zeit, Zug).',
    ],
    examples: [
      { de: 'Ich möchte ein Glas Milch, bitte.', en: 'I would like a glass of milk, please.' },
      { de: 'Fünf Schüler hören Musik.', en: 'Five pupils are listening to music.' },
      { de: 'Die Straße ist schön und ruhig.', en: 'The street is beautiful and quiet.' },
    ],
    sourceNote: SOURCE,
    order: 1,
  },
  {
    slug: 'nomen-mit-artikel-lernen',
    title: 'Never learn a noun without its article',
    category: 'Vocabulary',
    summary:
      'German grammar depends on gender. Learning “Tisch” is only half the word; learning “der Tisch, die Tische” gives you the article, the plural and a head start on every case.',
    points: [
      'Always write nouns as a trio: article + singular + plural (der Tisch, die Tische).',
      'Say the article together with the noun out loud — rhythm helps memory: “die SON-ne”, “das FENS-ter”.',
      'Colour-code by gender: masculine blue, feminine red, neuter green. Your brain remembers the colour.',
      'Learn a short example phrase with the noun: “Der Tisch steht in der Küche.” This also teaches you the case.',
      'Watch out for meaning pairs: der See (lake) / die See (sea), das Band (ribbon) / die Band (band).',
    ],
    examples: [
      { de: 'der Tisch, die Tische — Der Tisch steht in der Küche.', en: 'the table, the tables — The table is in the kitchen.' },
      { de: 'die Wohnung, die Wohnungen — Meine Wohnung ist klein.', en: 'the flat, the flats — My flat is small.' },
      { de: 'das Fenster, die Fenster — Das Fenster ist offen.', en: 'the window, the windows — The window is open.' },
    ],
    sourceNote: SOURCE,
    order: 2,
  },
  {
    slug: 'verb-zweite-position',
    title: 'The verb loves second place',
    category: 'Grammar hack',
    summary:
      'In a German statement, the conjugated verb always sits in position 2. Once you internalise this, word order becomes a reliable friend rather than a guessing game.',
    points: [
      'Statement: subject + verb + rest — Ich lerne heute Deutsch.',
      'Put a time expression first? The verb still stays second: Heute lerne ich Deutsch.',
      'A whole clause can fill position 1: Weil ich Deutsch brauche, lerne ich jeden Tag.',
      'Yes/no question: move the verb to position 1 — Lernst du Deutsch?',
      'W-question: question word (1) + verb (2) + subject — Wo wohnst du?',
      'With modal verbs and Perfekt, the second verb or participle goes to the very end: Ich muss heute arbeiten. / Ich habe gestern gearbeitet.',
    ],
    examples: [
      { de: 'Heute lerne ich Deutsch.', en: 'Today I am learning German.' },
      { de: 'Am Wochenende fahren wir nach Berlin.', en: 'At the weekend we are going to Berlin.' },
      { de: 'Weil ich in Berlin arbeite, lerne ich Deutsch.', en: 'Because I work in Berlin, I am learning German.' },
    ],
    sourceNote: SOURCE,
    order: 3,
  },
  {
    slug: 'ab-tag-eins-sprechen',
    title: 'Speak from day one — even if it is imperfect',
    category: 'Speaking',
    summary:
      'Speaking is a skill, not a reward for finishing grammar. Short daily monologues and shadowing build fluency faster than silent study.',
    points: [
      'Shadowing: play a short dialogue and repeat each line immediately, copying rhythm and melody.',
      'Three-minute monologue: set a timer and talk about your day using only words you already know.',
      'Record yourself once a week. Listen for one thing to improve, not ten.',
      'Prepare three “anchor phrases” for every situation: “Ich hätte gern …”, “Könnten Sie mir helfen?”, “Wie sagt man … auf Deutsch?”.',
      'Perfection is not the goal. A small mistake plus a smile gets you further than a silent perfect sentence.',
    ],
    examples: [
      { de: 'Hallo, ich bin Mara. Ich komme aus Polen und wohne jetzt in Köln.', en: 'Hello, I am Mara. I come from Poland and now live in Cologne.' },
      { de: 'Entschuldigung, könnten Sie das bitte wiederholen?', en: 'Excuse me, could you please repeat that?' },
      { de: 'Ich übe jeden Tag fünf Minuten laut.', en: 'I practise out loud for five minutes every day.' },
    ],
    sourceNote: SOURCE,
    order: 4,
  },
  {
    slug: 'hoeren-mit-transkript',
    title: 'Listen twice: gist first, transcript second',
    category: 'Listening',
    summary:
      'Listening improves fastest when you separate “getting the message” from “understanding every word”. Two short passes train both skills.',
    points: [
      'First pass: listen once without pausing or reading. Ask: Who is speaking? Where? What do they want?',
      'Second pass: read the transcript or subtitles and mark words you did not hear clearly.',
      'Third pass: listen again and repeat short chunks aloud.',
      'Use short authentic formats: slow news, children’s news, learner podcasts or series with German subtitles.',
      'Five focused minutes daily beats one 45-minute session on the weekend.',
    ],
    examples: [
      { de: 'Guten Tag, ich möchte einen Tisch für zwei reservieren.', en: 'Good day, I would like to reserve a table for two.' },
      { de: 'Der Zug fährt von Gleis fünf ab.', en: 'The train departs from platform five.' },
      { de: 'Können Sie das bitte langsamer sagen?', en: 'Could you say that more slowly, please?' },
    ],
    sourceNote: SOURCE,
    order: 5,
  },
  {
    slug: 'spaced-repetition',
    title: 'Review on the day you are about to forget',
    category: 'Vocabulary',
    summary:
      'Reviewing right before a word slips away is far more effective than repeating it ten times in one evening. That is exactly what DeutschPath flashcards schedule for you.',
    points: [
      'Rate honestly: AGAIN if you drew a blank, HARD if you needed effort, GOOD if it came after a small pause, EASY if it was instant.',
      'The intervals grow quickly: minutes → 1 day → 3 days → 7 days → 14 days → 30+ days.',
      'Always test yourself from memory before turning the card over.',
      'Say the word aloud and read the example sentence, not just the translation.',
      'A word you keep forgetting is usually a sign you need a personal example sentence, not more repetitions.',
    ],
    examples: [
      { de: 'Ich wiederhole meine Vokabeln jeden Tag zehn Minuten.', en: 'I review my vocabulary for ten minutes every day.' },
      { de: 'Diese Karteikarte war schwer, deshalb wiederhole ich sie morgen.', en: 'This flashcard was hard, so I will review it tomorrow.' },
      { de: 'Mit einem Beispielsatz merke ich mir das Wort besser.', en: 'With an example sentence I remember the word better.' },
    ],
    sourceNote: SOURCE,
    order: 6,
  },
  {
    slug: 'fehler-sind-daten',
    title: 'Mistakes are data, not failure',
    category: 'Motivation',
    summary:
      'Every mistake shows you exactly where to focus next. Treat errors as clues and your progress will speed up.',
    points: [
      'Keep a small error log: write the wrong sentence, the correct sentence and a one-line rule.',
      'Choose your top three errors for the week. Do not try to fix everything at once.',
      'Review the error log before a quiz or conversation, not after.',
      'Ask teachers or language partners for one correction at a time: “Please correct my word order today.”',
      'Celebrate corrections: each fixed mistake is proof that you are learning.',
    ],
    examples: [
      { de: 'Ich habe einen Fehler gemacht, aber ich habe ihn korrigiert.', en: 'I made a mistake, but I corrected it.' },
      { de: 'Mein häufigster Fehler ist die Wortstellung.', en: 'My most frequent mistake is word order.' },
      { de: 'Aus Fehlern lernt man am meisten.', en: 'You learn most from mistakes.' },
    ],
    sourceNote: SOURCE,
    order: 7,
  },
  {
    slug: 'chunks-statt-einzelwoerter',
    title: 'Learn chunks, not isolated words',
    category: 'Speaking',
    summary:
      'Native speakers use ready-made chunks all the time. Learning “Ich hätte gern …” as one unit makes you sound natural immediately.',
    points: [
      'Collect sentence frames: “Ich hätte gern …”, “Ich muss …”, “Es gibt …”, “Ich freue mich auf …”.',
      'Swap only one slot at a time: Ich hätte gern einen Kaffee / eine Suppe / ein Wasser.',
      'Write chunks on flashcards as complete phrases, not as single words.',
      'Use them in short role-plays: café, doctor, station, office.',
      'Chunks teach grammar implicitly — you hear the right case without having to calculate it.',
    ],
    examples: [
      { de: 'Ich hätte gern einen Kaffee, bitte.', en: 'I would like a coffee, please.' },
      { de: 'Könnten Sie mir bitte helfen?', en: 'Could you please help me?' },
      { de: 'Ich freue mich auf das Wochenende.', en: 'I am looking forward to the weekend.' },
    ],
    sourceNote: SOURCE,
    order: 8,
  },
  {
    slug: 'lesen-was-du-fast-verstehst',
    title: 'Read German you almost understand',
    category: 'Reading',
    summary:
      'The best reading material is slightly above your level — challenging enough to learn from, easy enough to enjoy.',
    points: [
      'Start with signs, menus, packaging and short online posts.',
      'Read a paragraph once without a dictionary. Underline only the words that block the main idea.',
      'Guess meaning from context first; check the dictionary second.',
      'Keep a “+1 list” of five new words per text and add them to your flashcards.',
      'Read the same short text twice: once for meaning, once for sentence patterns.',
    ],
    examples: [
      { de: 'Heute ist das Wetter schön, deshalb lese ich im Park.', en: 'Today the weather is nice, so I am reading in the park.' },
      { de: 'Ich verstehe nicht jedes Wort, aber ich verstehe die Geschichte.', en: 'I do not understand every word, but I understand the story.' },
      { de: 'Neue Wörter schreibe ich in mein Heft.', en: 'I write new words in my notebook.' },
    ],
    sourceNote: SOURCE,
    order: 9,
  },
  {
    slug: 'drei-saetze-tagebuch',
    title: 'Keep a three-sentence German diary',
    category: 'Writing',
    summary:
      'A tiny daily writing habit turns passive knowledge into active language. Three sentences are enough — and easy to keep up.',
    points: [
      'Each evening write three sentences: what you did, how you felt and what you will do tomorrow.',
      'Use a connector in one sentence: weil, denn, deshalb, wenn or dass.',
      'Re-read yesterday’s entry before writing today’s — that is a free review.',
      'Once a week, rewrite your entries and correct them with a dictionary or a teacher.',
      'After a month, read your first entry. You will see your progress in your own words.',
    ],
    examples: [
      { de: 'Heute habe ich Deutsch gelernt, weil ich eine Prüfung habe.', en: 'Today I learned German because I have an exam.' },
      { de: 'Danach habe ich mit einer Freundin Kaffee getrunken.', en: 'Afterwards I drank coffee with a friend.' },
      { de: 'Morgen werde ich die neuen Wörter wiederholen.', en: 'Tomorrow I will review the new words.' },
    ],
    sourceNote: SOURCE,
    order: 10,
  },
  {
    slug: 'pruefung-strategie',
    title: 'Exam day: read the whole task first',
    category: 'Exam',
    summary:
      'Many points are lost to rushing, not to missing grammar. A simple exam routine protects the knowledge you already have.',
    points: [
      'Read the instructions twice and underline key words: “nur eine Antwort”, “zwei Lösungen”, “auf Deutsch”.',
      'Answer the questions you are sure about first; mark hard ones and come back.',
      'In listening tasks, read the questions before the recording starts so you know what to listen for.',
      'Never leave a blank in a multiple-choice task — eliminate wrong options and make an educated choice.',
      'Leave five minutes at the end to transfer answers and check spelling, capitals and umlauts.',
    ],
    examples: [
      { de: 'Lesen Sie die Aufgabe genau durch.', en: 'Read the task carefully.' },
      { de: 'Wählen Sie die richtige Antwort: a, b oder c.', en: 'Choose the correct answer: a, b or c.' },
      { de: 'Ich habe noch fünf Minuten Zeit für die Kontrolle.', en: 'I still have five minutes to check.' },
    ],
    sourceNote: SOURCE,
    order: 11,
  },
  {
    slug: 'eine-regel-ein-satz',
    title: 'Turn every grammar rule into one personal sentence',
    category: 'Grammar hack',
    summary:
      'A grammar table is a map, not a journey. The rule sticks when you attach it to one true sentence about your own life.',
    points: [
      'After reading a rule, close the book and write one sentence about yourself using it.',
      'Say the sentence aloud three times, changing one detail each time.',
      'Colour-code the ending or verb form you want to remember.',
      'At the end of the week, read all your personal example sentences aloud.',
      'If you cannot produce a sentence, you have found the exact gap to ask about in class.',
    ],
    examples: [
      { de: 'Mein Bruder ist älter als ich, aber ich bin größer.', en: 'My brother is older than me, but I am taller.' },
      { de: 'Ich lerne Deutsch, weil meine Kollegen Deutsch sprechen.', en: 'I am learning German because my colleagues speak German.' },
      { de: 'An deiner Stelle würde ich jeden Tag zehn Minuten üben.', en: 'In your place I would practise ten minutes every day.' },
    ],
    sourceNote: SOURCE,
    order: 12,
  },
  {
    slug: 'falsche-freunde',
    title: 'Beware of false friends',
    category: 'Vocabulary',
    summary:
      'Some German words look like English but mean something completely different. Spotting them early saves embarrassing misunderstandings.',
    points: [
      'Gift = poison (not a present — that is das Geschenk).',
      'bekommen = to receive (not “to become” — that is werden).',
      'werden = to become (not “to receive” — that is bekommen).',
      'aktuell = current / up to date (not “actually” — that is eigentlich).',
      'sensibel = sensitive (not “sensible” — that is vernünftig).',
      'Chef = boss (not a cook — that is der Koch). Handy = mobile phone (not “handy” — that is praktisch).',
    ],
    examples: [
      { de: 'Ich bekomme ein Geschenk.', en: 'I am receiving a present.' },
      { de: 'Das ist Gift!', en: 'That is poison!' },
      { de: 'Der neue Film ist sehr aktuell.', en: 'The new film is very current.' },
    ],
    sourceNote: SOURCE,
    order: 13,
  },
  {
    slug: 'fuenf-minuten-schlagen-alles',
    title: 'Five minutes beats one long session',
    category: 'Motivation',
    summary:
      'Consistency is the real secret. A tiny daily habit keeps German active in your memory and removes the excuse “I have no time”.',
    points: [
      'Attach German to an existing habit: coffee → five flashcards, commute → one listening clip.',
      'Use the two-minute rule: promise yourself only two minutes. You will usually continue longer.',
      'Track your streak visibly — a calendar with a cross for every day is surprisingly motivating.',
      'If you miss a day, never miss two in a row.',
      'Plan a weekly review slot of 20 minutes to look back at what you learned.',
    ],
    examples: [
      { de: 'Ich lerne jeden Morgen beim Frühstück fünf Minuten Vokabeln.', en: 'Every morning at breakfast I learn vocabulary for five minutes.' },
      { de: 'Fünf Minuten jeden Tag sind besser als zwei Stunden am Sonntag.', en: 'Five minutes every day are better than two hours on Sunday.' },
      { de: 'Heute habe ich meine Routine eingehalten.', en: 'Today I kept to my routine.' },
    ],
    sourceNote: SOURCE,
    order: 14,
  },
  {
    slug: 'wochentlicher-sprechtermin',
    title: 'Book a weekly speaking date',
    category: 'Speaking',
    summary:
      'A fixed appointment with a real person turns German from a subject into a tool. One hour a week creates real accountability.',
    points: [
      'Find a tandem partner, language café, online tutor or a colleague who wants to practise.',
      'Prepare five questions before you meet so you never run out of things to say.',
      'Agree on a correction style: correct only the top three errors, or repeat the correct version naturally.',
      'Keep a shared note with new words and phrases you both used.',
      'End each session by naming one thing you want to say better next time.',
    ],
    examples: [
      { de: 'Hast du am Donnerstag Zeit für ein Gespräch auf Deutsch?', en: 'Do you have time for a conversation in German on Thursday?' },
      { de: 'Können wir bitte nur auf Deutsch sprechen?', en: 'Can we please speak only in German?' },
      { de: 'Wie sagt man das natürlicher?', en: 'How do you say that more naturally?' },
    ],
    sourceNote: SOURCE,
    order: 15,
  },
];

export default quickTips;
