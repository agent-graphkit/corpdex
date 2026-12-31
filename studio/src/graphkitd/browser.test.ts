import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GRAPHKITD_ORIGIN,
  GraphkitdError,
  GraphkitdTimeoutError,
  GraphkitdUnreachableError,
  browserCall,
  installGraphkitdBridge,
  isGraphkitdDown,
  openStudioView,
  resetGraphkitdBridge,
  showProblems,
} from "./browser.ts";
import { isOpenView, isShowProblems } from "./protocol.ts";

afterEach(() => {
  resetGraphkitdBridge();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete (globalThis as { __CORPDEX_GRAPHKITD__?: string }).__CORPDEX_GRAPHKITD__;
  delete (globalThis as { __CORPDEX_TOKEN__?: string }).__CORPDEX_TOKEN__;
});

describe("browserCall", () => {
  it("calls the preview origin when no host bridge is installed", async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ name: "preview" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(browserCall("GET", "/workspace")).resolves.toEqual({ name: "preview" });
    expect(fetchMock).toHaveBeenCalledWith(
      `${GRAPHKITD_ORIGIN}/workspace`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("wraps direct fetch network TypeError into GraphkitdUnreachableError and does not treat raw TypeErrors as down", async () => {
    expect(isGraphkitdDown(new TypeError("Cannot read properties of null"))).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }));
    const error = await browserCall("GET", "/model").then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(GraphkitdUnreachableError);
    expect(isGraphkitdDown(error)).toBe(true);
  });

  it("uses the host bridge and skips the preview origin", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    (globalThis as { __CORPDEX_GRAPHKITD__?: string }).__CORPDEX_GRAPHKITD__ = "http://127.0.0.1:1";
    installGraphkitdBridge({
      postMessage(message) {
        const call = message as { id: number; path: string };
        window.dispatchEvent(
          new MessageEvent("message", {
            data: { type: "corpdex-result", id: call.id, kind: "ok", down: false, status: 200, body: { path: call.path } },
          }),
        );
      },
    });
    await expect(browserCall("GET", "/model")).resolves.toEqual({ path: "/model" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts a view filter only when one is given, and a Problems request", () => {
    const postMessage = vi.fn();
    expect(openStudioView("health")).toBe(false);
    installGraphkitdBridge({ postMessage });
    expect(openStudioView("completeness")).toBe(true);
    expect(openStudioView("completeness", "systems")).toBe(true);
    expect(showProblems("orphan-nodes")).toBe(true);
    expect(postMessage.mock.calls.map(([message]) => message)).toEqual([
      { type: "corpdex-open-view", view: "completeness" },
      { type: "corpdex-open-view", view: "completeness", filter: "systems" },
      { type: "corpdex-show-problems", check: "orphan-nodes" },
    ]);
    expect(isOpenView({ type: "corpdex-open-view", view: "completeness", filter: "" })).toBe(false);
    expect(isOpenView({ type: "corpdex-open-view", view: "viewpoints", filter: "x" })).toBe(true);
    expect(isShowProblems({ type: "corpdex-show-problems", check: "" })).toBe(false);
  });

  it("treats a host unreachable/no_session reply as GraphkitdUnreachableError", async () => {
    installGraphkitdBridge({
      postMessage(message) {
        const call = message as { id: number };
        window.dispatchEvent(
          new MessageEvent("message", {
            data: { type: "corpdex-result", id: call.id, kind: "unreachable", down: true, status: 0, body: {} },
          }),
        );
      },
    });
    const error = await browserCall("GET", "/model").then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(GraphkitdUnreachableError);
    expect(isGraphkitdDown(error)).toBe(true);
  });

  it("treats a host timeout reply as GraphkitdTimeoutError and NOT graphkitd down", async () => {
    installGraphkitdBridge({
      postMessage(message) {
        const call = message as { id: number };
        window.dispatchEvent(
          new MessageEvent("message", {
            data: {
              type: "corpdex-result",
              id: call.id,
              kind: "timeout",
              down: false,
              status: 0,
              body: {},
              message: "graphkitd did not respond to GET /proposals within 15s.",
              elapsedMs: 15_001,
            },
          }),
        );
      },
    });
    const error = await browserCall("GET", "/proposals").then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(GraphkitdTimeoutError);
    expect(isGraphkitdDown(error)).toBe(false);
    expect((error as GraphkitdTimeoutError).elapsedMs).toBe(15_001);
  });

  it("throws GraphkitdTimeoutError when the bridge itself times out", async () => {
    vi.useFakeTimers();
    installGraphkitdBridge({ postMessage: vi.fn() });
    const promise = browserCall("GET", "/proposals");
    const caught = promise.then(
      () => undefined,
      (error: unknown) => error,
    );
    await vi.advanceTimersByTimeAsync(20_001);
    const error = await caught;
    expect(error).toBeInstanceOf(GraphkitdTimeoutError);
    expect(isGraphkitdDown(error)).toBe(false);
  });

  it("keeps an HTTP error when graphkitd answers", async () => {
    installGraphkitdBridge({
      postMessage(message) {
        const call = message as { id: number };
        window.dispatchEvent(
          new MessageEvent("message", {
            data: {
              type: "corpdex-result",
              id: call.id,
              kind: "http_error",
              down: false,
              status: 401,
              body: { error: { message: "A valid session token is required." } },
            },
          }),
        );
      },
    });
    const error = await browserCall("GET", "/model").then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(GraphkitdError);
    expect(isGraphkitdDown(error)).toBe(false);
    expect((error as GraphkitdError).status).toBe(401);
  });
});
