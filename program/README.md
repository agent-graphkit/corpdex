# program/

Corpdex's program: the `corpdex` and `corpdex-mcp` commands, and what Corpdex chooses about the platform (FEAT-079, → blueprint/04-architecture.md § Core, ingestion and connectors).

- `app.ts`: the app definition and the connectors that Corpdex ships besides the vault. A new connector is added here.
- `cli.ts`: the `corpdex` entry point; `npm run corpdex -- <command>` runs it from this checkout. `corpdex serve` starts graphkitd.
- `mcp.ts`: the `corpdex-mcp` entry point; `npm run corpdex-mcp -- …` runs it. It starts graphkitd on demand through `cli.ts`.
- `assets.ts`: where `cli.ts` and Corpdex's domain methods are, in this checkout and in the npm package.
