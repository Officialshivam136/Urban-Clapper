import { cookies } from 'next/headers'
import { Splash } from '@/components/splash'

/** Covers sign-in and the panel. Access checks stay in the pages, actions and panel layout. */
export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const seenSplash = (await cookies()).has('uc_admin_splash')
  return (
    <>
      {!seenSplash && <Splash cookie="uc_admin_splash" tag="Admin" caption="shops and bookings" line="Run your market from here" />}
      {children}
    </>
  )
}
