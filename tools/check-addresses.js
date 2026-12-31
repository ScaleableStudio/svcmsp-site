// Every page must name one address for itself: sitemap, canonical tag and links agree, without .html (Cloudflare Pages
// redirects .html addresses). Usage: node tools/check-addresses.js          the built site/
//                                   node tools/check-addresses.js --live   also asks the live site (read only)
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), site = path.join(root, 'site');
const s = JSON.parse(fs.readFileSync(path.join(root, 'site.json'), 'utf8')), base = `https://${s.host}/`;
const problems = [], read = f => fs.readFileSync(path.join(site, f), 'utf8');
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (locs.length !== s.pages.length) problems.push(`sitemap lists ${locs.length} of ${s.pages.length} pages`);
for (const l of locs) if (/\.html/.test(l)) problems.push('sitemap names a redirecting address: ' + l);
let links = 0;
for (const f of [...s.pages.map(p => p.file), '404.html']) {
  const html = read(f), want = base + (f === 'index.html' ? '' : f.replace(/\.html$/, ''));
  if (f !== '404.html') {
    const own = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]);
    if (own.length !== 1 || own[0] !== want) problems.push(`${f}: canonical is ${own.join(', ') || 'missing'}, expected ${want}`);
    if (!locs.includes(want)) problems.push(`${f}: ${want} is not in the sitemap`);
  }
  for (const [, href] of html.matchAll(/<a\b[^>]*? href="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|#)/.test(href) && !href.startsWith(base)) continue;
    links++;
    const p = new URL(href, base).pathname.slice(1);
    if (/\.html$/.test(p)) problems.push(`${f}: link to a redirecting address ${href}`);
    else if (!fs.existsSync(path.join(site, (p || 'index') + '.html'))) problems.push(`${f}: link to a missing page ${href}`);
  }
}
(async () => {
  if (process.argv.includes('--live')) for (const l of locs) {
    const r = await fetch(l, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
    const own = ((await r.text()).match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    if (r.status !== 200 || own !== l) problems.push(`live ${l}: status ${r.status}, canonical ${own || 'none'}`);
  }
  console.log(problems.length ? 'PROBLEMS\n  ' + [...new Set(problems)].join('\n  ') : `addresses agree: ${locs.length} pages, ${links} internal links`);
  process.exit(problems.length ? 1 : 0);
})();
