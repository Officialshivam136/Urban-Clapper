import type { Metadata } from 'next'
import { HelpContact } from '@/components/help-contact'
import { MAX_RADIUS_KM } from '@/lib/constants'

export const metadata: Metadata = { title: 'Privacy | URBAN CLAPPER' }

const PARTS = [
  ['What we keep', 'Your mobile number (to sign you in), the name you give, your bookings, the payment reference for each ₹99, and a delivery address if you ask for delivery. We note which pieces are viewed and searched so we can count them.'],
  ['If you run a shop', 'We keep your name, your shop\'s name, address, location, hours and WhatsApp number, and the photos you add. People nearby see the shop\'s name, address, pieces and photos. We message your number about bookings.'],
  ['Your location', `Your phone gives it only after you allow it. We use it to show shops within ${MAX_RADIUS_KM} km and to check a booking is nearby. It stays on your phone for one hour and we do not save it with your account.`],
  ['Who sees it', 'The people who run URBAN CLAPPER see your number and bookings so they can confirm them and refund you. A shop sees the piece, size and code you booked, and gets your delivery address only when it delivers to you. The companies that run our servers and send the sign-in code process it for us. We do not sell it and there are no advertising trackers.'],
  ['Cookies', 'Only what the app needs: to keep you signed in, to remember your location for an hour, and to show the opening screen once.'],
  ['Deleting your data', 'Ask us on WhatsApp. We delete your account and details, except records of payments we must keep.'],
]

export default function PrivacyPage() {
  return (
    <div className="space-y-4">
      <h1>Privacy</h1>
      {PARTS.map(([title, text]) => (
        <section key={title} className="space-y-1">
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <HelpContact />
    </div>
  )
}
