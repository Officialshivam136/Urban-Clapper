# URBAN CLAPPER (pilot)

Shoppers see clothes in nearby shops and book a piece for ₹99. One admin runs the shops, listings and bookings.
Design and plan: `docs/superpowers/`.

## Run it locally

Needs Node 24 and Docker.

```sh
npm install
npx supabase start          # prints the local URL and keys
cp .env.example .env.local  # fill it in; also copy to .env.test.local
npm run create-admin
npm run seed-sample        # optional: made-up shops and pieces, local database only
npm run dev
```

Local test phone numbers: `9999900001` and `9999900002`, code `123456`. No SMS is sent.

`npm test` runs against the local database and **wipes its data and accounts**. Run `npm run create-admin` and `npm run seed-sample` again afterwards.
Never point `.env.test.local` at a real project.

## Location

Shoppers see and can book only pieces from shops within 5 km of where their device says they are.
The sample shops are in Lucknow. To place them around you instead: `npx tsx scripts/seed-sample.ts <latitude> <longitude>`.
Location needs HTTPS (or localhost), and like any phone location it can be faked.

## Settings

| Variable | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project URL and public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key. Server only |
| `ADMIN_EMAIL` | The one admin account |
| `PAYMENT_LINK_URL` | The ₹99 payment link |
| `COMMISSION_PERCENT` | Share of the ₹99 kept by the platform (default 0) |
| `ANTHROPIC_API_KEY` | For AI listing drafts. Without it the form is filled by hand |
| `LISTING_MODEL` | Default `claude-opus-5-5`; `claude-haiku-5-5` is much cheaper. Compare both on real shop photos |

## Going live

1. Create a Supabase project, then `npx supabase link` and `npx supabase db push`.
2. In Supabase Auth: turn on phone sign-in with an SMS provider (in India this needs DLT registration),
   and leave email sign-in on for the admin: only accounts made by `create-admin` can open the admin pages
   (sign in at `/admin/login`). Keep the SMS rate limits low, because anyone can request a code. Do not turn on
   Supabase CAPTCHA: the sign-in forms do not send a CAPTCHA token yet, so every sign-in would fail.
3. Create the live admin from the live settings file (PowerShell: `$env:ENV_FILE='.env.production.local'; npm run create-admin`, then `Remove-Item Env:ENV_FILE`).
4. Deploy to Vercel with the settings above.
5. Check the refund steps in your payment app, and get a CA's view on GST.

## Each day

1. **Bookings:** record payments, ask shops on WhatsApp, mark their answer, send refunds.
2. **Listings:** add new photos; use "Ask what is sold" for each shop. A piece not confirmed for 14 days is hidden.
3. **Numbers:** review the week.
