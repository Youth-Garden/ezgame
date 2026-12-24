import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, type ButtonProps } from "./button";

function classesOf(size: ButtonProps["size"]): string[] {
  const markup = renderToStaticMarkup(createElement(Button, { size }));
  return (markup.match(/class="([^"]*)"/)?.[1] ?? "").split(" ");
}

const MOUSE_SIZES = {
  default: ["h-9", "px-4", "py-2", "text-sm"],
  sm: ["h-8", "px-3", "text-xs"],
  lg: ["h-10", "px-5", "text-sm"],
  icon: ["h-9", "w-9", "p-0"],
  "icon-sm": ["h-8", "w-8", "p-0"],
} as const;

describe("Button sizes (FND-AC-07, FND-AC-08)", () => {
  for (const [size, expected] of Object.entries(MOUSE_SIZES)) {
    test(`${size} keeps its mouse size and is 44px on a coarse pointer`, () => {
      const classes = classesOf(size as keyof typeof MOUSE_SIZES);
      for (const className of expected) expect(classes).toContain(className);
      expect(classes).toContain("pointer-coarse:min-h-[44px]");
      expect(classes).toContain("pointer-coarse:min-w-[44px]");
      expect(classes.filter((name) => /^min-[hw]-/.test(name))).toEqual([]);
    });
  }

  test("cell has no minimum size on any pointer", () => {
    const classes = classesOf("cell");
    expect(classes.some((name) => name.startsWith("pointer-coarse:"))).toBe(
      false,
    );
    expect(classes).toContain("min-h-0");
    expect(classes).toContain("min-w-0");
  });
});
