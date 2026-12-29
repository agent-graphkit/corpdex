# Corpdex plugin for Claude Code

This plugin connects Claude Code to your Corpdex knowledge graph (FEAT-076). It holds two parts:

- The `corpdex` skill: how an agent uses Corpdex. It is generated from [`packages/agent-kit/methods/agent-guide.md`](../../../packages/agent-kit/methods/agent-guide.md). Do not edit `skills/corpdex/SKILL.md`; run `npm run gen:plugin` instead.
- The `corpdex` MCP server: `scripts/corpdex-mcp.mjs` starts the `corpdex-mcp` that you installed with npm.

The plugin does not hold the engine. Install the engine first.

## Install

1. Install the engine (Node.js 22.18 or later):

   ```sh
   npm install -g @benvdbergh/corpdex
   ```

2. In Claude Code, add the marketplace and install the plugin:

   ```
   /plugin marketplace add agent-graphkit/graphkit#release
   /plugin install corpdex@agent-graphkit
   ```

   From a shell, use `claude plugin marketplace add agent-graphkit/graphkit#release`, then `claude plugin install corpdex@agent-graphkit`.

The `release` branch holds the latest release. It exists after the first release that includes the plugin. Until then, add `agent-graphkit/graphkit` (the default branch).

## Configure

The plugin has two settings. Claude Code shows them in `/config`, and `claude plugin configure corpdex@agent-graphkit` lists them.

| Setting | Use |
| --- | --- |
| `workspace` | The Corpdex workspace folder. Leave it empty to use `GRAPHKIT_WORKSPACE`, or the folder that Claude Code opens when it holds a `workspace.yaml`. |
| `profile` | An autonomy profile from `workspace.yaml`. Leave it empty for the general profile. |

To set a value when you install, add `--config workspace=<folder>` to `claude plugin install`.

The plugin registers the MCP server `corpdex`. If you also registered `corpdex-mcp` with `claude mcp add`, remove that registration (`claude mcp remove corpdex`). Otherwise Claude Code lists each tool two times.

## Update

Update the engine with `npm install -g @benvdbergh/corpdex@latest`. Update the plugin with `claude plugin update corpdex@agent-graphkit`, or turn on auto-update for the marketplace in `/plugin`. Each release changes the plugin version.

## Remove an earlier Corpdex skill

Two skills with the name `corpdex` both load. If you copied a Corpdex skill into `~/.claude/skills/corpdex/` by hand, delete that folder after you install the plugin.
