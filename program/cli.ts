#!/usr/bin/env node
// corpdex entry point (FEAT-018). Usage: corpdex <command> [options]; `corpdex help` lists the commands.
// `corpdex serve` starts graphkitd with Corpdex's app definition.
import "./assets.ts";
import { run } from "@agent-graphkit/cli/commands";
import { CORPDEX } from "./app.ts";

process.exitCode = await run(process.argv.slice(2), { out: (l) => console.log(l), err: (l) => console.error(l) }, CORPDEX);
