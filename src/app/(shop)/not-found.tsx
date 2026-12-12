import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="space-y-3">
      <h1>This piece is not available</h1>
      <p>It may have been sold, or the shop has taken it down.</p>
      <Link className="btn" href="/">See what is nearby</Link>
    </div>
  )
}
