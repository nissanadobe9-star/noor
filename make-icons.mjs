// Generates PNG icons from the SVG sources. Requires `sharp` (resolved from the global module path).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH || 'sharp');
const jobs = [['icon', 192], ['icon', 512], ['maskable', 512]];
for (const [name, size] of jobs) {
  const out = name === 'maskable' ? `public/icons/maskable-${size}.png` : `public/icons/icon-${size}.png`;
  await sharp(fs.readFileSync(`public/icons/${name}.svg`), { density: 384 }).resize(size, size).png().toFile(out);
  console.log('wrote', out);
}
