import { BOOKING_AMOUNT } from './constants'

/** What the shopper still pays the shop. */
export const balanceDue = (price: number) => price - BOOKING_AMOUNT
