'use client';
// Photos for the silhouette are shrunk on the phone before they are
// encrypted, so they stay small and the original never leaves the device.

export async function photoToDataUrl(file: File, maxSide = 520, quality = 0.74): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  try {
    return shrink(bmp, maxSide, quality);
  } finally {
    bmp.close();
  }
}

/** For the guest book: as large as one encrypted record can hold (about 200 KB). */
export const BOOK_MAX = 285_000;
export async function photoForBook(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  try {
    for (const [side, q] of [[1400, 0.8], [1400, 0.68], [1200, 0.66], [1000, 0.62], [800, 0.55], [600, 0.5]]) {
      const url = shrink(bmp, side, q);
      if (url.length <= BOOK_MAX) return url;
    }
    throw new Error('err.generic');
  } finally {
    bmp.close();
  }
}

function shrink(bmp: ImageBitmap, maxSide: number, quality: number): string {
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('err.generic');
  ctx.drawImage(bmp, 0, 0, w, h);
  return c.toDataURL('image/jpeg', quality);
}
