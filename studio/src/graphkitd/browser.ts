/** One graphkitd caller for Studio views. The extension host forwards the call when the bridge is installed. */
import { isGraphkitdResult, type GraphkitdMethod, type GraphkitdResultMessage, type OpenNoteMessage, type OpenViewMessage, type ShowProblemsMessage } from "./protocol.ts";

export type { GraphkitdMethod };

/** Preview fallback when no extension host is present. */
export const GRAPHKITD_ORIGIN = "http://127.0.0.1:7421";

const BRIDGE_MS = 20_000;

export type GraphkitdCall = (method: GraphkitdMethod, path: string, body?: unknown) => Promise<unknown>;

export interface VsCodeApi {
  postMessage(message: unknown): void;
  /** The webview's saved state, kept while its page is unloaded. */
  getState?(): unknown;
  setState?(state: unknown): void;
}

export class GraphkitdError extends Error {
  readonly status: number;
  /** The error body graphkitd answered with, when there was one: `{error: {code, message, details?}}`. */
  readonly body?: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.name = "GraphkitdError";
    this.status = status;
    if (body !== undefined) this.body = body;
  }
}

export class GraphkitdTimeoutError extends Error {
  readonly elapsedMs?: number;

  constructor(message = "graphkitd did not respond in time.", elapsedMs?: number) {
    super(message);
    this.name = "GraphkitdTimeoutError";
    this.elapsedMs = elapsedMs;
  }
}

export class GraphkitdUnreachableError extends Error {
  constructor(message = "graphkitd is down") {
    super(message);
    this.name = "GraphkitdUnreachableError";
  }
}

/** Only a verified unreachable error means graphkitd is down. Timeouts, HTTP errors, and JS TypeErrors do not. */
export function isGraphkitdDown(error: unknown): boolean {
  return error instanceof GraphkitdUnreachableError;
}

export function errorText(error: unknown): string {
  return error instanceof Error && error.message !== "" ? error.message : "The call failed.";
}

function isTimeoutError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const name = (error as { name?: unknown }).name;
  return name === "TimeoutError" || name === "AbortError";
}

interface Waiter {
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
}

let api: VsCodeApi | undefined;
let listening = false;
let nextId = 1;
const pending = new Map<number, Waiter>();

/** Bind the webview to the extension host. Call this once, before a view loads. */
export function installGraphkitdBridge(next: VsCodeApi): void {
  api = next;
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("message", onBridgeMessage);
}

/** Drop the bridge. Tests call this between cases. */
export function resetGraphkitdBridge(): void {
  api = undefined;
  for (const waiter of pending.values()) waiter.reject(new GraphkitdUnreachableError("graphkitd is down"));
  pending.clear();
}

function postOpen(message: OpenNoteMessage | OpenViewMessage | ShowProblemsMessage): boolean {
  if (!api) return false;
  try {
    api.postMessage(message);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ask the extension host to open a file. The path is vault-relative, starts with `vault/`, or starts with `model/`.
 * The host refuses a file outside the vault root and the model root. False when no host is bound, as in the preview.
 */
export function openVaultNote(path: string): boolean {
  return postOpen({ type: "corpdex-open-note", path });
}

/** Ask the extension host to open the note that describes a node. */
export function openNodeNote(node: string): boolean {
  return postOpen({ type: "corpdex-open-note", node });
}

/** Ask the extension host to open another Studio view. The filter is a domain id or a viewpoint id. */
export function openStudioView(view: string, filter?: string): boolean {
  return postOpen(filter ? { type: "corpdex-open-view", view, filter } : { type: "corpdex-open-view", view });
}

/** Ask the extension host to focus the Problems panel for one Health check. */
export function showProblems(check: string): boolean {
  return postOpen({ type: "corpdex-show-problems", check });
}

export async function browserCall(method: GraphkitdMethod, path: string, body?: unknown): Promise<unknown> {
  if (api) return bridgeCall(method, path, body);
  return directCall(method, path, body);
}

function bridgeCall(method: GraphkitdMethod, path: string, body?: unknown): Promise<unknown> {
  const id = nextId++;
  const current = api;
  if (!current) return directCall(method, path, body);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(
        new GraphkitdTimeoutError(
          `graphkitd did not respond to ${method} ${path} within ${Math.round(BRIDGE_MS / 1000)}s.`,
          BRIDGE_MS,
        ),
      );
    }, BRIDGE_MS);
    pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    try {
      current.postMessage({ type: "corpdex-call", id, method, path, body });
    } catch {
      pending.delete(id);
      clearTimeout(timer);
      reject(new GraphkitdUnreachableError("The extension host bridge is unavailable."));
    }
  });
}

function onBridgeMessage(event: MessageEvent): void {
  if (!isGraphkitdResult(event.data)) return;
  const waiter = pending.get(event.data.id);
  if (!waiter) return;
  pending.delete(event.data.id);
  try {
    waiter.resolve(settle(event.data));
  } catch (error) {
    waiter.reject(error);
  }
}

function settle(message: GraphkitdResultMessage): unknown {
  if (message.kind === "timeout") {
    throw new GraphkitdTimeoutError(message.message ?? "graphkitd did not respond in time.", message.elapsedMs);
  }
  if (message.kind === "unreachable" || message.kind === "no_session") {
    throw new GraphkitdUnreachableError(message.message ?? "graphkitd is down");
  }
  if (message.kind === "blocked_path" || message.kind === "host_error") {
    throw new GraphkitdError(
      message.status,
      message.message ?? "The extension host could not complete the request.",
    );
  }
  if (message.kind === "http_error") {
    throw new GraphkitdError(
      message.status,
      message.message ?? messageFromBody(message.body) ?? `graphkitd answered ${message.status}.`,
      message.body,
    );
  }
  if (message.kind === "ok") {
    if (message.status >= 200 && message.status < 300) return message.body;
    throw new GraphkitdError(message.status, messageFromBody(message.body) ?? `graphkitd answered ${message.status}.`, message.body);
  }
  if (message.down) throw new GraphkitdUnreachableError(message.message ?? "graphkitd is down");
  if (message.status < 200 || message.status >= 300) {
    throw new GraphkitdError(message.status, messageFromBody(message.body) ?? `graphkitd answered ${message.status}.`, message.body);
  }
  return message.body;
}

interface DirectHost {
  __CORPDEX_GRAPHKITD__?: string;
  __CORPDEX_TOKEN__?: string;
}

async function directCall(method: GraphkitdMethod, path: string, body?: unknown): Promise<unknown> {
  const host = globalThis as DirectHost;
  const origin = host.__CORPDEX_GRAPHKITD__ && host.__CORPDEX_GRAPHKITD__ !== "" ? host.__CORPDEX_GRAPHKITD__ : GRAPHKITD_ORIGIN;
  const headers: Record<string, string> = {
    accept: "application/json",
    "graphkit-api-version": "2",
  };
  if (host.__CORPDEX_TOKEN__) headers.authorization = `Bearer ${host.__CORPDEX_TOKEN__}`;
  if (body !== undefined) headers["content-type"] = "application/json";
  let response: Response;
  try {
    response = await fetch(`${origin}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      throw new GraphkitdTimeoutError(`graphkitd did not respond to ${method} ${path} in time.`);
    }
    throw new GraphkitdUnreachableError(error instanceof Error && error.message !== "" ? error.message : "graphkitd is down");
  }
  const text = await response.text();
  let parsed: unknown = {};
  if (text !== "") {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      throw new GraphkitdError(response.status, `graphkitd answered ${response.status} with a body that is not JSON.`);
    }
  }
  if (!response.ok) throw new GraphkitdError(response.status, messageFromBody(parsed) ?? `graphkitd answered ${response.status}.`, parsed);
  return parsed;
}

function messageFromBody(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const error = (body as { error?: { message?: unknown } }).error;
  return typeof error?.message === "string" ? error.message : undefined;
}
