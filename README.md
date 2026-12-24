# DeutschPath – German Learning Platform (A0 to A2)

DeutschPath teaches German from absolute beginner (A0) to elementary (A2). The interface and every explanation are in English, so learners can understand the "why" behind each word and structure without switching languages.

The app is a complete learning workspace, not just a lesson viewer:

- **Structured path:** 3 levels (A0, A1, A2), 13 modules, **40 lessons** with grammar explanations, examples, common mistakes, practice prompts and linked vocabulary.
- **Secure quizzes:** **400 questions** (10 per lesson) across five formats — single choice, multiple choice, fill-in-the-blank, English → German translation and sentence construction. Answers are graded on the server, correct answers are never sent to the browser before submission, and every answer comes with an explanation.
- **Large vocabulary dictionary:** **1,132 entries** (A0: 347, A1: 400, A2: 385) with German, English, article, plural, pronunciation approximation, level, category, word type and example sentences. Search, filter, paginate, study with flashcards and review with spaced repetition.
- **Spaced repetition (SRS):** difficulty ratings (Again / Hard / Good / Easy) schedule cards with a tested SM-2-style algorithm, due counts in the navigation and a dedicated review queue.
- **Study Hub:** 4 full study plans (A0 starter, A1 core, A2 fluency, 30-day vocabulary sprint) and 15 "Easy Points" quick-win tips, all stored in PostgreSQL.
- **Progress tracking:** a learner dashboard with up-next lesson, course/quiz/vocabulary stats and recent attempts, plus a detailed progress page with level breakdowns, vocabulary mastery and filterable, paginated quiz history.

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, React Router 6, Axios, plain CSS with design tokens, Lucide React |
| Backend | Node.js 20+, Express 4, PostgreSQL, Prisma ORM 6, Zod validation |
| Auth | JWT stored in an `httpOnly` cookie (`dp_token`), bcrypt password hashing, `Authorization: Bearer` also accepted |
| Testing | Vitest, React Testing Library, Supertest |

## Project structure

```text
deutschpath/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # All database models
│   │   ├── migrations/          # Committed SQL migrations
│   │   └── seed.js              # Idempotent content seed
│   ├── src/
│   │   ├── config/              # Environment + Prisma client
│   │   ├── data/                # Structured content: curriculum, vocabulary, plans, tips
│   │   ├── controllers/         # HTTP layer
│   │   ├── services/            # Business logic (quiz, SRS, progress, ...)
│   │   ├── repositories/        # Prisma data access
│   │   ├── middleware/          # Auth, error handling, validation
│   │   ├── validators/          # Zod request schemas
│   │   ├── routes/              # Express routers
│   │   └── utils/               # Grading, SRS scheduler, JWT, AppError
│   └── tests/                   # Supertest + unit tests
└── frontend/
    ├── src/
    │   ├── api/                 # Axios modules per resource
    │   ├── components/          # Reusable UI (layout, quiz, vocabulary, progress, ...)
    │   ├── context/             # Auth context
    │   ├── pages/               # Route-level pages
    │   ├── styles/              # Tokens, base, components, pages
    │   └── utils/               # Formatting and display helpers
    └── tests/                   # React Testing Library tests
```

Content is never hard-coded inside React components: curriculum, vocabulary, study plans and tips live as structured data in `backend/src/data`, are validated at seed time, and are served from PostgreSQL through the API.

## Prerequisites

- Node.js **20 or newer** and npm
- PostgreSQL **14 or newer** running locally (or reachable via `DATABASE_URL`)

## Setup

### 1. Start PostgreSQL and create the databases

Example with a local PostgreSQL installed via `psql`:

```bash
psql -U postgres -c "CREATE USER deutschpath WITH PASSWORD 'deutschpath' CREATEDB;"
psql -U postgres -c "CREATE DATABASE deutschpath OWNER deutschpath;"
psql -U postgres -c "CREATE DATABASE deutschpath_test OWNER deutschpath;"
```

The test database (`deutschpath_test`) is separate so running tests never touches your development data.

### 2. Configure environment variables

```bash
cp backend/.env.example backend/.env
cp backend/.env.test.example backend/.env.test
```

Edit `backend/.env` for your machine, especially `JWT_SECRET` (use a long random string) and `DATABASE_URL` if your PostgreSQL credentials differ. Never commit `.env` files; they are git-ignored and only the `.example` templates are tracked.

### 3. Install dependencies

```bash
npm install
```

This installs both workspaces and runs `prisma generate` for the backend.

### 4. Migrate and seed

```bash
npm run db:deploy   # apply committed migrations
npm run db:seed     # load curriculum, vocabulary, quizzes, plans and tips
```

`db:seed` is idempotent and prints a summary table (3 levels, 13 modules, 40 lessons, 1,132 vocabulary entries, 40 quizzes, 400 questions, 4 study plans, 15 quick tips). It does **not** create user accounts — register a new learner in the UI at `/register` (or via `POST /api/auth/register`).

### 5. Run the app

```bash
npm run dev
```

- Web client: http://localhost:5173
- API: http://localhost:4000/api
- Health check: http://localhost:4000/api/health

Vite proxies `/api` to `http://localhost:4000` (override with `VITE_API_PROXY_TARGET`).

## Environment variables

All backend variables live in `backend/.env` (see `backend/.env.example`).

| Variable | Default / example | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime mode (`production` enforces a 32+ character `JWT_SECRET`) |
| `PORT` | `4000` | API port |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin for credentialed requests |
| `DATABASE_URL` | `postgresql://deutschpath:deutschpath@localhost:5432/deutschpath?schema=public` | PostgreSQL connection string |
| `JWT_SECRET` | replace with a long random string | Signs session tokens |
| `JWT_EXPIRES_IN` | `7d` | Session lifetime |
| `BCRYPT_ROUNDS` | `10` | Password hashing cost |
| `COOKIE_NAME` | `dp_token` | Session cookie name |
| `COOKIE_SECURE` | `false` | Set to `true` behind HTTPS in production |
| `COOKIE_SAME_SITE` | `lax` | Cookie SameSite policy |

`backend/.env.test.example` mirrors these for the isolated test database (`deutschpath_test`, port `4100`, low bcrypt rounds for speed).

## Workspace scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Express API and Vite dev server together |
| `npm run dev:backend` / `npm run dev:frontend` | Run one side only |
| `npm run build` | Build the production frontend bundle (`frontend/dist`) |
| `npm test` | Run backend then frontend test suites |
| `npm run test:backend` / `npm run test:frontend` | Run one test suite |
| `npm run db:migrate` | Create/apply development migrations |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:seed` | Seed or refresh all learning content (idempotent) |
| `npm run db:studio` | Open Prisma Studio |

## Testing

```bash
npm run test:backend    # Vitest + Supertest against deutschpath_test
npm run test:frontend   # Vitest + React Testing Library (jsdom)
npm test                # both
npm run build           # production build check
```

Backend tests use `backend/.env.test` and the separate `deutschpath_test` database. Content-related suites seed their own fixtures in `beforeAll` and clean up afterwards, and files run sequentially, so the test database is never left polluted. Frontend tests mock the API modules and cover auth flows, course navigation, quiz interaction, vocabulary/flashcards, study hub and progress pages.

## Content overview

| Content | Count | Notes |
| --- | --- | --- |
| Levels | 3 | A0 First Steps, A1 Everyday Independence, A2 Connected German |
| Modules | 13 | Grouped inside each level |
| Lessons | 40 | A0: 10, A1: 15, A2: 15 |
| Quiz questions | 400 | 10 per lesson; 3 single choice, 2 multiple choice, 2 fill-in-the-blank, 2 translation, 1 sentence construction |
| Vocabulary entries | 1,132 | A0: 347, A1: 400, A2: 385 |
| Study plans | 4 | A0 2-week starter, A1 12-week core, A2 12-week fluency, 30-day vocabulary sprint |
| Easy Points tips | 15 | Pronunciation, grammar, memory, study habits and exam-friendly shortcuts |

Each vocabulary entry stores: German word, English meaning, article, plural, pronunciation approximation, CEFR level, category, word type and example sentences. Lessons reference vocabulary in their own level by German headword; the seed validates those references before writing anything.

### Content sources and credits

- **Grammar and explanations:** original English explanations written for DeutschPath, aligned to the CEFR A0–A2 descriptions and checked against standard German reference grammar (Duden-style article/plural patterns, standard verb conjugation and case rules).
- **Vocabulary:** common high-frequency German words selected for beginner and elementary learners; articles, plurals, umlauts and example sentences are written out explicitly and validated for duplicates during the seed.
- **Study plans:** original DeutschPath schedules and tasks. Level sequencing is informed by the Goethe-Institut CEFR can-do descriptors for A1–A2 and the public topic outline of Deutsche Welle's *Nicos Weg*; all schedules, tasks and routines are original wording (each plan records this in `sourceNote`).
- **"Easy Points":** original DeutschPath quick-win tips grounded in widely documented CEFR study-skills guidance and standard German reference grammar (spaced repetition, active recall, pronunciation tricks, exam habits). Each tip records a `sourceNote` crediting the general guidance it draws on rather than copying any text.
- **UI:** built from scratch with a warm off-white, forest-green and amber design system using Inter and Fraunces (via Fontsource), with responsive layouts for desktop and mobile.

## API overview

All endpoints are prefixed with `/api`. JSON bodies are validated with Zod; errors use a consistent `{ "error": { "code", "message", "details"? } }` shape.

### Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Service + database health check |

### Auth

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | No | Create an account and set the `dp_token` cookie |
| `POST` | `/auth/login` | No | Sign in and set the `dp_token` cookie |
| `POST` | `/auth/logout` | No | Clear the session cookie |
| `GET` | `/auth/me` | Yes | Return the signed-in learner (never the password hash) |

### Course

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/levels` | Yes | All levels with modules, lesson summaries and per-user progress |
| `GET` | `/levels/:code` | Yes | One level with its modules, lessons and progress |
| `GET` | `/lessons/:slug` | Yes | Full lesson content, linked vocabulary, quiz summary and previous/next lesson; marks progress `IN_PROGRESS` |
| `POST` | `/lessons/:slug/complete` | Yes | Mark a lesson as completed |

### Quiz engine

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/quizzes/:quizId/attempts` | Yes | Start an attempt and receive sanitized questions (no answers or explanations) |
| `POST` | `/attempts/:attemptId/answers` | Yes | Submit one answer; graded server-side, returns correctness, correct answer and explanation |
| `POST` | `/attempts/:attemptId/submit` | Yes | Finish the attempt, compute score/pass (≥ 70%) and update lesson progress |
| `GET` | `/attempts/:attemptId` | Yes | Review a submitted (or in-progress/abandoned) attempt |

Attempt statuses: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`.

### Vocabulary

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/vocabulary` | Yes | Dictionary search/filter (`search`, `level`, `category`, `wordType`, `page`, `pageSize`) with filter options in `meta` |
| `GET` | `/vocabulary/summary` | Yes | Learner totals: due, new, learning, mastered, reviewed |
| `GET` | `/vocabulary/flashcards` | Yes | Build a study deck (`mode=smart\|due\|new`, `level`, `category`, `wordType`, `limit`) |
| `POST` | `/vocabulary/:vocabularyId/review` | Yes | Rate a card (`AGAIN`, `HARD`, `GOOD`, `EASY`) and reschedule it |

SRS details: each review stores repetitions, interval, ease factor, due date, last rating, lapses and review count. **Again** schedules a 10-minute relearn step; **Hard/Good/Easy** grow the interval with an ease factor clamped to 1.3–3.2. Cards studied for 21+ days count as mastered, and due cards take priority in smart decks.

### Study Hub

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/study-hub` | Yes | Study plans (with scheduled daily tasks) and "Easy Points" tips |

### Progress

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/progress` | Yes | Dashboard overview: `summary`, `levels`, `vocabulary`, `nextLesson`, `recentAttempts` |
| `GET` | `/progress/quiz-history` | Yes | Paginated attempts (`status=COMPLETED\|IN_PROGRESS\|ABANDONED`, `page`, `pageSize`) with `statusCounts` |

## Database models

Defined in `backend/prisma/schema.prisma`:

- **Content:** `Level`, `Module`, `Lesson`, `LessonSection`, `Vocabulary`, `Quiz`, `Question`, `AnswerOption`, `LearningPlan`, `QuickTip`
- **Learners:** `User`, `UserProgress`, `QuizAttempt`, `QuizAttemptAnswer`, `VocabularyProgress`

`QuizAttemptAnswer` stores per-question responses for review pages, `VocabularyProgress` stores SRS state per learner/word, and all learner rows cascade-delete with the user.

## Security notes

- Passwords are hashed with bcrypt and never returned by any endpoint.
- Sessions use a signed JWT in an `httpOnly` cookie (`dp_token`), so scripts cannot read the token; `sameSite`, `secure` and CORS origin are configurable per environment.
- JWT secret, database URL and all secrets come from environment variables; only `.example` files are committed.
- Quiz API responses sanitize questions before a learner answers, and every answer is validated and graded on the server — the client never decides correctness.
- Request params, query strings and bodies are validated with Zod; errors are normalized by central error middleware; `helmet` sets security headers.
- Ownership checks ensure learners can only access and answer their own quiz attempts.

## Production build

```bash
npm run build           # outputs frontend/dist
NODE_ENV=production npm run start -w backend
```

Serve `frontend/dist` from a static host or reverse proxy, set `CLIENT_URL` to the public web origin, set `COOKIE_SECURE=true` behind HTTPS, and provide a strong `JWT_SECRET` (production refuses to start without one of at least 32 characters).
