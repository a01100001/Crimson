// A very small language model that runs on her own phone. It turns a sentence
// into 384 numbers, and sentences that mean the same land close together, so he
// understands words that nobody wrote down for him. What she writes never
// leaves the phone. Without it (offline the first time, an old phone, data
// saver) he only has the search in hear.ts, and everything still works.
//
// The model is all-MiniLM-L6-v2, made smaller by scripts/fokus/shrink-model.py.
// This file is all that it needs to run: no library and no WebAssembly.

const DIM = 384;
const HEADS = 12;
const PART = DIM / HEADS;
const MAX = 40;

interface Header { group: number; vocab: string[]; four: Record<string, number[]>; full: Record<string, number[]> }

/** e^x and the error function are only needed roughly, and very often */
const gelu = (x: number) => {
  if (x > 5) return x;
  if (x < -5) return 0;
  const z = Math.abs(x) * Math.SQRT1_2;
  const t = 1 / (1 + 0.3275911 * z);
  const e = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z);
  return 0.5 * x * (1 + (x < 0 ? -e : e));
};

const rest = () => new Promise<void>((r) => setTimeout(r, 0));

export class Model {
  private ids = new Map<string, number>();
  private t: Record<string, Float32Array> = {};
  private embed: { scale: Float32Array; bits: Uint8Array };
  private group: number;

  constructor(file: ArrayBuffer) {
    const size = new DataView(file).getUint32(0, true);
    const h = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Header;
    this.group = h.group;
    h.vocab.forEach((w, i) => this.ids.set(w, i));
    let at = 4 + size;
    this.embed = { scale: new Float32Array(), bits: new Uint8Array() };
    for (const [name, [rows, cols]] of Object.entries(h.four)) {
      const n = rows * cols;
      // the bytes before are not always a multiple of four, so this has to be a copy
      const scale = new Float32Array(file.slice(at, at + (n / h.group) * 4));
      at += scale.byteLength;
      const bits = new Uint8Array(file, at, n / 2);
      at += n / 2;
      if (name === 'embed') this.embed = { scale, bits };
      else this.t[name] = this.open(scale, bits, 0, n);
    }
    for (const [name, shape] of Object.entries(h.full)) {
      const n = shape.reduce((a, b) => a * b, 1);
      this.t[name] = new Float32Array(file.slice(at, at + n * 4));
      at += n * 4;
    }
  }

  private open(scale: Float32Array, bits: Uint8Array, from: number, n: number): Float32Array {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const j = from + i;
      out[i] = (((j & 1 ? bits[j >> 1] >> 4 : bits[j >> 1] & 15) - 8) * scale[(j / this.group) | 0]);
    }
    return out;
  }

  /** Words, and pieces of the words that it doesn't know. */
  words(text: string): number[] {
    const id = (w: string) => this.ids.get(w);
    const out = [id('[CLS]')!];
    for (const w of text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? []) {
      const own: number[] = [];
      for (let i = 0; i < w.length; ) {
        let j = w.length;
        while (j > i && id((i ? '##' : '') + w.slice(i, j)) === undefined) j--;
        if (j === i) {
          own.splice(0, own.length, id('[UNK]')!);
          break;
        }
        own.push(id((i ? '##' : '') + w.slice(i, j))!);
        i = j;
      }
      out.push(...own);
      if (out.length >= MAX - 1) break;
    }
    return [...out.slice(0, MAX - 1), id('[SEP]')!];
  }

  /** x (n rows) through a layer of the net: out = x · w + b */
  private through(x: Float32Array, n: number, name: string): Float32Array {
    const w = this.t[name];
    const b = this.t[`${name}.b`];
    const cols = x.length / n;
    const rows = b.length;
    const out = new Float32Array(n * rows);
    // two words and two numbers at a time: the same sums, a third faster
    for (let i = 0; i < n; i += 2) {
      const p = i * cols;
      const two = i + 1 < n;
      const q = two ? p + cols : p;
      for (let r = 0; r < rows; r += 2) {
        const u = r * cols;
        const v = u + cols;
        let pu = 0;
        let pv = 0;
        let qu = 0;
        let qv = 0;
        for (let c = 0; c < cols; c++) {
          const xp = x[p + c];
          const xq = x[q + c];
          const wu = w[u + c];
          const wv = w[v + c];
          pu += xp * wu;
          pv += xp * wv;
          qu += xq * wu;
          qv += xq * wv;
        }
        const o = i * rows + r;
        out[o] = pu + b[r];
        out[o + 1] = pv + b[r + 1];
        if (!two) continue;
        out[o + rows] = qu + b[r];
        out[o + rows + 1] = qv + b[r + 1];
      }
    }
    return out;
  }

  private even(x: Float32Array, w: Float32Array, b: Float32Array) {
    for (let i = 0; i < x.length; i += DIM) {
      let mean = 0;
      for (let j = 0; j < DIM; j++) mean += x[i + j];
      mean /= DIM;
      let v = 0;
      for (let j = 0; j < DIM; j++) v += (x[i + j] - mean) ** 2;
      const s = 1 / Math.sqrt(v / DIM + 1e-12);
      for (let j = 0; j < DIM; j++) x[i + j] = (x[i + j] - mean) * s * w[j] + b[j];
    }
  }

  /** The meaning of a sentence. It stops for breath between the layers, so that he keeps moving. */
  async mean(text: string, breathe = rest): Promise<Float32Array> {
    const ids = this.words(text);
    const n = ids.length;
    let x = new Float32Array(n * DIM);
    ids.forEach((id, i) => {
      const e = this.open(this.embed.scale, this.embed.bits, id * DIM, DIM);
      for (let j = 0; j < DIM; j++) x[i * DIM + j] = e[j] + this.t.place[i * DIM + j];
    });
    this.even(x, this.t['ln.w'], this.t['ln.b']);
    for (let l = 0; l < 6; l++) {
      const [q, k, v] = ['q', 'k', 'v'].map((m) => this.through(x, n, `${l}.${m}`));
      const seen = new Float32Array(n * DIM);
      const look = new Float32Array(n);
      for (let h = 0; h < HEADS; h++)
        for (let i = 0; i < n; i++) {
          let top = -Infinity;
          for (let j = 0; j < n; j++) {
            let d = 0;
            for (let c = h * PART; c < (h + 1) * PART; c++) d += q[i * DIM + c] * k[j * DIM + c];
            look[j] = d / Math.sqrt(PART);
            if (look[j] > top) top = look[j];
          }
          let sum = 0;
          for (let j = 0; j < n; j++) sum += look[j] = Math.exp(look[j] - top);
          for (let j = 0; j < n; j++) {
            const a = look[j] / sum;
            for (let c = h * PART; c < (h + 1) * PART; c++) seen[i * DIM + c] += a * v[j * DIM + c];
          }
        }
      const o = this.through(seen, n, `${l}.o`);
      for (let i = 0; i < x.length; i++) o[i] += x[i];
      this.even(o, this.t[`${l}.ln1.w.b`], this.t[`${l}.ln1.b`]);
      await breathe();
      const up = this.through(o, n, `${l}.up`);
      for (let i = 0; i < up.length; i++) up[i] = gelu(up[i]);
      await breathe();
      const down = this.through(up, n, `${l}.down`);
      for (let i = 0; i < o.length; i++) down[i] += o[i];
      this.even(down, this.t[`${l}.ln2.w.b`], this.t[`${l}.ln2.b`]);
      x = down as Float32Array<ArrayBuffer>;
      await breathe();
    }
    const out = new Float32Array(DIM);
    for (let i = 0; i < x.length; i++) out[i % DIM] += x[i];
    const size = Math.hypot(...out);
    return out.map((y) => y / size);
  }
}

/** What build-ear.mjs has worked out from the examples: how each subject lies in the 384 numbers. */
export class Head {
  readonly mark: string;
  private keys: string[];
  private w: Float32Array;
  private b: Float32Array;
  private lines = new Map<string, Int8Array>();

  constructor(file: ArrayBuffer) {
    const size = new DataView(file).getUint32(0, true);
    const h = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as { mark: string; keys: string[]; scale: number[]; b: number[]; lines: string[] };
    this.mark = h.mark;
    this.keys = h.keys;
    this.b = Float32Array.from(h.b);
    const from = 4 + size;
    const q = new Int8Array(file, from, h.keys.length * DIM);
    h.lines.forEach((l, i) => this.lines.set(l, new Int8Array(file, from + q.length + i * DIM, DIM)));
    this.w = Float32Array.from(q, (x, i) => x * h.scale[(i / DIM) | 0]);
  }

  /** How likely each subject is, 0 to 1. */
  near(m: Float32Array): Map<string, number> {
    const z = this.keys.map((_, k) => {
      let s = this.b[k];
      for (let i = 0; i < DIM; i++) s += this.w[k * DIM + i] * m[i];
      return s;
    });
    const top = Math.max(...z);
    const e = z.map((x) => Math.exp(x - top));
    const sum = e.reduce((a, b) => a + b, 0);
    return new Map(this.keys.map((k, i) => [k, e[i] / sum]));
  }

  /** How close a line of his is to what she said; the ones that Ata wrote himself have a fair chance as well. */
  fit(m: Float32Array, raw: string): number {
    const l = this.lines.get(short(raw));
    if (!l) return 0.3;
    let s = 0;
    for (let i = 0; i < DIM; i++) s += l[i] * m[i];
    return s / 127;
  }
}

/** a line's short name in the file */
export const short = (t: string) => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
/** Changes whenever the examples do; a head that was made for other examples is no use. */
export function markOf(topics: { key: string; ex: string[] }[]): string {
  return short(topics.map((t) => `${t.key}:${t.ex.join(';')}`).join('|'));
}
