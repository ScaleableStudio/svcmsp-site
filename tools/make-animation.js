// Makes the web versions of an animated image (site.json images.set.<key>.animation) into assets/img/:
//   <key>-<w>.webm (VP9) and <key>-<w>.mp4 (H.264) at the source size, plus still WebP frames at every width
//   (the video poster, the reduced-motion and no-JS picture, and the srcset used where video is not wanted).
// Needs ffmpeg with libvpx-vp9, libx264 and libwebp. Run locally when the source changes, then commit assets/img/.
// Usage (from the repo root): node tools/make-animation.js <key> <source.gif|.mp4>
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const [key, source] = process.argv.slice(2);
if (!key || !source) { console.error('Usage: node tools/make-animation.js <key> <source>'); process.exit(1); }
const img = JSON.parse(fs.readFileSync(path.join(root, 'site.json'), 'utf8')).images.set[key];
if (!img || !img.animation) { console.error(`site.json images.set.${key} has no animation settings`); process.exit(1); }
const a = img.animation, out = path.join(root, 'assets/img');
const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', source, ...args], { stdio: 'inherit' });
const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', source]).toString().trim().split(',').map(Number);
if (probe[0] !== img.w || probe[1] !== img.h) throw new Error(`${source} is ${probe.join('x')}, site.json says ${img.w}x${img.h}`);
const top = img.widths[img.widths.length - 1];
if (top !== img.w) throw new Error(`largest width ${top} must equal the source width ${img.w}`);
const report = f => console.log(`${path.relative(root, f)}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
const webm = path.join(out, `${key}-${top}.webm`), mp4 = path.join(out, `${key}-${top}.mp4`);
ff(['-an', '-map_metadata', '-1', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(a.webmCrf), '-pix_fmt', 'yuv420p', '-row-mt', '1', webm]); report(webm);
ff(['-an', '-map_metadata', '-1', '-c:v', 'libx264', '-crf', String(a.mp4Crf), '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]); report(mp4);
for (const w of img.widths) {
  const f = path.join(out, `${key}-${w}.webp`);
  ff(['-vf', `select=eq(n\\,${a.stillFrame}),scale=${w}:-2:flags=lanczos`, '-frames:v', '1', '-map_metadata', '-1', '-c:v', 'libwebp', '-q:v', String(a.stillQuality), f]); report(f);
}
