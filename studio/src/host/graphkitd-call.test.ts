import { afterEach, describe, expect, it, vi } from "vitest";
import { forwardGraphkitdCall } from "./graphkitd-call.ts";
import type { ConnectedGraphkitd } from "./live-workspace.ts";

const session: ConnectedGraphkitd = {
  name: "corpdex-vault",
  path: "C:/workspaces/corpdex-vault",
  baseUrl: "http://127.0.0.1:7422",
  token: "abc123token",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("forwardGraphkitdCall", () => {
  it("calls the session base URL with the session token", async () => {
    const fetchMock = vi.fn(async () => ({
      status: 200,
      text: async () => JSON.stringify({ domains: [{ id: "organization" }] }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const result = await forwardGraphkitdCall(session, "GET", "/model", undefined);
    expect(result).toMatchObject({
      kind: "ok",
      down: false,
      status: 200,
      body: { domains: [{ id: "organization" }] },
    });
    expect(typeof result.elapsedMs).toBe("number");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:7422/model",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          authorization: "Bearer abc123token",
          "graphkit-api-version": "2",
        }),
      }),
    );
  });

  it("distinguishes missing session and network failure as down", async () => {
    const missing = await forwardGraphkitdCall(undefined, "GET", "/model", undefined);
    expect(missing.kind).toBe("no_session");
    expect(missing.down).toBe(true);

    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }));
    const unreachable = await forwardGraphkitdCall(session, "GET", "/graph/gap", undefined);
    expect(unreachable.kind).toBe("unreachable");
    expect(unreachable.down).toBe(true);
  });

  it("reports TimeoutError and AbortError as timeout and NOT down", async () => {
    const timeoutErr = new DOMException("The operation timed out.", "TimeoutError");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw timeoutErr;
    }));
    const timedOut = await forwardGraphkitdCall(session, "GET", "/proposals", undefined);
    expect(timedOut.kind).toBe("timeout");
    expect(timedOut.down).toBe(false);
    expect(timedOut.message).toContain("GET /proposals");

    const abortErr = new DOMException("The operation was aborted.", "AbortError");
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw abortErr;
    }));
    const aborted = await forwardGraphkitdCall(session, "GET", "/proposals", undefined);
    expect(aborted.kind).toBe("timeout");
    expect(aborted.down).toBe(false);
  });

  it("keeps an HTTP status when graphkitd answers", async () => {
    vi.stubGlobal("fetch", async () => ({
      status: 401,
      text: async () => JSON.stringify({ error: { message: "A valid session token is required." } }),
    }));
    const result = await forwardGraphkitdCall(session, "GET", "/model", undefined);
    expect(result.kind).toBe("http_error");
    expect(result.down).toBe(false);
    expect(result.status).toBe(401);
  });

  it("refuses a path that leaves the graphkitd origin with blocked_path and down false", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const external = await forwardGraphkitdCall(session, "GET", "http://127.0.0.1:9/workspace", undefined);
    expect(external.kind).toBe("blocked_path");
    expect(external.down).toBe(false);
    const schemeRelative = await forwardGraphkitdCall(session, "GET", "//evil/model", undefined);
    expect(schemeRelative.kind).toBe("blocked_path");
    expect(schemeRelative.down).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lets free text in the query hold a URL or dots", async () => {
    const fetchMock = vi.fn(async () => ({ status: 200, text: async () => "{}" }));
    vi.stubGlobal("fetch", fetchMock);
    for (const text of ["https://example.com/a", "v1..v2", "C:\\notes"]) {
      const path = `/search?${new URLSearchParams({ text })}`;
      expect((await forwardGraphkitdCall(session, "GET", path, undefined)).kind).toBe("ok");
    }
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("refuses a service path from a view with blocked_path and down false", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const path of ["/service/stop", "/Service/stop", "/%73ervice/stop", "/service", "/service?x=1"]) {
      const result = await forwardGraphkitdCall(session, "POST", path, {});
      expect(result.kind).toBe("blocked_path");
      expect(result.down).toBe(false);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
