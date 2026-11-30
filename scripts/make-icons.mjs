// Generuje favicon.svg i ikony PWA (192, 512, maskable) z SVG kreta.
// Uruchom: npm run icons
import fs from 'node:fs';
import sharp from 'sharp';

const mole = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">
  ${bg ? `<rect width="64" height="64" rx="${bg === 'mask' ? 0 : 14}" fill="#f7f3ee"/>` : ''}
  <g transform="${bg === 'mask' ? 'translate(9.6 9.6) scale(0.7)' : bg ? 'translate(4 4) scale(0.875)' : ''}">
  <path d="M33 9 C 35 3, 42 2, 44 4 C 41 5, 37 7, 34 11 Z" fill="#8ccfa5"/>
  <ellipse cx="32" cy="38" rx="22" ry="21" fill="#b9a6c9"/>
  <ellipse cx="32" cy="45" rx="13" ry="11" fill="#e9dff0"/>
  <path d="M22 30 q3 -3 6 0" stroke="#4a4458" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M36 30 q3 -3 6 0" stroke="#4a4458" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="32" cy="36.5" rx="4.2" ry="3.2" fill="#f3a5b5"/>
  <circle cx="20" cy="37" r="2.6" fill="#f6c3cf"/><circle cx="44" cy="37" r="2.6" fill="#f6c3cf"/>
  <path d="M15 50 q-4 2 -3 6 q3 0 6 -3 Z" fill="#f0c9b0"/><path d="M49 50 q4 2 3 6 q-3 0 -6 -3 Z" fill="#f0c9b0"/>
  </g></svg>`;

fs.mkdirSync('public/icons', { recursive: true });
fs.writeFileSync('public/favicon.svg', mole(false).replace(' width="512" height="512"', ''));
await sharp(Buffer.from(mole('round'))).resize(192, 192).png().toFile('public/icons/icon-192.png');
await sharp(Buffer.from(mole('round'))).resize(512, 512).png().toFile('public/icons/icon-512.png');
await sharp(Buffer.from(mole('mask'))).resize(512, 512).png().toFile('public/icons/icon-512-maskable.png');
// iPhone: ikona 180×180 bez przezroczystości (iOS sam zaokrągla rogi).
await sharp(Buffer.from(mole('mask'))).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
console.log('Ikony gotowe.');
