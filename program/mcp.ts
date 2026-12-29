#!/usr/bin/env node
// corpdex-mcp entry point (FEAT-017). When it starts graphkitd on demand, it runs Corpdex's program.
import "./assets.ts";
import { readFileSync } from "node:fs";
import { agentInstructions, GUIDE_FILE } from "@graphkit/agent-kit";
import { engineAsset } from "@graphkit/core/assets";
import { startMcp } from "@graphkit/mcp/start";
import { Corpdex } from "./app.ts";

await startMcp(process.argv.slice(2), Corpdex.app, agentInstructions(Corpdex.app, readFileSync(engineAsset(`methods/${GUIDE_FILE}`), "utf8")));
