import type { APIRoute } from "astro";
import { getPostEntry } from "../../../lib/cms";
import {
  PAGE_POLICY,
  findPage,
  toDocument,
} from "../../../plugins/interactives/page";

/** An interactive page from a published article, or from a draft in preview. */
export const GET: APIRoute = async ({ params, rewrite }) => {
  const detail = await getPostEntry(params.article ?? "");
  const page = detail && findPage(detail.content, params.key ?? "");
  if (!page) return rewrite("/404");
  return new Response(toDocument(page), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // The security middleware keeps this policy instead of the site's own.
      "Content-Security-Policy": PAGE_POLICY,
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
};
