// Forwards the old address to the primary domain with a 301 (Ken 2026-12-19, "go on step 6").
// Runs on the Cloudflare Pages copy only (wrangler picks up ./functions on `pages deploy`); GitHub Pages ignores it.
// Keep PRIMARY in step with "host" in site.json.
const OLD_HOSTS = ['svcmsp.scalablestudio.online'];
const PRIMARY = 'sovereignvanguardcmsp.com';

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (OLD_HOSTS.includes(url.hostname)) {
    return Response.redirect(`https://${PRIMARY}${url.pathname}${url.search}`, 301);
  }
  return next();
}
