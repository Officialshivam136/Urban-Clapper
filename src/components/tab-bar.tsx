import Link from 'next/link'
import { Icon, type IconName } from './art'

export type Tab = { name: string; href: string; icon: IconName }

/** The app's bottom bar, shared by shoppers and the admin. */
export function TabBar({ tabs, current, width }: { tabs: Tab[]; current: string; width: string }) {
  return (
    <nav aria-label="Main" className={`fixed inset-x-0 bottom-0 z-40 mx-auto border-t border-line bg-white pb-[env(safe-area-inset-bottom)] ${width}`}>
      <ul className="grid grid-cols-4">
        {tabs.map(tab => {
          const active = tab.name === current
          return (
            <li key={tab.name}>
              <Link href={tab.href} aria-current={active ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-transform active:scale-90 ${active ? 'text-rani' : 'text-muted'}`}>
                <span className={`rounded-full px-4 py-1 transition-colors ${active ? 'bg-rani/12' : ''}`}>
                  <Icon name={tab.icon} />
                </span>
                {tab.name}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
