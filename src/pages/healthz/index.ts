import type { APIRoute } from "astro";
import { getEmDashCollection } from "emdash";

/**
 * Says whether the site can serve its content. Public pages answer 200 even
 * when the CMS did not start, and it can then still read the database. EmDash
 * sets `locals.emdash` only after a full start.
 */
export const GET: APIRoute = async ({ locals }) => {
  let ok = false;
  try {
    const { entries, error } = await getEmDashCollection("pages", { limit: 1 });
    if (error) throw error;
    ok = entries.length > 0 && "emdash" in locals;
  } catch (error) {
    console.error("[healthz] the CMS can't be read:", error);
  }
  return new Response(ok ? "ok\n" : "unavailable\n", {
    status: ok ? 200 : 503,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
  });
};
