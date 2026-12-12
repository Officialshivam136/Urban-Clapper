# Contributing

## Workflow

- `main` always works: CI must be green.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- Add a line to [CHANGELOG.md](CHANGELOG.md) for anything a user would notice.

## Before pushing

```sh
npm run lint
npm test
npm run build
```

- Behaviour changes come with a test.
- A database change is a new numbered file in `supabase/migrations/`; never edit one that has been applied to a real project.
- Never commit `.env*` files or keys. Only `.env.example`, with empty values, is tracked.
- Read [AGENTS.md](AGENTS.md) before using Next.js APIs: this version differs from older releases.
