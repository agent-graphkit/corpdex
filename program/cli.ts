#!/usr/bin/env node
// cai entry point (FEAT-018). Usage: cai <command> [options]; `cai help` lists the commands.
// `cai serve` starts caid with CAI's app definition.
import "./assets.ts";
import { run } from "@graphkit/cli/commands";
import { CAI } from "./app.ts";

process.exitCode = await run(process.argv.slice(2), { out: (l) => console.log(l), err: (l) => console.error(l) }, CAI);
