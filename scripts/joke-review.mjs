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
for (const ph of Object.keys(en.today.lines).filter((k) => !k.startsWith('pill'))) add(`Daily line: ${ph}`, `today.lines.${ph}`);
add('Pill mode', 'today.lines.pillActive'); add('Pill mode', 'today.lines.pillBreak');
add('Cards', 'today.pmsCardBody'); add('Cards', 'today.periodCardBody');
add('Outfit advice', 'weather.advice');
add('Hormone forecast', 'bulletin.phase');
add('Partner hints (Ata sees)', 'partnerHints');
add('Mood translator defaults', 'defaultMoodMessages');
add('Buttons', 'defaultButtons');
add('Tips', 'tips.menstrual'); add('Tips', 'tips.luteal');
for (const k of ['sosSent', 'kissSub', 'noteToHimPlaceholder', 'fullPick', 'noRewards', 'pNone', 'kept', 'claimed']) add('Us screen', `us.${k}`);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Joke review</title>
<meta name="claude:search" content="A review list of every joke line in a private cycle-tracking app, in English with an Arabic translation beside it. Each line has a keep checkbox; a button copies the list of cut lines. Plain cards on a light earthy background.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@600&family=Manrope:wght@400;700&display=swap">
<style>:root{color-scheme:light dark;--bg:light-dark(#f5f2ea,#1c1a2b);--card:light-dark(#fff,#272438);--ink:light-dark(#26302a,#f3eeff);--mut:light-dark(#5d675f,#b7b0cf);--line:light-dark(#ddd8cb,#3b3654);--acc:light-dark(#b05a3f,#f2a7b0);--onacc:light-dark(#fff,#1c1a2b)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{font:16px/1.55 Manrope,system-ui,sans-serif;margin:0;background:var(--bg);color:var(--ink);overflow-x:clip}
main{max-width:980px;margin:0 auto;padding:28px 16px 96px}h1{font:600 36px/1.05 Outfit,system-ui,sans-serif;margin:0 0 10px}h2{font:600 18px/1.2 Outfit,system-ui,sans-serif;margin:30px 0 8px}p{color:var(--mut);margin:0 0 12px;max-width:70ch}
.row{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:8px 0}
.row.cut{opacity:.45}.ar{direction:rtl;text-align:right}.k{font-size:13px;color:var(--mut);grid-column:1/-1}
@media(max-width:640px){.row{grid-template-columns:minmax(0,1fr)}.k{grid-column:auto}}
label{display:flex;gap:8px;align-items:center;font-size:14px;font-weight:700;white-space:nowrap;min-height:44px}input{width:22px;height:22px;accent-color:var(--acc)}
.bar{position:sticky;bottom:0;background:var(--ink);color:var(--bg);padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap}
button{font:700 16px Manrope,system-ui,sans-serif;min-height:44px;padding:10px 18px;border-radius:12px;border:0;background:var(--acc);color:var(--onacc);cursor:pointer}button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}</style></head><body>
<main><h1>Joke review</h1><p>Every funny line in the app, English and Libyan Arabic side by side. Untick the ones to cut, then press “Copy my choices” and paste the result to Claude. The Arabic was written by Claude and hasn’t been checked by a native speaker.</p>`;
let g = '';
for (const r of rows) {
  if (r.group !== g) { g = r.group; html += `<h2>${esc(g)}</h2>`; }
  html += `<div class="row" data-key="${esc(r.key)}"><label><input type="checkbox" checked> keep</label><div>${esc(r.en)}</div><div class="ar" lang="ar-LY">${esc(r.ar)}</div><div class="k">${esc(r.key)}</div></div>`;
}
html += `</main><div class="bar" role="region" aria-label="Choices"><span id="n"></span><button id="c">Copy my choices</button></div>
<script>{const rows=[...document.querySelectorAll('.row')];let st={};try{st=JSON.parse(localStorage.getItem('jr')||'{}')}catch(e){}
function upd(){let cut=0;rows.forEach(r=>{const k=r.dataset.key,cb=r.querySelector('input');if(k in st)cb.checked=st[k];r.classList.toggle('cut',!cb.checked);if(!cb.checked)cut++});document.getElementById('n').textContent=cut+' cut of '+rows.length}
rows.forEach(r=>r.querySelector('input').addEventListener('change',e=>{st[r.dataset.key]=e.target.checked;try{localStorage.setItem('jr',JSON.stringify(st))}catch(e){};upd()}));
document.getElementById('c').onclick=()=>{const cut=rows.filter(r=>!r.querySelector('input').checked).map(r=>r.dataset.key);const b=document.getElementById('c');navigator.clipboard.writeText('Cut these jokes: '+(cut.join(', ')||'none')).then(()=>b.textContent='Copied',()=>b.textContent='Copy failed')};upd();}</script></body></html>`;
writeFileSync(process.argv[2] ?? 'joke-review.html', html);
console.log(rows.length, 'lines');
