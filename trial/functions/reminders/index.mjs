// The reminder function on AWS. Settings come from functions/template.yaml.
import { createClient } from "@aws-amplifygen3/backend-client-js";
import {
  ConflictException,
  CreateScheduleCommand,
  SchedulerClient,
} from "@aws-sdk/client-scheduler";
import { GetParameterCommand, SSMClient } from "@aws-sdk/client-ssm";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

import { createHandler } from "./handler.mjs";

const {
  AMPLIFY_BACKEND_URL,
  AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  ALARM_GROUP,
  ALARM_ROLE_ARN,
  VAPID_SUBJECT,
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY_NAME,
} = process.env;

const scheduler = new SchedulerClient();
const ssm = new SSMClient();
const service = createClient(AMPLIFY_BACKEND_URL, {
  awsCredentialsProvider: fromNodeProviderChain(),
});

/** Named after its minute, so everyone with the same time shares one. */
async function setAlarm(at, context) {
  const minute = at.toISOString().slice(0, 16);
  try {
    await scheduler.send(
      new CreateScheduleCommand({
        Name: `reminders-${minute.replaceAll(":", "-")}`,
        GroupName: ALARM_GROUP,
        ScheduleExpression: `at(${minute}:00)`,
        ScheduleExpressionTimezone: "UTC",
        FlexibleTimeWindow: { Mode: "OFF" },
        ActionAfterCompletion: "DELETE",
        Target: {
          Arn: context.invokedFunctionArn,
          RoleArn: ALARM_ROLE_ARN,
          Input: JSON.stringify({ kind: "alarm" }),
          RetryPolicy: {
            MaximumRetryAttempts: 5,
            MaximumEventAgeInSeconds: 15 * 60,
          },
        },
      }),
    );
  } catch (error) {
    if (!(error instanceof ConflictException)) throw error;
  }
}

let privateKey;
async function vapidDetails() {
  privateKey ??= (
    await ssm.send(
      new GetParameterCommand({
        Name: VAPID_PRIVATE_KEY_NAME,
        WithDecryption: true,
      }),
    )
  ).Parameter.Value;
  return { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC_KEY, privateKey };
}

export const handler = createHandler({
  asService: () => service,
  asPerson: (token) =>
    createClient(AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, {
      webTokenProvider: () => token,
    }),
  setAlarm,
  vapidDetails,
});
