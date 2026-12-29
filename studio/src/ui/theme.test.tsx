import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const theme = readFileSync(resolve("src/ui/theme.css"), "utf8");
const standIn = readFileSync(resolve("src/preview/preview.css"), "utf8");

const classes = [
  "corpdex-shell",
  "corpdex-button",
  "corpdex-button-primary",
  "corpdex-band-ok",
  "corpdex-band-warn",
  "corpdex-band-fail",
  "corpdex-input",
  "corpdex-list",
  "corpdex-row",
  "corpdex-muted",
];

describe("theme", () => {
  it("defines the shared classes with the highlight accent", () => {
    for (const name of classes) {
      expect(theme).toContain(`.${name}`);
    }
    expect(theme).toContain("var(--corpdex-highlight, var(--vscode-focusBorder))");
    expect(theme).not.toMatch(/#[0-9a-fA-F]{3,8}/);
  });

  it("enforces full-bleed transparent sidebar layout and native VS Code scrollbars", () => {
    expect(theme).toContain("padding: 0;");
    expect(theme).toContain("body.corpdex-shell--sidebar");
    expect(theme).toContain("background: transparent;");
    expect(theme).toContain("--vscode-scrollbarSlider-background");
    expect(theme).toContain("::-webkit-scrollbar-button");
    expect(theme).toContain("display: none;");
  });

  it("documents the preview stand-in", () => {
    expect(standIn).toContain("This stand-in is not the product palette.");
  });
});
