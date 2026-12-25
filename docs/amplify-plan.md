# Moving Cadence to AWS Amplify

Status: **approved on 26 December 2026.** The local half of step 1 is done. Nothing has been created on AWS or put online.

The goal is to run everything on AWS Amplify Gen 3: pages, database, Google sign-in and reminders. The screens stay the same. Supabase goes away at the end, once the new version has been shown to work.

What is said about Amplify below comes from its documentation, SDK readme, price page and issue tracker, read on 25 December 2026. "Trial results" lists what has been tried since.

## What I found

**1. Reminders cannot check the database every minute.** The database costs nothing while it sleeps, but a check every minute never lets it sleep. An awake database uses at least 0.5 units an hour, which is 365 a month.

| Plan  | Price a month | Database units included | With a check every minute                                        |
| ----- | ------------- | ----------------------- | ---------------------------------------------------------------- |
| Basic | $0            | 100                     | The app stops after about 8 days, until you resume it next month |
| Pro   | $20           | 300                     | The app stops around day 25, or about $6.50 extra if you opt in  |

The plan uses alarms instead: one for each minute in which a reminder is really due. Four reminder times a day then use about 5 units a month.

**2. Google sign-in finishes in the browser.** Today our server finishes it. On Amplify the visitor returns to `/` with a one-time code, and a script on that page swaps it for a session. Two known Amplify problems affect that page:

- Redirects in `next.config.ts` lose everything after the `?` ([issue 236](https://github.com/aws-amplifygen3/amplifygen3/issues/236)). Our redirect from `/` to `/today` would throw the code away, so it has to go.
- The server restarts every 30 seconds if `/` is slow or missing ([issue 235](https://github.com/aws-amplifygen3/amplifygen3/issues/235)). It was reported on the Next.js version we use, with a `proxy.ts` like ours. A small, fast page at `/` should avoid it.

**3. The product is young.** Version 1.0.0 of its SDK came out on 24 November 2026, and there are open problems with deploying Next.js 16.5. The trial should show whether they affect us before the large work starts.

**4. Most of the code carries over.** The data API speaks the same query language as Supabase's, and its client is built on the same library.

## Trial results

Tried on this computer with Amplify's local backend, set to behave like a deployed one. Nothing here ran on AWS.

**Works**

- Signing in through `/`, staying signed in after a reload, and signing out. This used a local test user. Google itself has not been tried.
- Our access rules with `text` user ids. Twelve checks through the data API cover the owner, another user and a signed-out visitor.
- Reminders. An alarm rang on its minute and the next one was set. Five senders at once sent one message, a dead device was removed, and the daily check brought back a missing alarm. The push service was a stand-in, so no real notification has been delivered yet.
- The finished build kept running past 30 seconds, because `/` is a small static page.

**Has to change in Cadence**

- pnpm must install packages as real folders (`nodeLinker: hoisted`). With its usual links, the build fails on `proxy.ts`, and the Lambda function is too large and does not start.
- Overlapping trips are reported as `WRITE_CONFLICT` instead of `23P01`. `src/features/travel/actions.ts` checks for the old code.
- An upsert needs permission to update every column it is given, the key included. Cadence's two upserts already have it.

**`cacheComponents` does not make the first load faster.** Without the CDN and on this computer, the signed-in page was complete after about 50 ms with it and 35 ms without. Both work. The trial decides after measuring on the deployed address.

**Still open, because it needs AWS:** Google sign-in, a real alarm and notification, whether the database goes back to sleep, and how long it takes to wake.

## What changes

| Part               | Now                                       | On Amplify                                                                       |
| ------------------ | ----------------------------------------- | -------------------------------------------------------------------------------- |
| Tables, counts     | 9 migrations in `supabase/migrations`     | The same SQL in `migrations/`, with user ids as `text` instead of `uuid`         |
| Access rules       | Row-level security, `auth.uid()`          | The same rules                                                                   |
| Profile            | Created by a trigger on the user table    | Created by the app at first sign-in, because Amplify does not allow that trigger |
| Reads and writes   | `queries.ts` and `actions.ts` per feature | The same files with a different client                                           |
| Sign-in            | Finished by our server                    | Finished by a page at `/`; the server reads the session from a cookie            |
| Reminder timer     | `pg_cron`, checking every minute          | One-time alarms in EventBridge Scheduler                                         |
| Reminder sender    | Supabase Edge Function                    | AWS Lambda function with the same message code                                   |
| Proof of the timer | Secret token in Vault                     | AWS permissions; only the Lambda function may claim reminders                    |
| Local development  | `supabase start`                          | `aws amplifygen3 local run`, in Docker, without an AWS account                   |

There are no real users yet, so no data has to move. That also means the migrations can be rewritten cleanly instead of patched.

## How reminders will work

1. Someone sets a reminder. The database works out the next time it is due, as it does now.
2. The app tells the Lambda function, which creates a one-time alarm for that minute. Alarms are named after their minute, so two people with the same time share one, and creating it twice does no harm.
3. The alarm wakes the function. It claims the due reminders with today's locking query, so nothing is sent twice, sends the notifications, removes dead devices, and sets the next alarms.
4. The alarm deletes itself.
5. Once a day a check recreates any alarm that went missing.

An alarm fires within 60 seconds of its minute. Skipping logged habits and trips, and combining several habits into one notification, stay as they are because they live in the claiming query.

The function's public address acts only as the signed-in person who calls it. Full database access is used only when an alarm starts it.

## Steps

One branch and one pull request for each step, and I stop after each for your review. `main` keeps working on Supabase until step 3 is merged.

### 1. Trial (`amplify-1-trial`, thrown away afterwards)

A tiny separate app with the same Next.js version: Google sign-in, one page showing the signed-in person's own row, and one reminder. I build it locally first, then **ask you before deploying it** to a preview address.

Done when we know that:

- Google sign-in works on the deployed address and survives a reload
- the server does not restart every 30 seconds
- an alarm delivers a real notification, and the database goes back to sleep
- how long the first page takes after the database has slept
- whether pages are faster with `cacheComponents` on or off, since Amplify does not serve its prerendered shells

If sign-in or the server fails here, we stop and you decide again, with little work lost.

### 2. Database (`amplify-2-database`)

Port the migrations, sample data and generated types. Add the function that creates a profile, and remove the Vault, `pg_cron` and `pg_net` parts.

Amplify does not offer pgTAP, so the database tests move to a plain Postgres 17 container with a small stand-in for Amplify's user table. Tests of the old timer and its token are replaced by tests of the new claiming function.

Done when the ported tests pass there, and the same migrations apply cleanly to the local Amplify backend.

### 3. Sign-in and screens (`amplify-3-app`)

Replace the Supabase client, `proxy.ts`, the login page, the callback and sign-out. Add the page at `/`. Update the security headers and settings, and rewrite `pnpm dev:login` for local test users.

Password sign-in is on only in the local backend, for those test users. Preview and production allow Google only, and a test checks that setting.

Because the stand-in container cannot prove Amplify's own access control, a check through the real local data API tries every table as the owner, as another user and signed out.

Done when every screen works on the local Amplify backend and all app tests pass.

**Reminders stop working on `main` between steps 3 and 4.** Merge both pull requests together if that matters to you.

### 4. Reminders (`amplify-4-reminders`)

The Lambda function, its alarms and permissions, the daily check, and the calls from the app when a habit, reminder or timezone changes. Alarms do not exist locally, so a small script plays their part during development.

Done when local tests cover sending, two senders at once, dead devices and missed alarms. Real alarms are tested in step 5.

### 5. Preview and clean-up (`amplify-5-launch`)

Remove the Supabase folder, packages and scripts, and rewrite the README. **With your go-ahead**, deploy to preview and check sign-in, every screen and a real reminder there.

Production stays off until you say so separately. The GitHub repository stays unconnected until then too, because once connected, a push to `main` goes to production by itself.

## What I need from you

For step 1:

- **The latest AWS CLI v2** on this computer. Done: 2.44.8 is installed.
- **Google client.** Add the local redirect address `http://localhost:58331/auth/callback/google`, and later one for each deployed address. You paste the secret into a git-ignored file yourself, as before. The client ID goes into the repository, because Amplify reads it from there; it is not a secret.

Before the first deploy:

- **An AWS account**, and signing in to it on this computer yourself. Please don't send me access keys.
- **A small S3 bucket** for the Lambda function's code (11 MB), which I create with your approval. The AWS CLI can then deploy the function, so the SAM CLI is not needed after all.
- **A region.** I assume Mumbai (`ap-south-1`), which Amplify supports. Tell me if your users are elsewhere.

## Cost

- **Basic, $0:** 200 hours a month with the database awake at its smallest size, shared by preview and production. Backups cannot be restored. The app pauses after 7 days without use and must be resumed by hand. Amplify itself cannot charge you more on this plan.
- **Pro, $20 a month:** 600 such hours, and restore to any point in the last 7 days.
- **Alarms and Lambda** are billed separately. Cadence should stay far inside their free monthly amounts (14 million alarms, 1 million function calls). Logs are free up to 5 GB a month.

I suggest Basic for the trial and preview, and Pro when other people start to rely on Cadence.

Builds on Amplify use the same 5 hours of monthly computing time as page views on Basic, so I would build on this computer or in GitHub Actions and upload the result.

## Risks

- **Bugs in Amplify's Next.js support.** The trial comes first, and the version of the build adapter is pinned. Deploying with the newest one, 1.1.1, fails for some apps ([issue 229](https://github.com/aws-amplifygen3/amplifygen3/issues/229)); 1.1.0 works for them.
- **Slow first page.** After 5 quiet minutes the database sleeps and takes some seconds to wake. The trial measures it.
- **A readable session cookie.** Scripts on our own pages can read the session, and Amplify offers no way to prevent that for a deployed app. Supabase's cookies work the same way today, so it is no step back, but the security headers remain important.
- **Local and deployed sign-in differ by default.** I would switch the local one to the deployed behaviour, so problems show up early.

## Not included

- Moving data, as there is none
- The checks you left out of phase 7: a million sample logs, browser test flows, Lighthouse and accessibility
- A custom domain

## Sources

- [Backend overview](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-backend.html), [access rules](https://docs.aws.amazon.com/amplify/latest/userguide/backend-rls.html), [users](https://docs.aws.amazon.com/amplify/latest/userguide/backend-users.html), [extensions](https://docs.aws.amazon.com/amplify/latest/userguide/backend-extensions.html)
- [Sessions](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-sessions.html), [server-side sign-in](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-server-side.html), [Google sign-in](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-social.html), [auth SDK readme](https://github.com/aws-amplifygen3/amplifygen3/blob/main/packages/client-sdk/js/packages/core/auth-js/README.md)
- [Lambda](https://docs.aws.amazon.com/amplify/latest/userguide/backend-lambda.html), [schedules](https://docs.aws.amazon.com/scheduler/latest/UserGuide/schedule-types.html)
- [Plans and limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html), [prices](https://aws.amazon.com/amplify/pricing/)
