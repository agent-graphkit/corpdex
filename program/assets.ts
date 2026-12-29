// Where Corpdex's own files are: the program that starts graphkitd, and the domain methods. The paths are absolute,
// so they hold in this checkout and in the npm package, where this file is bundled into dist/, one folder down
// like program/.
import { fileURLToPath } from "node:url";
import { addEngineAssets } from "agent-graphkit/core/assets";

addEngineAssets("cli/main.ts", fileURLToPath(new URL("./cli.ts", import.meta.url)));
addEngineAssets("methods/domains", fileURLToPath(new URL("../methods/domains", import.meta.url)));
