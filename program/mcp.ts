#!/usr/bin/env node
// cai-mcp entry point (FEAT-017). When it starts caid on demand, it runs CAI's program.
import "./assets.ts";

await import("@graphkit/mcp/main");
