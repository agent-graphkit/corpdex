// A content update in the Review queue (FEAT-096): the old and the new text, and what accept does.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFlowGlobals } from "../../graph/change/test-env.ts";
import { type ContentView, FIXTURE_ITEMS, type ReviewItem } from "./fixture.ts";
import { View, type ReviewCaller } from "./View.tsx";
import { compareWords, type Span } from "./words.ts";

useFlowGlobals();
afterEach(cleanup);

const sample = FIXTURE_ITEMS.find((i) => i.kind === "content")!;
const update = (content: Partial<ContentView> = {}, proposal: Record<string, unknown> = {}): ReviewItem => ({ ...sample, proposal: { ...sample.proposal, ...proposal }, content: { ...sample.content!, ...content } });
const show = (item: ReviewItem, decide: ReviewCaller["decide"] = async () => ({ applied: true })) =>
  render(<View caller={{ list: async () => [item], decide, domains: async () => ["systems"] }} />);
const page = { home: { id: "SRC-1", kind: "source" as const, title: "Gateway page", where: "https://example.com/gateway", app: "google-drive" }, on_accept: "agent_writes" as const };
const accept = () => screen.queryByRole("button", { name: "Accept text" });

describe("the words that differ", () => {
  const marked = (spans: Span[]) => spans.map((s) => (s.changed ? `[${s.text}]` : s.text)).join("");
  const compare = (a: string, b: string) => {
    const { before, after } = compareWords(a, b);
    return [marked(before), marked(after)];
  };

  it("marks a changed phrase as one, and nothing else", () => {
    expect(compare("It tries three times.", "It tries five times and warns the team.")).toEqual(["It tries [three] times.", "It tries [five] times[ and warns the team]."]);
    expect(compare("Same.", "Same.")).toEqual(["Same.", "Same."]);
    expect(compare("", "New text")).toEqual(["", "[New text]"]);
  });

  it("keeps both texts whole, also when they are too long to compare word by word", () => {
    const a = Array.from({ length: 3000 }, (_, i) => `a${i}`).join(" ");
    const b = Array.from({ length: 3000 }, (_, i) => `b${i}`).join(" ");
    const { before, after } = compareWords(`Start ${a} end`, `Start ${b} end`);
    expect([before, after].map((s) => s.map((x) => x.text).join(""))).toEqual([`Start ${a} end`, `Start ${b} end`]);
  });
});

describe("a content update in the Review queue (FEAT-096)", () => {
  it("shows the thing, where its text lives, both passages with the changed words marked and the dated statements", async () => {
    show(update());
    expect(await screen.findByRole("heading", { name: "Change the text of Payments Gateway" })).toBeTruthy();
    expect(screen.getByText("systems/payments-gateway.md")).toBeTruthy();
    expect(within(screen.getByRole("group", { name: "Text now" })).getByText("three").tagName).toBe("DEL");
    expect(within(screen.getByRole("group", { name: "Proposed text" })).getByText("five").tagName).toBe("INS");
    const behind = screen.getByRole("group", { name: "Statements behind it" });
    expect(behind.textContent).toContain("The gateway retries five times");
    expect(behind.textContent).toContain("2026-12-13");
    expect(screen.getByText("Writes this to the note")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Open the note" })).toBeTruthy();
  });

  it("accepts it on its own and says what happened", async () => {
    const decide = vi.fn<ReviewCaller["decide"]>(async () => ({ applied: false, content: { status: "rework", where: null, reason: "The note changed." } }));
    show(update(), decide);
    await screen.findByRole("heading", { name: /Change the text/ });
    fireEvent.click(accept()!);
    await waitFor(() => expect(screen.getByText("Nothing was written. The note changed.")).toBeTruthy());
    expect(decide).toHaveBeenCalledWith(sample.id, { decision: "confirm" });
  });

  it("AC-096.8 says that an agent changes a page in another app, and then shows it as not yet written", async () => {
    show(update(page));
    expect(await screen.findByText("An agent changes the page in Google Drive")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Gateway page" }).getAttribute("href")).toBe(page.home.where);
    cleanup();
    show(update({ ...page, can_accept: false }, { status: "accepted" }));
    expect(await screen.findByText("Accepted, not yet written")).toBeTruthy();
    expect(accept()).toBeNull();
    expect(screen.getByRole("button", { name: "Reject" })).toBeTruthy();
  });

  it("AC-096.13 does not offer to accept a text that cannot be read, and shows the rest", async () => {
    show(update({ current: null, can_accept: false, reason: "The note cannot be read." }));
    expect(await screen.findByText("The note cannot be read.")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Text now" })).toBeNull();
    expect(screen.getByRole("group", { name: "Proposed text" }).textContent).toContain("five times");
    expect(screen.getByRole("group", { name: "Statements behind it" })).toBeTruthy();
    expect(accept()).toBeNull();
  });
});
