// Corpdex's app definition (FEAT-079): what Corpdex chooses about the platform. 01 · Autonomy levels is the authority
// on its default levels. They are the registered ones, so none is set here.
import { type Program, programOf } from "agent-graphkit/cli/program";

/** Corpdex and the connectors that it ships besides the vault. A new connector is added here and nowhere else. */
export const CORPDEX: Program = programOf(
  {
    name: "Corpdex",
    command: "corpdex",
    description: "the user's company knowledge graph",
    skillDescription:
      "How to use Corpdex, the knowledge graph, through the corpdex-mcp tools: find and cite knowledge, propose changes as one change set, change note links through the graph, remember, and model. Use it for any task that reads or changes the Corpdex graph, its review queue, working memory, viewpoints or health.",
    externalWrites: false,
    agentPlugin: { repository: "agent-graphkit/corpdex", marketplace: "agent-graphkit", npmPackage: "@benvdbergh/corpdex" },
    // At the end of the working day, and no alarm over a weekend (FEAT-097).
    learning: { at: "17:00", overdueDays: 4 },
  },
  [],
);
