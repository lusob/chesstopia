// Uso: node scripts/make-icons.mjs → public/icon.svg, icon-maskable.svg y PNG 32/180/192/512.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { appIconSvg } from './icon-src.mjs';
const any = appIconSvg({ rounded: true });
const mask = appIconSvg({ rounded: false });
writeFileSync('public/icon.svg', any);
writeFileSync('public/icon-maskable.svg', mask);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage();
const shot = async (svg, size, out, bg = 'transparent') => {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<html><body style="margin:0;background:${bg}"><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${size}" height="${size}" style="display:block"></body></html>`);
  await p.waitForTimeout(100);
  await p.screenshot({ path: out, omitBackground: bg === 'transparent' });
};
await shot(any, 32, 'public/favicon-32.png');
await shot(mask, 180, 'public/apple-touch-icon.png', '#2b8fd6');
await shot(any, 192, 'public/icon-192.png');
await shot(any, 512, 'public/icon-512.png');
await shot(mask, 512, 'public/icon-maskable-512.png', '#2b8fd6');
await b.close();
console.log('ok');
