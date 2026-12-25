# Cadence

A habit tracker that fits busy days. Every habit has a daily target and a
smaller Easier version, and quiet days never reset your progress.

Built with Next.js (App Router), Supabase, Tailwind CSS and shadcn/ui.

## Run it

You need Node 22 or newer, pnpm and Docker.

```bash
pnpm install
pnpm db:start
cp .env.example .env.local
```

`pnpm db:start` prints a "Publishable" key. Paste it into `.env.local`, then:

```bash
pnpm dev
```

Open http://localhost:3100.

### Sign in without Google

```bash
pnpm dev:login
```

It prints a link that signs you in as Maya, a sample user with half a year of
history. `pnpm dev:login new` gives you a user with no habits, and `day6`, `day7`
or `day60` one with that many active days. This works only with the local
database.

### Sign in with Google

1. In Google Cloud Console, create an OAuth client of type "Web application".
   - JavaScript origin: `http://localhost:3100`
   - Redirect URI: `http://127.0.0.1:58321/auth/v1/callback`
2. Copy `supabase/.env.example` to `supabase/.env` and fill in the client ID and
   secret. Git ignores this file.
3. Restart the database: `pnpm db:stop`, then `pnpm db:start`.

## Database

| Command         | What it does                                          |
| --------------- | ----------------------------------------------------- |
| `pnpm db:start` | Start local Supabase (Studio: http://localhost:58323) |
| `pnpm db:stop`  | Stop it and keep the data                             |
| `pnpm db:reset` | Rebuild from the migrations and load sample data      |
| `pnpm db:test`  | Run the database tests                                |
| `pnpm db:types` | Regenerate `src/types/database.ts`                    |

Schema changes are new files in `supabase/migrations`; run `pnpm db:types`
afterwards. A few rules hold everywhere:

- Every table has row level security, and nothing is open to visitors.
  `supabase/tests/01_access_test.sql` checks each table automatically and fails
  for a new one until it has a sample row there.
- All counts come from `private.habit_entries`, so screens cannot disagree.
- Schedules are versioned. Changing one never changes past days.
- Days are plain dates in the user's own timezone.

## Checks

| Command             | What it does               |
| ------------------- | -------------------------- |
| `pnpm lint`         | ESLint, no warnings        |
| `pnpm typecheck`    | Route types and TypeScript |
| `pnpm test`         | Unit and component tests   |
| `pnpm format:check` | Prettier                   |
| `pnpm build`        | Production build           |

CI runs all of them on every pull request, plus the database tests.

## Structure

- `src/app` - routes. Pages only put components together.
- `src/features/<name>` - one folder per feature: components, queries, actions.
- `src/components/ui` - shadcn/ui components.
- `src/components/shared` - app shell and pieces used by several features.
- `src/lib` - helpers with no feature knowledge.
- `src/proxy.ts` - refreshes sessions and sends visitors to the login page.
- `supabase` - migrations, database tests and sample data.

Colours, type and radii are tokens in `src/app/globals.css`. Use the token
names (`bg-lime`, `text-muted-foreground`), not hex values.
