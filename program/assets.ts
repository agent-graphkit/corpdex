// Where Corpdex's own files are in a checkout: the program that starts graphkitd, and the domain methods. The npm
// package and the Studio ship them under one root instead (packages/core/assets.ts).
import { addEngineAssets } from "@agent-graphkit/core/assets";

addEngineAssets("cli/main.ts", "apps/corpdex/program/cli.ts");
addEngineAssets("methods/domains", "apps/corpdex/methods/domains");
