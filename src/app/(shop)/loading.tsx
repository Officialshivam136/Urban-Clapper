export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="skeleton mb-4 h-28 w-full" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="space-y-2">
            <div className="skeleton aspect-[3/4] w-full" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  )
}
