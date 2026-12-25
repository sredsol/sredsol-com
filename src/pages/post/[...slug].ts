import type { APIRoute } from "astro";

/**
 * Articles of the personal site that was at sredsol.com before this one. They
 * are on its blog under the same names. The `redirects` in astro.config.ts
 * can't do this: to another site they drop the rest of the address.
 */
export const GET: APIRoute = ({ url }) => {
  const slug = url.pathname.slice("/post".length).replace(/^\/+|\/+$/g, "");
  return new Response(null, {
    status: 301,
    headers: {
      Location: `https://blog.sredsol.com/${slug && `${slug}/`}${url.search}`,
    },
  });
};
