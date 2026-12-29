# methods/

Agent-neutral guidance. In the npm package this folder holds the agent guide, and `domains/` with one example method per reference domain plus a template. In the repository the guide sits in `packages/agent-kit/methods/`, and the package build puts the two together (→ blueprint/04-architecture.md § Engine and workspace boundary).

Methods hold guidance only, never a company fact or type name. The reference domain names (→ blueprint/03-domain-data.md § Domains) are the one exception allowed here.

## Files

1. `agent-guide.md` tells an agent how to use Corpdex through `corpdex-mcp`. It is the text of the Corpdex agent skill: `corpdex sync-agents` writes it with a header from the workspace model (FEAT-031), and the Claude Code plugin carries it as `apps/corpdex/plugin/skills/corpdex/SKILL.md` (FEAT-076). Run `npm run gen:plugin` after you change it.
2. `domains/` holds one example method per reference domain. Read it when you model a domain.
3. `domains/template.md` is the example for a domain that the workspace invents.
