# AGENTS.md

Shared instructions for everyone who works in this repository: Claude Code, Cursor, Copilot, other agents, and people. Tool-specific files (`CLAUDE.md`) point here.

## How this repository works

This is Corpdex, an app built on the GraphKit platform. The platform (engine graphkitd, store, connectors, MCP server, CLI framework, agent kit) is the npm package `agent-graphkit`, built from [`agent-graphkit/graphkit`](https://github.com/agent-graphkit/graphkit). Corpdex uses only its entry points (`agent-graphkit/core/api` and so on), at the one version in `package.json`.

The product knowledge base, the blueprint, lives in `agent-graphkit/graphkit` under `blueprint/`: read `00-product-core.md` and `apps/corpdex.md` before a task, then the documents that relate to it. Feature specs (`FEAT-nnn`, `AC-nnn.n`) are there too.

| Folder | What it is |
|---|---|
| `program/` | The app definition and the `corpdex` and `corpdex-mcp` entry points |
| `methods/domains/` | Corpdex's domain methods, shipped in the npm package |
| `studio/` | Corpdex Studio, the VS Code extension, with its own `package.json` |
| `plugin/`, `.claude-plugin/` | The plugin for Claude Code, Grok Build and Hermes and the marketplace that lists it |
| `tools/` | The npm package build, the plugin generator, the Studio's typed client generator |
| `example/` | A fictional workspace, for the quick start and the smoke tests |

## Rules

1. **The platform comes first.** A change Corpdex needs from the platform is made and released in `agent-graphkit/graphkit`, then Corpdex moves to that version. Don't copy platform code here, and don't import its files by path.
2. **Keep the blueprint true.** When a change here makes a blueprint statement wrong, open the matching change in `agent-graphkit/graphkit`, and link it from the PR.
3. **New behaviour starts with a spec** in the blueprint's `features/`. Small fixes and refactors don't.
4. **Use the domain's words** from the blueprint's `03-domain-data.md`.
5. **Link acceptance criteria to tests.** When a test covers `AC-nnn.n`, put the ID in the test name or a `// covers: AC-nnn.n` comment.
6. **Report drift you didn't cause** in your PR. Don't fix it in passing.

## Checks

Node.js 26 LTS (minimum 22.18). `npm ci`, then `npm run typecheck` and `npm test`. For the Studio: `npm ci --prefix studio`, then `npm run studio:typecheck`, `npm run studio:test` and `npm run studio:build`. After updating `agent-graphkit`, run `npm run gen:plugin` and `npm run gen:studio-client`; the tests fail while either is stale.
