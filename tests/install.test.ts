import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { DISGUISES } from '@/lib/content';
import { GET } from '@/app/manifest.webmanifest/route';
import { generateMetadata } from '@/app/layout';

const jar: Record<string, string> = {};
vi.mock('next/headers', () => ({ cookies: async () => ({ get: (k: string) => (jar[k] ? { value: jar[k] } : undefined) }) }));

const manifest = async () => (await GET()).json() as Promise<{ name: string; short_name: string; id: string; icons: { src: string; purpose: string }[] }>;
const there = (src: string) => existsSync(`public${src}`);

describe('on the Home Screen', () => {
  it('is called Crimson everywhere and carries the same paw in every theme', async () => {
    const seen = new Set<string>();
    for (const th of ['ay', 'ada', 'seker']) {
      jar.th = th;
      const m = await manifest();
      expect([m.name, m.short_name, (await generateMetadata()).title]).toEqual(['Crimson', 'Crimson', 'Crimson']);
      expect(m.id).toBe('/'); // another id would be another app on the phone
      expect(m.icons.map((i) => i.purpose)).toContain('maskable');
      expect(m.icons.every((i) => there(i.src))).toBe(true);
      seen.add(JSON.stringify(m.icons));
    }
    expect(seen.size).toBe(1);
  });
  it('keeps the discreet looks, name and icon', async () => {
    for (const dg of ['notes', 'weather'] as const) {
      jar.dg = dg;
      const m = await manifest();
      expect(m.name).toBe(DISGUISES[dg].name);
      expect(m.icons.every((i) => i.src.includes(dg) && there(i.src))).toBe(true);
    }
    delete jar.dg;
  });
  it('finds every picture the notifications use', () => {
    const files = readFileSync('public/sw.js', 'utf8').match(/\/icons\/[\w-]+\.png/g) ?? [];
    expect(files.length).toBeGreaterThan(1);
    expect(files.every(there)).toBe(true);
  });
  it('sends the app tags in the head, so the phone installs an app and not a shortcut', () => {
    expect(readFileSync('next.config.mjs', 'utf8')).toMatch(/^ {2}htmlLimitedBots: \/\.\*\/,$/m);
    expect(readFileSync('src/app/layout.tsx', 'utf8')).toMatch(/<head>[^]*rel="manifest"[^]*use-credentials[^]*<\/head>/);
  });
});
