import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="space-y-3 p-4">
      <h1>Page not found</h1>
      <p>This link does not lead anywhere.</p>
      <Link className="btn" href="/">Go to the home page</Link>
    </div>
  )
}
