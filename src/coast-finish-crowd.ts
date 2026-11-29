import type * as THREE from 'three';
import {finishCrowdSlots,finishSupporters,type CrowdLayout,type ExtraSpectator,type Frame} from './arcade/finish-supporters';
import {coastBeachHeight} from './scenery-cross-section';
import {COAST_DRAIN_X} from './coast-roadside-layout';
import {coastFarmVergeAt} from './coast-farm-verge';

const extras:ExtraSpectator[]=[
 ...[-9,4,16,30,41,55].flatMap((d,i)=>[
  {at:d,x:15.15+(i%2)*.41,role:'fan' as const},
  {at:d+1.65,x:16.5+(i%3)*.36,role:'fan' as const},
  {at:d+3.4,x:15.68,role:'fan' as const},
  {at:d+5.1,x:17.7,role:'fan' as const},
 ]),
 ...[-5,13,29,51].map((at,i)=>({at,x:COAST_DRAIN_X.rightLip+1.23,role:'police' as const,facing:i%2===0?-.71:.79})),
 ...[[9,-18],[12,-21],[21,-18.7],[26,-21.5],[33,-19],[41,-23],[48,-19],[54,-20],[59,-19],[69,-18.4],[98,-19]].map(([at,x],i)=>({at,x,role:'beach' as const,facing:i%2?2.7:-1.7})),
];
const coastLayout=(halfAt:(d:number)=>number):CrowdLayout=>({
 spectator:(d,side,i)=>side<0?-(halfAt(d)+3.18+(i%3===0?.47:0)):COAST_DRAIN_X.rightLip+1.60+(i%3===0?.44:0),
 rail:(d,side)=>side<0?-(halfAt(d)+2.48):COAST_DRAIN_X.rightLip+.72,
 // The timber safety fence already follows the sea side; avoid a second
 // temporary steel rail there. Keep a discreet spectator rail inland.
 railPalette:(d,side)=>coastFarmVergeAt(d)?side<0?null:[0x795e44,0xa88d66]:[0x8f9d9a,0xa9b7b4],
 ground:(x,f,d)=>coastBeachHeight(x,f.position.y,f.right.y,d)
});

export function coastCrowdSlots(finish:number,sample:(d:number)=>Frame,halfAt:(d:number)=>number){
 return finishCrowdSlots(finish,sample,coastLayout(halfAt));
}

export function coastFinishCrowd(scene:THREE.Scene,finish:number,sample:(d:number)=>Frame,halfAt:(d:number)=>number){
 return finishSupporters(scene,finish,sample,{...coastLayout(halfAt),extras});
}
