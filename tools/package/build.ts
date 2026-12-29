// Builds the npm package's `dist/` (D52): `corpdex` and `corpdex-mcp` bundled as ES modules, with the
// package's dependencies (LadybugDB's native module among them) and Node's built-ins kept external.
// It also assembles the package's `methods/` from the agent kit and the Corpdex app, so the published
// files keep their paths. Run with `npm run build:package`; `npm pack` and the release workflow run it through `prepack`.
import { cpSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "./bundle.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
const deps = Object.keys(pkg.dependencies ?? {});

const outDir = join(root, "dist");
rmSync(outDir, { recursive: true, force: true });

await bundle({ cli: join(root, "tools/package/cli.ts"), mcp: join(root, "tools/package/mcp.ts") }, outDir, deps);

const methodsDir = join(root, "methods");
rmSync(methodsDir, { recursive: true, force: true });
cpSync(join(root, "apps/corpdex/methods"), methodsDir, { recursive: true });
cpSync(join(root, "packages/agent-kit/methods"), methodsDir, { recursive: true });
console.log(`Built ${outDir} and ${methodsDir}`);
