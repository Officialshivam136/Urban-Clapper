import { normalizeIndianPhone } from '@/lib/phone'
import { waLink } from '@/lib/whatsapp'
import { APP_NAME } from '@/lib/constants'

/** The business's WhatsApp, for booking and refund help. Nothing shows until it is set. */
export function HelpContact() {
  const phone = normalizeIndianPhone(process.env.SUPPORT_WHATSAPP ?? '')
  if (!phone) return null
  return (
    <div className="panel space-y-2">
      <h2>Need help?</h2>
      <p>For a booking, a refund or your data, message us with your booking code.</p>
      <a className="btn-quiet" href={waLink(phone, `${APP_NAME}: I need help with `)} target="_blank" rel="noreferrer">WhatsApp {phone}</a>
    </div>
  )
}
