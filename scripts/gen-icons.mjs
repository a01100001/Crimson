// Generates PNG app icons from simple SVGs: Foküs's paw print for the app, plus
// two neutral "disguise" icons (notes, weather) and a notification badge.
// Installed phones keep an icon by its address: when the paw is redrawn, give
// the files a new name.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const out = new URL('../public/icons/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

// Three toes, like the soles of his own model, and one of them is not original:
// it glows like the light on his arm. All of it sits inside the circle that
// Android never cuts off (80% of the width).
const PAD = 'M256 250c44 0 68 32 88 64 18 28 38 46 38 78 0 34-28 54-60 54-27 0-40-14-66-14s-39 14-66 14c-32 0-60-20-60-54 0-32 20-50 38-78 20-32 44-64 88-64z';
const toe = (x, y, r, fill) => `<ellipse cx="${x}" cy="${y}" rx="45" ry="57" transform="rotate(${r} ${x} ${y})" fill="${fill}"/>`;
const print = (fur, led) => `<path d="${PAD}" fill="${fur}"/>${toe(142, 226, -24, fur)}${toe(256, 176, 0, fur)}${toe(370, 226, 24, led)}`;
const paw = (corner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
  <radialGradient id="bg" cx=".32" cy=".18" r="1.1"><stop offset="0" stop-color="#dc3a57"/><stop offset=".55" stop-color="#ab2340"/><stop offset="1" stop-color="#6f1027"/></radialGradient>
  <linearGradient id="fur" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="450"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3dfe2"/></linearGradient>
  <linearGradient id="led" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#b9fff6"/><stop offset=".45" stop-color="#57e6d5"/><stop offset="1" stop-color="#22a99c"/></linearGradient>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#3d0614" flood-opacity=".45"/></filter></defs>
  <rect width="512" height="512" rx="${corner}" fill="url(#bg)"/>
  <g transform="translate(256 256) scale(.98) translate(-256 -284)" filter="url(#soft)">${print('url(#fur)', 'url(#led)')}
    <path d="M348 206q6-20 24-22" transform="rotate(24 370 226)" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".85"/></g></svg>`;

const icons = {
  paw: paw(116),
  'paw-full': paw(0),
  notes: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#FFFFFF"/><rect x="136" y="96" width="240" height="320" rx="28" fill="#F5C842"/><rect x="136" y="96" width="240" height="70" rx="28" fill="#E0A800"/><g stroke="#8A6A00" stroke-width="16" stroke-linecap="round"><path d="M180 226h152M180 280h152M180 334h96"/></g></svg>`,
  weather: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#3D8BFD"/><circle cx="210" cy="210" r="80" fill="#FFD43B"/><path d="M170 360h190a60 60 0 0 0 0-120 90 90 0 0 0-170 30 45 45 0 0 0-20 90z" fill="#FFFFFF"/></svg>`,
};

for (const [name, svg] of Object.entries(icons)) {
  for (const size of [180, 192, 512]) {
    // iPhones round the corners themselves and paint see-through ones black
    if (name === 'paw-full' && size === 180) continue;
    const buf = Buffer.from(name === 'paw' && size === 180 ? icons['paw-full'] : svg);
    await sharp(buf).resize(size, size).png().toFile(`${out}${name}-${size}.png`);
  }
}
// Badge: white silhouette on transparent (Android tints it).
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="66 90 380 380">${print('#fff', '#fff')}</svg>`;
await sharp(Buffer.from(badge)).resize(96, 96).png().toFile(`${out}badge-paw-96.png`);
console.log('icons written to', out);
