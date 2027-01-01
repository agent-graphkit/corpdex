# Corpdex

**A second brain for a job that spans the company, shared by you and your AI agents.**

Corpdex keeps what you know, produce and touch at work in one local knowledge graph, mapped in your company's own terms. Your Markdown notes and the platforms where detail lives (wikis, ticketing tools, document stores) are linked into the graph, so there is one place to look instead of ten. You and any agent that speaks [MCP](https://modelcontextprotocol.io) read and write the same graph, and routine upkeep is automated.

Everything runs on your own machine. There are no accounts and no cloud service.

> **Status:** early and in active development. One person uses it daily. Expect breaking changes between `0.x` releases. Windows comes first; macOS and Linux work for development.

## What you can do with it

- **Ask grounded questions.** Agents answer from the graph and your notes and cite the node IDs they used.
- **Remember.** Agents and you record free-form knowledge as working memory, and promote it into the typed model once it proves itself.
- **Model your company.** Describe your own domains, types and relations. Agents propose changes; you approve them in a review queue.
- **Ingest the pile.** Unsorted notes are fitted into the model with assisted review, and nothing is silently dropped.
- **See quality.** Health checks show validity, completeness, orphans, staleness and the review backlog per domain.
- **Browse.** The Studio shows each domain as a dashboard, a 3D graph explorer and viewpoints you build for stakeholders.

## The parts

| Part | What it is | Get it |
| --- | --- | --- |
| **graphkitd** | The local engine and the only writer of the graph. HTTP on loopback with a per-session token | npm: [`@benvdbergh/corpdex`](https://www.npmjs.com/package/@benvdbergh/corpdex) |
| **corpdex** | The command line: start graphkitd, check the model, ingest, back up and restore | Same package |
| **corpdex-mcp** | MCP server over stdio for any agent. Starts graphkitd when it isn't running | Same package |
| **Corpdex Studio** | VS Code extension: dashboards, graph explorer, review queue, settings and service controls | The `.vsix` on each [GitHub release](https://github.com/agent-graphkit/corpdex/releases) |
| **Corpdex plugin** | Plugin for Claude Code, Grok Build (the former Cursor) and Hermes: your agent looks things up in Corpdex, and Corpdex learns from your conversations | This [repository](https://github.com/agent-graphkit/corpdex/tree/main/plugin) |

## Install

You need [Node.js](https://nodejs.org) 22.18 or later (26 LTS recommended) and Git.

```sh
npm install -g @benvdbergh/corpdex
corpdex help
```

Update to the latest release the same way: `npm install -g @benvdbergh/corpdex@latest`.

For the Studio, download `corpdex-studio-<version>.vsix` from the latest [release](https://github.com/agent-graphkit/corpdex/releases) and install it: `code --install-extension corpdex-studio-<version>.vsix`, or `cursor --install-extension …` in Cursor. To update, install the newer vsix the same way. The Studio uses the `corpdex` you installed with npm.

The database's vector and full-text extensions download from LadybugDB's server the first time a workspace opens. On a machine that blocks the download, set `GRAPHKIT_LBUG_EXTENSION_DIR` to a folder with local builds.

## Quick start

A workspace is one folder, usually its own Git repository, with a `workspace.yaml`, a `model/` and a vault of Markdown notes. [`example/`](https://github.com/agent-graphkit/corpdex/tree/main/example) is a complete fictional one you can copy:

```sh
git clone https://github.com/agent-graphkit/corpdex
mkdir -p ~/workspaces
cp -r corpdex/example ~/workspaces/demo
cd ~/workspaces/demo && git init && git add -A && git commit -m "Start"
corpdex check          # validate workspace.yaml and the model
corpdex serve          # start graphkitd; it ingests the vault on start
```

Connect an agent, for example Claude Code:

```sh
claude mcp add corpdex -- corpdex-mcp --workspace ~/workspaces/demo
```

For Claude Code, the Corpdex plugin is the easier path: it registers `corpdex-mcp`, looks things up before Claude answers, and keeps your messages for up to 7 days so that Corpdex can learn from them. Run these in Claude Code after the npm install:

```
/plugin marketplace add agent-graphkit/corpdex
/plugin install corpdex@agent-graphkit
```

Use the plugin or `claude mcp add`, not both. [The plugin's readme](https://github.com/agent-graphkit/corpdex/blob/main/plugin/README.md) covers Grok Build and Hermes, and its settings and updates.

Any other MCP client works the same way: run `corpdex-mcp --workspace <folder>` as a stdio server. In VS Code, the Studio registers the MCP server for the open workspace by itself.

`corpdex sync-agents` writes the Corpdex agent skill (`.corpdex/skills/corpdex/SKILL.md`) from the engine's agent guide and your model, for other agents that read skills. Next to it goes `context-rule.md`, a short text for an agent that reads a rules file instead.

## Questions and problems

[Open an issue](https://github.com/agent-graphkit/corpdex/issues).

## Develop

This repository is Corpdex's source: its program (`program/`), domain methods (`methods/`), the Studio (`studio/`), the agent plugin (`plugin/`) and the packaging (`tools/`). The engine, the store and the connectors are the GraphKit platform, which Corpdex installs from npm as [`agent-graphkit`](https://www.npmjs.com/package/agent-graphkit) at the version in `package.json`.

```sh
npm ci
npm run typecheck && npm test
npm run corpdex -- help          # the CLI from this checkout
npm ci --prefix studio && npm run studio:test && npm run studio:build
```

A tag `v<major>.<minor>.<patch>` releases the npm package, the Studio and the plugin at that version (`.github/workflows/release.yml`). `AGENTS.md` has the rules for changes.

## License

[MIT](https://github.com/agent-graphkit/corpdex/blob/main/LICENSE). The Studio bundles third-party libraries under their own licenses, which its extension lists in `THIRD-PARTY-NOTICES.md`.
