'use strict';
// Checks the live consultation form (#19) before go-live, from .live-test/ (made by `node build.js --live-test`).
// The pages are served under the real site address (https://<host>/contact.html) from local files, so the browser sends
// from the origin the endpoint allows; nothing is published.
//   node tools/check-enquiry.js          the endpoint is simulated: payload, success, refusal and network-failure paths
//   node tools/check-enquiry.js --send   also sends ONE real consultation request through the live endpoint to dev@
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.json')));
const tools = path.resolve(root, cfg.images._toolsDir);
require(path.join(tools, 'scripts/env'));
const { chromium } = require(path.join(tools, 'node_modules/playwright'));
const axeSource = fs.readFileSync(path.join(tools, 'node_modules/axe-core/axe.min.js'), 'utf8');
const SEND = process.argv.includes('--send');
const dir = path.join(root, '.live-test'), site = `https://${cfg.host}/`, endpoint = cfg.enquiry.endpoint;
const form = cfg.pages.flatMap(p => p.sections || []).find(x => x.type === 'form').production;
const types = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

(async () => {
  if (!fs.existsSync(path.join(dir, 'contact.html'))) throw new Error('Run `node build.js --live-test` first.');
  const browser = await chromium.launch();
  const results = [];
  const check = (name, passed) => { results.push(name); assert.ok(passed, name); };
  const open = async api => {
    const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(u => u.href.startsWith(site), route => {
      const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, '') || 'index.html';
      const file = path.join(dir, rel);
      if (!file.startsWith(dir + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
      route.fulfill({ status: 200, contentType: types[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
    });
    if (api) await page.route(endpoint, api);
    await page.goto(site + 'contact.html');
    return { page, errors };
  };
  const fill = (page, name) => require('./fill-discovery')(page, { name, email: 'peter-simon.check@example.com', organization: 'Form check', note: 'Automated check of the consultation form (#19). Please ignore.' });
  try {
    // 1. success path, simulated endpoint
    let seen = null;
    let { page, errors } = await open(route => { seen = route.request(); route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': site.slice(0, -1) }, body: '{"ok":true}' }); });
    check('live page has no concept banner and stays noindex', !(await page.$('.concept')) && /noindex/.test(await page.getAttribute('meta[name="robots"]', 'content')));
    check('approved lede and note shown, no preview notice', (await page.innerText('#form-preview')) === form.lede && (await page.innerText('#f-privacy')) === form.note);
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(v => v.id));
    check('no axe WCAG 2.2 AA violations on the live form (' + axe.join(', ') + ')', axe.length === 0);
    await page.click('#enquiry button[type=submit]');
    check('empty form is not sent', seen === null && await page.isVisible('#f-error'));
    await fill(page, 'Simulated Check');
    await page.click('#enquiry button[type=submit]');
    await page.waitForFunction(t => document.getElementById('f-status').innerText === t, form.after);
    const body = JSON.parse(seen.postData());
    check('POST to the configured endpoint', seen.method() === 'POST' && seen.url() === endpoint);
    check('payload carries the form fields and consent', body.name === 'Simulated Check' && body.email && body.organization === 'Form check' && body.type && body.message && body.consent === 'on' && body.website === '');
    check('message carries the discovery answers and the visitor note', /^DISCOVERY ANSWERS\n/.test(body.message) && /Care style: Steady care/.test(body.message) && /Devices: 4-5/.test(body.message) && /IN THEIR WORDS\nAutomated check/.test(body.message) && body.message.length <= 4000);
    check('type is one of the five enquiry options', body.type === 'An executive or leadership team');
    check('thank-you shown and form cleared', await page.inputValue('#f-name') === '');
    check('no page errors', errors.length === 0);
    await page.close();

    // 2. refusal from the endpoint names a field
    ({ page, errors } = await open(route => route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': site.slice(0, -1) }, body: '{"ok":false,"error":"Please add an email address we can reply to.","field":"email"}' })));
    await fill(page, 'Refused Check'); await page.click('#enquiry button[type=submit]');
    await page.waitForSelector('#f-error:not([hidden])');
    check('refusal shown and its field focused', /email address/.test(await page.innerText('#f-error')) && await page.locator('#f-email').evaluate(e => e === document.activeElement) && await page.isHidden('#f-status'));
    check('button usable again', await page.isEnabled('#enquiry button[type=submit]'));
    await page.close();

    // 3. network failure
    ({ page, errors } = await open(route => route.abort('failed')));
    await fill(page, 'Offline Check'); await page.click('#enquiry button[type=submit]');
    await page.waitForSelector('#f-error:not([hidden])');
    check('network failure shows the failure wording', (await page.innerText('#f-error')) === form.failed);
    await page.close();

    // 4. optional: one real request through the live endpoint to dev@
    if (SEND) {
      ({ page, errors } = await open(null));
      let status = 0; page.on('response', r => { if (r.url() === endpoint) status = r.status(); });
      await fill(page, 'Peter-Simon (form check)');
      await page.click('#enquiry button[type=submit]');
      await page.waitForFunction(([ok, bad]) => { const s = document.getElementById('f-status').innerText, e = document.getElementById('f-error'); return s === ok || !e.hidden; }, [form.after, form.failed], { timeout: 30000 });
      check('REAL send: endpoint answered 200 and the thank-you shows (status ' + status + ')', status === 200 && (await page.innerText('#f-status')) === form.after);
      check('REAL send: no page errors', errors.length === 0);
      await page.close();
    }
    console.log(results.length + ' enquiry checks passed' + (SEND ? ', including one real request to ' + 'the dev@ inbox.' : ' (endpoint simulated; --send for a real one).'));
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message || error); process.exitCode = 1; });
