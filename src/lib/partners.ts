/** Partners named on /partnerships, from the CMS collection "partners". */
import { getEmDashCollection, type ImageValue } from "emdash";
import { asImage, asString, type RawEntry } from "./cms";

export interface Partner {
  name: string;
  kind: string;
  stage: string;
  summary: string;
  logo?: ImageValue;
  website?: string;
  order: number;
}

/** Only a normal web address may become a link. */
function webAddress(value: unknown): string | undefined {
  const text = asString(value).trim();
  return /^https?:\/\//i.test(text) && URL.canParse(text) ? text : undefined;
}

/**
 * Null without permission, so that publishing an entry is never enough to name
 * a partner.
 */
export function adaptPartner({ data }: RawEntry): Partner | null {
  const name = asString(data.title).trim();
  // SQLite keeps a ticked box as 1.
  if (!name || (data.permission !== true && data.permission !== 1)) return null;
  return {
    name,
    kind: asString(data.kind),
    stage: asString(data.stage),
    summary: asString(data.summary),
    logo: asImage(data.logo),
    website: webAddress(data.website),
    order: typeof data.order === "number" ? data.order : Number.MAX_SAFE_INTEGER,
  };
}

/** Partners who agreed to be named, in display order. Never throws. */
export async function loadPartners(): Promise<Partner[]> {
  try {
    const { entries, error } = await getEmDashCollection("partners", {
      status: "published",
      limit: 100,
    });
    if (error) throw error;
    return entries
      .map((entry) => adaptPartner(entry as RawEntry))
      .filter((partner) => partner !== null)
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  } catch (error) {
    console.error("[cms] could not load partners:", error);
    return [];
  }
}
