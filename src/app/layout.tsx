import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Hind } from 'next/font/google'
import { Pwa } from '@/components/pwa'
import './globals.css'

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' })
const body = Hind({ subsets: ['latin', 'devanagari'], weight: ['400', '500', '600'], variable: '--font-hind' })

export const metadata: Metadata = {
  title: 'URBAN CLAPPER',
  description: 'See clothes in shops near you and book one for ₹99.',
  applicationName: 'URBAN CLAPPER',
  appleWebApp: { capable: true, title: 'URBAN CLAPPER', statusBarStyle: 'black-translucent' },
}
export const viewport: Viewport = { themeColor: '#1c2340' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Pwa />
        {children}
      </body>
    </html>
  )
}
