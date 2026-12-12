import { settingsProblems } from './lib/env'

/** A live server with a missing setting stops here, instead of failing in front of a shopper. */
export function register() {
  if (process.env.NODE_ENV !== 'production') return
  const problems = settingsProblems(process.env)
  if (problems.length) throw new Error(`URBAN CLAPPER is not set up: ${problems.join(' ')}`)
}
