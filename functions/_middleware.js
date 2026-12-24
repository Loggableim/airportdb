// www -> apex 301 redirect for world-airport-database.com
//
// Prerequisite (Cloudflare dashboard, not code):
//   www.world-airport-database.com must be added as a Custom Domain
//   to the Cloudflare Pages project "airportdb"
//   (Workers & Pages -> airportdb -> Custom domains -> Set up a domain).
//   The Porkbun DNS record already points www (CNAME) to
//   airportdb.pages.dev; do not change DNS. Without the Custom Domain
//   step, HTTPS to www fails at the TLS handshake and this middleware
//   never runs.
//
// Deploy note: deploy.sh runs `wrangler pages deploy dist/` from the
// repo root, so Wrangler picks up this functions/ directory alongside
// dist/. Apex and *.pages.dev hosts are not redirected (hostname check).

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "www.world-airport-database.com") {
    url.hostname = "world-airport-database.com";
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
