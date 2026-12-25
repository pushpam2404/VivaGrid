// Turns the renders in out/page into the AVIF files the front page loads. Run it from web/, where sharp is installed.
import { mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';

const sharp = createRequire(`${process.cwd()}/package.json`)('sharp');
const from = new URL('./out/page/', import.meta.url).pathname;
const to = `${process.cwd()}/public/department`;
const SMALL = 0.5;

await Promise.all(['large', 'small', 'report'].map((size) => mkdir(`${to}/${size}`, { recursive: true })));
for (const file of (await readdir(from)).filter((name) => name.endsWith('.png'))) {
  const name = file.replace('.png', '.avif');
  const { width } = await sharp(from + file).metadata();
  const write = (size, w, quality) => sharp(from + file).resize(w).avif({ quality, effort: 4 }).toFile(`${to}/${size}/${name}`);
  if (file.startsWith('report')) {
    await write('report', 480, 70);
  } else {
    await write('large', width, 58);
    await write('small', Math.round(width * SMALL), 58);
  }
}
