import { describe, expect, it, vi } from "vitest";
import type { GraphkitdCall } from "./browser.ts";
import { callOperation, operationRequest } from "./operations.ts";

describe("typed graphkitd operations", () => {
  it("fills path parameters and sends the rest as the body", () => {
    expect(operationRequest("viewpoints.run", { id: "cap map" })).toEqual({ method: "GET", path: "/viewpoints/cap%20map/result" });
    expect(operationRequest("viewpoints.save", { id: "cap-map", viewpoint: { title: "Capabilities" } })).toEqual({
      method: "PUT",
      path: "/viewpoints/cap-map",
      body: { viewpoint: { title: "Capabilities" } },
    });
  });

  it("puts a GET's arguments in the query string", () => {
    expect(operationRequest("node.get", { id: "APP-1", include_working: true })).toEqual({ method: "GET", path: "/nodes/APP-1?include_working=true" });
  });

  it("repeats a list's name in the query string", () => {
    expect(operationRequest("ingest.scan", { paths: ["a.md", "b.md"] })).toEqual({ method: "GET", path: "/ingest/notes?paths=a.md&paths=b.md" });
  });

  it("calls through the view's caller", async () => {
    const run = vi.fn<GraphkitdCall>(async () => ({ items: [] }));
    const answer = await callOperation(run, "viewpoints.list");
    expect(run).toHaveBeenCalledWith("GET", "/viewpoints", undefined);
    expect(answer.items).toEqual([]);
  });
});
