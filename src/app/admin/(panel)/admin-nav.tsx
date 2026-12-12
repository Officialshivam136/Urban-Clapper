'use client'
import { usePathname } from 'next/navigation'
import { TabBar, type Tab } from '@/components/tab-bar'

const TABS: Tab[] = [
  { name: 'Bookings', href: '/admin/bookings', icon: 'bag' },
  { name: 'Listings', href: '/admin/listings', icon: 'tag' },
  { name: 'Shops', href: '/admin/shops', icon: 'shop' },
  { name: 'Numbers', href: '/admin/dashboard', icon: 'chart' },
]

export function AdminNav() {
  const path = usePathname()
  return <TabBar tabs={TABS} current={TABS.find(t => path.startsWith(t.href))?.name ?? ''} width="max-w-3xl" />
}
