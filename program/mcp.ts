#!/usr/bin/env node
// corpdex-mcp entry point (FEAT-017). When it starts graphkitd on demand, it runs Corpdex's program.
import "./assets.ts";
import { readFileSync } from "node:fs";
import { agentInstructions, GUIDE_FILE } from "@agent-graphkit/agent-kit";
import { engineAsset } from "@agent-graphkit/core/assets";
import { startMcp } from "@agent-graphkit/mcp/start";
import { CORPDEX } from "./app.ts";

await startMcp(process.argv.slice(2), CORPDEX.app, agentInstructions(CORPDEX.app, readFileSync(engineAsset(`methods/${GUIDE_FILE}`), "utf8")));
