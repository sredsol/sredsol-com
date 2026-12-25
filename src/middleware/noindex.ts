import { defineMiddleware } from "astro:middleware";
import { isIndexableHost, requestHostname } from "../lib/indexing";

/**
 * Sends `X-Robots-Tag: noindex` on every host except production.
 *
 * robots.txt must keep allowing crawlers: one that is blocked there never
 * fetches the page, so it never sees this header.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (context.isPrerendered) return response;
  if (!isIndexableHost(requestHostname(context.request.headers))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
});
