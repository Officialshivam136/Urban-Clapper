/** Returns an Indian mobile number as +91XXXXXXXXXX, or null if it is not one. */
export function normalizeIndianPhone(input: string): string | null {
  const compact = input.replace(/[\s()-]/g, '')
  const match = compact.match(/^(?:\+91|91|0)?([6-9]\d{9})$/)
  return match ? `+91${match[1]}` : null
}
