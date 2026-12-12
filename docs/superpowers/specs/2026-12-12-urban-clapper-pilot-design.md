# URBAN CLAPPER: pilot version design

Date: 2026-12-12 · Status: waiting for approval · Source: the PRD PDF in the project root ("PaasKiDukaan" was its placeholder name)

Items marked **(my call)** were not decided by you or the PRD. Change any of them.

## Why

Prove three things with 10 to 15 shops in one market before building automation:

1. Shop owners keep sending photos.
2. Shoppers pay ₹99 to reserve a piece.
3. Booked pieces turn into sales.

## Goals

- A shopper on a phone can find nearby pieces, book one and follow its status.
- One admin can run all shops: add listings quickly, confirm bookings, record payments and refunds.
- The pilot numbers are visible without manual counting.

## Not in the pilot

WhatsApp bot, voice notes, automatic payments, refunds and payouts, shop logins, delivery partners, ratings, Hindi UI, Android app, finding several items in one rack photo, embeddings and duplicate detection.

**Failure even if it works:** a shopper is shown, or charged for, a piece that is gone; or listing one photo takes the admin more than about a minute **(my call)**.

## Approaches

| Approach | Trade-off |
|---|---|
| **Pilot first (chosen)** | Learns quickly and cheaply. Shop confirmation and money handling are manual work. |
| Full MVP from the start | Less manual work, but much more to build before learning anything. |
| No app: WhatsApp group and payment links only | Cheapest, but cannot test location browsing or booking from a listing. |

## Stack

- One Next.js app (shopper site and admin), installable PWA, hosted on Vercel.
- Supabase: Postgres with PostGIS, Storage for photos, Auth for the admin and for shopper phone OTP. OTP SMS goes through a provider connected to Supabase; development uses Supabase test numbers, so no SMS is sent.
- Claude vision model for listing drafts, called from the server.
- No separate Hono API or job queue in the pilot **(my call)**; the Next.js server is enough. Add Hono with the WhatsApp bot.

## Shopper side

- **Browse:** allow location, or continue from the market centre **(my call, instead of pincode lookup)**. Default radius 3 km, slider 1 to 10 km. Nearest first.
- **Filters:** category, size, colour, price range. Categories are a fixed list: winter wear, summer wear, ethnic, other; audience: men, women, kids.
- **Listing page:** photos, price, sizes with availability, shop name, hours, distance, Google Maps link (no embedded map, **my call**).
- **Sign in:** phone number and OTP, asked only when the shopper taps Book or opens "My bookings". Browsing needs no login. Name is asked once. The session stays signed in on that phone.
- **Book:** pick a size; choose pickup, or delivery with an address if the shop offers it.
- **Pay:** a ₹99 payment link, set in configuration. The page shows the booking code to quote with the payment.
- **My bookings:** each booking's current status, visible only to the signed-in shopper. After confirmation it also shows the address, map link and hold-until time.
- **Policy page:** the ₹99 rules in plain words.

## Admin side

- One admin login.
- **Shops:** add and edit name, owner, WhatsApp number, address, location, hours, delivery on/off and radius, status (pending, live, paused). Only live shops are visible.
- **Listings:** upload one photo per piece. AI drafts title, category, audience and colour; admin adds sizes and price and publishes. If AI fails, fill the form by hand. AI never publishes on its own.
- **Bookings:** a queue with the oldest waiting first. Buttons open WhatsApp with a prefilled message to the shop or shopper, then the admin records the result.
- **Freshness:** a button prepares a "which of these are sold?" message per shop. Listings not confirmed for 14 days are hidden **(my call)**.

## Booking rules

- Stock is tracked **per size**: available, held or sold. One piece per size **(my call)**.
- Booking holds that size at once, so two people cannot book it.
- Unpaid bookings release the size after 2 hours **(my call)**. If the payment turns up later and the size is still free, the admin can still accept it; otherwise refund.

| Step | Status | Size |
|---|---|---|
| Booked, not paid | pending_payment | held |
| Admin sees the payment | awaiting_shop | held |
| Shop says yes | confirmed, held until end of next day | held |
| Shop says no | not_available, ₹99 refunded | sold |
| Shop does not answer (admin reminds once) | not_available, ₹99 refunded | sold until the shop says otherwise **(my call)** |
| Shopper visits and does not buy | not_bought, ₹99 kept | available |
| Shopper collects or receives it | picked_up / delivered | sold |
| Shopper never comes | no_show, ₹99 kept | available |
| Unpaid time runs out | expired | available |
| Cancelled by admin | cancelled, refund if paid | available |

₹99 follows PRD Option A: part of the price, refunded if the shop fails, kept on no-show. If the shopper visits and does not buy, the ₹99 is also kept **(my call; the PRD does not say for Option A)**. Refunds and shop payouts are done by hand in the payment and UPI apps and recorded in the admin.

## Data

`shops`, `listings`, `listing_sizes`, `listing_images`, `shoppers`, `bookings`, `payments`, `events`, following the PRD outline where it applies. No shop bank or UPI details are stored. Shopper data and admin actions are reachable only through the server.

## Numbers to see

Shops live and active per week, new listings per shop per week, listing views, bookings, shop confirmation rate and time, booking-to-sale rate, refunds by reason, repeat shoppers (by phone).

## Testing

Automated tests for the booking rules (including two bookings for one size) and distance filtering. A full run on a phone-sized screen before launch: add shop, list, book, confirm, pick up.

## Needed from you before launch (not before building)

- Supabase and Vercel projects, a Claude API key.
- A ₹99 payment link (for example Razorpay) and the refund process in that account.
- An SMS provider for OTP. Sending SMS in India needs DLT registration, so start this early.
- The pilot market's location, and your commission rate.
- A CA's view on GST (from the PRD).

## Change on 2026-12-12: location is required

Replaces the market-centre fallback. A shopper must share their location to see any piece; only shops within 5 km
are shown (default 3 km), and a booking from farther than 5 km is refused by the server.
