# apps/cai/program/

CAI's program: the `cai` and `cai-mcp` commands, and what CAI chooses about the platform (FEAT-079, → blueprint/04-architecture.md § Core, ingestion and connectors).

- `app.ts`: the app definition and the connectors that CAI ships besides the vault. A new connector is added here.
- `cli.ts`: the `cai` entry point; `npm run cai -- <command>` runs it from this checkout. `cai serve` starts caid.
- `mcp.ts`: the `cai-mcp` entry point; `npm run cai-mcp -- …` runs it. It starts caid on demand through `cli.ts`.
- `assets.ts`: where these files and CAI's domain methods are in a checkout.
