# Corpdex Studio

Browse and maintain your [Corpdex](https://github.com/agent-graphkit/corpdex) knowledge graph inside the editor: a dashboard per domain, a 3D graph explorer, the review queue for agent proposals, viewpoints for stakeholders, and every workspace setting as a native setting.

## Before you start

The Studio is a front end for **graphkitd**, the local Corpdex engine. Install the engine once with npm:

```sh
npm install -g @benvdbergh/corpdex
```

You also need [Node.js](https://nodejs.org) 22.18 or later on your PATH, and a Corpdex workspace: a folder with a `workspace.yaml`. The [project README](https://github.com/agent-graphkit/corpdex#quick-start) shows how to start one.

## What it does

- **Starts and stops graphkitd for you.** Open a trusted folder that holds a `workspace.yaml` and the Studio starts graphkitd (setting `corpdex.autoStart`). The status bar shows whether graphkitd is reachable; **Corpdex: Service actions** starts, stops or restarts it.
- **Registers the Corpdex MCP server** for the open workspace, so agents in the editor can use the graph.
- **Domains and views.** **Corpdex: Open domain** and **Corpdex: Open view** open dashboards, the graph explorer and viewpoints.
- **Health.** **Corpdex: Run check** opens the health view: validity, completeness, orphans, staleness and the review backlog per domain.
- **Settings.** **Corpdex: Open settings** shows the workspace's settings as `corpdex.*` settings. Each change is shown as a diff and written into `workspace.yaml` once you confirm.

Everything stays on your machine: the Studio talks only to graphkitd on `127.0.0.1`, with a per-session token.

## License

MIT. Bundled libraries and their licenses are listed in `THIRD-PARTY-NOTICES.md`, inside the extension.

## Developing the Studio

This folder holds the extension and a browser preview. From the root of this repository: `npm ci` and `npm ci --prefix studio`, then `npm run studio:test`, `npm run studio:build`, or `npm run studio:preview` for the preview with sample data. The preview uses a dark stand-in for the VS Code theme variables; it is not the product palette, and the Studio follows the VS Code theme. Designs are in `design/studio/` of the `agent-graphkit/graphkit` repository.
