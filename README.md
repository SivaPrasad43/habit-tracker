# Cadence

A habit tracker that fits busy days. Every habit has a daily target and a
smaller Easier version, and quiet days never reset your progress.

Built with Next.js (App Router), Supabase, Tailwind CSS and shadcn/ui.

## Put it online

Cadence runs on Vercel, with a hosted Supabase project behind it. You need Node 22
or newer and pnpm. Below, `<ref>` is the ID of the Supabase project and `<domain>`
the address of the app.

The Supabase project is in Ireland (`eu-west-1`). `vercel.json` runs the pages in
Dublin (`dub1`), because each one asks the database several times. If the database
moves to another region, change that too.

1. Install, and create the keys for notifications.

   ```bash
   pnpm install
   cp .env.example .env.local
   cp supabase/.env.example supabase/.env
   pnpm reminders:keys
   ```

2. Create the tables.

   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <ref>
   pnpm db:push
   ```

3. Turn on Google sign-in. In Google Cloud Console, create an OAuth client of type
   "Web application" with the origin `https://<domain>` and the redirect URI
   `https://<ref>.supabase.co/auth/v1/callback`. Fill in `supabase/.env`, then:

   ```bash
   pnpm exec supabase config push
   ```

   It shows what will change and asks first. The Google keys belong to Supabase,
   which does the signing in. Vercel does not need them.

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

5. Give the Vercel project these variables. They have to be there before the
   build, so deploy again after changing one.

   | Variable                               | Value                       |
   | -------------------------------------- | --------------------------- |
   | `SITE_URL`                             | `https://<domain>`          |
   | `NEXT_PUBLIC_SUPABASE_URL`             | `https://<ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | from the project's API keys |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`         | the same as in `.env.local` |

6. Deploy, sign in, and turn on Notifications to see that a reminder arrives.

Security headers are set in `next.config.ts`. A new outside address, such as an
image host, has to be added to the policy there.

## Run it on your computer

Fill in `.env.local` with the values above, but with `http://localhost:3100` as
`SITE_URL`. Add `http://localhost:3100/auth/callback**` to the redirect URLs in
the Supabase dashboard, then:

```bash
pnpm dev
```

This uses the hosted database, so what you change is real.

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
  the SQL editor. The answers of the function are in `net._http_response`.

## Database

Schema changes are new files in `supabase/migrations`. `pnpm db:push` applies them
to the linked project, and `pnpm db:types` then updates `src/types/database.ts`. A
few rules hold everywhere:

- Every table has row level security, and nothing is open to visitors.
- All counts come from `private.habit_entries`, so screens cannot disagree.
- Schedules are versioned. Changing one never changes past days.
- Days are plain dates in the user's own timezone.

## Checks

| Command             | What it does               |
| ------------------- | -------------------------- |
| `pnpm lint`         | ESLint, no warnings        |
| `pnpm typecheck`    | Route types and TypeScript |
| `pnpm format:check` | Prettier                   |
| `pnpm build`        | Production build           |

CI runs all of them on every pull request.

## Structure

- `src/app` - routes. Pages only put components together.
- `src/features/<name>` - one folder per feature: components, queries, actions.
- `src/components/ui` - shadcn/ui components.
- `src/components/shared` - app shell and pieces used by several features.
- `src/lib` - helpers with no feature knowledge.
- `src/proxy.ts` - refreshes sessions and sends visitors to the login page.
- `public/sw.js` - the service worker that shows reminders.
- `supabase` - migrations, Edge Functions and settings of the hosted project.

Colours, type and radii are tokens in `src/app/globals.css`. Use the token
names (`bg-lime`, `text-muted-foreground`), not hex values.
