import { createElement, Suspense, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { installGraphkitdBridge, type VsCodeApi } from "../graphkitd/browser.ts";
import { isViewId } from "../catalog.ts";
import "../ui/theme.css";
import { applyAccentStyle } from "./html.ts";
import { studioView } from "./studio-views.ts";

function bindHostBridge(): VsCodeApi | undefined {
  const host = globalThis as { acquireVsCodeApi?: () => VsCodeApi };
  if (typeof host.acquireVsCodeApi !== "function") return undefined;
  try {
    const api = host.acquireVsCodeApi();
    installGraphkitdBridge(api);
    return api;
  } catch {
    // A second call throws. The first call already bound the bridge.
    return undefined;
  }
}

bindHostBridge();

window.addEventListener("message", (event: MessageEvent) => {
  const data = event.data as { type?: unknown; accent?: unknown } | null;
  if (data && data.type === "corpdex-accent") {
    const accent = typeof data.accent === "string" ? data.accent : undefined;
    applyAccentStyle(document.body.style, accent);
  }
});

const mount = document.querySelector("#corpdex-view");
const viewId = mount?.getAttribute("data-view-id") ?? "";
if (mount instanceof HTMLElement && isViewId(viewId)) {
  const domainId = mount.getAttribute("data-domain-id") ?? "";
  const filter = mount.getAttribute("data-filter") ?? "";
  const props: { initialDomainId?: string; domainId?: string; initialId?: string; initialNodeId?: string } = {};
  if (viewId === "domains" && domainId !== "") props.initialDomainId = domainId;
  if (viewId === "completeness" && filter !== "") props.domainId = filter;
  if (viewId === "viewpoints" && filter !== "") props.initialId = filter;
  if (viewId === "graph-explorer" && filter !== "") props.initialNodeId = filter;
  const view = studioView(viewId) as ComponentType<typeof props>;
  createRoot(mount).render(createElement(Suspense, { fallback: null }, createElement(view, props)));
}
