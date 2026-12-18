// A document owns one active drive. The Homeward frame receives the same choice
// through its host before creating its own chassis, HUD and traffic.
export let touring=false;
export function selectTouring(on:boolean){touring=on;}

export const mandarin={
 half:Object.freeze({x:.902,z:1.86}),support:1.10,wheelRadius:.38,
 ceilings:[30,55,80,105,130,160] as const,
 grip:.78,response:.135,pull:.35,
};
const reward='outrun.homeward.mandarin.v1';
type Garage=Pick<Storage,'getItem'|'setItem'>;
export function unlocked(store?:Garage){
 try{return (store??localStorage).getItem(reward)==='1';}catch{return false;}
}
// Temporary access is independent of the earned, persistent garage entry.
export const betaTouring=true;
export function canTour(store?:Garage){
 return betaTouring||unlocked(store)||previewMandarin();
}
export function awardMandarin(start:number,finished:boolean,store?:Garage){
 if(start!==0||!finished||touring||unlocked(store))return '';
 try{
  (store??localStorage).setItem(reward,'1');
  return '已解鎖小橘！本機已保存完賽資格。';
 }catch{return betaTouring?'未能儲存完賽資格，封測期間仍可選小橘。':'無法儲存小橘，請允許網站儲存資料。';}
}
export function previewMandarin(){
 return import.meta.env.DEV&&new URLSearchParams(location.search).get('car')==='mandarin';
}
