import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateTimezone } from "../actions";
import { TimezoneDialog } from "./timezone-dialog";

vi.mock("../actions", () => ({ updateTimezone: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
const other = device === "Asia/Tokyo" ? "Europe/Lisbon" : "Asia/Tokyo";
const onOpenChange = vi.fn();

const picker = () => screen.getByLabelText("Where your days happen");
const saveButton = () => screen.getByRole("button", { name: "Save Timezone" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(updateTimezone).mockResolvedValue({ ok: true });
});

function renderDialog(timezone: string | null) {
  render(
    <TimezoneDialog timezone={timezone} open onOpenChange={onOpenChange} />,
  );
}

describe("TimezoneDialog", () => {
  it("saves another timezone and closes", async () => {
    renderDialog(device);
    expect(picker()).toHaveValue(device);
    expect(saveButton()).toBeDisabled();

    await userEvent.selectOptions(picker(), other);
    await userEvent.click(saveButton());

    expect(updateTimezone).toHaveBeenCalledWith(other);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("can go back to the timezone of the device", async () => {
    renderDialog(other);
    await userEvent.click(
      screen.getByRole("button", { name: /this device's timezone/ }),
    );
    expect(picker()).toHaveValue(device);
    expect(saveButton()).toBeEnabled();
  });

  it("stays open when saving fails", async () => {
    vi.mocked(updateTimezone).mockResolvedValue({ ok: false, message: "No." });
    renderDialog(other);
    await userEvent.selectOptions(picker(), device);
    await userEvent.click(saveButton());

    expect(toast.error).toHaveBeenCalledWith("No.");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(picker()).toHaveValue(device);
  });
});
