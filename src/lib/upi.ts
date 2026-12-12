import { APP_NAME, BOOKING_AMOUNT } from './constants'

/** Opens any UPI app with the payment filled in. The money goes straight to `vpa`, with no gateway in between. */
export function upiLink(vpa: string, code: string) {
  const fields = { pa: vpa, pn: APP_NAME, am: String(BOOKING_AMOUNT), cu: 'INR', tn: code }
  return 'upi://pay?' + Object.entries(fields).map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&')
}
