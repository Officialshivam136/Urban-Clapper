import Link from 'next/link'
import type { SearchQuery } from '@/lib/browse'
import { CATEGORIES, label } from '@/lib/constants'
import { browseHref } from '@/lib/ui'
import { Icon } from '@/components/art'

export function CategoryChips({ query }: { query: SearchQuery }) {
  return (
    <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none]">
      {[undefined, ...CATEGORIES].map((category, i) => (
        <Link key={category ?? 'all'} href={browseHref(query, category)} scroll={false}
          aria-current={query.category === category} className="chip rise" style={{ '--i': i } as React.CSSProperties}>
          <Icon name={category ?? 'all'} />
          {category ? label(category).replace(' wear', '') : 'All'}
        </Link>
      ))}
    </nav>
  )
}
