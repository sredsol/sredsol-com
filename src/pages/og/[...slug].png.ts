import type { APIRoute } from "astro";
import { getPostEntry } from "../../lib/cms";
import { getExploration } from "../../lib/explorations";
import { getProgramme } from "../../lib/programmes";
import { buildOGResponse, buildOGSVG } from "../../lib/og";
import { programmesPage, sitePages } from "../../lib/site-pages";

/** Social images: /og/home.png, /og/research.png, /og/explorations/<slug>.png … */
async function resolveMeta(slug: string) {
  const [section, id] = slug.split("/");
  if (section === "thinking" && id) {
    return (await getPostEntry(id))?.post.data ?? null;
  }
  if (section === "explorations" && id) return getExploration(id);
  if (section === "programmes") {
    return id ? getProgramme(id) : programmesPage;
  }
  const path = slug === "home" ? "/" : `/${slug}`;
  return sitePages.find((page) => page.path === path) ?? null;
}

export const GET: APIRoute = async ({ params }) => {
  const meta = await resolveMeta(params.slug ?? "");
  if (!meta) return new Response("Not found", { status: 404 });
  return buildOGResponse(
    buildOGSVG({ title: meta.title, description: meta.description }),
  );
};
