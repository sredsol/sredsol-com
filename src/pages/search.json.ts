import type { APIRoute } from "astro";
import { extractPlainText } from "emdash";
import { loadPosts } from "../lib/cms";
import { loadExplorations } from "../lib/explorations";
import { loadProgrammes } from "../lib/programmes";
import { searchDocuments, type SearchDocument } from "../lib/search";
import { programmesPage, sitePages } from "../lib/site-pages";

const CACHE_MS = 30_000;
let cached: { documents: SearchDocument[]; expires: number } | undefined;

async function getDocuments(): Promise<SearchDocument[]> {
  if (cached && cached.expires > Date.now()) return cached.documents;

  const [articles, exploration, programme] = await Promise.all([
    loadPosts(),
    loadExplorations(),
    loadProgrammes(),
  ]);
  const failed = articles.failed || exploration.failed || programme.failed;
  const documents: SearchDocument[] = [
    ...(programme.programmes.length > 0
      ? [...sitePages, programmesPage]
      : sitePages
    ).map((page) => ({ ...page, kind: "Page" as const })),
    ...exploration.studios.map((studio) => ({
      path: `/explorations/${studio.slug}`,
      title: studio.title,
      description: studio.description,
      kind: "Studio" as const,
      text: [
        studio.domain,
        ...studio.technologies,
        extractPlainText(studio.content as never),
      ].join(" "),
    })),
    ...programme.programmes.map((item) => ({
      path: `/programmes/${item.slug}`,
      title: item.title,
      description: item.description,
      kind: "Programme" as const,
      text: [
        item.audience,
        ...item.included,
        extractPlainText(item.content as never),
      ].join(" "),
    })),
    ...articles.posts.map((post) => ({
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
