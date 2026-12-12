import { BOOKING_AMOUNT } from './constants'

/** What the platform pays the shop out of the booking amount. */
export const shopPayout = (commissionPercent: number) =>
  BOOKING_AMOUNT - Math.round((BOOKING_AMOUNT * commissionPercent) / 100)

/** What the shopper still pays the shop. */
export const balanceDue = (price: number) => price - BOOKING_AMOUNT
