# DeutschPath – German Learning Platform (A0 to A2)

DeutschPath teaches German from absolute beginner (A0) to elementary (A2) with English as the interface and explanation language.

> Phase 1 scaffold. Setup, feature and API documentation will be expanded as each phase lands.

## Stack

- **Frontend:** React, Vite, React Router, Axios, CSS, Lucide React
- **Backend:** Node.js, Express, PostgreSQL, Prisma ORM, JWT, bcrypt, Zod
- **Testing:** Vitest, React Testing Library, Supertest

## Quick start

```bash
# 1. Start PostgreSQL and create the databases (see full guide below)
# 2. Configure environment
cp backend/.env.example backend/.env
cp backend/.env.test.example backend/.env.test

# 3. Install dependencies
npm install

# 4. Apply database migrations and seed content
npm run db:deploy
npm run db:seed

# 5. Run API + web client
npm run dev
```

- Web client: http://localhost:5173
- API: http://localhost:4000/api

## Workspace scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run Express API and Vite dev server together |
| `npm run build` | Build the production frontend bundle |
| `npm test` | Run backend and frontend test suites |
| `npm run db:migrate` | Create/apply development migrations |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:seed` | Seed curriculum, vocabulary and study content |

## Environment variables

See `backend/.env.example` and `backend/.env.test.example`. Never commit real `.env` files.
