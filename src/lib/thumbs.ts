// src/lib/thumbs.ts
// Card pictures use an 800 px WebP made at build time (scripts/card-thumbnails.mjs)
// instead of the full-size original: home and list cards are 300-420 px wide,
// so 800 px covers a 2x screen. SVG and remote pictures are used as they are.
export function cardThumb(src?: string | null): string | null {
  if (!src) return src ?? null;
  if (/^https?:\/\//.test(src) || /\.svg(\?|$)/i.test(src)) return src;
  return '/thumbs/' + src.replace(/^\/+/, '').replace(/\.[a-z0-9]+$/i, '.webp');
}
