# Cadence

A habit tracker that fits busy days. Every habit has a daily target and a
smaller Easier version, and quiet days never reset your progress.

Built with Next.js (App Router), Supabase, Tailwind CSS and shadcn/ui.

## Run it

```bash
pnpm install
pnpm dev
```

Open http://localhost:3100.

## Checks

| Command             | What it does               |
| ------------------- | -------------------------- |
| `pnpm lint`         | ESLint, no warnings        |
| `pnpm typecheck`    | Route types and TypeScript |
| `pnpm test`         | Unit and component tests   |
| `pnpm format:check` | Prettier                   |
| `pnpm build`        | Production build           |

CI runs all of them on every pull request.

## Structure

- `src/app` - routes. Pages only put components together.
- `src/features/<name>` - one folder per feature: components, queries, actions.
- `src/components/ui` - shadcn/ui components.
- `src/components/shared` - app shell and pieces used by several features.
- `src/lib` - helpers with no feature knowledge.

Colours, type and radii are tokens in `src/app/globals.css`. Use the token
names (`bg-lime`, `text-muted-foreground`), not hex values.
