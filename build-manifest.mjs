// Writes public/js-manifest.json for static hosting (Vercel), where server.js's dynamic route does not exist.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve('public');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(path.join(ROOT, 'js')).map((f) => '/' + path.relative(ROOT, f).split(path.sep).join('/')).sort();
fs.writeFileSync(path.join(ROOT, 'js-manifest.json'), JSON.stringify(files)); console.log(`js-manifest.json: ${files.length} files`);
