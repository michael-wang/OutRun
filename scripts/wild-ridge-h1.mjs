// Private Wild Ridge trial. Never add this build to the distribution or the stage registry.
import {build,preview} from 'vite';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {drivingAssets} from './homeward/d12-pack.mjs';
import {resolve} from 'node:path';

const {version}=JSON.parse(await readFile('package.json','utf8'));
const outDir=resolve('test-results/evidence/ridge-h3-05-ranges/drive-'+version);
const config={
 configFile:false,envFile:false,root:resolve('src/wild-ridge-h1'),publicDir:false,
 define:{'import.meta.env.VITE_GAME_VERSION':JSON.stringify(version),'import.meta.env.OUTRUN_PRIVATE_CAR_PREVIEW':'false'},
 build:{outDir,emptyOutDir:false,copyPublicDir:false},
 preview:{host:'127.0.0.1',port:46194,strictPort:true,open:false,headers:{'Cache-Control':'no-store'}},
};
if(!process.argv.includes('--serve')){
 const to=outDir+'/runtime/homeward-d12/';
 await mkdir(to,{recursive:true});
 for await(const {file,source} of drivingAssets({includeMandarin:false}))await writeFile(to+file,source);
 await build(config);
}
if(!process.argv.includes('--build')){
 const server=await preview(config);
 server.printUrls();
}
