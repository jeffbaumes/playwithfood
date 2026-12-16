/* Back up the live D1 database as SQL (schema, then every row), since `flint d1 export` currently writes an empty dump.
   node scripts/backup-db.mjs <file>   The file holds real user data: keep it out of the repo. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
if (!process.argv[2]) { console.error('Usage: node scripts/backup-db.mjs <file>'); process.exit(1); }
const q = sql => JSON.parse(execFileSync('flint', ['d1','query','playwithfood','--sql',sql],{maxBuffer:1<<29}).toString()).results;
const lit = v => v===null?'NULL':typeof v==='number'?String(v):"'"+String(v).replace(/'/g,"''")+"'";
const out=['PRAGMA foreign_keys=OFF;','BEGIN TRANSACTION;'];
const objs=q("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END, name");
const counts={};
for(const o of objs){ out.push(o.sql+';'); }
for(const o of objs.filter(o=>o.type==='table')){
  const rows=q(`SELECT * FROM "${o.name}"`); counts[o.name]=rows.length;
  for(const r of rows){const k=Object.keys(r); out.push(`INSERT INTO "${o.name}" (${k.map(x=>'"'+x+'"').join(',')}) VALUES (${k.map(x=>lit(r[x])).join(',')});`);}
}
out.push('COMMIT;');
fs.writeFileSync(process.argv[2],out.join('\n')+'\n',{mode:0o600});
console.log(counts);
