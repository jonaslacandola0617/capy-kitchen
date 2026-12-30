/** node art/icons.mjs: app icons from the capybara. */
import fs from 'node:fs';
import sharp from 'sharp';

const out = new URL('../public/icons/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const make = async (file, size, scale, round) => {
  const w = Math.round(size * scale);
  const capy = await sharp(new URL('./custom/capy_happy.png', import.meta.url).pathname).extract({ left: 0, top: 0, width: 670, height: 670 }).resize(w, w, { fit: 'contain', background: '#0000' }).toBuffer();
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" rx="${round ? size * 0.22 : 0}" fill="#f7b9ab"/><circle cx="50%" cy="54%" r="41%" fill="#ffe9bd"/></svg>`;
  const flat = await sharp(Buffer.from(bg)).composite([{ input: capy, left: Math.round((size - w) / 2), top: Math.round((size - w) * 0.62) }]).png().toBuffer();
  await sharp(flat).png({ palette: true, quality: 90 }).toFile(out + file);
};
await Promise.all([make('icon-192.png', 192, 0.86, true), make('icon-512.png', 512, 0.86, true), make('maskable-512.png', 512, 0.66, false), make('apple-touch-icon.png', 180, 0.82, false)]);
