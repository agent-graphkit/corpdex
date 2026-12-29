import { useCallback, useEffect, useState } from "react";
import { browserCall, errorText, isGraphkitdDown, type GraphkitdCall } from "../graphkitd/browser.ts";
import { GRAPHKITD_DOWN_DETAIL } from "../samples.ts";

export type ConnectionMode = "offline" | "probe" | "live";
export type GraphkitdLoadStatus = "loading" | "ready" | "error";
export type GraphkitdLoadSource = "fixture" | "live";

type LoadState<T> =
  | { status: "ready"; source: GraphkitdLoadSource; data: T; detail: "" }
  | { status: "loading" | "error"; source: "live"; data: undefined; detail: string };

export type GraphkitdLoadResult<T> = LoadState<T> & { reload: () => void };

/**
 * Load one graphkitd view payload.
 * Fixture fallback is limited to `offline` mode or a verified unreachable error in `probe` mode.
 * Without a fixture (the extension build has none, see samples.ts) those cases enter `error` state
 * and say that graphkitd is not running. Timeouts, HTTP errors, and parse errors always enter `error` state.
 */
export function useGraphkitdLoad<T>(input: {
  connection: ConnectionMode;
  call?: GraphkitdCall;
  load: (call: GraphkitdCall) => Promise<T>;
  /** Sample data for the preview and tests; leave it out in the extension build. */
  fixture?: T;
  deps?: readonly unknown[];
}): GraphkitdLoadResult<T> {
  const { connection, call, load, fixture, deps = [] } = input;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState<T>>(() =>
    connection === "offline" ? fallback(fixture) : { status: "loading", source: "live", data: undefined, detail: "" },
  );
  const reload = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (connection === "offline") {
      setState((current) =>
        current.status === "ready" && current.source === "fixture" && current.data === fixture ? current : fallback(fixture),
      );
      return;
    }
    let cancel = false;
    setState((current) =>
      current.status === "loading" ? current : { status: "loading", source: "live", data: undefined, detail: "" },
    );
    const run = call ?? browserCall;
    // graphkitd is down only when a call threw GraphkitdUnreachableError and no call got an answer.
    const seen = { answered: false, down: false };
    const tracked: GraphkitdCall = async (method, path, body) => {
      try {
        const answer = await run(method, path, body);
        seen.answered = true;
        return answer;
      } catch (error) {
        if (isGraphkitdDown(error)) seen.down = true;
        else seen.answered = true;
        throw error;
      }
    };
    let pending: Promise<T>;
    try {
      pending = Promise.resolve(load(tracked));
    } catch (error) {
      pending = Promise.reject(error);
    }
    pending.then(
      (data) => {
        if (cancel) return;
        setState({ status: "ready", source: "live", data, detail: "" });
      },
      (error: unknown) => {
        if (cancel) return;
        if (connection === "probe" && !seen.answered && isGraphkitdDown(error)) {
          setState(fallback(fixture));
          return;
        }
        setState({ status: "error", source: "live", data: undefined, detail: errorText(error) });
      },
    );
    return () => {
      cancel = true;
    };
  }, [connection, call, load, fixture, attempt, ...deps]);

  return { ...state, reload };
}

/** The sample when there is one; otherwise an error that says graphkitd is not running. */
function fallback<T>(fixture: T | undefined): LoadState<T> {
  if (fixture === undefined) return { status: "error", source: "live", data: undefined, detail: GRAPHKITD_DOWN_DETAIL };
  return { status: "ready", source: "fixture", data: fixture, detail: "" };
}
