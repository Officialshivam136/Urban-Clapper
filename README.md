# URBAN CLAPPER

[![CI](https://github.com/Officialshivam136/Urban-Clapper/actions/workflows/ci.yml/badge.svg)](https://github.com/Officialshivam136/Urban-Clapper/actions/workflows/ci.yml)

**See it here. Try it at the shop.**

URBAN CLAPPER helps shoppers find clothes in shops within 5 km and hold a piece for ₹99, which comes off the price.
Local shops get an online shelf without running a website, and pay through a monthly plan and a commission per booking.

It is an installable web app (PWA) with three sides: shopper, shopkeeper and admin.

<p align="center">
  <img src="docs/demo.gif" alt="Demo: browsing nearby pieces, paying ₹99 by UPI, and the shopkeeper and admin screens" width="320">
</p>

> **Status:** pilot. It runs locally with sample data and is not deployed publicly yet. See [the roadmap](docs/SAAS.md).

## Screenshots

All shops, people, phone numbers and the UPI ID shown are made up.

### Shopper

| Home | Categories | Piece |
|:---:|:---:|:---:|
| <img src="docs/screenshots/01-home.jpg" width="240" alt="Home screen with categories"> | <img src="docs/screenshots/02-categories.jpg" width="240" alt="Categories for men, women and kids"> | <img src="docs/screenshots/03-piece.jpg" width="240" alt="Piece details with price and shop"> |

| Booking | Pay by UPI QR |
|:---:|:---:|
| <img src="docs/screenshots/04-pay-upi.jpg" width="240" alt="Booking waiting for the ₹99 payment"> | <img src="docs/screenshots/05-upi-qr.jpg" width="240" alt="UPI QR code with the booking code"> |

### Shopkeeper

| Bookings to answer | Sales and plan |
|:---:|:---:|
| <img src="docs/screenshots/06-shopkeeper.jpg" width="240" alt="Shopkeeper confirming bookings"> | <img src="docs/screenshots/07-shopkeeper-earnings.jpg" width="240" alt="Last 30 days and the shop's plan"> |

### Admin

| Bookings | Shops | Plans | Numbers |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/08-admin-bookings.jpg" width="200" alt="Admin booking queue"> | <img src="docs/screenshots/09-admin-shops.jpg" width="200" alt="Admin shop list"> | <img src="docs/screenshots/10-admin-plans.jpg" width="200" alt="Plan prices and commission"> | <img src="docs/screenshots/11-admin-numbers.jpg" width="200" alt="Weekly numbers"> |

## Features

**Shoppers**
- Sign in with a mobile number and OTP
- See only pieces from shops within 5 km, with search, filters and collections for men, women and kids
- Book a size for pickup or delivery and pay ₹99 straight by UPI (app button or QR), with no gateway charges
- Install the app to the home screen on Android and iPhone

**Shopkeepers**
- Register a shop, add pieces from phone photos and mark what is sold
- Confirm or decline bookings and close sales
- See views, bookings, sales, money owed and plan limits

**Admin**
- Approve shops, record payments, send refunds and pay shops out
- Set plan prices, piece limits and commission
- Weekly numbers
- Optional AI drafts of listings from a photo

## Tech stack

| Layer | Used |
|---|---|
| App | [Next.js 16](https://nextjs.org) (App Router, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Data and sign-in | [Supabase](https://supabase.com): Postgres, Auth (phone OTP), Storage |
| Rules | Booking, holds, plan limits and commission are enforced in Postgres functions and triggers |
| SMS | MSG91, through a Supabase Send SMS hook |
| Validation and tests | Zod, Vitest (run against a real local database) |
| Hosting | Vercel, any Node 24 host, or Cloudflare Workers (OpenNext) |

```
src/app/(shop)      shopper and shopkeeper screens
src/app/admin       admin panel
src/lib             domain logic (server only where it touches data)
supabase/migrations database schema and rules, applied in order
tests               unit and database tests
scripts             create the admin, load sample data
```

## Run it locally

You need Node 24 and Docker.

```sh
npm install
npx supabase start          # prints the local URL and keys
cp .env.example .env.local  # fill it in; also copy to .env.test.local
npm run create-admin
npm run seed-sample         # optional: made-up shops and pieces, local database only
npm run dev
```

Local test phone numbers are `9999900001` and `9999900002` with code `123456`. No SMS is sent.

The sample shops are in Lucknow. To place them around you instead: `npx tsx scripts/seed-sample.ts <latitude> <longitude>`.
Location needs HTTPS (or localhost), and like any phone location it can be faked.

## Settings

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project URL and public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key. Server only |
| `ADMIN_EMAIL` | The one admin account |
| `UPI_ID` | Business UPI ID shoppers pay ₹99 to |
| `PAYMENT_LINK_URL` | Payment link, used when `UPI_ID` is empty |
| `SUPPORT_WHATSAPP` | Help number shown to shoppers |
| `ANTHROPIC_API_KEY` | For AI listing drafts. Without it the form is filled by hand |
| `LISTING_MODEL` | Default `claude-opus-5-5`; `claude-haiku-5-5` is much cheaper. Compare both on real shop photos |

## Tests

```sh
npm run lint
npm test
npm run build
```

`npm test` runs against the local database and **wipes its data and accounts**. Run `npm run create-admin` and `npm run seed-sample` again afterwards.
Never point `.env.test.local` at a real project.

## Running the business

Each day, in the admin panel:

1. **Bookings:** record payments, ask shops on WhatsApp, mark their answer, send refunds.
2. **Listings:** add new photos; use "Ask what is sold" for each shop. A piece not confirmed for 14 days is hidden.
3. **Numbers:** review the week.

UPI payments are matched by hand: find the booking code in your bank app, then record the reference in the admin panel.

## Documentation

- [Deploy guide](DEPLOY.md)
- [Go-live checklist](GO-LIVE.md) (Hinglish)
- [SaaS roadmap](docs/SAAS.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Design and build plan](docs/superpowers/)

## Credits and rights

Sample photos are from Unsplash, listed in [scripts/sample-data/CREDITS.md](scripts/sample-data/CREDITS.md), and are for demo use only.

© 2026 URBAN CLAPPER. All rights reserved. The code is public to view; no licence is granted to copy, modify or reuse it.
