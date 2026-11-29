const bodies=['taxi','parcel-van','crossover','dropside','saloon','hatch','parcel-van','saloon','bus','ambulance'] as const;
const finishes=[0x9f695a,0xb9a372,0x547b81,0xab746b,0x698091,0xaca07c,0x83907b,0xb0a477,0xe4dabe,0xf3f1d9];
export const fleetModels=bodies.map((name,i)=>({name,colour:finishes[i],width:name==='bus'?2.49:name==='ambulance'?2.12:1.92,length:name==='bus'?10.60:name==='ambulance'?5.76:4.38,axle:name==='bus'?3.18:name==='ambulance'?1.728:1.285}));
export const fleetSlot=(id:number,role?:string)=>role?Math.max(0,bodies.findIndex(kind=>kind===role)):((id%8)+8)%8;
const serviceRoster=new Map([[0,3],[3,2],[12,2],[17,3],[24,2],[33,2]]);
export const serviceType=(id:number)=>serviceRoster.get(id%40)??0;

/** World-space sockets on the headlamp/tail-lamp surfaces of the shared body meshes.
 * Coast illuminates these same surfaces at dusk without extra real-time lights. */
export type FleetLens={x:number;y:number;z:number;w:number;h:number};
export const fleetLamps=fleetModels.map(({name,width,length}):readonly [FleetLens,FleetLens]=>{
 if(name==='bus'||name==='ambulance')return [
  {x:width*.33,y:1.03,z:length/2,w:.30,h:.14},
  {x:width*.33,y:1.07,z:-length/2,w:.31,h:.18},
 ];
 const van=name==='parcel-van',truck=name==='dropside',tall=name==='hatch'||name==='crossover';
 const belt=van?1.02:truck?.91:tall?.99:.86,tail=van?-2.08:tall?-1.94:-2.13;
 return [{x:.60,y:belt-.17,z:(truck?2.09:2.12)+.031,w:.28,h:.11},
  {x:van?.72:.61,y:belt-.19,z:tail-.048,w:van?.18:truck?.29:.43,h:.12}];
});
