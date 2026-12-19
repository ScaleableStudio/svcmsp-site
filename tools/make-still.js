// Makes the web versions of a supplied still picture (site.json images.set.<key> with "supplied": true) into
// assets/img/<key>-<w>.webp at every listed width. For pictures that do not come from the vision masters
// (those use tools/make-images.js). Needs ffmpeg with libwebp. Never upscales; strips metadata.
// Usage (from the repo root): node tools/make-still.js <key> <source.jpg|.png>
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const [key, source] = process.argv.slice(2);
if (!key || !source) { console.error('Usage: node tools/make-still.js <key> <source>'); process.exit(1); }
const img = JSON.parse(fs.readFileSync(path.join(root, 'site.json'), 'utf8')).images.set[key];
if (!img || !img.supplied) { console.error(`site.json images.set.${key} is not marked "supplied"`); process.exit(1); }
const [w0, h0] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', source]).toString().trim().split(',').map(Number);
if (w0 * img.h !== h0 * img.w) throw new Error(`${source} is ${w0}x${h0}; site.json aspect is ${img.w}x${img.h}`);
for (const w of img.widths) {
  if (w > w0) throw new Error(`${w} px would upscale (source ${w0})`);
  const f = path.join(root, 'assets/img', `${key}-${w}.webp`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, '-vf', `scale=${w}:-2:flags=lanczos`, '-frames:v', '1', '-map_metadata', '-1', '-c:v', 'libwebp', '-q:v', String(img.quality || 78), f], { stdio: 'inherit' });
  console.log(`${path.relative(root, f)}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
}
