// The npm package bundles Corpdex's own code and keeps the platform, agent-graphkit, as a dependency, so a
// release installs the platform version that the tests ran with.
import { readFileSync } from "node:fs";
import { rolldown } from "rolldown";
import { describe, expect, it } from "vitest";
import { bundleOptions } from "./bundle.ts";

const root = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies?: Record<string, string> };

// covers: AC-082.2
describe("Corpdex's npm package", () => {
  it("depends on one exact platform version", () => {
    expect(Object.keys(root.dependencies ?? {})).toEqual(["agent-graphkit"]);
    expect(root.dependencies?.["agent-graphkit"]).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("AC-082.2 bundles Corpdex's program and imports the platform from its package", async () => {
    const bundler = await rolldown(bundleOptions({ cli: "tools/package/cli.ts", mcp: "tools/package/mcp.ts" }, "dist", Object.keys(root.dependencies ?? {})));
    const files = (await bundler.generate({ format: "es" })).output.flatMap((o) => (o.type === "chunk" ? o.moduleIds : [])).map((file) => file.replaceAll("\\", "/"));
    await bundler.close();
    expect(files.some((file) => file.endsWith("/program/cli.ts"))).toBe(true);
    expect(files.filter((file) => file.includes("node_modules"))).toEqual([]);
  });
});
