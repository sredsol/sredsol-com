/** Services and programmes, from the CMS collection "programmes". */
import { getEmDashCollection, getEmDashEntry } from "emdash";
import {
  asNames,
  asPortableBlocks,
  asString,
  checkEntryError,
  type PortableBlock,
  type RawEntry,
} from "./cms";

export interface Programme {
  slug: string;
  title: string;
  description: string;
  audience?: string;
  included: string[];
  steps: { title: string; description: string }[];
  order: number;
  content: PortableBlock[];
}

function adaptProgramme(entry: RawEntry): Programme {
  const d = entry.data;
  return {
    slug: entry.id,
    title: asString(d.title),
    description: asString(d.description),
    audience: asString(d.audience) || undefined,
    included: asNames(d.included),
    steps: Array.isArray(d.steps)
      ? (d.steps as Record<string, unknown>[]).map((step) => ({
          title: asString(step.title),
          description: asString(step.description),
        }))
      : [],
    order: typeof d.order === "number" ? d.order : Number.MAX_SAFE_INTEGER,
    content: asPortableBlocks(d.content),
  };
}

/** Published programmes in display order. Never throws; failures are logged and flagged. */
export async function loadProgrammes(): Promise<{
  programmes: Programme[];
  failed: boolean;
}> {
  try {
    const { entries, error } = await getEmDashCollection("programmes", {
      status: "published",
      limit: 100,
    });
    if (error) throw error;
    const programmes = entries
      .map((entry) => adaptProgramme(entry as RawEntry))
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    return { programmes, failed: false };
  } catch (error) {
    console.error("[cms] could not load programmes:", error);
    return { programmes: [], failed: true };
  }
}

/** A single published programme, or null when there is none with this slug. */
export async function getProgramme(slug: string): Promise<Programme | null> {
  const { entry, error } = await getEmDashEntry("programmes", slug);
  checkEntryError(`programme "${slug}"`, error);
  return entry ? adaptProgramme(entry as RawEntry) : null;
}
