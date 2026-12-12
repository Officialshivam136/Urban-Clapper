type AuthUser = { email?: string; app_metadata?: Record<string, unknown> } | null

/** The role is set only by scripts/create-admin.ts, so signing up with the admin's email is not enough. */
export function isAdmin(user: AuthUser): boolean {
  const admin = process.env.ADMIN_EMAIL?.toLowerCase()
  return !!admin && user?.email?.toLowerCase() === admin && user.app_metadata?.role === 'admin'
}
