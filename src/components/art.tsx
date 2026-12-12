/** Small line drawings, all original, sharing one stroke style. */
const PATHS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5',
  bag: 'M5 8h14l-1 12H6L5 8Zm4 0V6.5a3 3 0 0 1 6 0V8',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-2.5 6.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7m0 3v.5',
  all: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  winter_wear: 'M9 4h6l5.5 3.5L19 18h-2.5l-.5-6v8H8v-8l-.5 6H5L3.500 7.500 9 4Zm0 0c.5 1.700 1.500 2.500 3 2.500S14.500 5.700 15 4M8 17h8',
  summer_wear: 'M9 4 3.500 7l2 4L8 10v10h8V10l2.500 1 2-4L15 4c-.5 1.700-1.500 2.500-3 2.500S9.500 5.700 9 4Z',
  ethnic: 'M9.500 3h5L19 6l-1.500 5-1.500-.5 2 10.500H6L8 10.500 6.500 11 5 6l4.500-3Zm2.500 0v9',
  shop: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Zm7 10v-5h4v5',
  tag: 'M3 12V4h8l10 10-8 8L3 12Zm4.500-4.500h.010',
  chart: 'M4 20V4m0 16h16M8 17v-5m4 5V8m4 9v-7',
  camera: 'M4 8h3l1.500-3h7L17 8h3v12H4V8Zm8 2.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Z',
  pin: 'M12 21s-7-6.200-7-11.500a7 7 0 0 1 14 0C19 14.800 12 21 12 21Zm0-14a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z',
  download: 'M12 3v12m0 0-5-5m5 5 5-5M5 21h14',
  other: 'M12 7.500a2 2 0 1 1 2-2c0 1.500-2 1.500-2 3.500l9 6.500c1 .8.500 2.500-1 2.500H4c-1.500 0-2-1.700-1-2.500L12 9',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/** A price tag hanging on its string. */
export function HangTag({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  return (
    <span className={`hang inline-flex flex-col items-center ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden="true">
      <span className="h-5 w-px bg-white/50" />
      <span className="rounded-md bg-haldi px-2 pt-1 pb-1.5 text-center font-display text-sm leading-none font-bold text-ink">
        <span className="mx-auto mb-1 block size-1.5 rounded-full bg-ink" />
        {text}
      </span>
    </span>
  )
}

export function EmptyRail() {
  return (
    <svg viewBox="0 0 160 90" className="mx-auto h-24" fill="none" stroke="var(--color-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 14h140" />
      <g className="hang" style={{ transformOrigin: '80px 14px' }}>
        <path d="M80 14v10c0 3 5 3 5-1M80 30 40 58c-3 2-2 6 2 6h76c4 0 5-4 2-6L80 30Z" />
      </g>
    </svg>
  )
}
