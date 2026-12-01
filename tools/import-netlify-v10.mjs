// Copies the images of the Netlify v10 deploy folder into /assets under flat, Shopify-safe names.
//   /assets/img/<hash>.webp       -> assets/v10-<hash>.webp
//   /assets/og/<page>-<hash>.jpg  -> assets/og-<page>.jpg
// Usage: node tools/import-netlify-v10.mjs <path to the deploy folder>
import { copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const [deploy] = process.argv.slice(2);
if (!deploy) throw new Error('Usage: node tools/import-netlify-v10.mjs <deploy folder>');

let copied = 0;
for (const name of await readdir(path.join(deploy, 'assets/img'))) {
  await copyFile(path.join(deploy, 'assets/img', name), path.join('assets', `v10-${name}`));
  copied += 1;
}
for (const name of await readdir(path.join(deploy, 'assets/og'))) {
  const flat = name.replace(/-[0-9a-f]{8}(?=\.)/, '');
  await copyFile(path.join(deploy, 'assets/og', name), path.join('assets', `og-${flat}`));
  copied += 1;
}
console.log(`Copied ${copied} images`);
