import type { APIRoute } from "astro";
import { extractPlainText } from "emdash";
import { loadPosts } from "../lib/cms";
import { loadProgrammes } from "../lib/programmes";
import { searchDocuments, type SearchDocument } from "../lib/search";
import { sitePages } from "../lib/site-pages";
import { loadStudios } from "../lib/studios";

const CACHE_MS = 30_000;
let cached: { documents: SearchDocument[]; expires: number } | undefined;

async function getDocuments(): Promise<SearchDocument[]> {
  if (cached && cached.expires > Date.now()) return cached.documents;

  const [articles, studio, programme] = await Promise.all([
    loadPosts(),
    loadStudios(),
    loadProgrammes(),
  ]);
  const failed = articles.failed || studio.failed || programme.failed;
  const documents: SearchDocument[] = [
    ...sitePages.map((page) => ({ ...page, kind: "Page" as const })),
    ...studio.studios.map((item) => ({
      path: "/studios",
      title: item.title,
      description: item.question || item.studentWork,
      kind: "Studio" as const,
      text: [item.verb, item.action, item.studentWork].join(" "),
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
