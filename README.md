# Cadence

A habit tracker that fits busy days. Every habit has a daily target and a
smaller Easier version, and quiet days never reset your progress.

Built with Next.js (App Router), Supabase, Tailwind CSS and shadcn/ui.

## Run it

You need Node 22 or newer, pnpm and Docker.

```bash
pnpm install
cp .env.example .env.local
pnpm reminders:keys
pnpm db:start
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

## Reminders

A habit can have a reminder time. Every minute, a timer in the database looks
for reminders that are due and calls the `send-reminders` Edge Function, which
sends them to the browsers of that person.

- Turn them on in the account menu, under Notifications. A reminder is skipped
  when the habit is already logged, during a trip, and when it is over an hour
  late.
- `pnpm reminders:keys` creates the keys that identify this server to browsers,
  in `supabase/functions/.env` and `.env.local`. Git ignores both files. Keep the
  keys: with new ones, everybody has to turn notifications off and on again.
- iPhones and iPads only show them once Cadence is on the Home Screen, which
  needs an HTTPS address.
- To send what is due right now, run `select private.wake_reminder_sender();` in
  Studio. The answers of the function are in `net._http_response`.

Going online takes a few more steps, listed under "Put it online".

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

## Put it online

Cadence runs on Vercel, with a hosted Supabase project behind it. Below, `<ref>`
is the ID of the Supabase project and `<domain>` the address of the app.

Create the Supabase project in Mumbai (`ap-south-1`). `vercel.json` runs the
pages there too (`bom1`), because each one asks the database several times. If you
pick another region, change both.

1. Create the tables. This leaves out the sample data.

   ```bash
   pnpm exec supabase link --project-ref <ref>
   pnpm exec supabase db push --remote
   ```

2. In Google Cloud Console, add the origin `https://<domain>` and the redirect
   URI `https://<ref>.supabase.co/auth/v1/callback` to the OAuth client.
3. In the Supabase dashboard, under Authentication:
   - turn Google on with the client ID and secret, and turn Email off
   - set the Site URL to `https://<domain>`
   - add the redirect URL `https://<domain>/auth/callback**`

   Do not use `supabase config push`. The local settings point to localhost.

4. Send the reminders. First set `VAPID_SUBJECT` in `supabase/functions/.env` to
   a `mailto:` or `https:` address where push services can reach you, such as
   `https://<domain>`.

   ```bash
   pnpm exec supabase secrets set --env-file supabase/functions/.env
   pnpm exec supabase functions deploy send-reminders
   ```

   Then run this in the SQL editor. Until you do, the timer does nothing.

   ```sql
   select vault.create_secret(
     'https://<ref>.supabase.co/functions/v1/send-reminders',
     'reminder_sender_url'
   );
   ```

5. Create a Vercel project and give it these variables, for Production. They have
   to be there before the first build.

   | Variable                               | Value                       |
   | -------------------------------------- | --------------------------- |
   | `SITE_URL`                             | `https://<domain>`          |
   | `NEXT_PUBLIC_SUPABASE_URL`             | `https://<ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | from the project's API keys |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`         | the same as in `.env.local` |
   | `ENABLE_EXPERIMENTAL_COREPACK`         | `1`                         |

   The last one makes Vercel use the pnpm version named in `package.json`.

6. Deploy, sign in, and turn on Notifications to see that a reminder arrives.

Security headers are set in `next.config.ts`. A new outside address, such as an
image host, has to be added to the policy there.

## Structure

- `src/app` - routes. Pages only put components together.
- `src/features/<name>` - one folder per feature: components, queries, actions.
- `src/components/ui` - shadcn/ui components.
- `src/components/shared` - app shell and pieces used by several features.
- `src/lib` - helpers with no feature knowledge.
- `src/proxy.ts` - refreshes sessions and sends visitors to the login page.
- `public/sw.js` - the service worker that shows reminders.
- `supabase` - migrations, Edge Functions, database tests and sample data.

Colours, type and radii are tokens in `src/app/globals.css`. Use the token
names (`bg-lime`, `text-muted-foreground`), not hex values.
