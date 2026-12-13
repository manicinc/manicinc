// Runs after `next build`: writes an 800 px WebP of every post and project
// picture to out/thumbs/<same path>.webp, for the cards that show them small
// (src/lib/thumbs.ts names the file). Never stops the build: a picture sharp
// cannot read (in PR checks the pictures are Git LFS pointers) is copied as it
// is, so the address still answers.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import matter from 'gray-matter';
import sharp from 'sharp';

const root = process.cwd();
const out = join(root, 'out');
if (!existsSync(out)) { console.error('out/ is missing: run next build first'); process.exit(1); }

const images = new Set();
for (const dir of ['posts', 'projects']) {
  const base = join(root, dir);
  if (!existsSync(base)) continue;
  for (const cat of readdirSync(base)) {
    const catDir = join(base, cat);
    if (!statSync(catDir).isDirectory()) continue;
    for (const f of readdirSync(catDir)) {
      if (!/\.mdx?$/.test(f)) continue;
      const { data } = matter(readFileSync(join(catDir, f), 'utf8'));
      if (typeof data.image === 'string') images.add(data.image);
    }
  }
}

let made = 0, copied = 0, missing = 0;
for (const src of images) {
  if (/^https?:\/\//.test(src) || /\.svg(\?|$)/i.test(src)) continue;
  const rel = src.replace(/^\/+/, '');
  const input = join(root, 'public', rel);
  const output = join(out, 'thumbs', rel.replace(/\.[a-z0-9]+$/i, '.webp'));
  if (!existsSync(input)) { missing++; console.log(`card-thumbnails: missing ${src}`); continue; }
  mkdirSync(dirname(output), { recursive: true });
  try {
    await sharp(input).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 72 }).toFile(output);
    made++;
  } catch {
    copyFileSync(input, output);
    copied++;
  }
}
console.log(`card-thumbnails: ${made} made, ${copied} copied as they are, ${missing} missing`);
