// Entry of the published `corpdex-mcp` command. Same set-up as the `corpdex` entry, so a graphkitd that
// corpdex-mcp starts on demand runs from this package.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setEngineAssetRoot, setEngineCliEntry } from "@agent-graphkit/core/assets";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
setEngineAssetRoot(packageRoot);
setEngineCliEntry(join(packageRoot, "dist", "cli.js"));
await import("../../apps/corpdex/program/mcp.ts");
