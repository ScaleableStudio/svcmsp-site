// Serves site/ on a loopback port for the browser checks, so the pages load as they do on GitHub Pages
// (self-hosted fonts cannot load from file:// URLs). Usage: const { start } = require('./serve-site'); const s = await start(); s.url('index.html'); await s.close();
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const site = path.resolve(__dirname, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
exports.start = () => new Promise((resolve, reject) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(site, path.extname(rel) ? rel : rel + '.html'); // /services serves services.html, as on Cloudflare Pages
    if (!file.startsWith(site + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': types['.html'] }); return res.end(fs.readFileSync(path.join(site, '404.html')));
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
  });
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const base = `http://127.0.0.1:${server.address().port}/`;
    resolve({ base, url: file => base + file, close: () => new Promise(r => server.close(r)) });
  });
});
