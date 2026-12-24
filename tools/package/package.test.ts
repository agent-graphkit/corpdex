// The npm package ships the engine bundled and lists its runtime dependencies in the root
// package.json, while each workspace package lists the ones it imports. They must agree, or a
// release would install other versions than the tests ran with.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

interface Manifest {
  name: string;
  private?: boolean;
  dependencies?: Record<string, string>;
}

const read = (file: string): Manifest => JSON.parse(readFileSync(file, "utf8")) as Manifest;
const root = read("package.json");
const members = readdirSync("packages", { recursive: true, encoding: "utf8" })
  .filter((file) => /(^|[\\/])package\.json$/.test(file) && !file.includes("node_modules"))
  .map((file) => read(join("packages", file)));

describe("the npm package and the workspace packages", () => {
  it("lists every runtime dependency of the workspace packages at the same version, and no other", () => {
    const used: Record<string, string> = {};
    for (const member of members) {
      for (const [name, range] of Object.entries(member.dependencies ?? {})) {
        if (name.startsWith("@graphkit/")) continue;
        expect(range, `${name} in ${member.name}`).toBe(root.dependencies?.[name]);
        used[name] = range;
      }
    }
    expect(used).toEqual(root.dependencies);
  });

  it("keeps the workspace packages private until their names are decided", () => {
    expect(members.length).toBeGreaterThan(0);
    expect(members.filter((member) => member.private !== true)).toEqual([]);
  });
});
