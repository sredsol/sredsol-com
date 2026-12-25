/** Studios, from the CMS collection "explorations". */
import { getEmDashCollection, getEmDashEntry, getEmDashReferences } from "emdash";
import {
  adaptPost,
  asNames,
  asPortableBlocks,
  asString,
  checkEntryError,
  type PortableBlock,
  type Post,
  type RawEntry,
} from "./cms";

export type Domain = "computation" | "physical" | "observation" | "learning";

/** CMS option → how the site shows it. */
const DOMAINS: Record<string, { domain: Domain; label: string }> = {
  Computation: { domain: "computation", label: "COMPUTATION // 01" },
  "Physical systems": { domain: "physical", label: "PHYSICAL SYSTEMS // 02" },
  Observation: { domain: "observation", label: "OBSERVATION // 03" },
  Learning: { domain: "learning", label: "LEARNING // 04" },
};

/** CMS option → the drawing in StudioPreview.astro. */
const SCENES: Record<string, string> = {
  Circuit: "CIRCUIT-SIM-01",
  "Knowledge graph": "COGNITIVE-GRAPH-02",
  Signal: "TELEMETRY-STREAM-03",
  Topology: "TOPOLOGY-VIZ-04",
};

export interface Exploration {
  slug: string;
  title: string;
  description: string;
  domain: Domain;
  domainLabel: string;
  /** Live, Beta or Research; unset until someone confirms it. */
  stage?: string;
  publicUrl?: string;
  sceneId: string;
  actionPipeline?: string;
  explores?: string;
  connects: string[];
  technologies: string[];
  featured: boolean;
  order: number;
  content: PortableBlock[];
}

export interface LinkedExploration extends Exploration {
  companion?: string;
  /** Published related articles only. */
  articles: Post[];
}

export function adaptExploration(entry: RawEntry): Exploration {
  const d = entry.data;
  const { domain, label } =
    DOMAINS[asString(d.domain)] ?? DOMAINS.Computation;
  return {
    slug: entry.id,
    title: asString(d.title),
    description: asString(d.description),
    domain,
    domainLabel: label,
    stage: asString(d.stage) || undefined,
    publicUrl: asString(d.public_url) || undefined,
    sceneId: SCENES[asString(d.scene)] ?? SCENES.Topology,
    actionPipeline: asString(d.method) || undefined,
    explores: asString(d.explores) || undefined,
    connects: asNames(d.connects),
    technologies: asNames(d.technologies),
    featured: Boolean(d.featured),
    order: typeof d.order === "number" ? d.order : Number.MAX_SAFE_INTEGER,
    content: asPortableBlocks(d.content),
  };
}

export interface ExplorationList {
  studios: Exploration[];
  /** True when the CMS failed, so callers can tell an outage from "none yet". */
  failed: boolean;
}

/** Published studios in display order. Never throws; failures are logged and flagged. */
export async function loadExplorations(): Promise<ExplorationList> {
  try {
    const { entries, error } = await getEmDashCollection("explorations", {
      status: "published",
      limit: 100,
    });
    if (error) throw error;
    const studios = entries
      .map((entry) => adaptExploration(entry as RawEntry))
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    return { studios, failed: false };
  } catch (error) {
    console.error("[cms] could not load studios:", error);
    return { studios: [], failed: true };
  }
}

/** A single published studio, or null when there is none with this slug. */
export async function getExploration(
  slug: string,
): Promise<Exploration | null> {
  const { entry, error } = await getEmDashEntry("explorations", slug);
  checkEntryError(`studio "${slug}"`, error);
  return entry ? adaptExploration(entry as RawEntry) : null;
}

/** Published entries linked through a reference field. Logs failures and returns none. */
async function loadReferences(collection: string, slug: string, field: string) {
  const { entries, error } = await getEmDashReferences(collection, slug, field, {
    limit: 50,
  });
  if (error) {
    console.error(`[cms] could not load ${field} of "${slug}":`, error);
  }
  return entries as RawEntry[];
}

/** Adds the companion studio and related articles an editor picked. */
export async function withLinks(
  studio: Exploration,
): Promise<LinkedExploration> {
  const [companions, articles] = await Promise.all([
    loadReferences("explorations", studio.slug, "companion"),
    loadReferences("explorations", studio.slug, "related_articles"),
  ]);
  return {
    ...studio,
    companion: asString(companions[0]?.data.title) || undefined,
    articles: articles.map(adaptPost),
  };
}

/** Published studios linked to an article, from either side of the link. */
export async function getArticleStudios(slug: string): Promise<Exploration[]> {
  const entries = await loadReferences("posts", slug, "related_studios");
  return entries.map(adaptExploration).sort((a, b) => a.order - b.order);
}
