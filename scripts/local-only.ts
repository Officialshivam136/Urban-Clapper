/** Sample data must never reach a real project. */
export function isLocalSupabase(url: string | undefined) {
  try {
    return ['127.0.0.1', 'localhost'].includes(new URL(url ?? '').hostname)
  } catch {
    return false
  }
}
