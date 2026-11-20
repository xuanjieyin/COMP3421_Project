# Campus Swap

A second-hand marketplace for PolyU students.

COMP3421 Web Application Design and Development, Final Project, Semester 1 2026/27.
Group members: YIN Xuanjie (23108366D) and KWAN Kai Man (23118556D).

## What the app does

- Sign up with a `@connect.polyu.hk` address. Other addresses are rejected.
- Browse and filter listings by keyword, category, price range and meeting zone.
- Post a listing with one photo, a price, a condition and a meeting zone. Listings expire after 30 days.
- Reserve a listing by offering a pickup window. The seller accepts or declines.
- A listing can have one live deal at a time (`PENDING` or `ACCEPTED`).
- The seller marks the deal completed or either side cancels it.
- After a deal is completed, both sides can rate each other once. The average score is shown on the listing and on the profile page.
- A student moderator can read reports, remove a listing and suspend an account.

## Requirements

- Node.js 20 or newer, npm
- PostgreSQL. We use a free [Neon](https://neon.tech) database.

## Setup

1. Install dependencies.

   ```bash
   npm install
   ```

2. Create `.env` from the template.

   ```bash
   cp .env.example .env
   ```

3. Fill in the variables.

   | Variable | Description |
   |---|---|
   | `DATABASE_URL` | Pooled Postgres connection string (`-pooler` host) with `?sslmode=require&pgbouncer=true&connection_limit=1` |
   | `DIRECT_URL` | The same database without the pooler; used by migrations |
   | `SESSION_SECRET` | Any random string of 32 characters or more (`openssl rand -base64 32`) |
   | `SEED_PASSWORD` | Password given to the seeded accounts |

4. Create the tables.

   ```bash
   npx prisma migrate deploy
   ```

5. Load the demo data.

   ```bash
   npm run db:seed
   ```

6. Start the app.

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Test accounts

All seeded accounts use the password `password123`.

| Email | Role |
|---|---|
| `xuanjie.yin@connect.polyu.hk` | student |
| `kai.man.kwan@connect.polyu.hk` | student |
| `demo.student@connect.polyu.hk` | student |
| `demo.seller@connect.polyu.hk` | student |
| `demo.buyer@connect.polyu.hk` | student |
| `moderator@connect.polyu.hk` | moderator |

The seed script also creates 12 listings and one completed deal with a review, so the
profile pages are not empty.

## Production build

```bash
npm run build
npm start
```

## Tests

The browser tests use Playwright:

```bash
npx playwright install chromium   # once
npx playwright test
```

## Deployment

The app runs on Vercel, the database on Neon.

1. Push the project to GitHub and import it in Vercel.
2. Set `DATABASE_URL`, `DIRECT_URL` and `SESSION_SECRET` in the Vercel project settings.
3. Run the migrations and the seed once against the Neon database:

   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```

## Project structure

```
app/
  api/auth/         register, login, logout, current user
  api/listings/     list, create, read, update, withdraw, photo, reserve
  api/deals/        accept, decline, complete, cancel, review
  api/reports/      report a listing
  api/mod/          moderator queue and account suspension
  page.tsx          browse and search
  listings/         listing detail, create, edit
  me/               my listings, my deals
  mod/              moderation queue
  u/[id]/           public profile
components/         navigation, cards and the client-side forms
lib/
  auth.ts           password hashing and the session cookie
  deals.ts          deal state machine and who may do what
  listings.ts       search filters, shared by the page and the API
  schemas.ts        input validation with zod
  constants.ts      campus zones, categories, conditions
prisma/
  schema.prisma     five tables
  migrations/       including the unique index for one live deal
  seed.ts           demo data
```

## Known limitations

- One photo per listing, maximum 2 MB, stored in the database.
- Expiry is evaluated when a listing is read; there is no scheduled job.
- There is no in-app chat. A deal carries the pickup window, a note and the two accounts.
- The site contains dummy data only. Do not upload real personal data or payment details.
