import { describe, expect, it, vi } from "vitest";

vi.mock("emdash", () => ({}));
const { toSections } = await import("../../lib/cms");

const block = (style: string, text: string) => ({
  _type: "block",
  style,
  children: [{ text }],
});

describe("toSections", () => {
  it("groups text under its headings and drops nothing", () => {
    const [before, first, second] = toSections([
      block("normal", "before"),
      block("h2", "One"),
      block("normal", "intro"),
      block("h3", "Small"),
      block("normal", "inside"),
      block("h2", "Two"),
    ]);
    expect(before.intro).toHaveLength(1);
    expect(first.heading).toBe("One");
    expect(first.intro).toHaveLength(1);
    expect(first.groups).toEqual([
      { heading: "Small", blocks: [block("normal", "inside")] },
    ]);
    expect(second.groups).toEqual([]);
  });
});
