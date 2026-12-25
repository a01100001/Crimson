// Phones hand over a picked file in different ways, and some of them refuse the
// first way of reading it. So this tries more than one, and says why if none works.
export async function readText(f: File): Promise<string> {
  const ways: (() => Promise<string>)[] = [
    () => f.text(),
    async () => new TextDecoder().decode(await f.arrayBuffer()),
    () => new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.onerror = () => no(r.error);
      r.readAsText(f);
    }),
  ];
  let why: unknown, empty = false;
  for (const way of ways) {
    try {
      const text = await way();
      if (text) return text;
      empty = true;
    } catch (e) {
      why ??= e;
    }
  }
  if (empty) return '';
  throw why;
}

/** What went wrong, in the browser's own short name for it. */
export const reason = (e: unknown): string => (e instanceof Error || e instanceof DOMException ? e.name : 'Error');
