// Generates PNG app icons from simple SVGs: one per theme, plus two neutral
// "disguise" icons (notes, weather) and a monochrome notification badge.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const out = new URL('../public/icons/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const ring = (bg, track, a, b, c, w) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${bg}"/>
  <g fill="none" stroke-linecap="round" stroke-width="${w}" transform="rotate(-90 256 256)">
    <circle cx="256" cy="256" r="150" stroke="${track}"/>
    <circle cx="256" cy="256" r="150" stroke="${a}" stroke-dasharray="170 1000"/>
    <circle cx="256" cy="256" r="150" stroke="${b}" stroke-dasharray="150 1000" stroke-dashoffset="-370"/>
    <circle cx="256" cy="256" r="150" stroke="${c}" stroke-dasharray="110 1000" stroke-dashoffset="-760"/>
  </g>
</svg>`;

const icons = {
  ay: ring('#1C1A2B', '#3B3654', '#F2A7B0', '#8FD5C8', '#B9A7F5', 34),
  ada: ring('#F5F2EA', '#E3DED1', '#B05A3F', '#7FA38A', '#C9A24E', 48),
  seker: ring('#FFF8F1', '#FBE3D6', '#FF7E6E', '#6CC7B0', '#B79CF0', 58),
  notes: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#FFFFFF"/><rect x="136" y="96" width="240" height="320" rx="28" fill="#F5C842"/><rect x="136" y="96" width="240" height="70" rx="28" fill="#E0A800"/><g stroke="#8A6A00" stroke-width="16" stroke-linecap="round"><path d="M180 226h152M180 280h152M180 334h96"/></g></svg>`,
  weather: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#3D8BFD"/><circle cx="210" cy="210" r="80" fill="#FFD43B"/><path d="M170 360h190a60 60 0 0 0 0-120 90 90 0 0 0-170 30 45 45 0 0 0-20 90z" fill="#FFFFFF"/></svg>`,
};

for (const [name, svg] of Object.entries(icons)) {
  const buf = Buffer.from(svg);
  for (const size of [180, 192, 512]) await sharp(buf).resize(size, size).png().toFile(`${out}${name}-${size}.png`);
}
// Badge: white silhouette on transparent (Android tints it).
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="30" fill="none" stroke="#fff" stroke-width="10"/></svg>`;
await sharp(Buffer.from(badge)).resize(96, 96).png().toFile(`${out}badge-96.png`);
console.log('icons written to', out);
