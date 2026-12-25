import { describe, expect, it } from "vitest";

import { type DueHabit, reminderMessage } from "./message.ts";

const read: DueHabit = {
  id: "read",
  name: "Read",
  target: "15 pages",
  easier: "2 pages",
};
const stretch: DueHabit = {
  id: "stretch",
  name: "Stretch",
  target: "10 min",
  easier: null,
};

describe("reminderMessage", () => {
  it("names one habit with its target and Easier version", () => {
    expect(reminderMessage([read], false)).toEqual({
      title: "Read",
      body: "15 pages. Busy day? 2 pages counts too.",
      tag: "reminder-read",
      url: "/today",
    });
    expect(reminderMessage([stretch], false).body).toBe("10 min");
  });

  it("asks for the Easier version on an Easier Day", () => {
    expect(reminderMessage([read], true).body).toBe(
      "Easier Day: 2 pages is enough.",
    );
    expect(reminderMessage([stretch], true).body).toBe("10 min");
  });

  it("puts habits that are due together in one notification", () => {
    expect(reminderMessage([read, stretch], false)).toMatchObject({
      title: "Read and 1 more",
      body: "Read: 15 pages\nStretch: 10 min",
    });
    expect(reminderMessage([read, stretch], true).body).toBe(
      "Read: 2 pages\nStretch: 10 min",
    );
  });

  it("stays short when many are due", () => {
    const { title, body } = reminderMessage(Array(9).fill(read), false);
    expect(title).toBe("Read and 8 more");
    expect(body.split("\n")).toHaveLength(4);
  });
});
