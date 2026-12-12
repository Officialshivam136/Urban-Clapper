# Taking URBAN CLAPPER live

Do these in order. Steps marked **you** need your own accounts, documents or money.

## 1. Before you start (**you**)

- A payment link for ₹99 (`https://…`) from your bank or payment app, and a tested way to refund it.
- A WhatsApp number for shopper help.
- An SMS provider for sign-in codes. In India this needs DLT registration and can take days, so start it first.
- A domain name (optional, but an installed app keeps its address, so decide before shoppers install it).
- A lawyer's and a CA's look at the privacy page, the refund rules and GST.

## 2. Database (Supabase) (**you**)

1. Create a project in the Mumbai region. A paid plan is advisable: check what backups and pausing the free plan has.
2. `npx supabase login`, then `npx supabase link`, then `npx supabase db push`. This creates the tables, rules and photo bucket.
3. Authentication: turn on phone sign-in with your SMS provider. Keep email sign-in on for the admin. Keep SMS rate limits low.
   Do **not** turn on CAPTCHA: the sign-in forms do not send a token.
4. Do **not** run `supabase config push`: the local settings contain test phone numbers with a fixed code.
5. Do **not** run `npm run seed-sample` or `npm test` against the live project.

## 3. Settings

Put these in a local file `.env.production.local` (never commit it) and in your host:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | From the project's API settings |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key. Server only |
| `ADMIN_EMAIL` | The one admin account |
| `PAYMENT_LINK_URL` | Your ₹99 link |
| `SUPPORT_WHATSAPP` | 10-digit help number |
| `COMMISSION_PERCENT` | Default 0 |
| `ANTHROPIC_API_KEY` | Optional, for AI listing drafts |

The server refuses to start, and names what is missing, if a required one is not set.

## 4. Host (**you**)

1. Deploy to Vercel (commercial use needs a paid plan) or any Node 24 host: `npm ci`, `npm run build`, `npm start`.
2. Add the settings above, then add your domain. HTTPS is required for location and installing.
3. Point an uptime monitor at `/api/health`.

## 5. Create the admin

PowerShell:

```powershell
$env:ENV_FILE='.env.production.local'; npm run create-admin; Remove-Item Env:ENV_FILE
```

Use a long password that you use nowhere else.

## 6. Check on a real phone

- [ ] Sign in with your own number and receive the SMS.
- [ ] Add one real shop (stand in it and use "Use my current location") and one piece.
- [ ] Allow location, book the piece, pay ₹99, record it in admin, confirm, then refund.
- [ ] Install: Android Chrome shows "Install"; on iPhone use Safari, Share, Add to Home Screen.
- [ ] Turn off the internet and open the app: the "No internet" screen shows.

## Play Store (later, optional)

The installed web app needs no store. To list it on Google Play, package the live address with
[PWABuilder](https://www.pwabuilder.com) (needs a Google Play developer account) and put the
`assetlinks.json` it gives you at `public/.well-known/assetlinks.json`.
