// Road-aligned relief for the exposed Wild Ridge river road. The genuine
// creek, collision mesh, weather and tire/handling pipeline are untouched.
export const fordMudColorGLSL=`
 float wrMudRelief=0.0;
 float wrMudMoisture=0.0; float wrMudFilm=0.0;
 float wrZ=vApFord.z;
 float wrBed=apBand(wrZ,vec4(373.0,415.0,1397.0,1505.0));
 if(wrBed>.001){
  vec2 wrXZ=vApFord.xz;
  float wrBank=apBank(wrXZ),wrWater=apDepth(vApFord);
  // Feather out at the wetted channel instead of putting wet-film art on
  // top of water or replacing the three different shingle deposits.
  float wrDry=1.0-smoothstep(-.16,.015,wrWater)*smoothstep(-1.9,-.25,wrBank);
  float wrCrossingKeep=apRange(wrZ)*smoothstep(-3.1,-.25,wrBank)*.59;
  float wrWeight=wrBed*wrDry*(1.-wrCrossingKeep);
  float wrNear=1.0-smoothstep(32.0,145.0,length(vViewPosition));
  float wrU=vWrMudU;
  vec3 wrGr=texture2D(apTile,vec2(wrXZ.x*.59+wrXZ.y*.20,wrXZ.y*.50-wrXZ.x*.22)).rgb;
  vec3 wrClump=texture2D(apTile,wrXZ*vec2(.120,.063)+vec2(.17,.41)).rgb;
  float wrFan=texture2D(apTile,wrXZ*vec2(.038,.023)).g;
  float wrWobble=.29*sin(wrZ*.073)+.16*sin(wrZ*.169+.9);
  float wrA=wrU-.87-wrWobble,wrB=wrU+.91-wrWobble-.32*sin(wrZ*.041);
  float wrC=wrU-4.10-.77*sin(wrZ*.052),wrE=wrU+3.57+.68*sin(wrZ*.046);
  float wrGap=min(min(abs(wrA),abs(wrB)),min(abs(wrC),abs(wrE))*1.31+.27*(1.-smoothstep(.32,.63,wrFan)));
  float wrRut=(1.-smoothstep(.17,.51+.13*wrClump.g,wrGap))*
    smoothstep(.34,.69,wrFan+.24*sin(wrZ*.12+wrU*1.5)+.18*wrGr.g);
  float wrLip=exp(-pow(abs(wrGap-.46)*8.0,2.))*wrRut*.38+
    exp(-pow(abs(wrGap-.49)*11.0,2.))*smoothstep(.21,.62,wrFan);
  float wrStone=smoothstep(.42,.69,wrGr.r)*smoothstep(.25,.61,wrClump.g+.18*wrGr.b)*(1.-wrRut*.71);
  float wrFines=.80+.16*wrGr.g+.21*wrClump.r;
  float wrDamp=clamp(.10+.43*wrRut+.27*smoothstep(.26,.80,wrFan)+.25*apWet,0.,.9);
  #ifdef WR_H3_WAKES
  vec3 trail=vec3(wrZ)-WR_H3_WAKES;
  vec3 shore=smoothstep(vec3(5.),vec3(12.),trail)*(1.-smoothstep(vec3(18.),vec3(34.),trail));
  float exitRut=max(shore.x,max(shore.y,shore.z))*wrRut*smoothstep(.26,.60,wrClump.g);
  wrDamp=mix(wrDamp,.94,exitRut*.86);
  #endif
  vec3 wrSilt=mix(vec3(.116,.092,.067),vec3(.277,.218,.144),wrFan)*wrFines;
  vec3 wrPacked=vec3(.102,.082,.063)*(.86+.41*wrGr.g);
  vec3 wrShingle=mix(vec3(.105,.127,.132),vec3(.307,.277,.219),wrGr.b);
  vec3 wrBedColor=mix(wrSilt,wrPacked,wrRut*.66)+vec3(.026,.020,.014)*wrLip;
  wrBedColor=mix(wrBedColor,wrShingle*(.72+.60*wrGr.r),wrStone*(.50+.46*wrNear));
  wrBedColor*=mix(vec3(1.),vec3(.65,.72,.74),wrDamp);
  diffuseColor.rgb=mix(diffuseColor.rgb,wrBedColor,wrWeight*.89);
  wrMudRelief=wrWeight*wrNear*(.008*wrStone+.010*wrLip-.017*wrRut);
  wrMudMoisture=wrDamp*wrWeight;
  float wrLow=smoothstep(.55,.76,.57*wrFan+.25*wrClump.g+.26*wrRut);
  wrMudFilm=wrLow*wrMudMoisture*(.42+.58*smoothstep(.23,.65,wrClump.g));
 }
`;
export const fordMudNormalsGLSL=`
 vec3 wrDX=dFdx(-vViewPosition),wrDY=dFdy(-vViewPosition);
 vec3 wrRX=cross(wrDY,normal),wrRY=cross(normal,wrDX);
 float wrDet=dot(wrDX,wrRX);
 normal=normalize(normal-(dFdx(wrMudRelief)*wrRX+dFdy(wrMudRelief)*wrRY)*sign(wrDet)/max(abs(wrDet),.00001));
`;

export const fordMudFilmGLSL=`
 // Thin surface film, not standing pools or a second water surface.
 float wrAngle=abs(dot(normalize(vViewPosition),normal));
 vec3 wrSky=vec3(.34,.47,.58);
 outgoingLight=mix(outgoingLight,wrSky,pow(1.-clamp(wrAngle,0.,1.),2.4)*wrMudFilm*.64);
`;