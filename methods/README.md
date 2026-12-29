# methods/

Agent-neutral guidance for Corpdex's domains: `domains/` holds one example method per reference domain plus a template. The agent guide comes with the platform, `agent-graphkit/agent-kit/methods/agent-guide.md`.

Methods hold guidance only, never a company fact or type name. The reference domain names (→ blueprint/03-domain-data.md § Domains) are the one exception allowed here.

## Files

1. `domains/` holds one example method per reference domain. Read it when you model a domain.
2. `domains/template.md` is the example for a domain that the workspace invents.

The agent guide is the text of the Corpdex agent skill: `corpdex sync-agents` writes it with a header from the workspace model (FEAT-031), and the Claude Code plugin carries it as `plugin/skills/corpdex/SKILL.md` (FEAT-076). Run `npm run gen:plugin` after updating `agent-graphkit`.
