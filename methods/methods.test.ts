// FEAT-031: Corpdex's domain methods, the examples a workspace models its domains on.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const METHODS = import.meta.dirname;
const REFERENCE = [
  "strategy-and-governance",
  "customers-and-markets",
  "portfolio",
  "processes",
  "organization",
  "data-and-information",
  "systems-and-applications",
];

const markdown = (dir: string, base = ""): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? markdown(join(dir, e.name), `${base}${e.name}/`) : e.name.endsWith(".md") ? [`${base}${e.name}`] : [],
  );

describe("FEAT-031 Corpdex's domain methods", () => {
  it("AC-031.7: the domain examples and the template, which name no company", () => {
    // covers: AC-031.7
    expect(markdown(METHODS).sort()).toEqual(["README.md", ...[...REFERENCE, "template"].map((id) => `domains/${id}.md`)].sort());
    for (const id of REFERENCE) expect(readFileSync(join(METHODS, "domains", `${id}.md`), "utf8")).toMatch(/^Reference domain: /m);
    expect(readFileSync(join(METHODS, "domains", "template.md"), "utf8")).toContain("This method is the template for a domain the workspace invents.");
    for (const file of markdown(METHODS)) {
      const lower = readFileSync(join(METHODS, file), "utf8").toLowerCase();
      for (const word of ["kestrel", "marrowfield", "pellucid", "harborline"]) expect(lower, file).not.toContain(word);
    }
  });
});
