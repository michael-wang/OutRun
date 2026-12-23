import {optionBPackaging} from './scripts/option-b-packaging';
import {optionBLocalServer} from './scripts/option-b-local-server';
import {defineConfig, type Plugin} from 'vite';
import {cp, mkdir, open, realpath, lstat, link, unlink, readdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import homewardDigests from './content/homeward-d12/sha256.json';
import {version} from './package.json';
import {join,relative,resolve,sep} from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';

/** Dev-only, same-origin screenshot archive. The client never supplies a path. */
function captureArchive():Plugin {
 let count=0,active=0;const recent:number[]=[];
 return {name:'outrun-capture-archive',apply:'serve',configureServer(server){
  const root=resolve(server.config.root),captureRoot=join(root,'captures');
  const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  const local=(req:import('node:http').IncomingMessage)=>{
   const address=req.socket.remoteAddress?.replace(/^::ffff:/,'');
   let hostname='';try{hostname=new URL(`http://${req.headers.host}`).hostname;}catch{return false;}
   return (address==='127.0.0.1'||address==='::1')&&['localhost','127.0.0.1','[::1]'].includes(hostname);
  };
  server.middlewares.use('/__outrun_photo_info',(req,res)=>{
   if(req.method!=='GET'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'&&req.headers['sec-fetch-site']!=='none')){res.statusCode=403;res.end();return;}
   res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
   res.end(JSON.stringify({folder:process.platform==='win32'?join(captureRoot,day()):null,openAllowed:process.platform==='win32'&&local(req)}));
  });
  server.middlewares.use('/__outrun_open_photos',async(req,res)=>{
   const host=req.headers.host,origin=req.headers.origin,site=req.headers['sec-fetch-site'];
   if(req.method!=='POST'||process.platform!=='win32'||!local(req)||!host||origin!==`http://${host}`||(site&&site!=='same-origin')||Number(req.headers['content-length']||0)>0||req.headers['transfer-encoding']){res.statusCode=403;res.end();return;}
   try{
    await mkdir(captureRoot,{recursive:true});if((await lstat(captureRoot)).isSymbolicLink())throw Error('Invalid capture directory');
    const actual=await realpath(captureRoot),actualRoot=await realpath(root);if(!actual.toLowerCase().startsWith((actualRoot+sep).toLowerCase()))throw Error('Invalid capture directory');
    const folder=join(actual,day());await mkdir(folder,{recursive:true});if((await lstat(folder)).isSymbolicLink()||!(await realpath(folder)).toLowerCase().startsWith((actual+sep).toLowerCase()))throw Error('Invalid dated directory');
    const explorer=join(process.env.SystemRoot??'C:\\Windows','explorer.exe');
    await new Promise<void>((resolve,reject)=>{const child=spawn(explorer,[folder],{shell:false,windowsHide:false});child.once('spawn',()=>resolve());child.once('error',reject);});res.statusCode=204;res.end();
   }catch{res.statusCode=500;res.end();}
  });
  server.middlewares.use('/__outrun_capture',async(req,res)=>{
   const reply=(code:number,value:unknown)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value));};
   if(req.method!=='POST'){reply(405,{error:'POST required'});return;}
   const origin=req.headers.origin,host=req.headers.host,site=req.headers['sec-fetch-site'];
   if(!origin||!host||origin!==`http://${host}`||(site&&site!=='same-origin'&&site!=='none')){reply(403,{error:'Same-origin request required'});return;}
   const now=Date.now();while(recent.length&&recent[0]<now-60000)recent.shift();if(recent.length>=60||active>=4){reply(429,{error:'Capture queue busy'});return;}recent.push(now);active++;
   try{
    const parts:Buffer[]=[];let size=0;for await(const part of req){const data=Buffer.from(part);size+=data.length;if(size>11*1024*1024)throw Error('Capture exceeds size limit');parts.push(data);}
    const body=JSON.parse(Buffer.concat(parts).toString('utf8'));if(typeof body.png!=='string'||!body.png.startsWith('data:image/png;base64,')||!body.meta||typeof body.meta!=='object')throw Error('Invalid capture');
    const png=Buffer.from(body.png.slice(22),'base64'),signature=Buffer.from([137,80,78,71,13,10,26,10]);if(png.length<32||png.length>8*1024*1024||!png.subarray(0,8).equals(signature))throw Error('Invalid PNG');
    await mkdir(captureRoot,{recursive:true});if((await lstat(captureRoot)).isSymbolicLink())throw Error('Capture directory cannot be a symlink');const actual=await realpath(captureRoot),actualRoot=await realpath(root);if(!actual.toLowerCase().startsWith((actualRoot+sep).toLowerCase()))throw Error('Invalid capture directory');
    const date=new Date(),day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'),folder=join(actual,day);await mkdir(folder,{recursive:true});if((await lstat(folder)).isSymbolicLink()||!(await realpath(folder)).toLowerCase().startsWith((actual+sep).toLowerCase()))throw Error('Invalid dated directory');
    const name=`${date.toISOString().replace(/[:.]/g,'-')}-${randomUUID()}`,path=join(folder,name);const temp=path+'.tmp',file=await open(temp,'wx');try{await file.writeFile(png);await file.close();await link(temp,path+'.png');}finally{await file.close().catch(()=>{});await unlink(temp).catch(()=>{});}
    const allowed=['buildVersion','fps','stageCode','seed','capturedAt','time','distance','speed','steer','grade','roadX','halfWidth','carPosition','carRotation','roadPosition','surfaceGap','wheels'];const meta=Object.fromEntries(allowed.filter(k=>k in body.meta).map(k=>[k,body.meta[k]]));const sidecar=await open(path+'.json','wx');try{await sidecar.writeFile(JSON.stringify(meta,null,2));}finally{await sidecar.close();}
    reply(200,{path:`captures/${day}/${name}.png`,count:++count});
   }catch(e){reply(400,{error:e instanceof Error?e.message:'Capture failed'});}finally{active--;}
  });
 }};
}
const homewardBakeDir='content/homeward-d12';
const homewardCacheFiles=['atlas.json','far.bin.gz','journey.bin.gz','journey-land.bin.gz'] as const;
const homewardRawFiles=['far.bin','journey.bin','journey-land.bin'] as const;
const homewardPublicDir='homeward-data/'+version;
const drivingModels=['Mandarin-SUN-062-road.glb','Swallow62-Riviera-road.glb','r7-jacket.glb','r7.driver','r12.sea'] as const;
function homewardPackaging():Plugin{
 return {name:'homeward-packaging',apply:'build',async buildStart(){
  async function checked(file:keyof typeof homewardDigests){
   const data=await readFile(join(homewardBakeDir,file));
   if(createHash('sha256').update(data).digest('hex')!==homewardDigests[file])throw Error('Unexpected D12 payload: '+file);
   return data;
  }
  for(const file of [...drivingModels,'THREE-LICENSE.txt','MESHOPT-LICENSE.md','HUMANOIT-LICENSE.txt'] as const)
   this.emitFile({type:'asset',fileName:'runtime/homeward-d12/'+file,source:await checked(file)});
  for(const file of homewardCacheFiles){
   const source=await checked(file);
   this.emitFile({type:'asset',fileName:homewardPublicDir+'/'+file,source});
   if(file.endsWith('.gz'))this.emitFile({type:'asset',fileName:homewardPublicDir+'/'+file.slice(0,-3),source:gunzipSync(source)});
  }
 }};
}

// Include the current coast and its Worker dependencies on the first offline
// install. The Canyon runtime mesh stays on demand; it is not a Coast/page boot cost.
function offlineCoast():Plugin {
 const mode=process.env.VITE_KENTING_INSTALLATION;
 const relocated=mode==='relocated';
 const shore=relocated?'generated/coast-shore-beach2-r1.shore':
  mode==='original'?'generated/coast-shore.shore':'generated/coast-shore-working-harbour.shore';
 // Production always uses the integrated A5 road and prepared regional meshes.
 // Keep both tea paths. Dev and the editable inputs remain untouched.
 const retired=new Set(['runtime/wild-ridge-regions.glb',...[
  'A5-ranch-deck-source-trim',
  'cedar','cedar-r11','cedar-r11b','cedar-r11-final',
  'ford','ford-r11','ford-r11b',
  'crest','crest-r11',
  'joints','joints-r11','joints-r11b','joints-r11-hand',
 ].map(file=>'runtime/wild-ridge-integrated/'+file+'.glb')]);
 return {name:'outrun-offline-coast',apply:'build',async generateBundle({dir}){
  if(!dir)throw Error('Missing site output directory');
  await cp('public',dir,{recursive:true,filter:path=>{
   const name=relative('public',path).split(sep).join('/');
   // Local bake directories can also contain many experimental shorelines.
   if(name.startsWith('generated/'))return name===shore||relocated&&name==='generated/coast-farm-ground-r1.bin';
   return !retired.has(name);
  }});
 },async writeBundle({dir},bundle){
  if(!dir)throw Error('Missing site output directory');
  const files=new Set(Object.keys(bundle)),onDemand:string[]=[];
  for(const path of await readdir(dir,{recursive:true})){
   const name=path.split(sep).join('/');
   if(name.startsWith('runtime/wild-ridge')&&(await lstat(join(dir,name))).isFile())onDemand.push(name);
   if(/^(icons|ui)\/.*\.png$|^assets\/coast-(boats|nature|props)\/.*\.(glb|png)$|^assets\/coast-farm-probes\/[^/]+\.cube$/.test(name))files.add(name);
  }
  if(relocated)files.add('generated/coast-farm-ground-r1.bin');
  files.add('music-credits.html');
  for(const cue of ['swallow','mandarin','mandarin-finish'])files.add('runtime/homeward-music/'+cue+'.hwm');
  for(const name of ['index.html','manifest.webmanifest','ui/city-loading-cinematic.jpg','ui/coast-loading-sailboats.jpg','ui/wild-ridge-dawn-tea.webp','ui/wild-ridge-dawn-tea-portrait.webp','ui/homeward-after-rain.webp','runtime/riviera62-rear-arch-r6.glb','runtime/riviera62-forged-wheel-r5.glb',shore,'assets/coast-nature/models.json','assets/coast-nature/headland-grove.json','assets/coast-nature/sediment-grain.png','assets/coast-farm/rice-near.glb','assets/coast-farm/scarecrow.glb'])files.add(name);
  for(const file of homewardRawFiles)files.delete(homewardPublicDir+'/'+file);
  const paths=[...files].sort(),hash=createHash('sha256');
  for(const name of [...paths,...onDemand.sort()])hash.update(name).update('\0').update(await readFile(join(dir,name)));
  const models=Object.fromEntries(await Promise.all(drivingModels.map(async file=>{
   const path='runtime/homeward-d12/'+file;
   return [path,{bytes:(await lstat(join(dir,path))).size,sha256:homewardDigests[file]}];
  })));
  const template=await readFile('public/sw.js','utf8');
  const revision=hash.update(template).digest('hex').slice(0,20);
  await writeFile(join(dir,'sw.js'),template.replace('BUILD_REVISION',revision).replace('/* BUILD_FILES */ []',JSON.stringify(paths)).replace('/* STAGED_FILES */ []',JSON.stringify(onDemand)).replace('/* MODEL_FILES */ {}',JSON.stringify(models)));
 }};
}
function buildCommit(){
 if(process.env.GITHUB_SHA)return process.env.GITHUB_SHA;
 try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','ignore']}).trim();}
 catch{return null;}
}
const wildRidgeProductionDefaults: Record<string,string> = Object.fromEntries(
  ["import.meta.env.VITE_WR_LOCAL_DEFAULT","import.meta.env.VITE_WR_MOBILE_TIMING","import.meta.env.VITE_WR_MOBILE_FAST","import.meta.env.VITE_WR_H3_GROUND_BAKE","import.meta.env.VITE_WR_CEDAR_BANK_BAKE","import.meta.env.VITE_WR_FORD_RELIEF_BAKE","import.meta.env.VITE_WR_UPPER_FORD_GROUND_BAKE","import.meta.env.VITE_WR_CREST_CANOPY_BAKED","import.meta.env.VITE_WR_WORKING_PASTURE_BAKE","import.meta.env.VITE_WR_RANCH_REFINE_BAKE","import.meta.env.VITE_WR_RANCH_SKIP_INTERMEDIATE_DERIVED","import.meta.env.VITE_WR_STAGED_LOAD","import.meta.env.VITE_WR_STAGED_TEA","import.meta.env.VITE_WR_STAGED_SHADOWS","import.meta.env.VITE_WR_LOWER_FORD_BAKED","import.meta.env.VITE_WR_PASTURE_LOCAL_GRID","import.meta.env.VITE_WR_UPPER_FORD_MESH_PACKET","import.meta.env.VITE_WR_RANCH_STONE_START_BAKE"]
    .map(key => [key, JSON.stringify("1")]),
);
const homewardBaked = homewardCacheFiles.every(name =>
  existsSync(join(homewardBakeDir,name)));
export default defineConfig({cacheDir:'.vite-r11-review-cache',define:{...wildRidgeProductionDefaults,'import.meta.env.VITE_GAME_VERSION':JSON.stringify(version),'import.meta.env.HOMEWARD_BAKED':JSON.stringify(homewardBaked),'import.meta.env.VITE_BUILD_SHA':JSON.stringify(buildCommit()),'import.meta.env.OUTRUN_PRIVATE_CAR_PREVIEW':JSON.stringify(process.env.OUTRUN_PRIVATE_PREVIEW==='1')},base:process.env.OUTRUN_SITE_BASE??'/',build:{copyPublicDir:false,rollupOptions:{input:{menu:resolve('index.html'),homeward:resolve('src/homeward/index.html')}}},plugins:[homewardPackaging(),optionBPackaging(),optionBLocalServer(),captureArchive(),offlineCoast()],server:{hmr:false,watch:{ignored:['**/art-prototype/output/**','**/docs/evidence/**','**/captures/**','**/test-results/**','**/*.log']}}});
