import { describe, expect, it } from "vitest";
import { isIndexableHost, requestHostname } from "../../lib/indexing";

describe("search indexing by host", () => {
  it("allows only the production domain", () => {
    expect(isIndexableHost("sredsol.com")).toBe(true);
    expect(isIndexableHost("www.sredsol.com")).toBe(true);
    for (const host of ["new.sredsol.com", "localhost", "", "sredsol.com.example.org"])
      expect(isIndexableHost(host)).toBe(false);
  });

  it("prefers the host the proxy forwards and ignores the port", () => {
    const headers = new Headers({ host: "app:4321", "x-forwarded-host": "New.sredsol.com:443" });
    expect(requestHostname(headers)).toBe("new.sredsol.com");
    expect(requestHostname(new Headers({ host: "sredsol.com:4321" }))).toBe("sredsol.com");
  });
});
