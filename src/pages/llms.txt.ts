import type { APIRoute } from "astro";
import { siteConfig } from "../config/site.config";
import { loadPosts } from "../lib/cms";
import { loadExplorations } from "../lib/explorations";
import { loadProgrammes } from "../lib/programmes";
import { absoluteUrl, programmesPage, sitePages } from "../lib/site-pages";

const line = (title: string, path: string, description: string) =>
  `- [${title}](${absoluteUrl(path)}): ${description}`;

export const GET: APIRoute = async () => {
  const [{ posts }, { studios }, { programmes }] = await Promise.all([
    loadPosts(),
    loadExplorations(),
    loadProgrammes(),
  ]);
  const pages =
    programmes.length > 0 ? [...sitePages, programmesPage] : sitePages;
  const sections = [
    `# ${siteConfig.name}\n\n> ${siteConfig.description}`,
    `## Pages\n\n${pages.map((p) => line(p.title, p.path, p.description)).join("\n")}`,
  ];
  if (studios.length > 0) {
    sections.push(
      `## Studios\n\n${studios
        .map((s) => line(s.title, `/explorations/${s.slug}`, s.description))
        .join("\n")}`,
    );
  }
  if (programmes.length > 0) {
    sections.push(
      `## Programmes\n\n${programmes
        .map((p) => line(p.title, `/programmes/${p.slug}`, p.description))
        .join("\n")}`,
    );
  }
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
