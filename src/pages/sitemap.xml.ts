import type { APIRoute } from "astro";
import { loadPosts } from "../lib/cms";
import { loadExplorations } from "../lib/explorations";
import { loadProgrammes } from "../lib/programmes";
import { absoluteUrl, sitePages } from "../lib/site-pages";

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const GET: APIRoute = async () => {
  const [{ posts, ...articles }, { studios, ...exploration }, { programmes, ...programme }] =
    await Promise.all([loadPosts(), loadExplorations(), loadProgrammes()]);
  // A sitemap with pages missing tells search engines they are gone.
  if (articles.failed || exploration.failed || programme.failed) {
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { "Retry-After": "300" },
    });
  }

  const entries: { path: string; modified?: Date }[] = [
    ...sitePages.map(({ path }) => ({ path })),
    ...studios.map(({ slug }) => ({ path: `/explorations/${slug}` })),
    ...(programmes.length > 0 ? [{ path: "/programmes" }] : []),
    ...programmes.map(({ slug }) => ({ path: `/programmes/${slug}` })),
    ...posts.map((post) => ({
      path: `/thinking/${post.id}`,
      modified: post.data.updatedAt ?? post.data.publishDate,
    })),
  ];
  const urls = entries
    .map(({ path, modified }) => {
      const lastmod = modified
        ? `<lastmod>${modified.toISOString()}</lastmod>`
        : "";
      return `  <url><loc>${escapeXml(absoluteUrl(path))}</loc>${lastmod}</url>`;
    })
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
