// Entry of the published `cai-mcp` command. Same set-up as the `cai` entry, so a caid that
// cai-mcp starts on demand runs from this package.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setEngineAssetRoot, setEngineCliEntry } from "@graphkit/core/assets";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
setEngineAssetRoot(packageRoot);
setEngineCliEntry(join(packageRoot, "dist", "cli.js"));
await import("../../apps/cai/program/mcp.ts");
