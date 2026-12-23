// Builds an HTML page listing every joke-bearing line (English + Libyan Arabic)
// so Ata can mark which to keep. Usage: node --experimental-strip-types scripts/joke-review.mjs out.html
import { writeFileSync } from 'node:fs';
const { en } = await import('../src/i18n/en.ts');
const { ar } = await import('../src/i18n/ar.ts');

const pick = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
const rows = [];
const add = (group, path) => {
  const e = pick(en, path), a = pick(ar, path);
  if (Array.isArray(e)) e.forEach((x, i) => rows.push({ group, key: `${path}.${i}`, en: x, ar: a?.[i] ?? '' }));
  else if (e && typeof e === 'object') for (const k of Object.keys(e)) add(group, `${path}.${k}`);
  else rows.push({ group, key: path, en: e, ar: a ?? '' });
};
for (const ph of Object.keys(en.today.lines)) add(`Daily line: ${ph}`, `today.lines.${ph}`);
add('Cards', 'today.pmsCardBody'); add('Cards', 'today.periodCardBody');
add('Outfit advice', 'weather.advice');
add('Hormone forecast', 'bulletin.phase');
add('Partner hints (Ata sees)', 'partnerHints');
add('Mood translator defaults', 'defaultMoodMessages');
add('Buttons', 'defaultButtons');
add('Tips', 'tips.menstrual'); add('Tips', 'tips.luteal');
for (const k of ['sosSent', 'kissSub', 'noteToHimPlaceholder', 'fullPick', 'noRewards', 'pNone', 'kept', 'claimed']) add('Us screen', `us.${k}`);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Joke review</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:0;background:#f5f2ea;color:#26302a}main{max-width:980px;margin:0 auto;padding:24px 16px 80px}
h1{font-size:24px;margin:0 0 6px}h2{font-size:16px;margin:28px 0 8px}p{color:#5d675f;margin:0 0 12px}
.row{display:grid;grid-template-columns:auto 1fr 1fr;gap:12px;align-items:start;background:#fff;border:1px solid #ddd8cb;border-radius:10px;padding:10px 12px;margin:6px 0}
.row.cut{opacity:.45}.ar{direction:rtl;text-align:right;font-family:system-ui,sans-serif}.k{font-size:11px;color:#8a938b;grid-column:2/4}
label{display:flex;gap:6px;align-items:center;font-size:13px;white-space:nowrap}input{width:20px;height:20px}
.bar{position:sticky;bottom:0;background:#26302a;color:#fff;padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:center}
button{font:inherit;padding:10px 16px;border-radius:10px;border:0;background:#b05a3f;color:#fff;cursor:pointer}</style>
<main><h1>Joke review</h1><p>Every funny line in the app, English and Libyan Arabic side by side. Untick the ones to cut, then press “Copy my choices” and paste the result to Claude. The Arabic was written by Claude and still needs a Libyan speaker to check it.</p>`;
let g = '';
for (const r of rows) {
  if (r.group !== g) { g = r.group; html += `<h2>${esc(g)}</h2>`; }
  html += `<div class="row" data-key="${esc(r.key)}"><label><input type="checkbox" checked> keep</label><div>${esc(r.en)}</div><div class="ar" lang="ar-LY">${esc(r.ar)}</div><div class="k">${esc(r.key)}</div></div>`;
}
html += `</main><div class="bar"><span id="n"></span><button id="c">Copy my choices</button></div>
<script>const rows=[...document.querySelectorAll('.row')];const st=JSON.parse(localStorage.getItem('jr')||'{}');
function upd(){let cut=0;rows.forEach(r=>{const k=r.dataset.key,cb=r.querySelector('input');if(k in st)cb.checked=st[k];r.classList.toggle('cut',!cb.checked);if(!cb.checked)cut++});document.getElementById('n').textContent=cut+' cut of '+rows.length}
rows.forEach(r=>r.querySelector('input').addEventListener('change',e=>{st[r.dataset.key]=e.target.checked;localStorage.setItem('jr',JSON.stringify(st));upd()}));
document.getElementById('c').onclick=()=>{const cut=rows.filter(r=>!r.querySelector('input').checked).map(r=>r.dataset.key);navigator.clipboard.writeText('Cut these jokes: '+(cut.join(', ')||'none'));document.getElementById('c').textContent='Copied'};upd();</script></html>`;
writeFileSync(process.argv[2] ?? 'joke-review.html', html);
console.log(rows.length, 'lines');
