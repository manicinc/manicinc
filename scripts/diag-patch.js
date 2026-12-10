// TEMPORARY build-stall diagnostics. Removed before the final head.
const fs = require('fs');
const variant = process.argv[2] || 'baseline';
const file = 'src/components/Services/Services.tsx';
let src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const OPEN = '<style jsx>{`';
const CLOSE = '`}</style>';
const a = src.indexOf(OPEN);
const b = src.indexOf(CLOSE, a);
if (a < 0 || b < 0) throw new Error('style block not found');
const body = src.slice(a + OPEN.length, b);
const markers = [
  '/* --- CSS Variables --- */',
  '/* --- Base Wrapper & SVG --- */',
  '/* --- Hand Rotation --- */',
  '/* --- Base Jitter Animation --- */',
  '/* === Intermittent Glitch & Wave Animations === */',
  '/* 2. Wave/Spurt Animation for the Circles */',
];
const idx = markers.map((m) => { const i = body.indexOf(m); if (i < 0) throw new Error('marker missing: ' + m); return i; });
const seg = (n) => body.slice(idx[n], n + 1 < idx.length ? idx[n + 1] : body.length);
const setBody = (nb) => { src = src.slice(0, a + OPEN.length) + '\n' + nb + '\n      ' + src.slice(b); };
const m = /^seg([1-6])$/.exec(variant);
if (variant === 'baseline') {
  // unchanged
} else if (m) {
  setBody(seg(Number(m[1]) - 1));
} else if (variant === 'no-style') {
  src = src.slice(0, a) + src.slice(b + CLOSE.length);
} else if (variant === 'no-comments') {
  setBody(body.replace(/\/\*[\s\S]*?\*\//g, ''));
} else if (variant === 'no-interp') {
  const needle = '${centerX}px ${centerY}px';
  if (!body.includes(needle)) throw new Error('interpolation not found');
  setBody(body.replace(needle, '50px 50px'));
} else if (variant === 'stub-services') {
  src = '"use client";\nexport default function Services() {\n  return null;\n}\n';
} else if (variant === 'old-classnames') {
  const one = 'className="w-20 md:w-24 // Slightly adjusted size mx-auto // Center the image mt-[-8px] md:mt-[-10px] // Fine-tuned negative margin for overlap opacity-65 // Slightly adjusted opacity dark:opacity-50 // Different opacity for dark mode?"';
  if (!src.includes(one)) throw new Error('one-line className not found');
  src = src.replace(one, 'className="\n                  w-20 md:w-24            // Slightly adjusted size\n                  mx-auto                 // Center the image\n                  mt-[-8px] md:mt-[-10px] // Fine-tuned negative margin for overlap\n                  opacity-65              // Slightly adjusted opacity\n                  dark:opacity-50         // Different opacity for dark mode?\n                "');
} else {
  throw new Error('unknown variant ' + variant);
}
fs.writeFileSync(file, src);
console.log('diag-patch: applied ' + variant + ' (' + src.length + ' chars)');
