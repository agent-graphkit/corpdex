/**
 * Sample data (the views' fixtures) is for the browser preview and the tests. The extension build
 * sets `__CORPDEX_SAMPLES__` to false, so every `SAMPLES ? fixture : …` branch and the fixture modules
 * drop out of the production bundle. Without samples a view shows a loading, empty or "graphkitd is not
 * running" state instead of invented data.
 */
declare const __CORPDEX_SAMPLES__: boolean;

export const SAMPLES: boolean = __CORPDEX_SAMPLES__;

/** What a view says when graphkitd is down and the build has no sample to show. */
export const GRAPHKITD_DOWN_DETAIL = "graphkitd is not running. Start it from the Corpdex item in the status bar, then retry.";
