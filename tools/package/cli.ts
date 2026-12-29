// Entry of the published `corpdex` command. Points the engine at the bundled CLI that `corpdex serve` runs, then
// runs the CLI. The program names the domain methods itself (program/assets.ts).
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setEngineCliEntry } from "agent-graphkit/core/assets";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
setEngineCliEntry(join(packageRoot, "dist", "cli.js"));
await import("../../program/cli.ts");
