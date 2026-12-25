// Reads the title, the band and the picture out of a music file, so nobody has
// to type them in. Anything that can't be read is simply left out.
export interface Tags { title?: string; band?: string; cover?: { type: string; bytes: Uint8Array<ArrayBuffer> } }

const text = (b: Uint8Array, enc: string) => new TextDecoder(enc).decode(b).replace(/\0[\s\S]*$/, '').trim().slice(0, 80);
const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
const PIC_MAX = 8 * 1024 * 1024;

export function songTags(b: Uint8Array<ArrayBuffer>): Tags {
  try {
    const t = ascii(b, 0, 3) === 'ID3' ? id3(b) : ascii(b, 4, 4) === 'ftyp' ? mp4(b) : ascii(b, 0, 4) === 'fLaC' ? flac(b) : {};
    if (!t.cover?.bytes.length || t.cover.bytes.length > PIC_MAX) delete t.cover;
    return t;
  } catch {
    return {};
  }
}

const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const soft = (b: Uint8Array, i: number) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3];

function id3(b: Uint8Array<ArrayBuffer>): Tags {
  const v = b[3], out: Tags = {}, end = Math.min(b.length, 10 + soft(b, 6)), head = v === 2 ? 6 : 10;
  // Turkish files without Unicode are in 1254, which is Latin 1 with ğ, ı and ş
  const say = (d: Uint8Array) => text(d.subarray(1), ['windows-1254', 'utf-16', 'utf-16be', 'utf-8'][d[0]] ?? 'utf-8');
  let i = 10;
  if (b[5] & 0x40 && v > 2) i += v === 4 ? soft(b, 10) : u32(b, 10) + 4;
  while (i + head < end && b[i]) {
    const id = ascii(b, i, v === 2 ? 3 : 4);
    const n = v === 2 ? (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5] : v === 4 ? soft(b, i + 4) : u32(b, i + 4);
    const d = b.subarray(i + head, Math.min(end, i + head + n));
    if (id === 'TIT2' || id === 'TT2') out.title = say(d);
    else if (id === 'TPE1' || id === 'TP1') out.band = say(d);
    else if (id === 'APIC' && !out.cover) {
      let k = d.indexOf(0, 1);
      const type = ascii(d, 1, k - 1);
      k += 2; // the kind of picture
      if (d[0] === 1 || d[0] === 2) { while (k < d.length && (d[k] || d[k + 1])) k += 2; k += 2; } else k = d.indexOf(0, k) + 1;
      if (/^image\/(jpe?g|png|webp)$/i.test(type)) out.cover = { type, bytes: d.slice(k) };
    }
    i += head + n;
  }
  return out;
}

function mp4(b: Uint8Array<ArrayBuffer>): Tags {
  const out: Tags = {};
  const walk = (from: number, to: number) => {
    for (let i = from; i + 8 <= to; ) {
      let n = u32(b, i), h = 8;
      if (n === 1) { n = u32(b, i + 8) * 2 ** 32 + u32(b, i + 12); h = 16; }
      if (n === 0) n = to - i;
      if (n < h) return;
      const id = ascii(b, i + 4, 4), end = Math.min(to, i + n);
      if (id === 'moov' || id === 'udta' || id === 'ilst') walk(i + h, end);
      else if (id === 'meta') walk(i + h + 4, end);
      else if (id === '\xa9nam' || id === '\xa9ART' || id === 'covr') {
        const d = b.subarray(i + h + 16, Math.min(end, i + h + u32(b, i + h)));
        if (id === 'covr') out.cover ??= { type: d[0] === 0x89 ? 'image/png' : 'image/jpeg', bytes: d.slice() };
        else out[id === '\xa9nam' ? 'title' : 'band'] = text(d, 'utf-8');
      }
      i += n;
    }
  };
  walk(0, b.length);
  return out;
}

function flac(b: Uint8Array<ArrayBuffer>): Tags {
  const out: Tags = {}, le = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
  for (let i = 4, last = false; !last && i + 4 < b.length; ) {
    last = !!(b[i] & 0x80);
    const kind = b[i] & 0x7f, n = (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3], at = i + 4;
    if (kind === 4) {
      let k = at + 4 + le(at);
      const many = le(k);
      k += 4;
      for (let j = 0; j < many && k < at + n; j++) {
        const m = new TextDecoder().decode(b.subarray(k + 4, k + 4 + le(k))).match(/^(title|artist)=([\s\S]*)$/i);
        if (m) out[m[1].toLowerCase() === 'title' ? 'title' : 'band'] ??= m[2].trim().slice(0, 80);
        k += 4 + le(k);
      }
    } else if (kind === 6) {
      const m = u32(b, at + 4), type = ascii(b, at + 8, m), d = at + 8 + m, k = d + 4 + u32(b, d) + 16;
      if (/^image\/(jpe?g|png|webp)$/i.test(type)) out.cover ??= { type, bytes: b.slice(k + 4, k + 4 + u32(b, k)) };
    }
    i = at + n;
  }
  return out;
}
