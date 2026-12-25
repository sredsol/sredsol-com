import type { APIRoute } from "astro";
import { loadPosts } from "../lib/cms";
import { getAllExplorations } from "../lib/explorations";
import { searchDocuments, type SearchDocument } from "../lib/search";
import { sitePages } from "../lib/site-pages";

const CACHE_MS = 30_000;
let cached: { documents: SearchDocument[]; expires: number } | undefined;

async function getDocuments(): Promise<SearchDocument[]> {
  if (cached && cached.expires > Date.now()) return cached.documents;

  const { posts, failed } = await loadPosts();
  const documents: SearchDocument[] = [
    ...sitePages.map((page) => ({ ...page, kind: "Page" as const })),
    ...getAllExplorations().map((studio) => ({
      path: `/explorations/${studio.slug}`,
      title: studio.title,
      description: studio.description,
      kind: "Studio" as const,
      text: [studio.domain, ...studio.technologies].join(" "),
    })),
    ...posts.map((post) => ({
      path: `/thinking/${post.id}`,
      title: post.data.title,
      description: post.data.description,
      kind: "Article" as const,
      text: [post.data.author, ...post.data.tags, post.body].join(" "),
    })),
  ];
  // Don't keep an incomplete index after the CMS recovers.
  if (!failed) cached = { documents, expires: Date.now() + CACHE_MS };
  return documents;
}

export const GET: APIRoute = async ({ url }) => {
  const results = searchDocuments(
    await getDocuments(),
    url.searchParams.get("q") ?? "",
  );
  return Response.json(
    { results },
    { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  );
};
