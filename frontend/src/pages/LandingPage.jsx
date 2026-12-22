import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  Clock,
  Compass,
  Layers,
  ListChecks,
  Map,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import Brand from '../components/Brand.jsx';
import { useOptionalAuth } from '../context/AuthContext.jsx';

const STATS = [
  { value: '40', label: 'guided lessons' },
  { value: '600+', label: 'vocabulary entries' },
  { value: '5', label: 'interactive quiz formats' },
  { value: '3', label: 'CEFR levels: A0 to A2' },
];

const FEATURES = [
  {
    icon: Map,
    title: 'A path that makes sense',
    text: 'Every lesson builds on the one before it. Start at “Hallo” and progress through modules that unlock grammar only when you are ready for it.',
  },
  {
    icon: MessageCircle,
    title: 'Grammar explained in plain English',
    text: 'Clear explanations, pattern tables and German examples with English translations. No prior grammar knowledge is assumed.',
  },
  {
    icon: ListChecks,
    title: 'Five ways to test yourself',
    text: 'Single choice, multiple choice, fill-in-the-blank, translation and sentence building — with instant feedback and an explanation for every answer.',
  },
  {
    icon: Layers,
    title: 'Vocabulary that actually sticks',
    text: 'Learn nouns with their article and plural, see a pronunciation guide, then review with spaced repetition based on how easy each word felt.',
  },
  {
    icon: BarChart3,
    title: 'Progress you can trust',
    text: 'Lesson completion, best quiz scores, full quiz history and a review queue that tells you exactly what to study next.',
  },
  {
    icon: Compass,
    title: 'Study plans and easy points',
    text: 'Follow a 2-week starter plan, a 12-week A1 or A2 plan, or a 30-day vocabulary sprint — plus quick-win tips for tricky German habits.',
  },
];

const LEVELS = [
  {
    code: 'A0',
    title: 'First Steps',
    description: 'Start from absolute zero: greet people, introduce yourself, use numbers, order in a café and hold your first short conversations.',
    chips: ['Greetings', 'Introductions', 'Numbers & time', 'Articles', 'First questions'],
    lessons: '10 lessons',
    weeks: 'About 2 weeks',
  },
  {
    code: 'A1',
    title: 'Everyday Independence',
    description: 'Handle daily life in German: home, shopping, work, food, health, travel, the past tense and polite everyday conversations.',
    chips: ['Modal verbs', 'Perfekt', 'Dative prepositions', 'Travel', 'Comparisons'],
    lessons: '15 lessons',
    weeks: 'About 12 weeks',
  },
  {
    code: 'A2',
    title: 'Connected German',
    description: 'Move beyond single sentences: tell stories, connect ideas, describe people and places, and handle routine situations with confidence.',
    chips: ['Dative case', 'Subordinate clauses', 'Relative clauses', 'Konjunktiv II', 'Passive'],
    lessons: '15 lessons',
    weeks: 'About 12 weeks',
  },
];

const STEPS = [
  {
    title: 'Know your goal',
    text: 'Each lesson opens with clear “I can…” objectives written in English, so you always know what you are working towards.',
  },
  {
    title: 'Learn the pattern',
    text: 'Read a focused grammar explanation, study pattern tables and hear how it sounds through German examples with translations.',
  },
  {
    title: 'Practice and notice mistakes',
    text: 'Review the core vocabulary, compare common mistakes and try self-check exercises before the final quiz.',
  },
  {
    title: 'Pass the final quiz',
    text: 'Answer 10–20 questions one at a time, get feedback after every answer and earn 70% or more to complete the lesson.',
  },
];

export default function LandingPage() {
  const auth = useOptionalAuth();
  const user = auth?.user || null;

  return (
    <div className="landing">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="landing__nav">
        <div className="container landing__nav-inner">
          <Brand to="/" tag="A0 → A2 German" className="landing__brand" />
          <nav className="landing__nav-links" aria-label="Landing page navigation">
            <a href="#why">Why DeutschPath</a>
            <a href="#levels">Levels</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="landing__nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn--primary">
                Open dashboard
                <ArrowRight aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn--ghost">
                  Log in
                </Link>
                <Link to="/register" className="btn btn--primary">
                  Start free
                  <ArrowRight aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="landing__hero">
          <div className="container landing__hero-grid">
            <div className="landing__hero-copy">
              <span className="eyebrow">
                <Sparkles aria-hidden="true" />
                German from absolute zero
              </span>
              <h1>
                From <em>„Hallo“</em> to real conversations.
              </h1>
              <p className="landing__hero-lead">
                DeutschPath is a structured German course for complete beginners. Learn step by step from A0 to A2
                with English explanations, bite-sized lessons, smart vocabulary review and quizzes that tell you why
                an answer is right.
              </p>

              <div className="landing__hero-actions">
                {user ? (
                  <>
                    <Link to="/dashboard" className="btn btn--primary btn--lg">
                      Continue learning
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link to="/learn" className="btn btn--secondary btn--lg">
                      View the learning path
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="btn btn--primary btn--lg">
                      Start learning free
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link to="/login" className="btn btn--secondary btn--lg">
                      I already have an account
                    </Link>
                  </>
                )}
              </div>

              <ul className="landing__hero-points" role="list">
                <li>
                  <Check aria-hidden="true" />
                  No prior German needed
                </li>
                <li>
                  <Check aria-hidden="true" />
                  40 guided lessons
                </li>
                <li>
                  <Check aria-hidden="true" />
                  Free to use
                </li>
              </ul>
            </div>

            <div className="landing__hero-visual" aria-label="Preview of a DeutschPath learning path">
              <div className="hero-float hero-float--word" aria-hidden="true">
                <p className="hero-float__label">Word of the day</p>
                <p className="hero-float__word">die Wohnung</p>
                <p className="hero-float__translation">apartment · plural: die Wohnungen</p>
              </div>

              <div className="hero-board">
                <div className="hero-board__top">
                  <div>
                    <p className="hero-board__title">Your A0 path</p>
                    <p className="hero-board__sub">First Steps · Module A0.1</p>
                  </div>
                  <span className="badge badge--green">1 of 10 done</span>
                </div>

                <div className="hero-board__list">
                  <div className="hero-step hero-step--done">
                    <span className="hero-step__index">
                      <Check size={16} aria-hidden="true" />
                    </span>
                    <div className="hero-step__body">
                      <p className="hero-step__title">Hallo! Greetings &amp; goodbyes</p>
                      <p className="hero-step__meta">Lesson 1 · 20 min</p>
                    </div>
                    <span className="hero-step__status">Passed</span>
                  </div>

                  <div className="hero-step hero-step--active">
                    <span className="hero-step__index">02</span>
                    <div className="hero-step__body">
                      <p className="hero-step__title">Introducing yourself</p>
                      <p className="hero-step__meta">Lesson 2 · 25 min · Quiz ready</p>
                    </div>
                    <span className="badge badge--amber">Next</span>
                  </div>

                  <div className="hero-step">
                    <span className="hero-step__index">03</span>
                    <div className="hero-step__body">
                      <p className="hero-step__title">Numbers &amp; personal details</p>
                      <p className="hero-step__meta">Lesson 3 · 25 min</p>
                    </div>
                    <Clock size={16} aria-hidden="true" style={{ color: 'var(--color-muted)' }} />
                  </div>
                </div>

                <div className="hero-board__footer">
                  <span className="icon-tile icon-tile--amber" aria-hidden="true">
                    <Brain />
                  </span>
                  <p>Every lesson ends with a 10–20 question quiz and a clear explanation for each answer.</p>
                </div>
              </div>

              <div className="hero-float hero-float--review" aria-hidden="true">
                <span className="icon-tile" style={{ width: 36, height: 36 }}>
                  <Layers />
                </span>
                <div>
                  <strong>12 cards due today</strong>
                  <span>About 4 minutes of review</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landing__stats" aria-label="DeutschPath at a glance">
          <div className="container landing__stats-grid">
            {STATS.map((stat) => (
              <div className="landing__stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="landing__section" id="why">
          <div className="container">
            <div className="landing__section-head landing__section-head--center">
              <span className="eyebrow">Built for beginners</span>
              <h2>Everything you need to get moving in German</h2>
              <p>
                No scattered PDFs or random YouTube videos. DeutschPath keeps your lessons, vocabulary, review and
                progress in one calm, focused place.
              </p>
            </div>

            <div className="feature-grid">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article className="feature-card" key={feature.title}>
                    <span className="icon-tile" aria-hidden="true">
                      <Icon />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="landing__section landing__section--tint" id="levels">
          <div className="container">
            <div className="landing__section-head">
              <span className="eyebrow">The learning path</span>
              <h2>Three levels. Forty lessons. One clear route.</h2>
              <p>
                Each level is split into themed modules. Grammar is introduced only after its prerequisites, so you
                never need to guess what a rule means or where it came from.
              </p>
            </div>

            <div className="level-showcase">
              {LEVELS.map((level) => (
                <article className="level-showcase__card" data-level={level.code} key={level.code}>
                  <div className="level-showcase__top">
                    <span className="level-showcase__code">{level.code}</span>
                    <span className="badge badge--outline">{level.lessons}</span>
                  </div>
                  <h3>{level.title}</h3>
                  <p>{level.description}</p>
                  <div className="level-showcase__chips">
                    {level.chips.map((chip) => (
                      <span key={chip}>{chip}</span>
                    ))}
                  </div>
                  <div className="level-showcase__meta">
                    <BookOpen aria-hidden="true" />
                    {level.lessons} · {level.weeks}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing__section" id="how-it-works">
          <div className="container">
            <div className="landing__section-head">
              <span className="eyebrow">How a lesson works</span>
              <h2>Learn, notice, practise, prove it</h2>
              <p>A simple four-step rhythm that keeps every lesson focused and gives you a clear finish line.</p>
            </div>

            <div className="flow-grid">
              {STEPS.map((step, index) => (
                <article className="flow-step" key={step.title}>
                  <span className="flow-step__num">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing__cta">
          <div className="container">
            <div className="landing__cta-inner">
              <div>
                <h2>Your first German sentence is one click away.</h2>
                <p>
                  Create a free account, start with Lesson 1 and build a daily habit that takes you from “Guten Tag” to
                  everyday conversations.
                </p>
              </div>
              <div className="landing__cta-actions">
                {user ? (
                  <>
                    <Link to="/dashboard" className="btn btn--accent btn--lg">
                      Go to my dashboard
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link to="/study-hub" className="btn btn--secondary btn--lg">
                      Open Study Hub
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="btn btn--accent btn--lg">
                      Create free account
                      <ArrowRight aria-hidden="true" />
                    </Link>
                    <Link to="/login" className="btn btn--secondary btn--lg">
                      Log in
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <div className="container landing__footer-inner">
          <div className="landing__footer-brand">
            <Brand to="/" tag="" className="landing__footer-brand" />
          </div>
          <p>English interface · German target language · Built for A0–A2 learners</p>
          <div className="landing__footer-links">
            {user ? (
              <>
                <Link to="/dashboard">Dashboard</Link>
                <Link to="/learn">Learning path</Link>
              </>
            ) : (
              <>
                <Link to="/login">Log in</Link>
                <Link to="/register">Create account</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
