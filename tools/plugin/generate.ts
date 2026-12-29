// Writes the Claude Code plugin's skill from the agent guide (FEAT-076). Run `npm run gen:plugin`
// after changing packages/agent-kit/methods/agent-guide.md; a test fails while apps/corpdex/plugin/skills/corpdex/SKILL.md is stale.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE_FILE, renderSkill } from "@agent-graphkit/agent-kit";
import { CORPDEX } from "../../apps/corpdex/program/app.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const GUIDE = join(ROOT, "packages", "agent-kit", "methods", GUIDE_FILE);
export const OUTPUT = join(ROOT, "apps", "corpdex", "plugin", "skills", "corpdex", "SKILL.md");

/** The plugin skill: the guide with no workspace header, so the agent reads the model through get_model. */
export function generate(): string {
  return renderSkill(CORPDEX.app, readFileSync(GUIDE, "utf8"));
}

const entry = process.argv[1];
if (entry && fileURLToPath(import.meta.url).toLowerCase() === resolve(entry).toLowerCase()) {
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, generate(), "utf8");
  console.log(OUTPUT);
}
