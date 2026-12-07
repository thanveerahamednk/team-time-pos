import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

// Rasterize the existing, source-owned brand icon; no external assets are downloaded.
const source = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const output = new URL('../public/icons/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  for (const [file, size, scale] of [
    ['icon-192.png', 192, 0.88],
    ['icon-512.png', 512, 0.88],
    ['maskable-512.png', 512, 0.64],
    ['apple-touch-icon.png', 180, 0.88],
  ]) {
    const data = await page.evaluate(
      async ({ source, size, scale }) => {
        const image = new Image();
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        context.fillStyle = '#ec171c';
        context.fillRect(0, 0, size, size);
        const offset = (size - size * scale) / 2;
        context.drawImage(image, offset, offset, size * scale, size * scale);
        return canvas.toDataURL('image/png').split(',')[1];
      },
      { source, size, scale },
    );
    await writeFile(new URL(file, output), Buffer.from(data, 'base64'));
  }
} finally {
  await browser.close();
}
