import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { readSession } from "./diagnostics.ts";

vi.mock("vscode", () => ({}));

describe("readSession", () => {
  it("does not take a session file with pid 0 for a running caid", () => {
    const dir = mkdtempSync(join(tmpdir(), "cai-session-"));
    mkdirSync(join(dir, ".state"));
    writeFileSync(join(dir, ".state", "caid.json"), JSON.stringify({ pid: 0, port: 4000, token: "t" }));
    expect(readSession(dir)).toBeUndefined();
    rmSync(dir, { recursive: true, force: true });
  });
});
