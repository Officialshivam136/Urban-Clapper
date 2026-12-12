import { HangTag } from '@/components/art'

export function Hero() {
  return (
    <section className="rise relative -mx-4 -mt-4 overflow-hidden bg-ink px-4 pb-5 text-white">
      <div className="flex justify-end gap-4 border-t-2 border-white/30 pr-2" aria-hidden="true">
        <HangTag text="₹449" delay={-0.4} />
        <HangTag text="₹999" delay={-1.7} />
        <HangTag text="₹699" delay={-2.6} />
      </div>
      <h1 className="mt-2 max-w-[16ch]">See it here. Try it at the shop.</h1>
      <p className="mt-1 max-w-[34ch] text-white/75">Shops near you hold your piece for ₹99, which comes off the price.</p>
    </section>
  )
}
