// Copies the chosen Sovereign Vanguard crest and favicons from the private brand masters (sibling repo
// Sovereign-Vanguard-Concierge-MSP, brand/logo/out, made by its brand/logo/build.js) into assets/logo/.
// Settings: site.json "logo" { variant, source, viewBox }. Usage: node tools/import-logo.js   then node build.js
'use strict';
const fs = require('fs'), path = require('path');
const site = path.resolve(__dirname, '..'), s = JSON.parse(fs.readFileSync(path.join(site, 'site.json'), 'utf8'));
const L = s.logo, src = path.resolve(site, L.source), dst = path.join(site, 'assets/logo');
if (!/^(heritage|restrained)$/.test(L.variant)) throw new Error('site.json logo.variant must be heritage or restrained');
fs.mkdirSync(dst, { recursive: true });
// The crest is pure geometry (no fonts), safe to publish. Tighten its frame to the drawn area of the chosen variant.
const crest = fs.readFileSync(path.join(src, `crest-${L.variant}.svg`), 'utf8').replace(/viewBox="[^"]+"/, `viewBox="${L.viewBox[L.variant]}"`);
if (/@font-face|<text/.test(crest)) throw new Error('crest must contain no text or fonts');
fs.writeFileSync(path.join(dst, 'crest.svg'), crest);
for (const f of ['favicon.svg', 'favicon-32.png', 'favicon-180.png']) fs.copyFileSync(path.join(src, f), path.join(dst, f));
console.log(`imported crest-${L.variant} + favicons into assets/logo`);
