// Store a directory handle only after a player explicitly picks it. A permission
// prompt during a race could steal focus, so a revoked grant uses downloads.
type Folder=FileSystemDirectoryHandle & {
 queryPermission(options:{mode:'readwrite'}):Promise<PermissionState>;
};
type Picker=(options:{id:string,startIn:'pictures',mode:'readwrite'})=>Promise<Folder>;
const picker=(globalThis as typeof globalThis & {showDirectoryPicker?:Picker}).showDirectoryPicker;
const mode='readwrite';
// Only used when persistent storage is unavailable in this document.
let temporary:{folder?:Folder}|undefined;

async function preference(write:boolean,value?:Folder){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open('outrun-photos',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('settings');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
 try{
  return await new Promise<Folder|undefined>((resolve,reject)=>{
   const tx=db.transaction('settings',write?'readwrite':'readonly');
   const store=tx.objectStore('settings');
   const request=write?(value?store.put(value,'folder'):store.delete('folder')):store.get('folder');
   tx.oncomplete=()=>resolve(write?value:request.result as Folder|undefined);
   tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close();}
}
async function restore(){
 // The shell and the Homeward iframe have distinct module instances.
 // Read the shared preference on demand so either one can clear it.
 if(!picker||temporary)return temporary?.folder;
 return preference(false).catch(()=>undefined);
}

export function photoFolderSettings(panel:HTMLElement){
 if(!picker)return;
 const select=document.createElement('button'),clear=document.createElement('button');
 select.type=clear.type='button';
 select.id='tp-photo-folder';clear.id='tp-photo-default';
 clear.textContent='改用瀏覽器下載';
 const refresh=(folder?:Folder)=>{
  select.textContent=folder?'截圖位置　'+folder.name:'選擇截圖資料夾';
  clear.hidden=!folder;
 };
 async function set(next?:Folder){
  refresh(next);
  try{await preference(true,next);temporary=undefined;}
  catch{temporary={folder:next};select.textContent=next?'已設定，僅本次有效':'未能清除儲存位置';}
 }
 select.onclick=async()=>{
  try{
   const selected=await picker.call(window,{id:'outrun-screenshots',startIn:'pictures',mode});
   if(await selected.queryPermission({mode})!=='granted')throw Error('No write access');
   await set(selected);
  }catch(error){
   if((error as DOMException).name!=='AbortError')select.textContent='請允許寫入或改用下載';
  }
 };
 clear.onclick=()=>{select.focus();void set();};
 panel.querySelector('#tp-help-back')!.before(select,clear);
 refresh();void restore().then(refresh);
}

export async function writePhoto(png:Blob,name:string){
 const target=await restore();
 if(!target)return;
 if(await target.queryPermission({mode})!=='granted')throw Error('Photo folder permission expired');
 const file=await target.getFileHandle(name,{create:true});
 const stream=await file.createWritable();
 try{await stream.write(png);await stream.close();}
 catch(e){await stream.abort().catch(()=>{});throw e;}
 return target.name;
}
