/** Panel key and command arguments for one Studio view. */

/** Two domain ids are two tabs. The same domain id reuses its tab. */
export function studioPanelKey(viewId: string, domainId?: string): string {
  if (viewId === "domains" && domainId !== undefined && domainId !== "") return `domains:${domainId}`;
  return viewId;
}
