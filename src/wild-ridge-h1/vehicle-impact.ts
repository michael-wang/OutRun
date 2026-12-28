import {easySlideContact,type FlowMotion} from '../arcade/flow-driving';
import {civilianContact,trafficVehicleContactResponse,movingVehicleSeverity} from '../arcade-contact';

/** Translate the shared rear-end impulse to Mountain's route-relative heading.
 * Two-wheel crashes and head-on encounters retain their distinct local response. */
export function mountVehicleImpact(
 m:FlowMotion,vehicle:{kind:'car'|'bus'|'bicycle'|'motorcycle';side:number;speed:number;oncoming:boolean;contactKind:'rear'|'side';playerIsTrailing:boolean},rival=false,
){
 const big=vehicle.kind==='bus',twoWheels=vehicle.kind==='bicycle'||vehicle.kind==='motorcycle';
 const relative=m.speed-(vehicle.oncoming?-vehicle.speed:vehicle.speed);
 const force=twoWheels||vehicle.oncoming?Math.min(.9,.27+Math.abs(relative)*.014+(big?.15:0)):
  movingVehicleSeverity(vehicle.contactKind,relative,m.sideSpeed);
 const mass=big?1.4:twoWheels?vehicle.kind==='bicycle'?.42:.56:1;
 const impulse=rival?trafficVehicleContactResponse(vehicle.contactKind,vehicle.playerIsTrailing,force):
  civilianContact(vehicle.contactKind,vehicle.playerIsTrailing,force,mass);
 m.speed*=vehicle.oncoming?(big?.67:.74):impulse.playerSpeedMultiplier;
 m.heading-=vehicle.side*Math.min(twoWheels?.058:.16,Math.atan2(impulse.playerSideSpeed,Math.max(8,m.speed)));
 easySlideContact(m,twoWheels?force*.45:force);
 return force;
}
