import type { CaidCall } from "../../caid/browser.ts";
import type { ConnectionMode } from "../../ui/useCaidLoad.ts";

export type HealthBand = "ok" | "warn" | "fail";

export type OpenTarget = {
  kind: "viewpoint" | "node";
  id: string;
};

export type HealthProblem = {
  text: string;
  /** Null when the problem names no node or viewpoint to open. */
  target: OpenTarget | null;
};

export type HealthCheck = {
  id: string;
  title: string;
  detail: string;
  score: number;
  band: HealthBand;
  count: number;
  label?: string;
  problems: HealthProblem[];
};

export type ScoreRow = {
  label: string;
  score: number;
  band: HealthBand;
};

/** How often agents asked for a context and wrote without one (`GET /context/usage`, FEAT-080). */
export type AgentContextUse = {
  gate: "require" | "warn" | "off";
  days: number;
  requests: number;
  writes: number;
  misses: number;
  byTool: { tool: string; reason: string; misses: number }[];
};

export type HealthSnapshot = {
  lastCheck: string;
  /** The weighted workspace score caid computed; the view computes one from the checks when absent. */
  score?: number;
  coreNodes: number;
  confirmedEdges: number;
  workingItems: number;
  byType: ScoreRow[];
  byDomain: ScoreRow[];
  trend: number[];
  checks: HealthCheck[];
  /** Left out when caid does not report it. It is no part of the score. */
  agentContext?: AgentContextUse;
};

export type ViewProps = {
  snapshot?: HealthSnapshot | null;
  /** A caller for tests. The extension host forwards the call when this is omitted. */
  call?: CaidCall;
  /** Used when no snapshot is given: `offline` shows the sample; the default reads `GET /health` and falls back when caid is down. */
  connection?: ConnectionMode;
  status?: "loading" | "error" | "ready";
  errorDetail?: string;
  onRetry?: () => void;
  onOpen?: (target: OpenTarget) => void;
  onShowInProblems?: (checkId: string) => void;
};
