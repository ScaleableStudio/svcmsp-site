// Builds the Sovereign Vanguard concept site from site.json into site/ (static HTML, no packages).
// Usage: node build.js     (GitHub Actions publishes site/ to Pages; see .github/workflows/pages.yml)
// Images: assets/img/ (made by tools/make-images.js from the vision board). Checks: tools/check.js.
'use strict';
const fs = require('fs');
const path = require('path');
const s = JSON.parse(fs.readFileSync(path.join(__dirname, 'site.json'), 'utf8'));
// node build.js --live-test: the live form and pages, written to .live-test/ (git-ignored, never published), still
// noindex, so tools/check-enquiry.js can test the real enquiry route (#19) before go-live. No gate is skipped for site/.
const LIVE_TEST = process.argv.includes('--live-test');
const formSection = s.pages.flatMap(pg => pg.sections || []).find(x => x.type === 'form');
// Live wording: any page or section may carry "production": { ...keys }, which replace its own keys in a live build
// (the concept keeps its preview wording). The form reads its production block directly.
const overlay = o => {
  if (!o || typeof o !== 'object') return;
  if (!Array.isArray(o) && o.production && o.type !== 'form') Object.assign(o, o.production);
  for (const [k, v] of Object.entries(o)) if (k !== 'production') overlay(v);
};
if (s.concept === false || LIVE_TEST) overlay(s.pages);
if (s.concept === false) {
  const a = s.liveApproval || {};
  if (!/^(Ken|Ann|Marty)$/.test(a.by || '') || !a.date || !a.where) throw new Error('Live build refused: record liveApproval { by, date, where } first (LIVE RULE).');
  const prod = formSection.production;
  if (prod.needsReview && prod.needsReview.length) throw new Error('Live build refused: form wording still needs Ann\'s review: ' + prod.needsReview.join(', ') + ' (site.json form production.needsReview).');
  const holes = JSON.stringify(prod).match(/\[[^\]"]+\]/g);
  if (holes) throw new Error('Live build refused: form wording still has placeholders: ' + holes.join(' '));
  if (!s.enquiry.endpoint) throw new Error('Live build refused: no enquiry endpoint (#19).');
  // Draft notes mark text that is not final (legal pages until #18 review, the security controls list until launch).
  const drafts = s.pages.filter(pg => (pg.sections || []).some(x => x.draft)).map(pg => pg.file);
  if (drafts.length) throw new Error('Live build refused: sections still marked draft on ' + drafts.join(', ') + ' (finalize the text, then remove its "draft" note).');
  if (!/^[0-9a-f]{32}$/.test((s.analytics || {}).token || '')) throw new Error('Live build refused: set analytics.token (Cloudflare Web Analytics site token, #22).');
}
if (LIVE_TEST) s.concept = false;
const noindex = s.concept || LIVE_TEST;
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const p = s.palette;
const img = s.images.set;
const out = path.join(__dirname, LIVE_TEST ? '.live-test' : 'site');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'img'), { recursive: true });
for (const f of fs.readdirSync(path.join(__dirname, 'assets/img'))) fs.copyFileSync(path.join(__dirname, 'assets/img', f), path.join(out, 'img', f));
// Self-hosted typefaces (Ken #11, 2026-11-24): only the files listed in site.json fonts.files, with their OFL texts.
fs.mkdirSync(path.join(out, 'logo'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'assets/logo/crest.svg'), path.join(out, 'logo/crest.svg'));
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
for (const f of s.fonts.files.map(x => x.file).concat(s.fonts.licences)) {
  if (!/^[A-Za-z0-9-]+\.(woff2|txt)$/.test(f)) throw new Error('Invalid font file name ' + f);
  fs.copyFileSync(path.join(__dirname, 'assets/fonts', f), path.join(out, 'fonts', f));
}
const fontFaces = s.fonts.files.map(x => `@font-face{font-family:'${x.family}';font-weight:${x.weight};font-style:normal;font-display:swap;src:url(fonts/${x.file}) format('woff2')}`).join('');
const baseUrl = `https://${s.host}/`;

// ---------- pieces ----------
// SV crest (#10 concept, SV PR #36): assets/logo/crest.svg from tools/import-logo.js; variant in site.json logo.
const [, , vbW, vbH] = s.logo.viewBox[s.logo.variant].split(' ').map(Number);
const markSvg = (cls, label) => `<img${cls ? ` class="${cls}"` : ''} src="logo/crest.svg" width="${vbW}" height="${vbH}" alt="${label ? esc(label) : ''}">`;
const extension = key => img[key].format === 'jpeg' ? 'jpg' : 'webp';
const srcset = key => img[key].widths.map(w => `img/${key}-${w}.${extension(key)} ${w}w`).join(', ');
const pic = (key, sizes, cls = '', eager = false) => {
  const i = img[key], w = i.widths[i.widths.length - 1];
  return `<img class="${cls}" src="img/${key}-${w}.${extension(key)}" srcset="${srcset(key)}" sizes="${sizes}" width="${i.w}" height="${i.h}" alt="${esc(i.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
};
const btn = (l, h, cls = 'btn') => `<a class="${cls}" href="${esc(h)}">${esc(l)}</a>`;
const textLink = l => l ? `<p class="more"><a href="${esc(l.href)}">${esc(l.label)} <span aria-hidden="true">→</span></a></p>` : '';
const head = (eyebrow, h2, intro) => `${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}<h2>${esc(h2)}</h2>${intro ? `<p class="lead">${esc(intro)}</p>` : ''}`;
const ul = list => `<ul class="ticks">${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const cards = (items, cols) => `<div class="grid c${cols || items.length}">${items.map(c => `<div class="card">${c.label ? `<p class="label">${esc(c.label)}</p>` : ''}<h3>${c.href ? `<a href="${esc(c.href)}">${esc(c.title)} <span aria-hidden="true">↗</span></a>` : esc(c.title)}</h3>${c.body ? `<p>${esc(c.body)}</p>` : ''}${c.list ? ul(c.list) : ''}</div>`).join('')}</div>`;
const draft = t => t && s.concept ? `<p class="draft">${esc(t)}</p>` : '';

const sections = {
  intro: x => `<section class="band"><div class="wrap"><div class="intro-copy">${head(x.eyebrow, x.h2)}${x.paras.map(t => `<p class="lead">${esc(t)}</p>`).join('')}</div>${x.cards ? cards(x.cards) : ''}${textLink(x.link)}</div></section>`,
  responsibility: x => `<section class="band alt"><div class="wrap split experience"><div class="split-img">${pic(x.image, '(max-width: 820px) 90vw, 440px')}</div><div>${head(x.eyebrow, x.h2, x.intro)}<dl class="responsibilities">${x.items.map(i => `<div><dt>${esc(i.title)}</dt><dd>${esc(i.body)}</dd></div>`).join('')}</dl>${textLink(x.link)}</div></div></section>`,
  cards: x => `<section class="band${x.dark ? ' dark' : ''}"><div class="wrap">${head(x.eyebrow, x.h2, x.intro)}${draft(x.draft)}${cards(x.cards, x.cols)}${textLink(x.link)}</div></section>`,
  families: x => `<section class="band"><div class="wrap">${head(x.eyebrow, x.h2, x.intro)}${cards(x.items, 2)}</div></section>`,
  steps: x => `<section class="band alt"><div class="wrap">${head(x.eyebrow, x.h2)}<ol class="steps">${x.steps.map((st, i) => `<li><span class="num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h3>${esc(st.title)}</h3><p>${esc(st.body)}</p></li>`).join('')}</ol></div></section>`,
  split: x => `<section class="band dark"><div class="wrap split${x.reverse ? ' rev' : ''}"><div class="split-img">${pic(x.image, '(max-width: 820px) 90vw, 480px')}</div><div>${head(x.eyebrow, x.h2)}${x.paras.map(t => `<p>${esc(t)}</p>`).join('')}${textLink(x.link)}</div></div></section>`,
  // Leadership profile (Ken approved 2026-12-08): portrait, name, role, paragraphs, quote, facts (each fact has one or more values).
  leader: x => `<section class="band leader" id="leadership" aria-labelledby="leader-name"><div class="wrap leader-grid"><figure class="leader-photo">${pic(x.image, '(max-width: 820px) 90vw, 420px')}</figure><div class="leader-copy"><p class="eyebrow">${esc(x.eyebrow)}</p><h2 id="leader-name">${esc(x.name)}</h2><p class="leader-role">${esc(x.role)}</p>${x.paras.map(t => `<p>${esc(t)}</p>`).join('')}${x.quote ? `<blockquote class="leader-quote"><p>${esc(x.quote)}</p><footer>${esc(x.name)}</footer></blockquote>` : ''}<dl class="leader-facts">${x.facts.map(f => `<div><dt>${esc(f.label)}</dt>${f.values.map(v => `<dd>${esc(v)}</dd>`).join('')}</div>`).join('')}</dl></div></div></section>`,
  note: x => `<section class="band"><div class="wrap narrow"><aside class="note"><h2 class="h3">${esc(x.title)}</h2><p>${esc(x.body)}</p></aside></div></section>`,
  packages: x => `<section class="band alt"><div class="wrap">${head(x.eyebrow, x.h2, x.intro)}<div class="grid c${x.cols || 4} pkgs">${x.items.map(k => `<div class="card pkg"><h3>${esc(k.name)}</h3>${k.sub ? `<p class="label">${esc(k.sub)}</p>` : ''}<p>${esc(k.for)}</p>${k.list ? ul(k.list) : ''}</div>`).join('')}</div><p class="small">${esc(x.closing || 'No prices are shown: fees, service hours and response times are set in each agreement.')}</p>${textLink(x.link)}</div></section>`,
  two: x => `<section class="band"><div class="wrap">${head(x.eyebrow, x.h2)}<div class="grid c2">${x.cols.map(c => `<div class="card"><h3>${esc(c.title)}</h3>${ul(c.list)}</div>`).join('')}</div></div></section>`,
  audience: x => `<section class="band aud"${x.id ? ` id="${esc(x.id)}"` : ''}><div class="wrap split-text"><div>${head(x.eyebrow, x.h2)}${x.paras.map(t => `<p>${esc(t)}</p>`).join('')}</div><div class="card">${ul(x.list)}</div></div></section>`,
  values: x => `<section class="band dark"><div class="wrap">${head(x.eyebrow, x.h2)}<ul class="values">${x.list.map(v => `<li>${esc(v)}</li>`).join('')}</ul></div></section>`,
  cta: () => `<section class="band dark cta-band"><div class="wrap narrow center">${markSvg('cta-mark')}<h2>A private conversation is the first step.</h2><p class="lead">Tell us what you are responsible for. We will listen, and if we can serve you well, we will say exactly how.</p><p>${btn(s.cta.label, s.cta.href, 'btn btn-light')}</p><p class="next">A short, confidential conversation about your needs. No obligation.</p></div></section>`,
  // Concept: a disclosed demonstration that sends nothing. Live (#19): the same form posts to s.enquiry.endpoint.
  form: x => { const live = !s.concept, pr = x.production, next = live && pr.next0 ? [pr.next0, ...x.next.slice(1)] : x.next;
    return `<section class="band"><div class="wrap split-text form-wrap"><div><h2>${esc(live ? pr.h2 : x.h2)}</h2>
${live ? `<p class="lead" id="form-preview">${esc(pr.lede)}</p>` : `<aside class="preview-notice" id="form-preview"><h3>${esc(s.enquiry.noticeTitle)}</h3><p>${esc(s.enquiry.notice)}</p></aside>`}
<noscript><p class="draft">${esc(live ? pr.noScript : s.enquiry.noScript)}</p></noscript>
<form id="enquiry" class="enquiry" novalidate aria-describedby="form-preview"${live ? ` data-endpoint="${esc(s.enquiry.endpoint)}" data-sending="${esc(pr.sending)}" data-sent="${esc(pr.after)}" data-failed="${esc(pr.failed)}"` : ''}>
<fieldset disabled><legend class="sr-only">${esc(live ? pr.h2 : x.h2)}</legend>
<div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
<div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
<div class="field"><label for="f-org">Organization or office <span class="opt">(optional)</span></label><input id="f-org" name="organization" type="text" autocomplete="organization"></div>
<div class="field"><label for="f-type">I am enquiring for</label><select id="f-type" name="type" required><option value="">Choose one</option>${x.options.map(o => `<option>${esc(o)}</option>`).join('')}</select></div>
<div class="field"><label for="f-msg">How can we help?</label><textarea id="f-msg" name="message" rows="5" required maxlength="4000" aria-describedby="f-privacy"></textarea><p class="hint" id="f-privacy">${esc(live ? pr.note : x.privacy)}</p></div>
<div class="field check"><input id="f-ok" name="consent" type="checkbox" required><label for="f-ok">I agree to be contacted about this enquiry.</label></div>
${live ? '<div class="trap" aria-hidden="true"><label for="f-website">Leave this empty</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>\n' : ''}<p class="error" id="f-error" role="alert" hidden></p>
<button class="btn btn-dark" type="submit">${esc(live ? pr.button : s.enquiry.button)}</button>
<p class="status" id="f-status" role="status" hidden>${esc(s.concept ? x.conceptMessage : '')}</p>
</fieldset>
</form></div>
<aside><h2 class="h3">What happens next</h2><ol class="next-steps">${next.map(n => `<li><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p></li>`).join('')}</ol>${x.appointments ? `<p class="small">${esc(x.appointments)}</p>` : ''}</aside></div></section>`; },
  legal: x => `<section class="band"><div class="wrap narrow">${draft(x.draft)}${x.parts.map(pt => `<div class="legal" id="${pt.id}"><h2>${esc(pt.h2)}</h2>${pt.paras.map(t => `<p>${esc(t)}</p>`).join('')}</div>`).join('')}</div></section>`
  ,gallery: x => `<section class="band"><div class="wrap"><div class="art-gallery">${x.items.map(i => `<figure>${pic(i.image, '(max-width: 760px) 90vw, 550px')}<figcaption><h2 class="h3">${esc(i.title)}</h2><p>${esc(i.caption)}</p></figcaption></figure>`).join('')}</div></div></section>`
};

const hero = pg => {
  const h = pg.hero;
  if (h.type === 'home') return `<section class="hero home"><picture><source media="(max-width: 760px)" srcset="${srcset('hero-m')}" sizes="100vw">${pic('hero', '100vw', 'hero-img', true)}</picture>
<div class="wrap hero-copy"><p class="eyebrow">${esc(h.eyebrow)}</p><h1>${h.headlineLines ? h.headlineLines.map(t => `<span>${esc(t)}</span>`).join(' ') : esc(h.h1)}</h1><p class="lead">${esc(h.lede)}</p>
<p class="actions">${btn(s.cta.label, s.cta.href, 'btn btn-light')} ${btn(h.secondary.label, h.secondary.href, 'link-light')}</p><p class="next">${esc(h.next)}</p></div>${h.caption ? `<p class="art-label">${esc(h.caption)}</p>` : ''}</section>`;
  return `<section class="hero inner${h.image ? ' has-img' : ''}"><div class="wrap${h.image ? ' split' : ''}"><div><p class="eyebrow">${esc(h.eyebrow)}</p><h1>${esc(h.h1)}</h1>${h.tagline ? `<p class="tagline">${esc(h.tagline)}</p>` : ''}${h.lede ? `<p class="lead">${esc(h.lede)}</p>` : ''}</div>${h.image ? `<div class="split-img">${pic(h.image, '(max-width: 820px) 70vw, 420px', '', true)}</div>` : ''}</div></section>`;
};

const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8')
  .replace(/var\(--(midnight|champagne|ivory|slate|sage|ink|mist|paper)\)/g, (m, k) => p[k]);

const script = fs.readFileSync(path.join(__dirname, 'client.js'), 'utf8');

const page = pg => {
  const isHome = pg.file === 'index.html';
  const navHtml = s.nav.map(n => `<li><a href="${n.href}"${n.href === pg.file ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pg.title)}</title>
<meta name="description" content="${esc(pg.description)}">
${noindex ? '<meta name="robots" content="noindex, nofollow">\n' : `<link rel="canonical" href="${baseUrl}${isHome ? '' : pg.file}">\n`}<meta name="theme-color" content="${p.midnight}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(s.name)}"><meta property="og:title" content="${esc(pg.title)}"><meta property="og:description" content="${esc(pg.description)}">
<meta property="og:image" content="${baseUrl}img/og-1200.jpg"><meta property="og:image:alt" content="${esc(img.og.alt)}"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="fonts/${s.fonts.files[0].file}" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="icon" href="favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="apple-touch-icon.png">
<style>${fontFaces}${css}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${s.concept ? `<div class="concept">${esc(s.conceptBanner)}</div>\n` : ''}<header class="site-head"><div class="wrap head-row">
<a class="brand" href="index.html">${markSvg('mark', '')}<span>${esc(s.name)}</span></a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
<nav id="site-nav" aria-label="Main"><ul>${navHtml}</ul></nav>
<a class="mobile-contact" href="${esc(s.cta.href)}">${esc(s.cta.mobileLabel)} <span aria-hidden="true">↗</span></a>
${btn(s.cta.label, s.cta.href, 'btn btn-light head-cta')}
</div></header>
<main id="main">
${hero(pg)}
${pg.sections.map(x => sections[x.type](x)).join('\n')}
</main>
<footer class="site-foot"><div class="wrap foot-grid">
<div><p class="foot-brand">${markSvg('mark', '')}<span>${esc(s.fullName)}</span></p><p>${esc(s.descriptor)}</p><p class="tag">${esc(s.tagline)}</p></div>
<nav aria-label="Footer"><ul>${s.nav.concat(s.footerLinks, s.concept && s.artworkReview ? [{label:'Artwork review',href:s.artworkReview.file}] : []).filter(n => n.href !== 'index.html').map(n => `<li><a href="${n.href}">${esc(n.label)}</a></li>`).join('')}</ul></nav>
<div><p><a href="${esc(s.parent.url)}">${esc(s.parent.label)}</a></p>${s.concept ? `<p class="small">${esc(s.conceptFooter)}</p>` : ''}</div>
</div></footer>
<script>${script}</script>${!s.concept && !LIVE_TEST && s.analytics && s.analytics.token ? `\n<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${esc(s.analytics.token)}"}'></script>` : ''}
</body>
</html>
`;
};

for (const pg of s.pages) fs.writeFileSync(path.join(out, pg.file), page(pg));
if (s.concept && s.artworkReview) fs.writeFileSync(path.join(out, s.artworkReview.file), page(s.artworkReview));
fs.writeFileSync(path.join(out, '404.html'), page({ file: '404.html', title: `Page not found · ${s.name}`, description: 'This page could not be found.',
  hero: { eyebrow: 'Not found', h1: 'This page could not be found.', lede: 'It may have moved. The links above will take you where you need to go.' }, sections: [{ type: 'cta' }] }));
for (const [f, to] of [['favicon.svg', 'favicon.svg'], ['favicon-32.png', 'favicon-32.png'], ['favicon-180.png', 'apple-touch-icon.png']]) fs.copyFileSync(path.join(__dirname, 'assets/logo', f), path.join(out, to));
fs.writeFileSync(path.join(out, 'CNAME'), s.host + '\n');
fs.writeFileSync(path.join(out, 'robots.txt'), noindex ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${baseUrl}sitemap.xml\n`);
if (!s.concept) fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${s.pages.map(pg => `<url><loc>${baseUrl}${pg.file === 'index.html' ? '' : pg.file}</loc></url>`).join('\n')}\n</urlset>\n`);
// Security headers for Cloudflare Pages (site/_headers) and security.txt (baseline WEB-02, OPS-04; Ken 2026-12-10).
// The CSP allows the exact inline script and style of the built pages by sha256 hash, never 'unsafe-inline'.
if (s.security) {
  const sec = s.security, crypto = require('crypto');
  const hashes = { script: new Set(), style: new Set() };
  for (const f of fs.readdirSync(out).filter(n => n.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(out, f), 'utf8');
    for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) hashes.script.add(crypto.createHash('sha256').update(m[1], 'utf8').digest('base64'));
    for (const m of html.matchAll(/<style>([\s\S]*?)<\/style>/g)) hashes.style.add(crypto.createHash('sha256').update(m[1], 'utf8').digest('base64'));
    if (/ style="|<script (?![^>]*\bsrc=)/.test(html)) throw new Error(`${f}: inline style attribute or script with attributes; the CSP would block it`);
  }
  const h = t => [...hashes[t]].map(x => `'sha256-${x}'`).join(' ');
  const csp = [`default-src 'self'`, `script-src 'self' ${h('script')} ${sec.scriptSrc.join(' ')}`, `style-src 'self' ${h('style')}`,
    `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self' ${sec.connectSrc.join(' ')}`, `form-action 'self' ${sec.formAction.join(' ')}`,
    `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, `upgrade-insecure-requests`].join('; ');
  const lines = ['/*', ...Object.entries(sec.headers).map(([k, v]) => `  ${k}: ${v}`),
    `  Strict-Transport-Security: max-age=${sec.hstsMaxAge}`,
    `  ${sec.cspReportOnly ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy'}: ${csp}`];
  fs.writeFileSync(path.join(out, '_headers'), lines.join('\n') + '\n');
  const t = sec.securityTxt, exp = new Date(Date.now() + t.expiresDays * 864e5).toISOString().replace(/\.\d+Z$/, 'Z');
  fs.mkdirSync(path.join(out, '.well-known'), { recursive: true });
  fs.writeFileSync(path.join(out, '.well-known', 'security.txt'),
    `Contact: ${t.contact}\nExpires: ${exp}\nPreferred-Languages: ${t.preferredLanguages}\nCanonical: ${baseUrl}.well-known/security.txt\n`);
}

// A live page must carry no preview wording: scan the visible text of every generated page (scripts removed).
if (!s.concept) {
  const left = [];
  for (const f of fs.readdirSync(out).filter(n => n.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(out, f), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
      .replace(/<meta [^>]*content="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]+>/g, ' ');
    for (const m of text.match(/\(proposed\)|demonstration|does not send|concept form|\bpreview\b|\[[A-Za-z][^\]<]{2,}\]/gi) || []) { const i = text.indexOf(m); left.push(`${f}: "${text.slice(Math.max(0, i - 40), i + m.length + 20).replace(/\s+/g, ' ').trim()}"`); }
  }
  if (left.length) { fs.rmSync(out, { recursive: true, force: true }); throw new Error('Live build refused: preview wording left in the pages (add production wording in site.json): ' + [...new Set(left)].join('; ')); }
}
console.log(`built ${LIVE_TEST ? '.live-test/ (live form test, noindex, never published)' : 'site/'} (${s.pages.length} pages + 404) for ${s.host} (concept=${s.concept})`);
