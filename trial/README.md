# Amplify trial

A throwaway app that tries out the parts of Cadence most likely to behave differently on AWS Amplify: Google sign-in, access rules and reminders. The results are in [the plan](../docs/amplify-plan.md). This branch is not meant to be merged.

Needs Docker and the AWS CLI, but no AWS account:

```bash
pnpm install && pnpm --dir functions/reminders install
aws amplifygen3 local run --port 58331 --db-port 58332 --gui-port 58333 --mail-port 58334
node --env-file=.env.reminders functions/reminders/local.mjs
```

The app is at <http://localhost:3110>. The last command plays the part of AWS and rings the alarms.

With the backend running, the checks are:

```bash
node --test check-access.mjs
node --env-file=.env.reminders --test check-reminders.mjs
```

They need two local users, `test-a@example.com` and `test-b@example.com`, with the password in `.secrets/test_password`. `.env.reminders` holds the VAPID keys. Both files stay on the computer they were made on.
