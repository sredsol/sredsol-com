import { describe, expect, it } from "vitest";
import {
  LIMITS,
  TOPICS,
  createRateLimiter,
  formatEnquiry,
  isOwnForm,
  parseEnquiry,
  visitorAddress,
} from "../../lib/enquiry";

const valid = {
  name: "Asha Rao",
  email: "asha@school.org",
  organisation: "",
  topic: "partnership",
  message: "First line\r\nSecond line",
  privacy: "on",
  website: "",
};
const parse = (changes: Record<string, string> = {}, without?: string) => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...valid, ...changes })) {
    if (key !== without) form.set(key, value);
  }
  return parseEnquiry(form, TOPICS);
};

describe("parseEnquiry", () => {
  it("accepts a complete message and keeps its line breaks", () => {
    const { enquiry, errors, isBot } = parse();
    expect(errors).toEqual({});
    expect(isBot).toBe(false);
    expect(enquiry.message).toBe("First line\nSecond line");
  });

  it("keeps school details only for a proposal request", () => {
    expect(parse({ topic: "school", grades: "6 to 8" }).enquiry.grades).toBe(
      "6 to 8",
    );
    expect(parse({ grades: "6 to 8" }).enquiry.grades).toBe("");
    expect(
      parse({ topic: "school", grades: "x".repeat(LIMITS.grades + 1) }).errors
        .grades,
    ).toBeDefined();
  });

  it("names every field that is missing or wrong", () => {
    const { errors } = parseEnquiry(new FormData(), TOPICS);
    expect(Object.keys(errors).sort()).toEqual([
      "email",
      "message",
      "name",
      "privacy",
      "topic",
    ]);
    expect(parse({ topic: "made-up" }).errors.topic).toBeDefined();
    expect(parse({}, "privacy").errors.privacy).toBeDefined();
  });

  it("rejects addresses that could reach someone else", () => {
    for (const email of [
      "asha",
      "asha@school",
      "a@b.org,c@d.org",
      "A <a@b.org>",
      "a@b.org\nBcc: c@d.org",
    ]) {
      expect(parse({ email }).errors.email, email).toBeDefined();
    }
  });

  it("keeps single-line fields on one line", () => {
    const { enquiry } = parse({ name: "Asha\r\nBcc: x@y.org" });
    expect(formatEnquiry(enquiry, "Partnership").subject).not.toMatch(/[\r\n]/);
  });

  it("counts a line break as one character, like the browser does", () => {
    const message = "a\r\n".repeat(LIMITS.message / 2);
    expect(parse({ message }).errors.message).toBeUndefined();
    const tooLong = "a".repeat(LIMITS.message + 1);
    expect(parse({ message: tooLong }).errors.message).toBeDefined();
  });

  it("spots programs that fill in the hidden field", () => {
    expect(parse({ website: "https://spam.test" }).isBot).toBe(true);
  });
});

describe("isOwnForm", () => {
  it("only accepts forms sent from this host", () => {
    const from = (origin?: string) =>
      isOwnForm(new Headers(origin ? { origin } : {}), "new.sredsol.com");
    expect(from("https://new.sredsol.com")).toBe(true);
    expect(from("https://evil.test")).toBe(false);
    expect(from("null")).toBe(false);
    expect(from()).toBe(false);
  });
});

describe("visitorAddress", () => {
  it("uses the entry the proxy added, not one the visitor made up", () => {
    const headers = new Headers({ "x-forwarded-for": "1.1.1.1, 203.0.113.9" });
    expect(visitorAddress(headers, "10.0.0.2")).toBe("203.0.113.9");
    expect(visitorAddress(new Headers(), "10.0.0.2")).toBe("10.0.0.2");
  });
});

describe("createRateLimiter", () => {
  it("limits each key and recovers after the window", () => {
    const allow = createRateLimiter(2, 1000);
    expect([allow("a", 0), allow("a", 1), allow("a", 2)]).toEqual([
      true,
      true,
      false,
    ]);
    expect(allow("b", 2)).toBe(true);
    expect(allow("a", 1001)).toBe(true);
  });
});
