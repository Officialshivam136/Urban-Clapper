import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    scope: '/',
    name: 'URBAN CLAPPER',
    short_name: 'URBAN CLAPPER',
    description: 'See clothes in shops near you and book one for ₹99.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    categories: ['shopping', 'lifestyle'],
    lang: 'en-IN',
    background_color: '#1c2340',
    theme_color: '#1c2340',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      // The tag sits inside the safe circle, so the same art works when the phone crops it.
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'My bookings', url: '/bookings' },
      { name: 'Categories', url: '/categories' },
    ],
  }
}
