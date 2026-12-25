import {
  defaultExplorations,
  type ExplorationRecord,
} from "../emdash/sredsol-explorations";

export type { ExplorationRecord as ExplorationEntry };

/**
 * The studio catalogue. It lives in code until Phase 2 moves it into the CMS.
 */
export function getAllExplorations(): ExplorationRecord[] {
  return [...defaultExplorations].sort((a, b) => a.order - b.order);
}

export function getExplorationBySlug(slug: string): ExplorationRecord | null {
  return defaultExplorations.find((exp) => exp.slug === slug) ?? null;
}
