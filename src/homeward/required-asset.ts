// A missing sky plate or map index blocks the entire grid. Retry the failed
// read only, keeping the same build and leaving a second failure to the host.
export async function requiredAsset<T>(signal:AbortSignal,read:(retry:boolean)=>Promise<T>):Promise<T>{
 signal.throwIfAborted();
 try{return await read(false)}
 catch{
  signal.throwIfAborted();
  return read(true);
 }
}
