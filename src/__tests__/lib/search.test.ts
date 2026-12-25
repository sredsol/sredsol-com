import { describe, expect, it } from "vitest";
import { searchDocuments, type SearchDocument } from "../../lib/search";

const documents: SearchDocument[] = [
  { path: "/a", title: "Lab", description: "Oscilloscope", kind: "Page" },
  {
    path: "/b",
    title: "Observation Studio",
    description: "Sensors",
    kind: "Studio",
    text: "lab café",
  },
];
const paths = (query: string) =>
  searchDocuments(documents, query).map(({ path }) => path);

describe("searchDocuments", () => {
  it("ranks title matches above body matches", () => {
    expect(paths("lab")).toEqual(["/a", "/b"]);
  });

  it("requires every word and ignores case and accents", () => {
    expect(paths("SENSORS cafe")).toEqual(["/b"]);
    expect(paths("lab missing")).toEqual([]);
  });

  it("returns nothing for an empty query and never exposes body text", () => {
    expect(paths("  ")).toEqual([]);
    expect(searchDocuments(documents, "observation")[0]).not.toHaveProperty(
      "text",
    );
  });
});
