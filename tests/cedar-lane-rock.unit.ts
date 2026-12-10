import {afterAll,beforeAll,expect,it,vi} from 'vitest';

type Road=typeof import('../src/mountain/canyon-road');
type Driver=typeof import('../src/mountain/canyon-driver');
type Contact=typeof import('../src/mountain/ford-boulder-contact');
let road:Road,driver:Driver,contact:Contact;

beforeAll(async()=>{
 vi.stubGlobal('location',{search:''});
 road=await import('../src/mountain/canyon-road');
 driver=await import('../src/mountain/canyon-driver');
 contact=await import('../src/mountain/ford-boulder-contact');
});
afterAll(()=>vi.unstubAllGlobals());

it('dislodges the production Cedar lane slab without stopping the car or repeatedly applying an impact',()=>{
 const rock=road.h3LaneRock!;
 expect(rock).toBeDefined();
 const d=driver.createMountainDrive();
 d.s=rock.at-4;d.motion.lateral=rock.u;d.motion.speed=60;
 let before=0,after=0,contactStation=0;
 for(let i=0;i<60;i++){
  const speed=d.motion.speed;
  driver.advanceMountain(d,.01,0,1,0);
  if(d.rockfallHit){before=speed;after=d.motion.speed;contactStation=d.s;}
  if(d.s>rock.at+8)break;
 }
 expect(d.hit).toBe(1);
 expect(before*3.6).toBeGreaterThan(200);
 expect(after/before).toBeGreaterThan(.65);
 expect(after/before).toBeLessThan(.83);
 expect(d.s).toBeGreaterThan(rock.at+8);
 const offset=contact.cedarRockOffset(d.cedarRock);
 expect(Math.hypot(offset.x,offset.z)).toBeGreaterThan(1.4);
 console.log('Cedar slab',Math.round(before*3.6),'->',Math.round(after*3.6),'km/h at',contactStation.toFixed(2),'m; moved',Math.hypot(offset.x,offset.z).toFixed(2),'m when player clears');
});

it('sweeps the translated collision footprint and resets the slab to the original position',()=>{
 const rock=road.h3LaneRock!;
 const fresh=contact.createCedarRockSlide(),shifted=contact.createCedarRockSlide();
 const yaw=road.worldYaw(road.sample(rock.at).heading);
 const hit=(u:number,shift?:ReturnType<Contact['cedarRockOffset']>)=>
  contact.fordFootprintHit(rock,rock.at-4,u,rock.at+8,u,yaw,shift);
 expect(hit(rock.u)).toBeDefined();
 expect(contact.bumpCedarRock(shifted,68,1)).toBe(true);
 expect(contact.bumpCedarRock(shifted,68,1)).toBe(false);
 contact.stepCedarRock(shifted,2);
 const offset=contact.cedarRockOffset(shifted);
 expect(Math.hypot(offset.x,offset.z)).toBeGreaterThan(3);
 expect(hit(rock.u,offset)).toBeUndefined();
 expect(hit(rock.u-2.35,offset)).toBeDefined();
 expect(contact.cedarRockOffset(fresh)).toEqual({x:0,y:0,z:0});
 expect(hit(rock.u,contact.cedarRockOffset(fresh))).toBeDefined();
});
