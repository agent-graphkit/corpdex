import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const commands = vi.hoisted(() => ({
  list: vi.fn(async (): Promise<readonly string[]> => []),
}));

vi.mock("./process-commands.ts", async () => {
  const actual = await vi.importActual<typeof import("./process-commands.ts")>("./process-commands.ts");
  return { ...actual, listProcessCommands: commands.list };
});

import { installGraphkitdBridge, resetGraphkitdBridge } from "../graphkitd/browser.ts";
import type { GraphkitdMethod } from "../graphkitd/protocol.ts";
import { FIXTURE_BANNER, View } from "../views/domains/View.tsx";
import { forwardGraphkitdCall } from "./graphkitd-call.ts";
import { connectedGraphkitd } from "./live-workspace.ts";

const temps: string[] = [];

const LIVE_MODEL = {
  domains: [
    {
      id: "organization",
      title: "Organization",
      root: "vault/organization",
      hierarchy_relation: "REPORTS_INTO",
      description: "Departments, teams, and roles.",
    },
  ],
  types: [{ name: "OrgUnit", prefix: "OU", domain: "organization", label: "Organizational unit" }],
  relations: [],
  unmapped: [],
  vocabulary: [],
};

afterEach(() => {
  cleanup();
  resetGraphkitdBridge();
  vi.unstubAllGlobals();
  commands.list.mockReset();
  commands.list.mockImplementation(async () => []);
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function folder(withWorkspace: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), "corpdex-live-"));
  temps.push(dir);
  if (withWorkspace) writeFileSync(join(dir, "workspace.yaml"), "name: Example\n");
  return dir;
}

function session(dir: string, port: number): void {
  mkdirSync(join(dir, ".state"), { recursive: true });
  writeFileSync(
    join(dir, ".state", "graphkitd.json"),
    JSON.stringify({ pid: process.pid, port, token: "abc123token", started_at: "2026-11-25T00:00:00.000Z" }),
  );
}

describe("domains live session", () => {
  it("shows live rows when the open folder is not the served vault", async () => {
    const open = folder(true);
    const served = folder(true);
    session(served, 7422);
    commands.list.mockResolvedValue([`node cli/main.ts serve ${served}`]);
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      const target = String(url);
      urls.push(target);
      if (target.endsWith("/workspace")) return { status: 200, body: { cancel: async () => undefined } };
      const body = target.endsWith("/model")
        ? LIVE_MODEL
        : target.endsWith("/graph/query")
          ? { rows: [{ id: "OU-11111111-2222", title: "Treasury", type: "OrgUnit", parent_id: null }] }
          : { node: { id: "OU-11111111-2222", state: "baseline" }, notes: [], edges: [] };
      return { status: 200, text: async () => JSON.stringify(body) };
    });
    installGraphkitdBridge({
      postMessage(message) {
        const call = message as { id: number; method: GraphkitdMethod; path: string; body?: unknown };
        void connectedGraphkitd([open]).then(async (live) => {
          const result = await forwardGraphkitdCall(live, call.method, call.path, call.body);
          window.dispatchEvent(
            new MessageEvent("message", {
              data: { type: "corpdex-result", id: call.id, down: result.down, status: result.status, body: result.body },
            }),
          );
        });
      },
    });
    render(<View />);
    expect(await screen.findByRole("button", { name: /Treasury/ })).toBeTruthy();
    expect(screen.queryByText(FIXTURE_BANNER)).toBeNull();
    expect(screen.queryByText("Order to cash")).toBeNull();
    expect(urls).toContain("http://127.0.0.1:7422/model");
  });
});
