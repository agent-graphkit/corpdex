import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["**/*.test.ts"],
    // The Studio has its own runner and setup (`npm run studio:test`), with the vscode stub its tests need.
    exclude: ["**/node_modules/**", "dist/**", "example/**", "studio/**"],
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
