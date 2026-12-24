// Where CAI's own files are in a checkout: the program that starts caid, and the domain methods. The npm
// package and the Studio ship them under one root instead (packages/core/assets.ts).
import { addEngineAssets } from "@graphkit/core/assets";

addEngineAssets("cli/main.ts", "apps/cai/program/cli.ts");
addEngineAssets("methods/domains", "apps/cai/methods/domains");
