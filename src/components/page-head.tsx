/** The indigo band at the top of a page: its title, a line about it, and its main action. */
export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="rise -mx-4 -mt-4 flex flex-wrap items-end justify-between gap-3 bg-ink px-4 pt-3 pb-5 text-white">
      <div>
        <h1>{title}</h1>
        {sub && <p className="text-white/75">{sub}</p>}
      </div>
      {children}
    </div>
  )
}
