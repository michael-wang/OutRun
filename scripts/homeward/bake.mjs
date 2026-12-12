// Run from the repo root. Keep baked review data outside all public build inputs.
import {buildSync} from 'esbuild';
import {mkdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const dir='test-results/evidence/homeward-greybox/data';
mkdirSync(dir,{recursive:true});
const js=buildSync({entryPoints:['scripts/homeward/world.ts'],platform:'node',bundle:true,external:['three'],format:'cjs',write:false}).outputFiles[0].text;
const module={exports:{}};
new Function('module','require',js)(module,createRequire(import.meta.url));
const save=(name,data)=>writeFileSync(dir+'/'+name,data);
module.exports.bake(save);
