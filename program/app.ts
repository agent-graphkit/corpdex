// CAI's app definition (FEAT-079): what CAI chooses about the platform. 01 · Autonomy levels is the authority
// on its default levels. They are the registered ones, so none is set here.
import { type Program, programOf } from "@graphkit/cli/program";

/** CAI and the connectors that it ships besides the vault. A new connector is added here and nowhere else. */
export const CAI: Program = programOf({ name: "CAI", description: "the user's company knowledge graph", externalWrites: false }, []);
