// Map graphkitd's health report (`GET /health`, FEAT-050; packages/core/api/ops/health.ts HEALTH_REPORT) to the view's snapshot.
import type { AgentContextUse, HealthBand, HealthCheck, HealthSnapshot, OpenTarget, ScoreRow } from "./types.ts";

const rec = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const band = (v: unknown): HealthBand => (v === "ok" || v === "warn" || v === "fail" ? v : "warn");

function target(v: unknown): OpenTarget | null {
  const t = rec(v);
  if ((t.kind === "node" || t.kind === "viewpoint") && typeof t.id === "string") return { kind: t.kind, id: t.id };
  return null;
}

function row(v: unknown): ScoreRow {
  const r = rec(v);
  return { label: typeof r.label === "string" ? r.label : String(r.id ?? ""), score: num(r.score), band: band(r.band) };
}

export function snapshotFromReport(value: unknown): HealthSnapshot {
  const body = rec(value);
  const counts = rec(body.counts);
  const checks: HealthCheck[] = arr(body.checks).map((raw) => {
    const c = rec(raw);
    return {
      id: String(c.id ?? ""),
      title: String(c.title ?? c.id ?? ""),
      detail: typeof c.detail === "string" ? c.detail : "",
      score: num(c.score),
      band: band(c.band),
      count: num(c.count),
      ...(typeof c.label === "string" ? { label: c.label } : {}),
      problems: arr(c.problems).map((p) => ({ text: String(rec(p).text ?? ""), target: target(rec(p).target) })),
    };
  });
  return {
    lastCheck: typeof body.checked_at === "string" ? body.checked_at.replace("T", " ").slice(0, 16) : "",
    ...(typeof body.score === "number" ? { score: body.score } : {}),
    coreNodes: num(counts.core_nodes),
    confirmedEdges: num(counts.confirmed_edges),
    workingItems: num(counts.working_items),
    byType: arr(body.by_type).map(row),
    byDomain: arr(body.by_domain).map(row),
    trend: arr(body.trend).map((p) => num(rec(p).score)),
    checks,
  };
}

const REASONS: Record<string, string> = {
  none: "no context",
  expired: "context expired",
  unknown: "context unknown",
  "not-covered": "context does not cover the item",
};

/** The answer of `GET /contexts/usage`, or undefined when it is not one, for example from an older graphkitd. */
export function agentContextFrom(value: unknown): AgentContextUse | undefined {
  const body = rec(value);
  const { gate, days, requests, writes, misses } = body;
  if (gate !== "require" && gate !== "warn" && gate !== "off") return undefined;
  if (typeof days !== "number" || typeof requests !== "number" || typeof writes !== "number" || typeof misses !== "number") return undefined;
  const byTool = arr(body.by_tool).map((raw) => {
    const r = rec(raw);
    return { tool: String(r.tool ?? ""), reason: REASONS[String(r.reason)] ?? String(r.reason ?? ""), misses: num(r.misses) };
  });
  return { gate, days, requests, writes, misses, byTool };
}
