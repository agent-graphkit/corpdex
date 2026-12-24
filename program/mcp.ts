#!/usr/bin/env node
// cai-mcp entry point (FEAT-017). When it starts caid on demand, it runs CAI's program.
import "./assets.ts";
import { readFileSync } from "node:fs";
import { agentInstructions, GUIDE_FILE } from "@graphkit/agent-kit";
import { engineAsset } from "@graphkit/core/assets";
import { runMcp } from "@graphkit/mcp/main";
import { CAI } from "./app.ts";

process.exitCode = await runMcp(process.argv.slice(2), agentInstructions(CAI.app, readFileSync(engineAsset(`methods/${GUIDE_FILE}`), "utf8")));
