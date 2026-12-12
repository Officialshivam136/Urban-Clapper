import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'URBAN CLAPPER',
    short_name: 'URBAN CLAPPER',
    description: 'See clothes in shops near you and book one for ₹99.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f5f8',
    theme_color: '#1c2340',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
