import 'server-only'
import { cookies } from 'next/headers'
import { LOCATION_COOKIE, parseLocation } from './location'

export const userLocation = async () => parseLocation((await cookies()).get(LOCATION_COOKIE)?.value)
