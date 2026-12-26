/**
 * EmDash content access layer: queries the CMS at request time and adapts each
 * entry into the shape the components expect.
 */
import {
  getEmDashCollection,
  getEmDashEntry,
  extractPlainText,
  type ImageValue,
} from "emdash";
import type { Locale } from "./site-config";
import { withoutMathSigns } from "./math";
import { slugify } from "./utils";

export interface PortableBlock {
  _type: string;
  [key: string]: unknown;
}

export interface PostHeading {
  depth: number;
  slug: string;
  text: string;
}

export interface Post {
  id: string;
  /** Plain text of the article, for search and reading time. */
  body: string;
  data: {
    title: string;
    description: string;
    locale: Locale;
    publishDate: Date;
    updatedAt?: Date;
    featured: boolean;
    tags: string[];
    author: string;
    svgSlug?: string;
    /** Essay, Report, Curriculum or News. */
    type?: string;
    coverImage?: ImageValue;
    attachmentUrl?: string;
    faqs?: { question: string; answer: string }[];
  };
}

export interface RawEntry {
  id: string;
  data: Record<string, unknown>;
}

function toDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(0);
}

export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function blockText(block: PortableBlock): string {
  const children = (block as { children?: Array<{ text?: unknown }> }).children;
  if (!Array.isArray(children)) return "";
  return children
    .map((child) => (typeof child?.text === "string" ? child.text : ""))
    .join("");
}

/**
 * An uploaded picture, or undefined when the field is empty. `alt` is the
 * description typed next to it; without one, the picture keeps its own.
 */
export function asImage(value: unknown, alt?: unknown): ImageValue | undefined {
  if (!value || typeof value !== "object") return undefined;
  const image = value as ImageValue;
  return { ...image, alt: asString(alt).trim() || image.alt };
}

/** Values of a repeater whose items have a single "name" field. */
export function asNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return (value as { name?: unknown }[])
    .map((item) => asString(item?.name))
    .filter(Boolean);
}

/** Items of a repeater, keeping only the named text fields. */
export function asItems<Key extends string>(
  value: unknown,
  keys: readonly Key[],
): Record<Key, string>[] {
  if (!Array.isArray(value)) return [];
  return (value as Record<string, unknown>[]).map(
    (item) =>
      Object.fromEntries(
        keys.map((key) => [key, asString(item?.[key])]),
      ) as Record<Key, string>,
  );
}

export function asPortableBlocks(value: unknown): PortableBlock[] {
  return Array.isArray(value) ? (value as PortableBlock[]) : [];
}

/** Derive a table-of-contents heading list from Portable Text blocks. */
export function extractHeadings(blocks: PortableBlock[]): PostHeading[] {
  const headings: PostHeading[] = [];
  for (const block of blocks) {
    if ((block as { _type?: string })._type !== "block") continue;
    const style = (block as { style?: string }).style;
    if (!style || !/^h[1-6]$/.test(style)) continue;
    const text = blockText(block).trim();
    if (!text) continue;
    headings.push({ depth: Number(style.slice(1)), slug: slugify(text), text: withoutMathSigns(text) });
  }
  return headings;
}

/** Slug/anchor id for a Portable Text heading block (matches extractHeadings). */
export function headingId(block: PortableBlock): string {
  return slugify(blockText(block).trim());
}

/** Address of an uploaded file, or undefined when nothing was uploaded. */
function fileUrl(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  const file = value as { url?: string; meta?: { storageKey?: unknown } };
  const key = file.meta?.storageKey;
  return typeof key === "string" && key
    ? `/_emdash/api/media/file/${key}`
    : file.url;
}

export function adaptPost(entry: RawEntry): Post {
  const d = entry.data ?? {};
  const content = d.content;
  const body =
    typeof content === "string"
      ? content
      : withoutMathSigns(extractPlainText(asPortableBlocks(content) as never));

  return {
    id: entry.id,
    body,
    data: {
      title: asString(d.title),
      description: asString(d.description),
      locale: "en",
      // Editors may leave the date empty; then it is the day they published.
      publishDate: toDate(d.publish_date || d.publishedAt || d.createdAt),
      updatedAt: d.updatedAt ? toDate(d.updatedAt) : undefined,
      featured: Boolean(d.featured),
      tags: Array.isArray(d.tags) ? (d.tags as string[]) : [],
      author: asString(d.author, "SREDSOL"),
      type: asString(d.article_type) || undefined,
      coverImage: asImage(d.cover_image),
      attachmentUrl: fileUrl(d.attachment),
      svgSlug: typeof d.svg_slug === "string" ? d.svg_slug : undefined,
      faqs: Array.isArray(d.faqs)
        ? (d.faqs as { question: string; answer: string }[])
        : undefined,
    },
  };
}

/** The CMS could not be read. Pages answer 503 instead of pretending it is empty. */
export class CmsUnavailableError extends Error {
  constructor(what: string, cause: unknown) {
    super(`CMS unavailable while loading ${what}`, { cause });
    this.name = "CmsUnavailableError";
  }
}

/** EmDash reports a missing entry as an error, so tell it apart from an outage. */
export function checkEntryError(what: string, cause: Error | undefined) {
  if (!cause || cause.name === "LiveEntryNotFoundError") return;
  console.error(`[cms] could not load ${what}:`, cause);
  throw new CmsUnavailableError(what, cause);
}

export interface PostList {
  posts: Post[];
  /** True when the CMS failed, so callers can tell an outage from "none yet". */
  failed: boolean;
}

/** Published articles, newest first. Never throws; failures are logged and flagged. */
export async function loadPosts(): Promise<PostList> {
  try {
    const { entries, error } = await getEmDashCollection("posts", {
      status: "published",
      limit: 500,
    });
    if (error) throw error;
    const posts = entries
      .map((entry) => adaptPost(entry as RawEntry))
      .sort(
        (a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime(),
      );
    return { posts, failed: false };
  } catch (error) {
    console.error("[cms] could not load articles:", error);
    return { posts: [], failed: true };
  }
}

export interface PostDetail {
  post: Post;
  content: PortableBlock[];
  headings: PostHeading[];
}

/** A single published article, or null when there is none with this slug. */
export async function getPostEntry(slug: string): Promise<PostDetail | null> {
  const { entry, error } = await getEmDashEntry("posts", slug);
  checkEntryError(`article "${slug}"`, error);
  if (!entry) return null;
  const raw = entry as RawEntry;
  const content = asPortableBlocks(raw.data?.content);
  return { post: adaptPost(raw), content, headings: extractHeadings(content) };
}

export interface PageStep {
  title: string;
  description: string;
  /** What the school does in this step; empty on most pages. */
  school: string;
}

export interface CmsPage {
  id: string;
  data: {
    slug: string;
    title: string;
    description?: string;
    hero: { title?: string; subtitle?: string } | null;
    /** The large picture at the top. */
    picture?: ImageValue;
    caption: string;
    isLegal: boolean;
    steps: PageStep[];
    questions: { question: string; answer: string }[];
  };
  content: PortableBlock[];
}

function adaptPage(entry: RawEntry): CmsPage {
  const d = entry.data ?? {};

  const heroTitle = asString(d.hero_title);
  const heroSubtitle = asString(d.hero_subtitle);
  const hero =
    heroTitle || heroSubtitle
      ? { title: heroTitle || undefined, subtitle: heroSubtitle || undefined }
      : null;

  return {
    id: entry.id,
    data: {
      slug: asString(d.slug, entry.id),
      title: asString(d.title),
      description:
        typeof d.description === "string" ? d.description : undefined,
      hero,
      picture: asImage(d.hero_image, d.hero_alt),
      caption: asString(d.hero_caption),
      isLegal: Boolean(d.is_legal),
      steps: asItems(d.steps, ["title", "description", "school"]),
      questions: asItems(d.questions, ["question", "answer"]),
    },
    content: asPortableBlocks(d.content),
  };
}

/** A single published page by slug. */
export async function getPage(slug: string): Promise<CmsPage | null> {
  const { entry, error } = await getEmDashEntry("pages", slug);
  checkEntryError(`page "${slug}"`, error);
  if (!entry) return null;
  return adaptPage(entry as RawEntry);
}

export interface PageSection {
  heading: string;
  /** Blocks before the first smaller heading. */
  intro: PortableBlock[];
  groups: { heading: string; blocks: PortableBlock[] }[];
}

/** Splits a page's content at its main headings (h2), then at the smaller ones (h3). */
export function toSections(blocks: PortableBlock[]): PageSection[] {
  const sections: PageSection[] = [];
  for (const block of blocks) {
    const style = (block as { style?: string }).style;
    const last = sections.at(-1);
    if (style === "h2") {
      sections.push({ heading: blockText(block).trim(), intro: [], groups: [] });
    } else if (!last) {
      sections.push({ heading: "", intro: [block], groups: [] });
    } else if (style === "h3") {
      last.groups.push({ heading: blockText(block).trim(), blocks: [] });
    } else {
      (last.groups.at(-1)?.blocks ?? last.intro).push(block);
    }
  }
  return sections;
}
