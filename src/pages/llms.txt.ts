import type { APIRoute } from "astro";
import { siteConfig } from "../config/site.config";
import { loadPosts } from "../lib/cms";
import { getAllExplorations } from "../lib/explorations";
import { absoluteUrl, sitePages } from "../lib/site-pages";

const line = (title: string, path: string, description: string) =>
  `- [${title}](${absoluteUrl(path)}): ${description}`;

export const GET: APIRoute = async () => {
  const { posts } = await loadPosts();
  const sections = [
    `# ${siteConfig.name}\n\n> ${siteConfig.description}`,
    `## Pages\n\n${sitePages.map((p) => line(p.title, p.path, p.description)).join("\n")}`,
    `## Studios\n\n${getAllExplorations()
      .map((s) => line(s.title, `/explorations/${s.slug}`, s.description))
      .join("\n")}`,
  ];
  if (posts.length > 0) {
    sections.push(
      `## Articles\n\n${posts
        .map((p) =>
          line(p.data.title, `/thinking/${p.id}`, p.data.description),
        )
        .join("\n")}`,
    );
  }
  return new Response(`${sections.join("\n\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
