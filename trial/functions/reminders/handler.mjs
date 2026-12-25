// What the reminder function does. index.mjs connects it to AWS, and
// local.mjs to the local backend.
import webPush from "web-push";

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
/** A device that stays offline for longer than this misses the reminder. */
const KEEP_FOR_SECONDS = 60 * 60;
const GIVE_UP_AFTER_MS = 10_000;

/**
 * @param {object} parts
 * @param {() => any} parts.asService client that may claim everybody's reminders
 * @param {(token: string) => any} parts.asPerson client that acts as the person with this token
 * @param {(at: Date, context: any) => Promise<void>} parts.setAlarm must allow the same minute twice
 * @param {() => Promise<object>} parts.vapidDetails
 */
export function createHandler({ asService, asPerson, setAlarm, vapidDetails }) {
  const alarmFor = (time, context) => {
    // An alarm in the past would never ring.
    const soonest = Math.ceil((Date.now() + 5000) / MINUTE_MS) * MINUTE_MS;
    return setAlarm(new Date(Math.max(Date.parse(time), soonest)), context);
  };

  /** Somebody changed their reminder. Sees only what that person may see. */
  async function planForPerson(event, context) {
    const header = event.headers?.authorization ?? "";
    if (!header.startsWith("Bearer ")) return { statusCode: 401 };

    const { data, error } = await asPerson(header.slice("Bearer ".length))
      .from("reminders")
      .select("next_run_at");
    if (error?.code === "invalid_credential") return { statusCode: 401 };
    if (error) throw new Error(`${error.code}: ${error.message}`);

    await Promise.all(data.map((row) => alarmFor(row.next_run_at, context)));
    return { statusCode: 204 };
  }

  /** An alarm rang. */
  async function sendDue(context) {
    const { data, error } = await asService().rpc("claim_due_reminders");
    if (error) throw new Error(`${error.code}: ${error.message}`);

    // First, so a failure while sending cannot stop tomorrow's reminders.
    await Promise.all(data.next.map((time) => alarmFor(time, context)));

    const details = data.people.length > 0 ? await vapidDetails() : null;
    const outcomes = await Promise.all(
      data.people.flatMap(({ name, devices }) => {
        const payload = JSON.stringify({
          title: "Trial reminder",
          body: `${name}, this came from Amplify.`,
          tag: "trial",
          url: "/today",
        });
        return devices.map((device) => deliver(device, payload, details));
      }),
    );
    return report({
      sent: count(outcomes, "sent"),
      gone: count(outcomes, "gone"),
      failed: count(outcomes, "failed"),
      alarms: data.next.length,
    });
  }

  /** Once a day: sets the alarms again, in case one went missing. */
  async function recreateAlarms(context) {
    const before = new Date(Date.now() + DAY_MS + 60 * MINUTE_MS);
    const { data, error } = await asService().rpc("upcoming_reminders", {
      p_before: before.toISOString(),
    });
    if (error) throw new Error(`${error.code}: ${error.message}`);
    await Promise.all(data.map((row) => alarmFor(row.next_run_at, context)));
    return report({ alarms: data.length });
  }

  /** Never throws, so one device cannot stop the others. */
  async function deliver(device, payload, details) {
    // The rest of the address is private to the device and stays out of the logs.
    const { host } = new URL(device.endpoint);
    try {
      const { method, headers, body } = webPush.generateRequestDetails(
        device,
        payload,
        {
          vapidDetails: details,
          TTL: KEEP_FOR_SECONDS,
          urgency: "high",
        },
      );
      const response = await fetch(device.endpoint, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(GIVE_UP_AFTER_MS),
      });
      if (response.ok) return "sent";
      if (response.status === 404 || response.status === 410) {
        const { error } = await asService()
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", device.endpoint);
        if (error) console.error("Could not remove a device", error);
        return "gone";
      }
      console.error(
        `${host} answered ${response.status}`,
        await response.text(),
      );
    } catch (error) {
      console.error(`Could not reach ${host}`, error);
    }
    return "failed";
  }

  return async (event, context) => {
    if (event.requestContext?.http) return planForPerson(event, context);
    if (event.kind === "daily") return recreateAlarms(context);
    if (event.kind === "alarm") return sendDue(context);
    throw new Error("Unknown event");
  };
}

const count = (outcomes, wanted) =>
  outcomes.filter((outcome) => outcome === wanted).length;

function report(result) {
  console.log(JSON.stringify(result));
  return result;
}
