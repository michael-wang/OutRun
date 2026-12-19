/** Symmetric arcade rear-end impulse. It is deliberately NOT rigid-body physics:
 * the leading car loses more forward momentum and is pushed across the lane,
 * while the following car pays a smaller speed cost and also slides sideways. */
export interface RearImpactResponse {
 trailingSpeedMultiplier:number; leadingSpeedMultiplier:number;
 trailingSideSpeed:number; leadingSideSpeed:number;
}
/** Match Coast's existing player sideswipe cost and apply the same share
 * to the other moving vehicle. A same-lane rear impact is asymmetric. */
export function trafficVehicleContactResponse(kind:'side'|'rear',playerIsTrailing:boolean,severity:number){
 const v=clamp(severity,0,1),kick=rearImpactResponse(v);
 if(kind==='side')return {playerSpeedMultiplier:1-(.04+.16*v),targetSpeedMultiplier:1-(.04+.16*v),
  playerSideSpeed:2.2+3.5*v,targetSideSpeed:2.2+3.5*v};
 return {playerSpeedMultiplier:playerIsTrailing?kick.trailingSpeedMultiplier:kick.leadingSpeedMultiplier,
  targetSpeedMultiplier:playerIsTrailing?kick.leadingSpeedMultiplier:kick.trailingSpeedMultiplier,
  playerSideSpeed:playerIsTrailing?kick.trailingSideSpeed:kick.leadingSideSpeed,
  targetSideSpeed:playerIsTrailing?kick.leadingSideSpeed:kick.trailingSideSpeed};
}

/** Same measured separation speeds give the same severity on any course. */
export function movingVehicleSeverity(kind:'side'|'rear',relativeForward:number,relativeSide:number){
 return clamp(kind==='rear'?Math.abs(relativeForward)/40:.15+Math.abs(relativeSide)/14,.12,1);
}

/** Shared impulse for a genuine disabled/wrecked traffic body, not decor. */
export function incidentContactImpulse(sourceSpeed:number,side:number){
 const forward=clamp(Math.max(0,sourceSpeed)*.16,1.8,16),sign=side<0?-1:1;
 return {forward,side:sign*clamp(forward*.26,.45,3),spin:sign*clamp(forward*.045,.13,.55)};
}

const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function rearImpactResponse(severity:number):RearImpactResponse{
 const strength=clamp(severity,0,1);
 return {
  trailingSpeedMultiplier:1-(.055+.125*strength),
  leadingSpeedMultiplier:1-(.12+.19*strength),
  trailingSideSpeed:1.8+2.4*strength,
  leadingSideSpeed:3.8+5.7*strength,
 };
}

/** Civilian contacts trade a short speed loss for a deflection that both
 * drivers can correct. The competitive rival keeps its own blocking rules. */
export function civilianContact(kind:'rear'|'side',trailing:boolean,severity:number,mass=1){
 const f=clamp(severity,0,1),rear=kind==='rear',light=mass<.8;
 const loss=light?.012+.066*f:!rear?.012+.095*f:trailing?.033+.157*f:.008+.031*f;
 return {
  playerSpeedMultiplier:1-loss*(light?mass/.56:mass),
  targetSpeedMultiplier:1-(rear?(trailing?.06+.14*f:.04+.2*f):.025+.15*f)/mass,
  playerSideSpeed:light?.38+1.45*f:(1.25+3.75*f)*Math.sqrt(mass),
  targetSideSpeed:(1.65+3.55*f)/Math.sqrt(mass),
 };
}
