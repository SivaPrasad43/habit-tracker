import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveReflection } from "@/features/logs/actions";
import { testEntry } from "@/test/fixtures";

import { ReflectionCard } from "./reflection-card";

vi.mock("@/features/logs/actions", () => ({ saveReflection: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const logged = testEntry({ status: "done", effort: 2, feeling: "Calm" });
const saveButton = () => screen.getByRole("button", { name: "Save Note" });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveReflection).mockResolvedValue({ ok: true });
});

describe("ReflectionCard", () => {
  it("asks for a log first", () => {
    render(<ReflectionCard entry={testEntry()} timezone="UTC" />);
    expect(screen.getByText(/Log this day/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("saves what changed and keeps the rest", async () => {
    render(<ReflectionCard entry={logged} timezone="UTC" />);
    expect(saveButton()).toBeDisabled();

    await userEvent.click(screen.getByRole("radio", { name: "4" }));
    await userEvent.type(screen.getByRole("textbox"), " Phone away. ");
    await userEvent.click(saveButton());

    expect(saveReflection).toHaveBeenCalledWith({
      habitId: "breathwork",
      day: "2026-12-23",
      effort: 4,
      feeling: "Calm",
      note: "Phone away.",
    });
    expect(saveButton()).toBeDisabled();
  });

  it("can take an answer back", async () => {
    render(<ReflectionCard entry={logged} timezone="UTC" />);
    await userEvent.click(
      screen.getByRole("button", { name: "Clear: How it felt" }),
    );
    await userEvent.click(saveButton());

    expect(saveReflection).toHaveBeenCalledWith(
      expect.objectContaining({ effort: 2, feeling: null }),
    );
  });

  it("keeps the text when saving fails", async () => {
    vi.mocked(saveReflection).mockResolvedValue({ ok: false, message: "No." });
    render(<ReflectionCard entry={logged} timezone="UTC" />);
    await userEvent.type(screen.getByRole("textbox"), "Slept well.");
    await userEvent.click(saveButton());

    expect(screen.getByRole("textbox")).toHaveValue("Slept well.");
    expect(saveButton()).toBeEnabled();
  });

  it("still offers a feeling that is not in the list", () => {
    render(
      <ReflectionCard
        entry={{ ...logged, feeling: "Focused" }}
        timezone="UTC"
      />,
    );
    expect(screen.getByRole("radio", { name: "Focused" })).toBeChecked();
  });
});
