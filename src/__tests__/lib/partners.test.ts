import { describe, expect, it, vi } from "vitest";

vi.mock("emdash", () => ({}));
const { adaptPartner } = await import("../../lib/partners");

const partner = (data: Record<string, unknown>) =>
  adaptPartner({ id: "p", data: { title: "A School", ...data } });

describe("partners", () => {
  it("names a partner only with permission", () => {
    expect(partner({ permission: true })?.name).toBe("A School");
    expect(partner({ permission: 1 })?.name).toBe("A School");
    for (const permission of [undefined, null, false, 0, "", "false", "yes"]) {
      expect(partner({ permission }), String(permission)).toBeNull();
    }
  });

  it("links only to web addresses", () => {
    const website = (value: string) =>
      partner({ permission: true, website: value })?.website;
    expect(website("https://school.test")).toBe("https://school.test");
    expect(website("javascript:alert(1)")).toBeUndefined();
    expect(website("school.test")).toBeUndefined();
  });
});
