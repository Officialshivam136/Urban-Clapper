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
3. Authentication: turn on phone sign-in. Keep email sign-in on for the admin. Keep SMS rate limits low.
   Codes go through MSG91 by the hook in step 4a; another built-in provider also works, without the hook.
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
| `UPI_ID` | Your business UPI ID; shoppers pay it directly, with no gateway charges |
| `PAYMENT_LINK_URL` | Only needed when `UPI_ID` is empty |
| `SUPPORT_WHATSAPP` | 10-digit help number |
| `ANTHROPIC_API_KEY` | Optional, for AI listing drafts |
| `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID` | From MSG91. The template carries the code as `##otp##` (or set `MSG91_OTP_VAR`) |
| `SEND_SMS_HOOK_SECRET` | From step 4a |

The server refuses to start, and names what is missing, if a required one is not set.

## 4. Host (**you**)

1. Deploy to Vercel (commercial use needs a paid plan) or any Node 24 host: `npm ci`, `npm run build`, `npm start`.
2. Add the settings above, then add your domain. HTTPS is required for location and installing.
3. Point an uptime monitor at `/api/health`.

### Or host on Cloudflare Workers

The app runs on Workers through the [OpenNext adapter](https://opennext.js.org/cloudflare). The database stays on Supabase.
OpenNext calls its support for `proxy.ts` experimental, so test sign-in well after each upgrade.

The build **copies the values in your `.env` files into the Worker**. So deploy from a fresh clone that has no
`.env.local`, and give it a `.env.production.local` with only the two `NEXT_PUBLIC_` values. Then:

```sh
npm ci
npx wrangler login
npm run cf:deploy
```

Add every other setting from step 3 as a secret, which is never written into the build:

```sh
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY   # repeat for ADMIN_EMAIL, UPI_ID, SUPPORT_WHATSAPP and the rest
```

- Plan: the bundle is about 1.8 MB compressed, within the free plan's 3 MB. The free plan allows very little CPU time per
  request, so expect to need Workers Paid (about $5 a month).
- To try it on your computer first: `npm run cf:preview` (uses your local `.env` files and local Supabase).
- On Windows the adapter is not fully supported; if a build fails, run it in WSL.

## 4a. Sign-in codes through MSG91 (**you**)

Once the site is live: Supabase, Authentication, Hooks, add "Send SMS" as an HTTPS hook to
`https://<your-address>/api/sms-hook`. Generate its secret, put it in `SEND_SMS_HOOK_SECRET` on the host, and redeploy.
Set the three MSG91 settings together, or none of them.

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
