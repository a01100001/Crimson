import { webcrypto } from 'node:crypto';
if (typeof window !== 'undefined') {
  await import('fake-indexeddb/auto');
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  // Flow tests run with reduced motion (fast, deterministic); tests/ui/motion.test.tsx
  // turns motion on with globalThis.__MOTION__ = true to check the effects themselves.
  window.matchMedia = ((q: string) => ({ matches: q.includes('reduce') ? !(globalThis as { __MOTION__?: boolean }).__MOTION__ : false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia;
  window.scrollTo = () => {};
}

// A shared build machine can be slow: wait for the screen, not for the clock.
if (typeof document !== 'undefined') {
  const { configure } = await import('@testing-library/react');
  configure({ asyncUtilTimeout: 15_000 });
}
