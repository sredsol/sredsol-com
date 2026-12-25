export interface SearchDocument {
  path: string;
  title: string;
  description: string;
  kind: "Page" | "Studio" | "Programme" | "Article";
  /** Extra text that can match but is not shown. */
  text?: string;
}

export type SearchResult = Omit<SearchDocument, "text">;

const normalize = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Every word must match somewhere; title matches rank above description, then body. */
export function searchDocuments(
  documents: SearchDocument[],
  query: string,
  limit = 10,
): SearchResult[] {
  const words = normalize(query).slice(0, 100).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  return documents
    .map((document) => {
      const title = normalize(document.title);
      const description = normalize(document.description);
      const text = normalize(document.text ?? "");
      let score = 0;
      for (const word of words) {
        if (title.includes(word)) score += title.startsWith(word) ? 6 : 5;
        else if (description.includes(word)) score += 2;
        else if (text.includes(word)) score += 1;
        else return { document, score: 0 };
      }
      return { document, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ document: { path, title, description, kind } }) => ({
      path,
      title,
      description,
      kind,
    }));
}
