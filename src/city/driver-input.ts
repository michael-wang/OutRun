/** Keep City's input adapter aligned with the shared race controller while
 * retaining City's own phase transitions and route-coordinate conversion. */
export function readCityDrivingInput(
 touchPedal: 'gas'|'brake'|null,keyGas:boolean,keyBrake:boolean,touchAxis:number|null,
 pad?:Pick<Gamepad,'mapping'|'buttons'|'axes'>|null,touchStrength=1,
){
 const standard=pad?.mapping==='standard'?pad:undefined;
 const button=(i:number)=>standard?.buttons[i];
 const pressed=(i:number)=>{const b=button(i);return !!b&&(b.pressed||b.value>.5);};
 const stick=standard?.axes[0]??0;
 return {
  gas:keyGas?1:Math.max(touchPedal==='gas'?touchStrength:0,button(7)?.value??0),
  brake:keyBrake?1:Math.max(touchPedal==='brake'?touchStrength:0,button(6)?.value??0),
  axis:touchAxis??(Math.abs(stick)>.08?stick:0),
  padLeft:pressed(14),
  padRight:pressed(15),
 };
}
