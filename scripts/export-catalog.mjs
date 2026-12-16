// Writes the shared catalog (foods and pixel art) from the live database to a JSON file you can keep in git.
// The catalog lives in D1 now, so this is how its history stays outside the database too.
//   node scripts/export-catalog.mjs [https://food.io27.com] [catalog.json]
// It reads the public /api/catalog, so it needs no sign-in.
import fs from 'node:fs';

const base = (process.argv[2] || 'https://food.io27.com').replace(/\/$/, '');
const out = process.argv[3] || 'catalog.json';
const res = await fetch(base + '/api/catalog');
if (!res.ok) { console.error(`Couldn't read ${base}/api/catalog (${res.status}).`); process.exit(1); }
const cat = await res.json();
fs.writeFileSync(out, JSON.stringify(cat, null, 1) + '\n');
console.log(`Wrote ${out}: ${cat.foods.length} foods, ${Object.keys(cat.sprites).length} sprites, version ${cat.version}.`);
