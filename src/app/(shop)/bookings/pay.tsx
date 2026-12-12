import QRCode from 'qrcode'
import { BOOKING_AMOUNT } from '@/lib/constants'
import { upiLink } from '@/lib/upi'

/** How to send the booking amount: straight by UPI when an ID is set, otherwise the payment link. */
export async function Pay({ code }: { code: string }) {
  const vpa = process.env.UPI_ID?.trim()
  if (!vpa) {
    return (
      <>
        <p>Write <strong>{code}</strong> in the payment note so we can match it.</p>
        <a className="btn" href={process.env.PAYMENT_LINK_URL} target="_blank" rel="noreferrer">Pay ₹{BOOKING_AMOUNT}</a>
      </>
    )
  }
  const link = upiLink(vpa, code)
  const qr = await QRCode.toDataURL(link, { width: 440, margin: 2 })
  return (
    <>
      <a className="btn w-full" href={link}>Pay ₹{BOOKING_AMOUNT} with a UPI app</a>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 underline">Pay from another phone</summary>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt={`UPI QR code to pay ₹${BOOKING_AMOUNT}`} width={220} height={220} className="mx-auto rounded-lg bg-white" />
        <p className="mt-2 text-center">Or send ₹{BOOKING_AMOUNT} to <strong className="break-all">{vpa}</strong> with note <strong>{code}</strong>.</p>
      </details>
    </>
  )
}
