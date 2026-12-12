import Link from 'next/link'
import { HangTag } from '@/components/art'
import { HelpContact } from '@/components/help-contact'
import { InstallCard } from '@/components/pwa'

const STEPS = [
  ['Pick a piece and size', 'Look through shops near you and choose what you like.'],
  ['Pay ₹99', 'It holds the piece and comes off the price.'],
  ['The shop confirms', 'You then see the address and how long it is held.'],
  ['Try it and pay the rest', 'Visit the shop, or take delivery where the shop offers it.'],
]

export default function PolicyPage() {
  return (
    <div className="space-y-4">
      <div className="rise -mx-4 -mt-4 flex items-start justify-between gap-3 bg-ink px-4 pb-5 text-white">
        <h1 className="max-w-[14ch] pt-5">How the ₹99 booking works</h1>
        <HangTag text="₹99" />
      </div>
      <ol className="space-y-2">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="panel rise flex gap-3" style={{ '--i': i + 1 } as React.CSSProperties}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-haldi font-display font-bold">{i + 1}</span>
            <div>
              <h2 className="text-base">{title}</h2>
              <p className="text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2>Refunds</h2>
      <p>₹99 books your piece and is part of the price. Full refund if the shop does not have it or does not answer. If you do not come before the hold ends, or you see it and do not buy, the ₹99 is not refunded. Unpaid bookings are released after 2 hours.</p>
      <InstallCard />
      <HelpContact />
      <p><Link className="underline" href="/privacy">Privacy: what we keep and why</Link></p>
      <div className="panel space-y-2">
        <p className="font-semibold">Do you run a shop?</p>
        <p className="text-sm text-muted">Add your shop and your pieces, so people nearby can find them.</p>
        <Link className="btn-quiet" href="/seller">List your shop</Link>
      </div>
      <Link className="btn w-full" href="/">See what is nearby</Link>
    </div>
  )
}
