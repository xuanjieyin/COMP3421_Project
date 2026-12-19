# Campus Swap

A second-hand marketplace for PolyU students.

COMP3421 Web Application Design and Development, Final Project, Semester 1 2026/27.
Group members: YIN Xuanjie (23108366D) and KWAN Kai Man (23118556D).

## What the app does

- Sign up with a `@connect.polyu.hk` address. Other addresses are rejected.
- Browsing and searching on the home page needs no account. Listing details and every
  other page require signing in.
- Save one or more preferred meetup locations on your profile (click the campus map).
  Sellers can add, rename or remove them at any time, and every listing they post uses them.
- Browse and filter listings by keyword, category and price range.
- Post a listing with one photo (required), a price and a condition. Listings expire after 30 days.
- Edit a listing after posting (everything except its meetup locations, which live on the profile).
- Reserve a listing by offering a pickup window. The offer form lives on its own page
  (`/listings/[id]/offer`), where the buyer also clicks the map to pick a meeting point —
  the seller's spots are only suggestions. The seller accepts or declines, and the buyer
  can withdraw a pending offer.
- Several buyers can have a pending offer on the same listing. The seller sees every
  offer with its window, chosen meeting point, note and buyer rating, and the blue pins
  on the listing map show where each buyer wants to meet. Accepting one declines the rest.
- A listing has at most one accepted deal at a time.
- The seller marks the deal completed or either side cancels it.
- My deals shows each deal's pickup window, meeting point and the seller's spots on the map.
- After a deal is completed, both sides can rate each other once. The average score is shown on the listing, in chat and on the profile page.
- Message a seller from any listing to start a chat. Chats live under Chats in the
  header with an unread badge, show the listing and the other party, and refresh every
  few seconds while open. Opening a conversation marks the other side's messages read.
  The seller can also accept or decline the buyer's offer, complete the deal and both
  sides can rate each other from the chat; accepting an offer opens the chat.
- An in-app notification lands when someone offers on your listing, messages you, accepts
  or declines your offer, completes or cancels a deal, rates you, or when a moderator acts on your
  account or listing. Moderators are notified of new reports and replies; reporters are
  notified when a moderator replies on their report or resolves it. The bell in the header
  shows the unread count; `/notifications` lists everything and can mark it all read.
- Report a listing from its page, a buyer or seller from an offer or profile, a chat
  participant from a chat, or an individual message from the conversation. A reporter can
  open their report thread from the confirmation link and reply to moderators there. Moderators
  can read reports and remove a listing, remove a message or suspend an account. Moderator
  accounts do not buy or sell; while browsing a listing they can take it down directly, and
  on a profile they can suspend or restore the account.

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

The seed script also creates 12 listings, each with a photo from `prisma/demo-photos/`,
and one completed deal with a review, so the profile pages are not empty. Re-running the
seed attaches the photos to demo listings that were created before the images existed.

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
  api/me/spots/     the seller's preferred meetup locations
  api/deals/        accept, decline, complete, cancel, review
  api/chats/        start a chat, list messages, send, mark read
  api/reports/      report a listing, user or message, and reply on the report thread
  api/mod/          moderator queue, direct listing removal and account suspension
  api/notifications/ unread list actions: mark one or all as read
  page.tsx          browse and search
  listings/         listing detail, make an offer, create, edit
  me/               my listings, my chats, my deals, my meetup locations
  mod/              moderation queue
  reports/          report details and the reporter–moderator thread
  notifications/    every notification for the signed-in user
  u/[id]/           public profile, live listings and preferred meetup locations
components/         navigation, cards, the campus map and the client-side forms
lib/
  auth.ts           password hashing and the session cookie
  campus/           place pins extracted from the COMP4431 Campus Navigator
  chat.ts           conversation access, inbox listing and unread message counts
  deals.ts          deal state machine and who may do what
  listings.ts       search filters, shared by the page and the API
  schemas.ts        input validation with zod
  constants.ts      suggested campus spots (with map coordinates), categories, conditions
  dates.ts          expiry and "listed 2 d ago" helpers
  notifications.ts  notification rows written alongside deal, review and moderation events
prisma/
  schema.prisma     database tables
  migrations/       multiple pending offers, seller pickup spots, deal meeting points, notifications, chat
  seed.ts           demo data
  demo-photos/      PNG photos for the demo listings (credits in CREDITS.md)
tools/
  extract-campus-map.py   rebuilds lib/campus/map-data.json from the Campus Navigator
```

## Known limitations

- One photo per listing, maximum 2 MB, stored in the database.
- Expiry is evaluated when a listing is read; there is no scheduled job.
- Chat is text-only (no photo attachments) and updates by polling every few seconds,
  not WebSockets. A deal carries the pickup window, the buyer's meeting point, a note
  and the two accounts.
- Meetup locations belong to the seller, not the listing: a location you add applies to everything you
  post, and a seller keeps at most eight.
- The pickup map is a small SVG tile renderer (`components/CampusMapView.tsx`) drawing
  OpenStreetMap tiles directly, with the place pins copied from the COMP4431 Campus
  Navigator (`lib/campus/map-data.json`). Tiles need an internet connection in the browser.
  Clicking the map while managing meetup locations drops a new one there, named after the
  nearest campus place. On a listing the seller's locations are the red pins; while offering,
  the buyer can click anywhere and their choice is stored on the deal.
- Re-run `python tools/extract-campus-map.py` if the navigator's place data changes.
- The site contains dummy data only. Do not upload real personal data or payment details.
