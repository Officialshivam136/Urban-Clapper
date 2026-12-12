# URBAN CLAPPER Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A mobile web app where shoppers find and book nearby garments for ₹99, and one admin runs the shops, listings and bookings.

**Architecture:** One Next.js app serves shopper and admin pages. Booking rules live in Postgres functions so holds are atomic. The browser never reads or writes tables directly: all data access is server code using the Supabase service role.

**Tech Stack:** Next.js (App Router, TypeScript), Tailwind CSS, Supabase (Postgres + PostGIS, Auth, Storage), `@supabase/ssr`, `@anthropic-ai/sdk`, Zod, Vitest, npm. Local Supabase runs through `npx supabase` on Docker.

**Spec:** `docs/superpowers/specs/2026-12-12-urban-clapper-pilot-design.md`

## Global Constraints

- App name in all UI and messages: **URBAN CLAPPER**. English UI. Mobile first (design at 375 px wide).
- Booking amount is ₹99, part of the price. Prices are whole rupees, at least 99.
- Default radius 3 km, slider 1 to 10 km, nearest first.
- Categories: `winter_wear`, `summer_wear`, `ethnic`, `other`. Audiences: `men`, `women`, `kids`.
- Sizes: `XS S M L XL XXL XXXL FREE 2-3Y 4-5Y 6-7Y 8-9Y 10-11Y 12-13Y`. One piece per size.
- Colours: `black white grey red maroon pink orange yellow green blue navy purple brown beige multicolour`.
- Unpaid holds expire after 2 hours. Confirmed holds last until the end of the next day, India time (`Asia/Kolkata`).
- Listings not confirmed for 14 days are not shown.
- AI never publishes a listing on its own.
- No shop bank or UPI details are stored.
- Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, `PAYMENT_LINK_URL`, `MARKET_LAT`, `MARKET_LNG`, `COMMISSION_PERCENT` (default 0), `LISTING_MODEL` (default `claude-opus-5-5`), `ANTHROPIC_API_KEY`.
- Check the installed Next.js version's docs (`node_modules/next/dist/docs/`) before using its APIs.
- Every server action re-checks who is calling; a page guard is not enough.

## Review Focus

1. One shopper books many pieces and never pays, blocking a shop: a fourth unpaid booking is refused (Task 3).
2. Admin edits or removes a piece that has an open booking: refused (Task 3).
3. Admin taps "payment received" twice: the second tap fails and one payment exists (Task 3).
4. A 6 MB phone photo: resized in the browser and uploaded, not rejected (Task 6).
5. Location denied, or the shopper is far from the market: the page says so and offers the market centre (Task 7).

## File Structure

```
supabase/config.toml, supabase/migrations/{0001_schema,0002_search,0003_booking}.sql
scripts/create-admin.ts
src/lib/constants.ts          fixed lists, ₹99, limits
src/lib/phone.ts, money.ts, whatsapp.ts, metrics.ts
src/lib/db.ts                 service-role client (server only)
src/lib/auth.ts               session, requireShopper, requireAdmin
src/lib/shops.ts, listings.ts, bookings.ts, events.ts
src/lib/ai/draft-listing.ts   photo -> draft
src/app/(shop)/               browse, listing/[id], login, bookings, policy
src/app/admin/                login, shops, listings, bookings, dashboard
tests/                        one file per src/lib unit, tests/db/ for SQL
```

---

### Task 1: Project setup

**Files:** Create the Next.js app at the repo root, `vitest.config.ts`, `.env.example`, `.gitignore` entry for `.env*.local`, `supabase/config.toml`, `src/lib/constants.ts`, `src/lib/money.ts`, `tests/money.test.ts`

**Interfaces:**
- Produces: `CATEGORIES`, `AUDIENCES`, `SIZES`, `COLOURS` (readonly tuples), `BOOKING_AMOUNT = 99`, `shopPayout(commissionPercent: number): number`, `balanceDue(price: number): number`

- [ ] **Step 1:** `git init`. Scaffold with `create-next-app@latest` (TypeScript, Tailwind, App Router, `src/`, npm) in a temporary folder and move it to the root, because the folder name has spaces and `docs/` and the PDF already exist. Package name `urban-clapper`.
- [ ] **Step 2:** Add `@supabase/supabase-js @supabase/ssr zod @anthropic-ai/sdk`; dev: `vitest tsx supabase`. Scripts: `"test": "vitest run"`. Run tests serially (they share one database) and load `.env.test.local`.
- [ ] **Step 3:** `npx supabase init`, then `npx supabase start`. In `config.toml`: disable email signup; enable phone signup with `[auth.sms.test_otp]` entries `919999900001 = "123456"` and `919999900002 = "123456"`. The local CLI also needs an SMS provider block enabled with dummy values. Put local keys in `.env.local` and `.env.test.local`.
- [ ] **Step 4:** Write the failing test

```ts
it('pays the shop 99 minus commission', () => {
  expect(shopPayout(0)).toBe(99);
  expect(shopPayout(10)).toBe(89); // commission rounds to 10
});
it('shows the balance to pay at the shop', () => expect(balanceDue(799)).toBe(700));
```

- [ ] **Step 5:** `npm test` fails; implement `constants.ts` and `money.ts` (commission = `Math.round(99 * pct / 100)`); `npm test` passes; `npm run build` succeeds.
- [ ] **Step 6:** Commit `chore: set up URBAN CLAPPER pilot app` (include `docs/`; exclude the PRD PDF).

### Task 2: Schema and nearby search

**Files:** Create `supabase/migrations/0001_schema.sql`, `0002_search.sql`, `src/lib/db.ts`, `tests/db/helpers.ts`, `tests/db/search.test.ts`

**Interfaces:**
- Produces tables (all with RLS enabled and **no** anon or authenticated policies):
  - `shops(id, name, owner_name, whatsapp_number, address, location geography(point,4326), hours text, delivers bool, delivery_radius_km numeric, status shop_status['pending','live','paused'], created_at)`
  - `listings(id, shop_id, title, category, audience, colour, price int check >= 99, status listing_status['draft','live','removed'], last_confirmed_at, created_at, updated_at)`
  - `listing_sizes(listing_id, size, status size_status['available','held','sold'], primary key(listing_id,size))`
  - `listing_images(id, listing_id, storage_path, position)`
  - `shoppers(id = auth user id, phone, name)`
  - `bookings(id, code unique, listing_id, shop_id, shopper_id, size, mode['pickup','delivery'], delivery_address, price int, status booking_status['pending_payment','awaiting_shop','confirmed','not_available','not_bought','picked_up','delivered','no_show','expired','cancelled'], created_at, awaiting_since, answered_at, hold_until)`
  - `payments(id, booking_id unique, amount int, reference, status['paid','refund_due','refunded','kept'], refund_reason, shop_paid_out_at, created_at)`
  - `events(id, type['search','listing_view','booking'], shop_id, listing_id, shopper_id, created_at)`
  - Public storage bucket `listing-photos`; uploads by service role only.
- Produces SQL `search_listings(p_lat, p_lng, p_radius_km, p_category, p_audience, p_colour, p_size, p_min, p_max)` (filters nullable) returning `listing_id, title, price, colour, image_path, shop_id, shop_name, distance_km`
- Produces `db()` returning a service-role `SupabaseClient`; test helpers `resetDb()`, `seedShop(overrides?)`, `seedListing(shopId, {sizes, ...overrides})`, `seedShopper()`, `anonClient()`

- [ ] **Step 1:** Write the failing tests

```ts
it('returns live shops within the radius, nearest first', /* shops at ~0.5, 2 and 5 km: radius 3 returns [0.5, 2] */);
it('hides pending and paused shops, draft and removed listings', /* result is [] */);
it('hides listings with no available size', /* all sizes held or sold -> [] */);
it('hides listings not confirmed for 14 days', /* 15 days old -> []; 13 days old -> 1 row */);
it('with a size filter requires that size to be available', /* M sold, L available: size M -> [], size L -> 1 row */);
it('blocks anonymous access', async () => {
  const { data } = await anonClient().from('shops').select('*');
  expect(data ?? []).toHaveLength(0);
  const rpc = await anonClient().rpc('search_listings', params);
  expect(rpc.error).not.toBeNull();
});
```

- [ ] **Step 2:** Run `npx vitest run tests/db/search.test.ts`; expect failure (no tables).
- [ ] **Step 3:** Write the migrations. Use `ST_DWithin` with a GiST index. Revoke `execute` on every function from `public, anon, authenticated` (Supabase exposes functions to anonymous callers by default) and grant to `service_role`.
- [ ] **Step 4:** `npx supabase db reset`, rerun; expect pass.
- [ ] **Step 5:** Commit `feat: schema and nearby search`.

### Task 3: Booking rules

**Files:** Create `supabase/migrations/0003_booking.sql`, `src/lib/bookings.ts`, `tests/db/bookings.test.ts`

**Interfaces:**
- Produces in `bookings.ts` (each wraps one SQL function; errors throw `BookingError` with `code`):
  - `createBooking({shopperId, listingId, size, mode, address?}): Promise<Booking>`; codes `SIZE_TAKEN`, `UNAVAILABLE`, `TOO_MANY_UNPAID`, `DELIVERY_NOT_OFFERED`
  - `recordPayment(bookingId, reference): Promise<Booking>`
  - `applyAction(bookingId, action): Promise<Booking>` with `action: 'shop_yes'|'shop_no'|'no_answer'|'picked_up'|'delivered'|'not_bought'|'no_show'|'cancel'`; code `BAD_TRANSITION`
  - `markRefunded(bookingId): Promise<void>`
  - `setSizeStatus(listingId, size, 'available'|'sold'): Promise<void>` and `removeListing(listingId): Promise<void>`; code `OPEN_BOOKING`
  - `expireUnpaid(): Promise<number>`

Transitions (anything else is `BAD_TRANSITION`):

| Action | From | To | Size | Payment |
|---|---|---|---|---|
| create | none | pending_payment | held | none |
| expire (older than 2 h) | pending_payment | expired | available | none |
| record payment | pending_payment | awaiting_shop | held | paid |
| record payment | expired, size free | awaiting_shop | held | paid |
| record payment | expired, size taken | cancelled | unchanged | refund_due, `late_payment` |
| shop_yes | awaiting_shop | confirmed | held; listing `last_confirmed_at = now()` | paid |
| shop_no | awaiting_shop | not_available | sold | refund_due, `not_available` |
| no_answer | awaiting_shop | not_available | sold | refund_due, `no_answer` |
| picked_up (mode pickup) | confirmed | picked_up | sold | paid |
| delivered (mode delivery) | confirmed | delivered | sold | paid |
| not_bought | confirmed | not_bought | available | kept |
| no_show (only after `hold_until`) | confirmed | no_show | available | kept |
| cancel | pending_payment, awaiting_shop, confirmed | cancelled | available | refund_due, `cancelled`, if paid |

`code` is 6 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. `price` is copied from the listing at booking. `createBooking` calls expiry first and refuses a shop or listing that search would hide.

- [ ] **Step 1:** Write the failing tests: one per table row asserting status, size status and payment status, plus

```ts
it('gives one size to only one of two simultaneous bookings', async () => {
  const r = await Promise.allSettled([createBooking(a), createBooking(b)]);
  expect(r.filter(x => x.status === 'fulfilled')).toHaveLength(1);
});
it('keeps other sizes bookable', /* M held -> L succeeds */);
it('refuses a fourth unpaid booking', /* rejects with code TOO_MANY_UNPAID */);
it('refuses a second payment', /* rejects BAD_TRANSITION; payments count is 1 */);
it('holds until the end of the next day in India', /* hold_until in Asia/Kolkata is tomorrow 23:59:59 */);
it('refuses to change or remove a piece with an open booking', /* OPEN_BOOKING for both */);
it('cannot be called anonymously', /* rpc error for every function in this migration */);
```

- [ ] **Step 2:** Run `npx vitest run tests/db/bookings.test.ts`; expect failure.
- [ ] **Step 3:** Write the functions. Hold with a single `update listing_sizes ... where status='available'` and fail if no row changed; lock the booking row (`for update`) in every transition. Revoke execute as in Task 2.
- [ ] **Step 4:** Reset the database, rerun; expect pass.
- [ ] **Step 5:** Commit `feat: booking and payment rules`.

### Task 4: Shopper OTP login and admin login

**Files:** Create `src/lib/phone.ts`, `src/lib/auth.ts`, the session-refresh middleware (named as the installed Next.js requires), `src/app/(shop)/login/`, `src/app/admin/login/`, `scripts/create-admin.ts`, `tests/phone.test.ts`, `tests/auth.test.ts`

**Interfaces:**
- Produces: `normalizeIndianPhone(input: string): string | null` (returns `+91XXXXXXXXXX`), `getShopper(): Promise<{id, phone, name: string|null} | null>`, `requireShopper(returnTo: string)`, `requireAdmin()`, `isAdmin(user: {email?: string} | null): boolean`

- [ ] **Step 1:** Write the failing tests

```ts
it.each(['9999900001','99999 00001','+91 99999-00001','09999900001','919999900001'])
  ('accepts %s', v => expect(normalizeIndianPhone(v)).toBe('+919999900001'));
it.each(['12345','5999900001','abc','+1 4155550100'])('rejects %s', v => expect(normalizeIndianPhone(v)).toBeNull());
it('treats only ADMIN_EMAIL as admin', /* matching email true; other email, phone-only user, null: false */);
```

- [ ] **Step 2:** Run; expect failure. Implement; expect pass.
- [ ] **Step 3:** Login page: phone, then 6-digit OTP, resend after 30 seconds, clear message for a wrong or expired code, then return to `returnTo` (same-site paths only). Admin login: email and password. `create-admin.ts` creates the `ADMIN_EMAIL` user with a password read from the terminal.
- [ ] **Step 4:** Verify in the browser with test number `9999900001` / `123456`, and that `/admin/shops` redirects a signed-in shopper.
- [ ] **Step 5:** Commit `feat: OTP and admin login`.

### Task 5: Admin shops

**Files:** Create `src/lib/shops.ts`, `src/app/admin/layout.tsx`, `src/app/admin/shops/`, `tests/db/shops.test.ts`

**Interfaces:**
- Produces: `shopSchema` (Zod), `saveShop(input, id?): Promise<Shop>`, `listShops(): Promise<Shop[]>`

- [ ] **Step 1:** Failing tests: saves and reads back latitude and longitude in the right order; rejects a bad WhatsApp number; requires `delivery_radius_km > 0` when `delivers`; new shops are `pending`.
- [ ] **Step 2:** Implement `shops.ts`; tests pass.
- [ ] **Step 3:** Build list and edit pages. Location is latitude and longitude fields plus a "Use my current location" button (for the field visit).
- [ ] **Step 4:** Browser check: add a shop and set it live. Commit `feat: admin shops`.

### Task 6: Admin listings with AI drafts

**Files:** Create `src/lib/ai/draft-listing.ts`, `src/lib/listings.ts`, `src/lib/resize-image.ts` (browser), `src/app/admin/listings/`, `tests/draft-listing.test.ts`, `tests/db/listings.test.ts`

**Interfaces:**
- Consumes: `setSizeStatus`, `removeListing`, constants
- Produces: `draftListing(image: {base64: string, mediaType: 'image/jpeg'}, client?): Promise<Draft | null>` where `Draft = {title, category, audience, colour}`; `publishListing(input): Promise<Listing>` (input: draft fields, `shopId`, `price`, `sizes: Size[]`, `imagePath`)

- [ ] **Step 1:** Failing tests with a fake client:

```ts
it('returns the parsed draft', /* valid JSON -> Draft */);
it('returns null on refusal, max_tokens, invalid JSON, a value outside the fixed lists, or an API error');
it('publishes only with price >= 99 and at least one size', /* both rejected otherwise; success sets status live and last_confirmed_at */);
```

- [ ] **Step 2:** Implement. One call per photo: `client.beta.messages.create` with `model: process.env.LISTING_MODEL ?? 'claude-opus-5-5'`, `max_tokens: 16000`, `betas: ['server-side-fallback-2026-07-01']`, `fallbacks: 'default'`, `output_config: {effort: 'low', format: zodOutputFormat(DraftSchema)}`, content = image block then the instruction "This is one garment in a shop. Return a short title (max 8 words), category, audience and main colour." Check `stop_reason`, then validate the text block with `DraftSchema.safeParse`. Confirm these names against the installed SDK types; if `LISTING_MODEL` is set to a model without server-side fallback, omit `betas` and `fallbacks`.
- [ ] **Step 3:** Upload page: pick shop and photo; the browser resizes to at most 1600 px JPEG at quality 0.85 before sending; show the draft in an editable form; add sizes and price; publish. On `null`, show the empty form with "Could not read the photo, fill in by hand". Unreadable file types show an error and upload nothing.
- [ ] **Step 4:** Listing list: edit fields, mark a size sold or available, remove. Show `OPEN_BOOKING` as "This piece has an open booking".
- [ ] **Step 5:** Tests pass. Browser check with a real photo over 4 MB (needs `ANTHROPIC_API_KEY`; without it check the by-hand path and say so). Commit `feat: listings with AI drafts`.

### Task 7: Browse and listing page

**Files:** Create `src/lib/events.ts`, `src/lib/browse.ts`, `src/app/(shop)/page.tsx`, `src/app/(shop)/listing/[id]/page.tsx`, `tests/browse.test.ts`

**Interfaces:**
- Consumes: `search_listings`
- Produces: `parseSearchParams(params): SearchQuery` (`{lat,lng,radiusKm,category?,audience?,colour?,size?,min?,max?,fromMarketCentre}`), `logEvent(type, ids): Promise<void>` (never throws)

- [ ] **Step 1:** Failing tests: no location uses `MARKET_LAT/LNG` with `fromMarketCentre: true`; radius clamps to 1..10 and defaults to 3; unknown filter values and non-numbers are dropped; `min > max` swaps.
- [ ] **Step 2:** Implement; tests pass.
- [ ] **Step 3:** Browse page: photo grid with price and distance, filters and radius slider kept in the URL, "Use my location" and "Browse from the market" choices. Denied location shows why results are from the market centre. No results offers a wider radius and the market centre. Call `expireUnpaid()` before searching.
- [ ] **Step 4:** Listing page: photo, price, sizes (held or sold ones disabled), shop name, hours, distance, Google Maps link `https://www.google.com/maps/search/?api=1&query=LAT,LNG`, "Book for ₹99". Unknown or hidden listing returns the not-found page. Log `search` and `listing_view`.
- [ ] **Step 5:** Browser check at 375 px, location allowed and denied. Commit `feat: browse and listing pages`.

### Task 8: Booking flow and My bookings

**Files:** Create `src/app/(shop)/listing/[id]/book/`, `src/app/(shop)/bookings/`, `src/lib/booking-view.ts`, `tests/db/booking-view.test.ts`

**Interfaces:**
- Consumes: `requireShopper`, `createBooking`, `logEvent`, `balanceDue`
- Produces: `bookingsFor(shopperId): Promise<BookingView[]>`; `BookingView` has `address`, `mapUrl`, `holdUntil` only when status is `confirmed`

- [ ] **Step 1:** Failing tests: returns only that shopper's bookings; address, map link and hold time are absent before `confirmed`.
- [ ] **Step 2:** Implement; tests pass.
- [ ] **Step 3:** Book page: sign in if needed (return here), ask name once, pickup or delivery with address. Errors in plain words (`SIZE_TAKEN`: "Someone just booked this size"). After booking show the code, "Pay ₹99" (`PAYMENT_LINK_URL`), "Write your booking code in the payment note", and the 2-hour limit.
- [ ] **Step 4:** My bookings: status in plain words, pay button while unpaid, `₹{balanceDue} to pay at the shop` once confirmed, refund state if any. Call `expireUnpaid()` first.
- [ ] **Step 5:** Browser check from listing to My bookings. Commit `feat: booking flow`.

### Task 9: Admin booking queue

**Files:** Create `src/lib/whatsapp.ts`, `src/lib/payouts.ts`, `src/app/admin/bookings/`, `tests/whatsapp.test.ts`, `tests/db/payouts.test.ts`

**Interfaces:**
- Consumes: Task 3 functions, `shopPayout`
- Produces: `waLink(phone, text): string`; `shopMessage(b)`, `reminderMessage(b)`, `shopperMessage(b)`: string; `payoutsOwed(): Promise<{shopId, shopName, amount, bookingIds}[]>`; `markPaidOut(bookingIds): Promise<void>`

Shop message: `URBAN CLAPPER: Is this available? {title}, size {size}, ₹{price}. Booking {code}. Reply YES or NO.`

- [ ] **Step 1:** Failing tests: `waLink('+919999900001','a b&c')` is `https://wa.me/919999900001?text=a%20b%26c`; shop message matches the copy above and contains no shopper phone; payouts include `picked_up`, `delivered`, `not_bought`, `no_show` not yet paid out, and exclude refunds and already paid ones.
- [ ] **Step 2:** Implement; tests pass.
- [ ] **Step 3:** Page with sections: waiting for payment (record reference), waiting for shop (oldest first, WhatsApp ask and remind, yes / no / no answer), confirmed (picked up or delivered, not bought, no-show, cancel), refunds due (mark refunded), payouts owed (mark paid). Include recently expired bookings so a late payment can be recorded. Only valid buttons are shown; `BAD_TRANSITION` reloads with a message.
- [ ] **Step 4:** Browser run: book, pay, ask shop, confirm, pick up, pay out. Commit `feat: admin booking queue`.

### Task 10: Freshness and dashboard

**Files:** Create `src/lib/metrics.ts`, `src/app/admin/dashboard/`, freshness controls in `src/app/admin/listings/`, `tests/metrics.test.ts`

**Interfaces:**
- Produces: `computeMetrics(rows: {shops, listings, bookings, payments, events}, now: Date): Metrics` with `shopsLive`, `shopsActiveThisWeek`, `newListingsPerShop`, `views`, `bookings`, `confirmationRate`, `avgMinutesToAnswer`, `bookingToSaleRate`, `refundsByReason`, `repeatShoppers` (all over the last 7 days except `shopsLive`); `stillAvailableMessage(listings)`; `confirmShopListings(shopId)`

Definitions: confirmation rate = answered yes / (yes + no + no answer). Booking-to-sale = picked up or delivered / paid bookings. Active shop = published at least one listing. Repeat shopper = 2 or more paid bookings ever. An empty denominator shows "-".

- [ ] **Step 1:** Failing test on a small fixed data set asserting each number, and `null` rates for empty input.
- [ ] **Step 2:** Implement and build the dashboard.
- [ ] **Step 3:** Per shop on the listings page: "Ask what is sold" (WhatsApp message listing live items), "Rest are still available" (sets `last_confirmed_at`), and a flag on listings older than 10 days.
- [ ] **Step 4:** Tests pass. Commit `feat: freshness and pilot numbers`.

### Task 11: Policy, install and launch check

**Files:** Create `src/app/(shop)/policy/page.tsx`, `src/app/manifest.ts`, icons, `README.md`; modify the shopper layout

- [ ] **Step 1:** Policy page, exact copy: "₹99 books your piece and is part of the price. Full refund if the shop does not have it or does not answer. If you do not come before the hold ends, or you see it and do not buy, the ₹99 is not refunded. Unpaid bookings are released after 2 hours." Link it from the book page and footer.
- [ ] **Step 2:** Manifest (name URBAN CLAPPER, standalone display, 192 and 512 px original icons).
- [ ] **Step 3:** README: local setup, env variables, creating the admin, connecting the SMS provider in Supabase (DLT registration needed in India), pushing migrations, deploying to Vercel, and the daily admin routine.
- [ ] **Step 4:** `npm test`, `npm run lint`, `npm run build` all pass. Full run at 375 px: add shop, list a photo, sign in by OTP, book, record payment, confirm, pick up, check the dashboard.
- [ ] **Step 5:** Commit `feat: policy page, installable app, launch notes`.

Deploying, creating cloud projects and connecting real payment or SMS accounts are not part of this plan; they need your accounts and a separate yes.
