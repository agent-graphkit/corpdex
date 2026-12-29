// Sets the plugin manifest's version (FEAT-076, D65). tools/stores/fill.ts uses it with the release's version.
// `main` keeps no version, so a checkout of `main` follows its commits.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const MANIFEST = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "apps", "corpdex", "plugin", ".claude-plugin", "plugin.json");

/** The manifest text with `version` set after the name fields. Refuses anything but major.minor.patch. */
export function stampVersion(manifest: string, version: string): string {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`Version ${version} is not <major>.<minor>.<patch>.`);
  const data = JSON.parse(manifest) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "version") continue;
    out[key] = value;
    if (key === "displayName" || (key === "name" && !("displayName" in data))) out.version = version;
  }
  if (!("version" in out)) out.version = version;
  return `${JSON.stringify(out, null, 2)}\n`;
}
