// The extension host calls graphkitd. The webview does not read the session token.
import type { GraphkitdMethod, GraphkitdResultKind } from "../graphkitd/protocol.ts";
import type { ConnectedGraphkitd } from "./live-workspace.ts";

const CALL_MS = 15_000;

export interface GraphkitdForward {
  kind: GraphkitdResultKind;
  down: boolean;
  status: number;
  body: unknown;
  message?: string;
  elapsedMs?: number;
}

function isTimeoutError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const name = (error as { name?: unknown }).name;
  return name === "TimeoutError" || name === "AbortError";
}

/** Forward one view call to the connected graphkitd. */
export async function forwardGraphkitdCall(
  session: ConnectedGraphkitd | undefined,
  method: GraphkitdMethod,
  path: string,
  body: unknown,
): Promise<GraphkitdForward> {
  if (!safePath(path)) {
    return {
      kind: "blocked_path",
      down: false,
      status: 0,
      body: {},
      message: "The requested graphkitd path is not allowed.",
    };
  }
  if (!session) {
    return {
      kind: "no_session",
      down: true,
      status: 0,
      body: {},
      message: "No running graphkitd session was found.",
    };
  }
  const startedAt = Date.now();
  try {
    const response = await fetch(`${session.baseUrl}${path}`, {
      method,
      headers: {
        accept: "application/json",
        authorization: `Bearer ${session.token}`,
        "graphkit-api-version": "2",
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(CALL_MS),
    });
    const text = await response.text();
    let parsed: unknown = {};
    if (text !== "") {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = {};
      }
    }
    const elapsedMs = Date.now() - startedAt;
    const ok = response.status >= 200 && response.status < 300;
    return {
      kind: ok ? "ok" : "http_error",
      down: false,
      status: response.status,
      body: parsed,
      elapsedMs,
    };
  } catch (error) {
    const elapsedMs = Date.now() - startedAt;
    if (isTimeoutError(error)) {
      return {
        kind: "timeout",
        down: false,
        status: 0,
        body: {},
        message: `graphkitd did not respond to ${method} ${path} within ${Math.round(CALL_MS / 1000)}s.`,
        elapsedMs,
      };
    }
    return {
      kind: "unreachable",
      down: true,
      status: 0,
      body: {},
      message: "graphkitd is unreachable.",
      elapsedMs,
    };
  }
}

/**
 * A view may not reach `/service/*`. Only the host stops graphkitd (FEAT-048). The query is left alone: it
 * can't change where the call goes, and it holds free text such as a search for a URL.
 */
function safePath(address: string): boolean {
  const path = address.split("?", 1)[0] ?? "";
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return false;
  }
  for (const text of [path, decoded]) {
    if (!text.startsWith("/") || text.startsWith("//")) return false;
    if (text.includes("://") || text.includes("\\") || text.includes("..")) return false;
    if (/^\/service(?:[/?#]|$)/i.test(text)) return false;
  }
  return true;
}
