import { siteConfig } from "../config/site.config";

const productionHost = new URL(siteConfig.url).hostname;

/** Hostname the visitor asked for, as reported by the reverse proxy. */
export function requestHostname(headers: Headers): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "";
  return host.split(",")[0].trim().replace(/:\d+$/, "").toLowerCase();
}

/**
 * Only the production domain may appear in search results. Staging, previews
 * and raw IP addresses serve the same pages and must stay out.
 */
export function isIndexableHost(hostname: string): boolean {
  return hostname === productionHost || hostname === `www.${productionHost}`;
}
