/** LearningOS Studios as ways of exploring, from the CMS collection "studios". */
import { getEmDashCollection, type ImageValue } from "emdash";
import { asImage, asString, type RawEntry } from "./cms";

export interface Studio {
  slug: string;
  title: string;
  /** The way of exploring, as one verb. */
  verb: string;
  question: string;
  action: string;
  emblem: string;
  picture?: ImageValue;
  /** Themes from school pilots; empty for most studios. */
  studentWork: string;
  credits: string;
  order: number;
}

function adaptStudio(entry: RawEntry): Studio {
  const d = entry.data;
  return {
    slug: entry.id,
    title: asString(d.title),
    verb: asString(d.verb),
    question: asString(d.question),
    action: asString(d.action),
    emblem: asString(d.emblem),
    picture: asImage(d.picture, d.picture_alt),
    studentWork: asString(d.student_work),
    credits: asString(d.credits),
    order: typeof d.order === "number" ? d.order : Number.MAX_SAFE_INTEGER,
  };
}

/** Published studios in display order. Never throws; failures are logged and flagged. */
export async function loadStudios(): Promise<{
  studios: Studio[];
  failed: boolean;
}> {
  try {
    const { entries, error } = await getEmDashCollection("studios", {
      status: "published",
      limit: 100,
    });
    if (error) throw error;
    const studios = entries
      .map((entry) => adaptStudio(entry as RawEntry))
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
    return { studios, failed: false };
  } catch (error) {
    console.error("[cms] could not load studios:", error);
    return { studios: [], failed: true };
  }
}
