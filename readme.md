# Campus Swap

**A second-hand marketplace that only PolyU students can use, and only on campus.**

**Authors:** YIN Xuanjie (23108366D) · KWAN Kai Man (23118556D)

---

## Abstract

PolyU students buy and sell textbooks, lab coats, hall furniture, and laptops every semester, but the trade currently happens in WhatsApp groups and Instagram stories: nothing is searchable, old listings look new, and there is no agreed place or time to meet.

**Campus Swap** is a marketplace for PolyU only. Students sign up with their `@connect.polyu.hk` address, post an item with a photo, price, condition, and a campus meeting zone, and search everything in one place. A buyer offers a pickup window, the seller accepts, and the deal moves from *pending* to *accepted* to *completed*, with place and time fixed in the app. Both sides see the same record of the deal, so nothing has to be remembered from a chat. Only a completed deal can be rated, so a seller’s score reflects real trades. Listings expire after 30 days, and a student moderator can remove reported items.

*Trust comes from the campus, not from a follower count.*

---

## How it works

### 1. System Architecture
- **Browser:** Next.js · React · Tailwind
- **Server:** Next.js API routes (JSON)
- **Database:** Neon Postgres · Prisma · seed (SQL)

```
Browser  <--->  Server  <--->  Database
```

### 2. One Deal, Five States

```
                 [ pending ] --- (declines) ---> [ declined ]
                      |
              (seller accepts)
                      v
                 [ accepted ] --- (cancels) ----> [ cancelled ]
                      |
                (both meet)
                      v
                [ completed ] ---> (rating unlocked)
```

### 3. Five Tables (Data Model)

- **User**: `email` · `role` · `score`
  - `1:N` → Listing
  - `1:N` → Deal
  - `1:N` → Report
- **Listing**: `price` · `status` · `zone`
- **Deal**: `listing` · `buyer` · `window`
  - `1:1` → Review
- **Report**: `listing` · `reason` · `status`
- **Review**: `deal` · `rating` · `comment`

> **Figure 1.** Browser → API → database. Five deal states, five tables: one listing has at most one live deal, and one deal carries one review.

---

## MVP Features

- Search by keyword, category, price, and campus zone, then open a listing.
- Post, edit, or withdraw a listing with one photo.
- Offer a pickup window; the seller accepts or declines.
- Complete or cancel the deal — one live deal per listing.
- Rate the other party only after completion; the average shows on the listing.
- Moderator reads reports, takes listings down, and suspends accounts.

## Stretch Features (Only if core is done)

- In-app chat once the seller accepts.
- Watchlist and saved searches.
- Image resizing on upload.
- Map of the six campus meeting zones.

---

## Technical Stack

| Category | Technologies |
| :--- | :--- |
| **Client** | Next.js + React, Tailwind CSS |
| **Server** | Next.js API routes, Zod validation |
| **Database** | PostgreSQL on Neon, Prisma ORM, schema + seed data |
| **Tests** | Playwright browser tests + a manual test table |
| **Deployment** | Render web service (Node runtime); database on Neon |

---

## Risks and Cuts

- **If time runs short:** We drop the chat first; every listing keeps one photo.
- **Verification email:** Email sending is unreliable, so sign-up only checks that the address ends in `@connect.polyu.hk`.
- **If the live site breaks:** We demo from a laptop; deployment is only a bonus.

---

## Roles — 50 / 50

### YIN Xuanjie (23108366D)
- Pages for listings, deals, and accounts; forms, accessibility, tests.

### KWAN Kai Man (23118556D)
- API for listings, deals, and accounts; schema, tests, deployment.