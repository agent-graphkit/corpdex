// Entry of the published `corpdex` command. Points the engine at the package's own files
// (methods/ and the bundled CLI that `corpdex serve` runs), then runs the CLI.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setEngineAssetRoot, setEngineCliEntry } from "@agent-graphkit/core/assets";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
setEngineAssetRoot(packageRoot);
setEngineCliEntry(join(packageRoot, "dist", "cli.js"));
await import("../../apps/corpdex/program/cli.ts");
