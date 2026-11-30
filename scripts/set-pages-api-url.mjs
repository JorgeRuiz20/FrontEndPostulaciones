import { writeFileSync } from 'node:fs';

const apiUrl = process.env.API_URL?.trim();
if (!apiUrl) {
  console.warn('API_URL is unset; the published app will not reach its backend.');
  process.exit(0);
}
const parsed = new URL(apiUrl);
if (parsed.protocol !== 'https:') {
  throw new Error('API_URL must use HTTPS for GitHub Pages.');
}
writeFileSync('src/environments/environment.github-pages.ts',
  `export const environment = ${JSON.stringify({ production: true, apiUrl: apiUrl.replace(/\/$/, '') }, null, 2)};\n`);
