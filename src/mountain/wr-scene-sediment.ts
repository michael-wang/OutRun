// Scene finish: diagonally deposited runoff and embedded shingle, not a
// row of reflective rails. Reuses the tested Ford atlas and physical water
// level; nothing here introduces a puddle, collider, or surface class.
export function wrSceneSedimentGLSL(approachGravel: boolean): string {
 const fadeIn=approachGravel?"1090.,1106.":"1170.,1240.";
 return `
 float wsRelief=0.0,wsDamp=0.0;
 float wsReach=apBand(vApFord.z,vec4(${fadeIn},1530.,1615.));
 if(wsReach>.001){
  vec2 q=vApFord.xz;
  float nearFade=1.-smoothstep(27.,117.,length(vViewPosition));
  vec3 mid=texture2D(apTile,vec2(q.x*.047+q.y*.023,q.y*.047-q.x*.027)).rgb;
  vec3 fine=texture2D(apTile,vec2(q.x*.74+q.y*.28,q.y*.66-q.x*.31)).rgb;
  float runoff=.5+.25*sin(q.x*.224+q.y*.083+sin(q.y*.025)*1.73)
                  +.18*sin(q.x*.437-q.y*.138+mid.b*1.2);
  float lobe=smoothstep(.17,.82,mid.g*.69+runoff*.31);
  float dryMask=1.-smoothstep(-.10,.020,apDepth(vApFord))*smoothstep(-.91,.14,apBank(q));
  float t=wsReach*dryMask*(1.-.58*apWet*apRange(q.y));
  float damp=clamp(.15+.36*smoothstep(.42,.72,mid.r*.72+runoff*.28)+.31*apWet,0.,.83);
  float chip=smoothstep(.39,.74,fine.b)*smoothstep(.36,.72,mid.g*.73+fine.g*.27);
  vec3 silt=mix(vec3(.119,.093,.068),vec3(.222,.173,.116),lobe)*(.77+.42*fine.g);
  vec3 gravel=mix(vec3(.102,.127,.129),vec3(.295,.268,.203),fine.r);
  vec3 layer=mix(silt,gravel,chip*(.52+.31*nearFade));
  layer*=mix(vec3(1.),vec3(.57,.66,.69),damp);
  diffuseColor.rgb=mix(diffuseColor.rgb,layer,t*.90);
  wsDamp=t*damp;
  wsRelief=t*nearFade*(chip*.013+fine.r*.004-.005);
 }
 `;
}
export const wrSceneSedimentNormalGLSL = `
 vec3 wsX=dFdx(-vViewPosition),wsY=dFdy(-vViewPosition);
 vec3 wsRX=cross(wsY,normal),wsRY=cross(normal,wsX);
 float wsDet=dot(wsX,wsRX);
 normal=normalize(normal-(dFdx(wsRelief)*wsRX+dFdy(wsRelief)*wsRY)*sign(wsDet)/max(abs(wsDet),.00001));
 `;

export const wrSceneAsphaltGLSL = `
 {
  vec2 q=vApFord.xz;
  float reach=apBand(q.y,vec4(1581.,1593.,1711.,1723.));
  vec3 coarse=texture2D(apTile,vec2(.080*q.x+.035*q.y,-.035*q.x+.080*q.y)).rgb;
  vec3 fine=texture2D(apTile,vec2(.61*q.x-.37*q.y,.37*q.x+.61*q.y)).rgb;
  float nearWeight=1.-smoothstep(24.,85.,length(vViewPosition));
  float wear=smoothstep(.28,.75,.65*coarse.g+.35*coarse.r);
  float grain=smoothstep(.29,.76,.60*fine.b+.40*fine.g);
  vec3 worn=diffuseColor.rgb*mix(.87,1.10,wear)*(1.+nearWeight*.18*(2.*grain-1.));
  diffuseColor.rgb=mix(diffuseColor.rgb,worn,reach);
 }
`;