// Corpdex's app definition (FEAT-079): what Corpdex chooses about the platform. 01 · Autonomy levels is the authority
// on its default levels. They are the registered ones, so none is set here.
import { type Program, programOf } from "@agent-graphkit/cli/program";

/** Corpdex and the connectors that it ships besides the vault. A new connector is added here and nowhere else. */
export const CORPDEX: Program = programOf({ name: "Corpdex", description: "the user's company knowledge graph", externalWrites: false }, []);
