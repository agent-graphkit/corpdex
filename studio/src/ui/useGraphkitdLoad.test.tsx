import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GraphkitdError, GraphkitdTimeoutError, GraphkitdUnreachableError, type GraphkitdCall } from "../graphkitd/browser.ts";
import { GRAPHKITD_DOWN_DETAIL } from "../samples.ts";
import { useGraphkitdLoad } from "./useGraphkitdLoad.ts";

const fixture = { id: "fixture" };

describe("useGraphkitdLoad", () => {
  it("skips the call when the connection is offline", () => {
    const call = vi.fn<GraphkitdCall>(async () => ({ id: "live" }));
    const load = vi.fn(async () => ({ id: "live" }));
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "offline", call, load, fixture }),
    );
    expect(result.current.status).toBe("ready");
    expect(result.current.source).toBe("fixture");
    expect(result.current.data).toEqual(fixture);
    expect(call).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
  });

  it("returns the fixture when a probe gets GraphkitdUnreachableError", async () => {
    const call = vi.fn<GraphkitdCall>(async () => {
      throw new GraphkitdUnreachableError("graphkitd is down");
    });
    const load = (run: GraphkitdCall) => run("GET", "/model");
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "probe", call, load, fixture }),
    );
    expect(result.current.status).toBe("loading");
    await waitFor(() => {
      expect(result.current.status).toBe("ready");
    });
    expect(result.current.source).toBe("fixture");
    expect(result.current.data).toEqual(fixture);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("says graphkitd is not running when a probe gets GraphkitdUnreachableError and the build has no sample", async () => {
    const call = vi.fn<GraphkitdCall>(async () => {
      throw new GraphkitdUnreachableError("graphkitd is down");
    });
    const load = async (run: GraphkitdCall) => (await run("GET", "/model")) as { id: string };
    const { result } = renderHook(() => useGraphkitdLoad({ connection: "probe", call, load }));
    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.detail).toBe(GRAPHKITD_DOWN_DETAIL);
    expect(result.current.data).toBeUndefined();
  });

  it("enters error state on GraphkitdTimeoutError even in probe mode and never falls back to fixture", async () => {
    const call = vi.fn<GraphkitdCall>(async () => {
      throw new GraphkitdTimeoutError("graphkitd did not respond to GET /proposals within 15s.", 15_000);
    });
    const load = (run: GraphkitdCall) => run("GET", "/proposals");
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "probe", call, load, fixture }),
    );
    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.source).toBe("live");
    expect(result.current.data).toBeUndefined();
    expect(result.current.detail).toContain("did not respond");
  });

  it("enters error state on GraphkitdError in probe mode", async () => {
    const call = vi.fn<GraphkitdCall>(async () => {
      throw new GraphkitdError(500, "Internal error");
    });
    const load = (run: GraphkitdCall) => run("GET", "/model");
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "probe", call, load, fixture }),
    );
    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.detail).toBe("Internal error");
  });

  it("enters error state on GraphkitdUnreachableError when connection is live", async () => {
    const call = vi.fn<GraphkitdCall>(async () => {
      throw new GraphkitdUnreachableError("graphkitd is down");
    });
    const load = (run: GraphkitdCall) => run("GET", "/model");
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "live", call, load, fixture }),
    );
    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.source).toBe("live");
    expect(result.current.data).toBeUndefined();
  });

  it("returns an error when a live call rejects", async () => {
    const call = vi.fn<GraphkitdCall>(async () => {
      throw new Error("The model is invalid.");
    });
    const load = (run: GraphkitdCall) => run("GET", "/model");
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "live", call, load, fixture }),
    );
    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.detail).toBe("The model is invalid.");
    expect(result.current.source).toBe("live");
    expect(result.current.data).toBeUndefined();
  });

  it("shows the error and not the fixture when the parser throws TypeError after graphkitd answered", async () => {
    // covers: FEAT-047 behaviour 32
    const call = vi.fn<GraphkitdCall>(async () => ({ domains: null }));
    const load = async (run: GraphkitdCall) => {
      const body = (await run("GET", "/model")) as { domains: unknown[] };
      return { id: `live-${body.domains.length}` };
    };
    const { result } = renderHook(() => useGraphkitdLoad({ connection: "probe", call, load, fixture }));
    await waitFor(() => {
      expect(result.current.status).toBe("error");
    });
    expect(result.current.source).toBe("live");
    expect(result.current.data).toBeUndefined();
  });

  it("stays loading while the call is pending", () => {
    const call = vi.fn<GraphkitdCall>(() => new Promise(() => undefined));
    const load = (run: GraphkitdCall) => run("GET", "/model");
    const { result } = renderHook(() =>
      useGraphkitdLoad({ connection: "live", call, load, fixture }),
    );
    expect(result.current.status).toBe("loading");
    expect(call).toHaveBeenCalledTimes(1);
  });
});
