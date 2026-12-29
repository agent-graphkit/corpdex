import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installGraphkitdBridge, resetGraphkitdBridge } from "../../graphkitd/browser.ts";
import { SAMPLE_LABEL } from "../../ui/kit/index.tsx";
import { View } from "./View.tsx";
import { healthFixture } from "./fixture.ts";

afterEach(() => {
  cleanup();
  resetGraphkitdBridge();
});

const CHECKS = [
  "Note coverage",
  "Front matter validity",
  "Expectations",
  "Question readiness",
  "Viewpoint validity",
  "Domain placement",
  "Hierarchy drift",
  "Orphan nodes",
  "Dangling references",
  "Edges missing evidence",
  "Unmapped relations",
  "Low-confidence edges",
  "Cardinality conflicts",
  "Staleness",
  "Source freshness",
  "Source link integrity",
  "Duplicate detection",
  "Working duplicates",
  "Promotion backlog",
  "Inbox age",
  "Projection in sync",
];

describe("Health overview", () => {
  it("lists the 21 checks and omits Engine hygiene", () => {
    // covers: AC-042.1
    render(<View connection="offline" />);
    expect(CHECKS).toHaveLength(21);
    for (const title of CHECKS) {
      expect(screen.getByText(title)).toBeTruthy();
    }
    expect(screen.queryByText(/engine hygiene/i)).toBeNull();
    expect(document.querySelectorAll("[data-check]")).toHaveLength(21);
  });

  it("shows ok, warn, and fail with the band class", () => {
    // covers: AC-042.2
    render(<View connection="offline" />);
    const fail = document.querySelector('[data-check="edges-missing-evidence"]');
    const warn = document.querySelector('[data-check="note-coverage"]');
    const ok = document.querySelector('[data-check="orphan-nodes"]');
    expect(fail?.getAttribute("data-band")).toBe("fail");
    expect(fail?.classList.contains("corpdex-band-fail")).toBe(true);
    expect(warn?.classList.contains("corpdex-band-warn")).toBe(true);
    expect(ok?.classList.contains("corpdex-band-ok")).toBe(true);
    expect(screen.getAllByText("fail").length).toBeGreaterThan(0);
    expect(screen.getAllByText("warn").length).toBeGreaterThan(0);
    expect(screen.getAllByText("ok").length).toBeGreaterThan(0);
  });

  it("offers score by type and score by domain", () => {
    // covers: AC-042.3
    render(<View connection="offline" />);
    expect(screen.getByRole("button", { name: "By type" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "By domain" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "By folder" })).toBeNull();
    expect(screen.getByText("Organization")).toBeTruthy();
    expect(screen.queryByText("Organisation")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "By type" }));
    expect(screen.getByText("Goal")).toBeTruthy();
    expect(screen.queryByText("Organization")).toBeNull();
  });

  it("shows a 30-day trend and the change since the previous day", () => {
    // covers: AC-042.4
    render(<View connection="offline" />);
    expect(screen.getAllByTitle(/Day \d+: score \d+/)).toHaveLength(30);
    expect(screen.getByText("Up 3 since last run")).toBeTruthy();
    expect(healthFixture.trend).toHaveLength(30);
  });

  it("shows 10 top problems", () => {
    // covers: AC-042.5
    render(<View connection="offline" />);
    const list = screen.getByRole("list", { name: "Top problems" });
    expect(list.querySelectorAll("button")).toHaveLength(10);
    expect(list.textContent).toContain("AP-a1b2c3d4-e5f1 points at a missing entity.");
    expect(list.textContent).not.toContain("NOTE-d1e2f3a4-b5c1 fails Tier 1 validation.");
  });

  it("opens a node id or a viewpoint id", () => {
    // covers: AC-042.6
    const onOpen = vi.fn();
    render(<View connection="offline" onOpen={onOpen} />);
    fireEvent.click(screen.getByRole("button", { name: /AP-a1b2c3d4-e5f1 points at a missing entity/ }));
    expect(onOpen).toHaveBeenCalledWith({ kind: "node", id: "AP-a1b2c3d4-e5f1" });
    fireEvent.click(screen.getByRole("button", { name: "Show problems for Viewpoint validity" }));
    fireEvent.click(screen.getByRole("button", { name: "orphan-processes names a missing domain." }));
    expect(onOpen).toHaveBeenCalledWith({ kind: "viewpoint", id: "orphan-processes" });
  });

  it("asks the host to open a node note or the Viewpoints view when the mount passes no handler", () => {
    const postMessage = vi.fn();
    installGraphkitdBridge({ postMessage });
    render(<View connection="offline" />);
    fireEvent.click(screen.getByRole("button", { name: /AP-a1b2c3d4-e5f1 points at a missing entity/ }));
    fireEvent.click(screen.getByRole("button", { name: "Show problems for Viewpoint validity" }));
    fireEvent.click(screen.getByRole("button", { name: "orphan-processes names a missing domain." }));
    expect(postMessage.mock.calls.map(([message]) => message)).toEqual([
      { type: "corpdex-open-note", node: "AP-a1b2c3d4-e5f1" },
      { type: "corpdex-open-view", view: "viewpoints", filter: "orphan-processes" },
    ]);
  });

  it("asks the host to focus the Problems panel with the check id", () => {
    // covers: AC-042.7
    const postMessage = vi.fn();
    installGraphkitdBridge({ postMessage });
    render(<View connection="offline" />);
    fireEvent.click(screen.getByRole("button", { name: "Show Dangling references in Problems" }));
    expect(postMessage).toHaveBeenCalledWith({ type: "corpdex-show-problems", check: "dangling-references" });
  });

  it("does not open a Git view", () => {
    // covers: AC-042.7
    const onOpen = vi.fn();
    const onShowInProblems = vi.fn();
    render(<View connection="offline" onOpen={onOpen} onShowInProblems={onShowInProblems} />);
    fireEvent.click(screen.getByRole("button", { name: /AP-a1b2c3d4-e5f1 points at a missing entity/ }));
    fireEvent.click(screen.getByRole("button", { name: "Show Dangling references in Problems" }));
    const target = onOpen.mock.calls[0]?.[0] as { kind: string; id: string };
    expect(["node", "viewpoint"]).toContain(target.kind);
    expect(Object.keys(target).sort()).toEqual(["id", "kind"]);
    expect(JSON.stringify(onOpen.mock.calls)).not.toMatch(/git|vault\/|\.md/i);
    expect(onShowInProblems).toHaveBeenCalledWith("dangling-references");
    expect(document.querySelector("a")).toBeNull();
  });

  it("labels Staleness as not modified", () => {
    // covers: AC-042.8
    render(<View connection="offline" />);
    const row = document.querySelector('[data-check="staleness"]');
    expect(row?.textContent).toContain("Staleness");
    expect(row?.textContent).toContain("not modified");
    expect(row?.textContent).not.toMatch(/\bstale\b/i);
    expect(document.body.textContent).not.toMatch(/\bstale\b/i);
  });

  it("shows the loading state", () => {
    // covers: AC-042.9
    render(<View status="loading" />);
    expect(screen.getByText("Loading health overview")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Health overview" })).toBeNull();
  });

  it("shows the error state", () => {
    // covers: AC-042.9
    render(<View status="error" errorDetail="The health snapshot did not load." />);
    expect(screen.getByText("Health overview unavailable")).toBeTruthy();
    expect(screen.getByText("The health snapshot did not load.")).toBeTruthy();
  });

  it("shows the empty state", () => {
    // covers: AC-042.9
    const { unmount } = render(<View snapshot={null} />);
    expect(screen.getByText("No health snapshot")).toBeTruthy();
    unmount();
    render(<View snapshot={{ ...healthFixture, checks: [] }} />);
    expect(screen.getByText("No health snapshot")).toBeTruthy();
  });

  it("shows the workspace score and the three counts", () => {
    // covers: AC-042.10
    render(<View connection="offline" />);
    expect(screen.getByLabelText("Workspace score").textContent).toContain("85");
    expect(screen.getByLabelText("Workspace score").textContent).toContain("/100");
    expect(screen.getByLabelText("Core nodes").textContent).toBe("576");
    expect(screen.getByLabelText("Confirmed edges").textContent).toBe("1,204");
    expect(screen.getByLabelText("Working items").textContent).toBe("41");
  });

  it("labels the fixture as a sample and shows no live time", () => {
    // covers: AC-042.10
    render(<View connection="offline" />);
    expect(screen.getByText(new RegExp(SAMPLE_LABEL))).toBeTruthy();
    expect(screen.queryByText(/4 minutes ago/)).toBeNull();
  });

  it("does not label a given snapshot as a sample", () => {
    render(<View snapshot={healthFixture} />);
    expect(screen.queryByText(new RegExp(SAMPLE_LABEL))).toBeNull();
    expect(screen.getByText(/4 minutes ago/)).toBeTruthy();
  });

  it("lists the problems for one check", () => {
    // covers: AC-042.11
    render(<View connection="offline" />);
    fireEvent.click(screen.getByRole("button", { name: "Show problems for Edges missing evidence" }));
    const list = screen.getByRole("list", { name: "Problems for Edges missing evidence" });
    expect(list.querySelectorAll("button")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Hide problems for Edges missing evidence" })).toBeTruthy();
  });

  it("reads GET /health when graphkitd answers and shows its checks, counts and score", async () => {
    // covers: AC-042.1, AC-042.10
    const call = vi.fn(async () => ({
      checked_at: "2026-12-10T07:00:00Z",
      domain: null,
      score: 73,
      band: "warn",
      counts: { core_nodes: 12, confirmed_edges: 30, working_items: 4 },
      checks: [
        {
          id: "orphan-nodes",
          title: "Orphan nodes",
          detail: "Core nodes with no edge.",
          label: null,
          score: 50,
          band: "fail",
          weight: 1,
          count: 2,
          total: 4,
          problems: [
            { text: "APP-00000001-0001 has no edge", target: { kind: "node", id: "APP-00000001-0001" }, domain: "systems", type: "App" },
            { text: "A problem with no node", target: null, domain: null, type: null },
          ],
        },
      ],
      by_domain: [{ id: "systems", label: "Systems", score: 50, band: "fail" }],
      by_type: [{ id: "App", label: "Application", score: 50, band: "fail" }],
      trend: [{ date: "2026-12-09", score: 70 }, { date: "2026-12-10", score: 73 }],
    }));
    render(<View connection="live" call={call} />);
    expect(await screen.findByText("Orphan nodes")).toBeTruthy();
    expect(call.mock.calls[0]?.slice(0, 2)).toEqual(["GET", "/health"]);
    expect(screen.queryByText(new RegExp(SAMPLE_LABEL))).toBeNull();
    expect(document.body.textContent).toContain("73");
    expect(document.body.textContent).toContain("12");
  });

  const REPORT = {
    checked_at: "2026-12-10T07:00:00Z",
    score: 73,
    band: "warn",
    counts: { core_nodes: 12, confirmed_edges: 30, working_items: 4 },
    checks: [{ id: "orphan-nodes", title: "Orphan nodes", detail: "Core nodes with no edge.", score: 50, band: "fail", weight: 1, count: 0, total: 4, problems: [] }],
  };
  const USAGE = { gate: "warn", days: 7, requests: 12, writes: 9, misses: 3, by_tool: [{ tool: "remember", reason: "none", misses: 2 }, { tool: "set_edges", reason: "not-covered", misses: 1 }] };
  const answering = (usage: () => Promise<unknown>) => vi.fn((_method: string, path: string): Promise<unknown> => (path === "/health" ? Promise.resolve(REPORT) : usage()));

  it("shows how often agents wrote without a context, by tool and reason, and leaves the score as it is", async () => {
    // covers: AC-080.20
    render(<View connection="live" call={answering(async () => USAGE)} />);
    const row = await screen.findByRole("region", { name: "Agent writes without a context" });
    expect(screen.getByLabelText("Writes without a context").textContent).toBe("3");
    expect(row.textContent).toContain("of 9 agent writes in the last 7 days");
    expect(row.textContent).toContain("12 context requests");
    expect([...row.querySelectorAll(".health-check")].slice(1).map((r) => r.textContent)).toEqual(["rememberno context2", "set_edgescontext does not cover the item1"]);
    expect(screen.getByLabelText("Workspace score").textContent).toContain("73");
  });

  it("shows zero when no agent skipped the context", async () => {
    // covers: AC-080.20
    render(<View connection="live" call={answering(async () => ({ ...USAGE, writes: 0, misses: 0, requests: 0, by_tool: [] }))} />);
    expect((await screen.findByLabelText("Writes without a context")).textContent).toBe("0");
    expect(screen.getByLabelText("Workspace score").textContent).toContain("73");
  });

  it.each([
    ["does not know the operation", () => Promise.reject(new Error("not-found"))],
    ["answers something else", () => Promise.resolve(REPORT)],
  ])("leaves the row out when graphkitd %s", async (_name, usage) => {
    // covers: AC-080.20
    render(<View connection="live" call={answering(usage)} />);
    expect(await screen.findByText("Orphan nodes")).toBeTruthy();
    expect(screen.queryByText("Agent writes without a context")).toBeNull();
    expect(screen.getByLabelText("Workspace score").textContent).toContain("73");
  });

  it("shows the sample when graphkitd is down", async () => {
    const { GraphkitdUnreachableError } = await import("../../graphkitd/browser.ts");
    render(<View call={() => Promise.reject(new GraphkitdUnreachableError("down"))} />);
    expect(await screen.findByText(new RegExp(SAMPLE_LABEL))).toBeTruthy();
  });
});
