// Private Wild Ridge trial. Never add this build to the distribution or the stage registry.
import {build,preview} from 'vite';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const {version}=JSON.parse(await readFile('package.json','utf8'));
const outDir=resolve('test-results/evidence/ridge-h3-04-launch/drive-'+version);
const config={
 configFile:false,envFile:false,root:resolve('src/wild-ridge-h1'),publicDir:false,
 define:{'import.meta.env.VITE_GAME_VERSION':JSON.stringify(version),'import.meta.env.OUTRUN_PRIVATE_CAR_PREVIEW':'false'},
 build:{outDir,emptyOutDir:false,copyPublicDir:false},
 preview:{host:'127.0.0.1',port:46190,strictPort:true,open:false,headers:{'Cache-Control':'no-store'}},
};
if(!process.argv.includes('--serve')){
 const from='content/homeward-d12/',to=outDir+'/runtime/homeward-d12/';
 const digests=JSON.parse(await readFile(from+'sha256.json','utf8'));
 await mkdir(to,{recursive:true});
 for(const file of ['Swallow62-Riviera-road.glb','r7-jacket.glb','r7.driver','r12.sea',
   'THREE-LICENSE.txt','MESHOPT-LICENSE.md','HUMANOIT-LICENSE.txt']){
  const bytes=await readFile(from+file);
  if(createHash('sha256').update(bytes).digest('hex')!==digests[file])throw Error('Unexpected asset '+file);
  await writeFile(to+file,bytes);
 }
 await build(config);
}
if(!process.argv.includes('--build')){
 const server=await preview(config);
 server.printUrls();
}
