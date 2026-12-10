import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {
  END, FINISH, RUN_IN, h3Repair, h3RoadUse, r8Art, highwayCenter, integration, sample, stationAtZ,
} from './canyon-road';

type Region = 'tea' | 'ford' | 'cedar' | 'crest' | 'joints';
type Owner = 'pavement' | 'shoulder' | 'race' | 'public';

interface Finish {
  // Multipliers in linear RGB. Unity retains the authored palette.
  tint: readonly [number, number, number];
  grain: number;
  wheelPolish: number;
  edgeRoughness: number;
}

// Julia's calibration. Cell size and wear distances are in course metres.
// Keep the regional differences small under the separate morning lighting.
const scale = {
  asphaltCell: 0.095,
  shoulderCell: 0.16,
  looseCell: 0.19,
  detailNear: 18,
  detailFar: 72,
  wheelHalfTrack: 0.76,
  wheelFade: 0.52,
  publicLaneOffset: 1.65,
  // Broad representative travel lines on the paved race route.
  // A fraction of each side's width lets them follow tapers.
  pavedLineFraction: 0.48,
};

const paved: Record<'tea' | 'cedar' | 'crest' | 'ford', Finish> = {
  tea:   { tint: [1.006, 1.002, 0.998], grain: 0.057, wheelPolish: 0.032, edgeRoughness: 0.019 },
  cedar: { tint: [0.997, 1.000, 1.002], grain: 0.048, wheelPolish: 0.027, edgeRoughness: 0.016 },
  crest: { tint: [1.002, 1.001, 0.999], grain: 0.050, wheelPolish: 0.030, edgeRoughness: 0.016 },
  ford:  { tint: [1.002, 1.000, 0.998], grain: 0.054, wheelPolish: 0.032, edgeRoughness: 0.018 },
};

const shoulder: Finish = {
  tint: [1.002, 1.001, 0.998], grain: 0.045, wheelPolish: 0, edgeRoughness: 0.012,
};

const raceFinishes = {
  'Civil asphalt': paved.ford,
  'Gravel': {
    tint: [1.009, 1.003, 0.992], grain: 0.098, wheelPolish: 0, edgeRoughness: 0.023,
  },
  'Damp gravel': {
    tint: [0.994, 0.997, 1.000], grain: 0.071, wheelPolish: 0, edgeRoughness: 0.012,
  },
  'Mud': {
    tint: [1.005, 0.998, 0.989], grain: 0.047, wheelPolish: 0, edgeRoughness: 0.010,
  },
  'Washed bed': {
    tint: [0.998, 1.001, 1.004], grain: 0.078, wheelPolish: 0, edgeRoughness: 0.014,
  },
  'Pressed tire channels': {
    tint: [0.995, 0.992, 0.989], grain: 0.042, wheelPolish: 0.038, edgeRoughness: 0,
  },
} satisfies Record<string, Finish>;

interface Binding {
  mesh: string;
  material: string;
  owner: Owner;
  finish: Finish;
}

// Compare complete names. GLTFLoader can turn spaces into underscores,
// strip the dot in a Blender numeric suffix, or put a multi-primitive
// mesh's original name on its group. Material names stay exact.
function meshKey(name: unknown): string {
  return typeof name === 'string'
    ? name.toLowerCase().replace(/[^a-z0-9]/g, '')
    : '';
}

function binding(mesh: string, material: string, owner: Owner, finish: Finish): Binding {
  return { mesh: meshKey(mesh), material, owner, finish };
}

function pavedBindings(
  region: 'tea' | 'cedar' | 'crest',
  pavements: string[],
  shoulders: string[],
  suffix: string,
): Binding[] {
  return [
    ...pavements.map(name => binding(name, 'Asphalt' + suffix, 'pavement', paved[region])),
    ...shoulders.map(name => binding(name, 'Shoulder' + suffix, 'shoulder', shoulder)),
  ];
}

const bindings: Record<Region, Binding[]> = {
  joints: ['ranch to tea','tea to ford','ford to cedar','cedar to crest'].map(name =>
    binding(name+' continuous asphalt','Weathered mountain asphalt','pavement',paved.tea)),
  tea: pavedBindings('tea', ['Pavement'], ['Shoulders', 'Shoulders.001'], ''),
  ford: [
    ...Object.entries(raceFinishes).map(([material, finish]) =>
      binding('Worn race track ??samples match actual rally surface', material, 'race', finish)),
    binding(
      'Public road ??same continuous asphalt between fork and rejoin',
      'Civil asphalt', 'public', paved.ford,
    ),
  ],
  cedar: pavedBindings('cedar', ['Pavement'], ['Shoulders', 'Shoulders.001'], '.001'),
  crest: pavedBindings(
    'crest', ['Pavement', 'Pavement.001'],
    ['Shoulders', 'Shoulders.001', 'Shoulders.002', 'Shoulders.003'], '.002',
  ),
};

function meshOwners(mesh: T.Mesh): Set<string> {
  const names = new Set([meshKey(mesh.name), meshKey(mesh.userData.name)]);
  // GLTFLoader uses a Group for a node containing multiple primitives.
  // Check its immediate name only. Do not inherit a scene/ancestor label.
  if (mesh.parent instanceof T.Group) {
    names.add(meshKey(mesh.parent.name));
    names.add(meshKey(mesh.parent.userData.name));
  }
  return names;
}

// A private, read-only lookup in integrated course coordinates. Two rows
// of data per block: race centre/cosine/half-widths and civil centre/cosine.
// Blocks avoid requiring a texture as wide as the entire route is long.
function makeRouteTable() {
  const firstZ = sample(RUN_IN).z;
  const lastZ = sample(END).z;
  if (!(lastZ > firstZ)) throw new Error('WR road surface: invalid route Z span');

  const count = Math.max(2, Math.ceil((lastZ - firstZ) / 2) + 1);
  const width = Math.min(512, count);
  const height = 2 * Math.ceil(count / width);
  const data = new Float32Array(width * height * 4);

  for (let i = 0; i < count; i++) {
    const z = firstZ + i * (lastZ - firstZ) / (count - 1);
    const race = sample(stationAtZ(z));
    const civil = highwayCenter(z);
    const dx = highwayCenter(z + 0.5).x - highwayCenter(z - 0.5).x;
    const row = 2 * Math.floor(i / width);
    const offset = 4 * (row * width + i % width);

    data.set([race.x, Math.cos(race.heading), race.leftHalf, race.rightHalf], offset);
    // No public-road half-width is supplied. Only lateral metres are
    // consumed on this row. Do not infer a bypass edge from the race bed.
    data.set([civil.x, 1 / Math.hypot(1, dx), 0, 0], offset + width * 4);
  }

  const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  texture.name = 'Wild Ridge road surface | course lookup';
  texture.minFilter = T.NearestFilter;
  texture.magFilter = T.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return {
    texture,
    grid: new T.Vector4(width, height, count - 1, (count - 1) / (lastZ - firstZ)),
    firstZ,
  };
}

const vertexHeader = `
uniform sampler2D wrRoadTable;
uniform mat4 wrRoadToCourse;
uniform vec4 wrRoadGrid;
uniform float wrRoadFirstZ;
uniform float wrRoadCivil;
varying vec4 vWrRoad; // course X/Z, signed lateral metres, side half-width

vec4 wrRoadSection(float i) {
  float row = 2.0 * floor(i / wrRoadGrid.x) + wrRoadCivil;
  vec2 pixel = vec2(mod(i, wrRoadGrid.x), row);
  return texture2D(wrRoadTable, (pixel + 0.5) / wrRoadGrid.xy);
}
`;

const vertexBody = `
{
  vec2 p = (wrRoadToCourse * vec4(transformed, 1.0)).xz;
  float index = clamp((p.y - wrRoadFirstZ) * wrRoadGrid.w, 0.0, wrRoadGrid.z);
  float i = floor(index);
  vec4 section = mix(wrRoadSection(i),
                     wrRoadSection(min(i + 1.0, wrRoadGrid.z)), fract(index));
  float u = (section.x - p.x) * section.y;
  // fordPassCenters uses -leftHalf and +rightHalf.
  vWrRoad = vec4(p, u, u < 0.0 ? section.z : section.w);
}
`;

const fragmentHeader = `
varying vec4 vWrRoad;
uniform vec3 wrRoadTint;
uniform vec4 wrRoadFinish; // grain strength, wheel polish, edge roughness, cell metres
uniform vec4 wrRoadMode;   // paved wheel lines, civil alignment, shoulder, pressed faces
uniform vec4 wrRoadWear;   // line fraction, civil offset, wheel half-track, wheel fade
uniform vec2 wrRoadDistance;
uniform vec2 wrRoadFinishFade;
uniform sampler2D wrAuthColor;
uniform sampler2D wrAuthOrm;
uniform vec4 wrAuth; // strength, tile size, wheel scouring, wet tone

float wrRoadHash(vec2 cell) {
  vec3 p = fract(vec3(cell.xyx) * vec3(0.1031, 0.11369, 0.13787));
  p += dot(p, p.yzx + 19.19);
  return fract((p.x + p.y) * p.z);
}

float wrRoadGrainAt(vec2 worldXZ, float cellSize) {
  vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * worldXZ / cellSize;
  vec2 cell = floor(q);
  vec2 t = fract(q);
  t = t * t * (3.0 - 2.0 * t);
  float a = mix(wrRoadHash(cell), wrRoadHash(cell + vec2(1.0, 0.0)), t.x);
  float b = mix(wrRoadHash(cell + vec2(0.0, 1.0)), wrRoadHash(cell + vec2(1.0)), t.x);
  vec2 footprint = fwidth(q);
  float resolved = 1.0 - smoothstep(0.30, 1.00, max(footprint.x, footprint.y));
  return (2.0 * mix(a, b, t.y) - 1.0) * resolved;
}

float wrRoadGrain(vec2 worldXZ) {
  return wrRoadGrainAt(worldXZ, wrRoadFinish.w);
}
`;

const fragmentBody = `
{
  float distanceFade = 1.0 - smoothstep(wrRoadDistance.x, wrRoadDistance.y,
                                        length(vViewPosition));
  float strength = 1.0 - smoothstep(wrRoadFinishFade.x, wrRoadFinishFade.y, vWrRoad.y);
  float u = abs(vWrRoad.z);
  float halfWidth = max(vWrRoad.w, 1.0);

  float edge = smoothstep(0.72, 1.00, u / halfWidth);
  edge = max(edge, wrRoadMode.z) * (1.0 - wrRoadMode.y) * (1.0 - wrRoadMode.w);

  float line = mix(halfWidth * wrRoadWear.x, wrRoadWear.y, wrRoadMode.y);
  float fromWheel = abs(abs(u - line) - wrRoadWear.z);
  float pavedWear = 1.0 - smoothstep(0.0, wrRoadWear.w, fromWheel);
  float wear = max(wrRoadMode.w, wrRoadMode.x * pavedWear * 0.70);
  float grain = wrRoadGrain(vWrRoad.xy) * distanceFade;
  float variation = wrRoadFinish.x * grain * (1.0 + 0.18 * edge - 0.22 * wear);

  vec3 gain = wrRoadTint * (1.0 + variation - 0.014 * wear);
  float surfaceRoughness = roughnessFactor;
  if (wrAuth.x > 0.0) {
    vec2 world = vWrRoad.xy;
    vec2 uv = mat2(0.951, 0.309, -0.309, 0.951) * world / wrAuth.y;
    vec3 a = texture2D(wrAuthColor, uv).rgb;
    vec3 b = texture2D(wrAuthColor, uv.yx * 0.61 + vec2(0.37,-0.22)).rgb;
    vec3 detail = a * 0.67 + b * 0.33;
    float luminance = dot(detail, vec3(0.2126, 0.7152, 0.0722));
    float neutral = mix(0.085, 0.16, wrAuth.w);
    float aggregate = clamp((luminance - neutral) * mix(2.1, 2.65, wrAuth.w), -0.33, 0.29);
    float scouring = wrRoadHash(vec2(floor(world.x * .22),floor(world.y * .11)));
    float rut = wear * wrAuth.z * (0.58 + 0.42 * scouring);
    float face = texture2D(wrAuthOrm, uv).g;
    gain *= vec3(max(0.58, 1.0 + wrAuth.x * (aggregate - rut)));
    surfaceRoughness -= wrAuth.x * (clamp(1.0 - face, 0.0, 0.64) * (0.16 + 0.13 * wrAuth.w));
  }
  diffuseColor.rgb *= mix(vec3(1.0), gain, strength);
  roughnessFactor = mix(roughnessFactor,
    clamp(surfaceRoughness + wrRoadFinish.z * edge - wrRoadFinish.y * wear, 0.0, 1.0),
    strength);
}
`;

/** WP02 production-scale finish: read use first, aggregate second. All values
 * are visual colours/roughness; the road owner, paint and terrain are untouched. */
const productionWearBody = `
  vec2 wp = vWrRoad.xy;
  float lateral = vWrRoad.z;
  float worldS = wp.y;
  float breakup = .60 + .19 * sin(worldS * .11 + lateral*.66)
                      + .13 * sin(worldS * .31 - lateral*.31)
                      + .08 * sin(worldS * 1.06 + lateral*.17);
  float longFade = 1.0 - smoothstep(31.0, 125.0, length(vViewPosition));
  float repairs = smoothstep(.58, .83, breakup + .17 * sin(lateral * .72 + worldS*.024));
  if (wrAuth.w > .5) {
    // Four lightly held routes, not the asphalt lane stripes transplanted
    // into the river. Their centres bend and their edges break with silt.
    float rutCentre = halfWidth * .31 + .46*sin(worldS*.033)
                        + .29*sin(worldS*.077 + lateral*.21);
    float gap = abs(abs(lateral)-rutCentre);
    float worn = (1.0 - smoothstep(.40, 1.37, abs(gap-.72))) * (.70+.30*breakup);
    float bankWet = smoothstep(.34,.79,breakup)*smoothstep(.43,.97,u/halfWidth);
    float damp = clamp(.46*worn+.54*bankWet,0.,1.)*longFade;
    vec3 topsoil = vec3(.92,.83,.72);
    vec3 wet = vec3(.57,.56,.51);
    // Legacy Gravel/Mud/Pressed mesh regions have a hard colour step. Keep
    // their shapes, replace the shared albedo with continuous river sediment.
    // Material split no longer draws a second angular wear line over the rut.
    float soilVariation = clamp(.73+.26*breakup + .47*grain, .59,1.12);
    vec3 silt = mix(vec3(.240,.172,.112),vec3(.118,.095,.074),damp);
    diffuseColor.rgb = mix(diffuseColor.rgb, silt*soilVariation, .79*strength);
    gain = mix(gain, mix(topsoil, wet, damp), .81);
    // Sparse resolved pale shingle only where tyres aren't polishing the mud.
    gain *= 1.0 + longFade * smoothstep(.19,.66,grain) *
                    (.12+.18*bankWet) * (1.0-.77*worn);
    surfaceRoughness -= .29 * damp;
  } else if (wrRoadMode.y < .5) {
    // Tonal variation stays low while road markings remain separate meshes.
    float scallop = smoothstep(.57,1.,u/halfWidth);
    gain *= mix(vec3(1.0),vec3(.78,.76,.70),longFade*repairs*scallop*.60);
    gain *= 1.0 - .065*pavedWear*longFade;
    if(wrRoadMode.z > .5) gain *= mix(vec3(.87,.85,.79),vec3(1.13,1.07,.97),breakup);
  }
`;
const withProductionWear = fragmentBody.replace(
  '  diffuseColor.rgb *=', productionWearBody + '\n  diffuseColor.rgb *=',
);
const h3Wear = fragmentBody.replace('  diffuseColor.rgb *=', `
  if (wrAuth.w < .5 && wrRoadMode.y < .5) {
    float n = wrRoadGrain(vWrRoad.xy * vec2(.014,.004));
    float broken = smoothstep(.36,.68,n+.25*grain);
    float rim = smoothstep(.60,1.0,u/halfWidth+.09*n);
    float scuff = smoothstep(.15,.61,n+.20*sin(vWrRoad.y*.085+vWrRoad.z*.64));
    // Below the WP03 harvest terrace the road descends toward increasing world Z.
    float tea = smoothstep(2523.,2532.,vWrRoad.y)*(1.-smoothstep(2535.,2557.,vWrRoad.y))
                *smoothstep(.30,.74,vWrRoad.z/halfWidth);
    float forest = smoothstep(4887.,4987.,vWrRoad.y)*(1.-smoothstep(6535.,6725.,vWrRoad.y));
    vec3 fines = mix(vec3(.150,.147,.136),vec3(.208,.153,.088),tea);
    fines = mix(fines,vec3(.095,.086,.062),forest);
    float clearTrack = 1.-smoothstep(.34,.96,abs(abs(u-2.4)-.76));
    float damp = forest*(1.-clearTrack)*smoothstep(.32,.62,n+.14*grain)*smoothstep(.16,.72,u/halfWidth);
    float yard = smoothstep(7825.,7848.,vWrRoad.y)*(1.-smoothstep(7861.,7882.,vWrRoad.y))
                 *smoothstep(.72,.98,vWrRoad.z/halfWidth);
    diffuseColor.rgb = mix(diffuseColor.rgb,fines,rim*scuff*(.23+.47*tea)*strength);
    diffuseColor.rgb *= 1.-.25*damp*strength;
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.165,.151,.122),yard*(.33+.14*grain)*strength);
    surfaceRoughness -= .22*damp;
    gain *= 1.-.21*broken*(1.-.67*rim)*distanceFade;
    surfaceRoughness += .10*rim*scuff-.095*broken;
  }
  diffuseColor.rgb *=`);
// Metre-scale wear on the two native road/shoulder pairs from the H3 chase review.
// The tea descent heads almost along world X. Use its local tangent for lengths.
const teaRoadUse = `
  vec2 at = vWrRoad.xy - vec2(-558.21,2532.05);
  readWear*=1.-smoothstep(13.,25.,abs(dot(at,vec2(-.287,.958))));
  float d = dot(at,vec2(.958,.287));
  float source = (1.-smoothstep(6.,98.,max(d,0.)))*smoothstep(-13.,-2.,d);
  float outer = halfWidth-vWrRoad.z;
  float hook = sin(d*.19+.7)+.58*sin(d*.43);
  float margin = 1.-smoothstep(.16,1.04,outer-.67*hook);
  float wash = 1.-smoothstep(-.18,.53,outer-(.60+2.7*source)-.43*hook);
  float treadGap = smoothstep(.18,.68,abs(outer-(1.10+.012*d))+.12*grain);
  float carried = source*wash*(.28+.72*treadGap);
  float yardEdge = smoothstep(-18.,-5.,d)*(1.-smoothstep(96.,119.,d));
  float scar = margin*yardEdge*(.42+.42*smoothstep(-.58,.50,hook));
  // A ragged compacted edge, then a warmer tongue of soil draining downhill.
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.65+vec3(.082,.055,.031),scar*readWear);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.120,.060)*(.87+.19*grain),carried*.87*readWear);
  float repairMask = wrRepairFootprint(d,vWrRoad.z,vec4(56.,1.9,6.8,1.04),grain)
              + wrRepairFootprint(d,vWrRoad.z,vec4(91.,-2.7,3.8,.71),grain);
  repairMask=clamp(repairMask,0.,1.)*readWear;
  diffuseColor.rgb*=1.-.43*repairMask;
  surfaceRoughness+=.13*carried*readWear-.14*repairMask;`;

const cedarRoadUse = `
  float d=vWrRoad.y-4997.;
  float shade=smoothstep(-38.,-13.,d)*(1.-smoothstep(118.,143.,d));
  float bank=halfWidth+vWrRoad.z;
  float scallop=.58*sin(d*.22)+.35*sin(d*.51+.6)+.21*grain;
  float brokenEdge=(1.-smoothstep(-.15,.52,bank-.74-scallop))*shade;
  float bleed=3.9+1.22*sin(d*.077)+.65*sin(d*.19+.8);
  float stain=(1.-smoothstep(bleed-.49,bleed+.37,bank+.49*scallop))*shade;
  float lane=abs(vWrRoad.z+2.8);
  float rubber=smoothstep(.20,.54,abs(lane-.78));
  stain*=readWear*(.24+.76*rubber);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.52+vec3(.069,.057,.028),brokenEdge*.83*readWear);
  diffuseColor.rgb*=1.-.44*stain;
  surfaceRoughness=mix(surfaceRoughness,.44,stain*.87);
  float repairMask=wrRepairFootprint(d,vWrRoad.z,vec4(28.,-.52,7.2,1.36),grain)
             +wrRepairFootprint(d,vWrRoad.z,vec4(81.,2.35,4.6,.94),grain);
  repairMask=clamp(repairMask,0.,1.)*readWear;
  diffuseColor.rgb=mix(diffuseColor.rgb,min(diffuseColor.rgb*1.42+vec3(.012,.014,.016),vec3(.57)),repairMask);
  surfaceRoughness+=.12*repairMask;`;


/** Length-scale road repairs and broken aggregate edges, with no geometry or grip changes. */
function regionalPatina(region: 'tea'|'cedar'|'crest') {
  const cfg = region==='tea' ? ['.56','.20','.45','vec3(.23,.11,.068)','21.','.47'] :
     region==='cedar' ? ['.71','.35','.69','vec3(.174,.122,.084)','31.','.13'] :
       ['.62','.26','.54','vec3(.24,.148,.085)','41.','.13'];
  return `
    float ageEdge=halfWidth-abs(vWrRoad.z);
    float ageSide=sign(vWrRoad.z);
    float ageS=vWrRoad.y+vWrRoad.x*${cfg[5]};
    float ageBank=wrRoadGrainAt(vec2(ageS*.044,ageSide*2.3),.12);
    float ageLip=1.-smoothstep(.08,${region==='tea'?'.73':'1.03'},ageEdge+(.39-ageBank)*1.37);
    float ageBed=wrRoadGrainAt(vec2(ageS*.016,ageSide*4.7+.9),.12);
    float ageLoose=(1.-smoothstep(.07,1.19,ageEdge-.62*ageBank))*smoothstep(.34,.68,ageBed);
    float ageSoil=readWear*max(.44*ageLip,ageLoose)*${cfg[0]};
    diffuseColor.rgb=mix(diffuseColor.rgb,${cfg[3]}*(.76+.22*grain),ageSoil);
    float ageBlock=floor(ageS/57.);
    float ageSeed=wrRoadHash(vec2(ageBlock,${cfg[4]}));
    float ageBegin=14.+23.*wrRoadHash(vec2(ageBlock,47.));
    float ageLength=4.+8.*wrRoadHash(vec2(ageBlock,15.));
    float ageLateral=(ageSeed>.54?1.:-1.)*(1.25+ageSeed*1.7);
    float ageHere=mod(ageS,57.)-ageBegin;
    float ageShape=max(abs(ageHere/ageLength),abs(vWrRoad.z-ageLateral-.063*ageHere)/(1.+ageSeed*.38));
    float agePatch=(1.-smoothstep(.84,1.02,ageShape+.069*sin(ageHere*.44)+grain*.045))*step(.27,ageSeed);
    float ageRepair=readWear*agePatch*${cfg[2]};
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(.59,1.36,step(.60,ageSeed)),ageRepair);
    surfaceRoughness+=ageSoil*.12+ageRepair*.11;
    float ageDamp=(1.-smoothstep(.55,2.8,ageEdge))*smoothstep(.44,.69,ageBed+.12*ageBank);
    diffuseColor.rgb*=1.-readWear*ageDamp*${cfg[1]};
  `;
}

// World Z follows the three surveyed descents. edgeDepth is positive on the
// pavement and negative on its adjoining paved shoulder.
function dryPaving(region: 'tea'|'crest') {
  return `
    {
      float z = vWrRoad.y;
      ${region==='tea' ? `
      // WP03 packhouse on the right, then its downhill verge into the tea bend.
      float carry = smoothstep(2527.,2545.,z)*(1.-smoothstep(2734.,2792.,z));
      float first = 1.-smoothstep(2550.,2670.,z);
      float hollow = smoothstep(2652.,2688.,z)*(1.-smoothstep(2738.,2770.,z));
      float edgeDepth = halfWidth-vWrRoad.z;
      float breadth = 1.24+2.28*first+2.10*hollow;
      float scour = smoothstep(2584.,2599.,z)*(1.-smoothstep(2614.,2637.,z));
      float deposit = carry*(.78+.20*first+.20*hollow)*(1.-.88*scour);
      vec3 fines = vec3(.385,.175,.071);
      vec3 stone = vec3(.440,.327,.194);` : `
      // Left low side at the approach taper. Right service side after the deck.
      float approach = smoothstep(7194.,7258.,z)*(1.-smoothstep(7372.,7423.,z));
      float yard = smoothstep(7814.,7854.,z)*(1.-smoothstep(7896.,7960.,z));
      float edgeDepth = halfWidth+(z<7500. ? vWrRoad.z : -vWrRoad.z);
      float breadth = 1.12+1.72*approach+2.00*yard;
      float deposit = .87*approach+.91*yard;
      vec3 fines = mix(vec3(.235,.218,.193),vec3(.150,.125,.100),yard);
      vec3 stone = mix(vec3(.425,.403,.362),vec3(.415,.351,.252),yard);`}
      // Existing metre-scale wear varies along the edge. One broad 2-D field
      // breaks the tongue across its width and is continuous across mesh joins.
      float bank = wrRoadGrainAt(vec2(z*.065,edgeDepth*.46),.85);
      float width = breadth+.91*bank+.58*ageBed;
      float margin = 1.-smoothstep(width-.58,width+.68,edgeDepth);
      float sweep = smoothstep(-.58,.62,bank+.62*ageBed+.22*ageBank);
      float grit = smoothstep(-.25,.65,ageBank+.38*bank);
      float outer = smoothstep(.28,.55,1.-edgeDepth/halfWidth);
      float weight = readWear*min(1.,deposit)*margin*outer*(.13+.87*sweep);
      diffuseColor.rgb = mix(diffuseColor.rgb,mix(fines,stone,grit*.73),weight);
      surfaceRoughness += weight*.14;
    }
  `;
}

const repairFootprint = `
float wrRepairFootprint(float d,float u,vec4 patchSite,float grain){
  float t=(d-patchSite.x)/patchSite.z;
  float offset=u-patchSite.y-.22*t-.13*sin(7.*t);
  float edge=max(abs(t),abs(offset)/patchSite.w)+.12*t*t+.085*sin(9.*t)+.055*grain;
  return 1.-smoothstep(.87,1.03,edge);
}
`;
function addRoadUse(body:string,coat:string) {
  const anchor='  diffuseColor.rgb *= mix(vec3(1.0), gain, strength);';
  if(!body.includes(anchor))throw Error('Missing H3 road finish anchor');
  return body.replace(anchor,`  {
    float readWear=strength*(1.-smoothstep(110.,180.,length(vViewPosition)));
    ${coat}
  }
`+anchor);
}

const mounted = new WeakSet<T.Object3D>();

type AuthoredMaps = Record<'asphalt' | 'gravel', readonly [T.Texture, T.Texture]>;

export async function loadWrRoadSurfaceMaps(root: string, signal: AbortSignal): Promise<AuthoredMaps> {
  const loader = new T.TextureLoader();
  const names = ['upland-asphalt-color', 'upland-asphalt-orm', 'ford-gravel-color', 'ford-gravel-orm'];
  const loaded = await Promise.allSettled(names.map(name => loader.loadAsync(root + 'production-materials/' + name + '.png')));
  const maps = loaded.flatMap(x => x.status === 'fulfilled' ? [x.value] : []);
  if (signal.aborted || maps.length !== names.length) {
    maps.forEach(t => t.dispose());
    signal.throwIfAborted();
    throw Error('Wild Ridge authored road material maps failed to load');
  }
  maps.forEach((t, i) => {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    t.colorSpace = i % 2 === 0 ? T.SRGBColorSpace : T.NoColorSpace;
    t.needsUpdate = true;
  });
  return {asphalt:[maps[0],maps[1]],gravel:[maps[2],maps[3]]};
}

// At world z=2101 the Ranch custom shader hands over to a standard material.
export function ranchEntryLight(edge: boolean, xz: string, depth: string, rgb: string) {
  return `{
    vec2 site=${xz};
    float weight=smoothstep(2052.,2094.,site.y)*(1.-smoothstep(2110.,2178.,site.y));
    weight*=1.-smoothstep(80.,180.,${depth});
    vec3 dry=${edge?'vec3(.187,.184,.144)':'vec3(.089,.093,.095)'};
    ${rgb}=mix(${rgb},dry,weight*.99);
    // Worn repairs on the pasture road, suppressed beyond the readable detail range.
    float wearZ=site.y+.23*site.x;
    vec2 wornCell=vec2(site.x*.36,wearZ*.085);
    vec2 cell=floor(wornCell),sub=fract(wornCell)-.5;
    float sel=fract(sin(dot(cell,vec2(41.37,27.11)))*43758.54);
    float envelope=.60+.40*sin(wearZ*.029)*sin(wearZ*.012);
    float repair=(1.-smoothstep(.27,.48,max(abs(sub.x),abs(sub.y+.23*sub.x))))*step(.39,sel);
    float stone=fract(sin(dot(floor(site*.83),vec2(7.7,39.41)))*6967.51);
    float worn=(1.-smoothstep(42.,115.,${depth}))*envelope;
    ${rgb}=mix(${rgb},${rgb}*(.69+.10*stone),repair*worn*.78);
    ${rgb}=mix(${rgb},${edge?'vec3(.246,.192,.125)':'vec3(.220,.176,.124)'},worn*(.08+.37*repair)*smoothstep(.42,.84,sel));
  }\n`;
}

export function mountWrRoadSurface(scenes: Partial<Record<Region, T.Object3D>>, authored?: AuthoredMaps, productionWear = false, prepared?: ReturnType<typeof makeRouteTable>): void {
  if (!integration) return;

  let table: ReturnType<typeof makeRouteTable> | undefined=prepared;
  let users = 0;
  // The native finish turnout begins at FINISH-76. Fade the pass away
  // upstream, using sampled world Z rather than treating station as Z.
  const finishFade = new T.Vector2(sample(FINISH - 125).z, sample(FINISH - 90).z);
  const distanceFade = new T.Vector2(scale.detailNear, scale.detailFar);
  const wear = new T.Vector4(
    scale.pavedLineFraction, scale.publicLaneOffset, scale.wheelHalfTrack, scale.wheelFade,
  );

  const query=wildRidgeLocalQuery();
  const h3Patina=h3RoadUse && query.get('wrH3RoadPatina')==='1';
  const dryEnabled=h3Patina && query.get('wrH3DryPaving')==='1';
  const r10Matte=import.meta.env.DEV && query.get('wrH3R10')==='1';
  const ranchPaving=r10Matte && query.get('wrR11Pave')==='1';
  const teaSeamBody = (edge: boolean) => `
    {
      // Two independently authored surfaces meet at z=3137. Use one
      // continuous, irregular fade on both material owners, not a decal.
      vec2 site = vWrRoad.xy;
      float gravel = wrRoadGrainAt(site, 0.14);
      float wash = wrRoadGrainAt(site, 0.92);
      float meander = (wash-.5)*4.1 + sin(site.x*.25)*1.1;
      float d = site.y - 3137.0 + meander;
      float seamWeight = smoothstep(-23.,-3.5,d)*(1.-smoothstep(3.5,32.,d));
      float verge=1.-smoothstep(.30,1.15,abs(vWrRoad.w-abs(vWrRoad.z))+.19*wash);
      vec3 seamColor = ${edge ? 'vec3(.245,.215,.170)' : 'mix(vec3(.125,.135,.136),vec3(.183,.144,.103),verge*(.15+.30*wash))'};
      diffuseColor.rgb=mix(diffuseColor.rgb,seamColor*(.98+.13*gravel),seamWeight);
      roughnessFactor=mix(roughnessFactor,.88,seamWeight);
    }
  `;
  const fordReturnBody = `
    {
      // Native mud and asphalt faces interleave here. Give both the same
      // track-out layer while leaving the last crossing and road physics alone.
      vec2 site = vWrRoad.xy;
      float d = site.y - 4737.;
      float envelope = smoothstep(-31.,-21.,d)*(1.-smoothstep(21.,39.,d));
      float u = abs(vWrRoad.z);
      float runnel = wrRoadGrainAt(vec2(site.x*.84,site.y*.29),1.26);
      float roughGrit = wrRoadGrainAt(site,.19);
      float tracks = max(1.-smoothstep(.22,.81,abs(u-1.23)),1.-smoothstep(.22,.81,abs(u-3.37)));
      float bank = smoothstep(2.45,5.9,u);
      float dry = smoothstep(-20.,23.,d+(runnel-.5)*15.+8.5*tracks-11.*bank);
      vec3 damp = vec3(.159,.118,.081)*(0.83+.37*roughGrit)*(.91+.19*runnel);
      vec3 asphalt = vec3(.101,.104,.102)*(.87+.26*roughGrit);
      float carry = (1.-smoothstep(-.3,29.,d)) * (.11+.41*bank) * smoothstep(.35,.68,runnel);
      vec3 trackout = mix(mix(damp,asphalt,dry),damp,carry*dry);
      diffuseColor.rgb=mix(diffuseColor.rgb,trackout,envelope);
      roughnessFactor=mix(roughnessFactor,mix(.85,.93,dry),envelope);
    }
  `;
  // Readable limits for the shared return. No added surface, collision, or grip.
  const a5ReturnEdgeBody = `
    {
      float d = vWrRoad.y - ${integration.detour[1].toFixed(3)};
      float band = smoothstep(-47.,-18.,d)*(1.-smoothstep(29.,64.,d));
      float edge = max(vWrRoad.w,1.0) - abs(vWrRoad.z);
      float dirt = wrRoadGrainAt(vWrRoad.xy,.43);
      float verge = (1.-smoothstep(.16,1.42,edge+(dirt-.5)*.64))*band;
      float edgeDelta = abs(edge - mix(.47,.26,smoothstep(-19.,25.,d)) + (dirt-.5)*.10);
      float aa = max(.025,fwidth(edgeDelta));
      float worn = smoothstep(.05,.42,dirt)*(.45+.55*smoothstep(-24.,17.,d));
      float chalk = (1.-smoothstep(.095,.095+aa,edgeDelta))*worn*band;
      diffuseColor.rgb *= 1.-verge*.28;
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.35,.32,.25),chalk*.68);
    }
  `;
  for (const region of Object.keys(bindings) as Region[]) {
    if(region==='joints' && !h3Repair)continue;
    const scene = scenes[region]; if(!scene||mounted.has(scene))continue; mounted.add(scene);
    const expected = region==='joints' && r10Matte ? [
      ...bindings.joints,
      ...(ranchPaving ? [binding('ranch to tea shoulder 1','Gravel edge and road fill','shoulder',shoulder)] : []),
      binding('tea_to_ford_shoulder_1','Gravel edge and road fill','shoulder',shoulder),
    ] : bindings[region];
    const found = new Set<Binding>();
    // At the hook the group is detached, and all five GLB offsets are set.
    // Capture mesh-to-course once, independent of subsequent scene parenting.
    scene.updateWorldMatrix(true, true);

    scene.traverseVisible(node => {
      if (!(node instanceof T.Mesh) || node instanceof T.SkinnedMesh ||
          node instanceof T.InstancedMesh || node.morphTargetInfluences) return;

      const owners = meshOwners(node);
      const candidates = expected.filter(entry => owners.has(entry.mesh));
      if (!candidates.length) return;
      const toCourse = node.matrixWorld.clone();
      const clones = new Map<T.Material, T.Material>();

      function patch(source: T.Material): T.Material {
        const entry = candidates.find(candidate => candidate.material === source.name.replace(/ \/ WR AP01$/, ''));
        if (!entry || !(source instanceof T.MeshStandardMaterial) || !source.visible) {
          return source;
        }
        found.add(entry);
        const cached = clones.get(source);
        if (cached) return cached;

        const route = table ??= makeRouteTable();
        const material = source.clone();
        const coat=h3RoadUse && productionWear && authored && (entry.owner==='pavement'||entry.owner==='shoulder')
          ? (region==='tea'?teaRoadUse:region==='cedar'?cedarRoadUse:undefined) : undefined;
        const patina=h3Patina && productionWear && authored && (entry.owner==='pavement'||entry.owner==='shoulder')
          && (region==='tea'||region==='cedar'||region==='crest')?regionalPatina(region):'';
        const dry=dryEnabled && patina && (region==='tea'||region==='crest') ? dryPaving(region) : '';
        // The uphill end of the Tea harvest approach: older edge sealing on
        // the paved right verge feeds into the existing load-out treatment.
        const approach=r8Art&&patina&&region==='tea'?`
          float pavingApproach=smoothstep(2444.,2467.,vWrRoad.y)*(1.-smoothstep(2490.,2525.,vWrRoad.y));
          float pavingDepth=halfWidth-vWrRoad.z;
          float pavingSeam=pavingDepth-1.48-.43*ageBed-.16*ageBank;
          float pavingMend=(1.-smoothstep(.58,1.38,abs(pavingSeam)))*smoothstep(-.35,.51,ageBed);
          diffuseColor.rgb*=1.-pavingApproach*readWear*pavingMend*.40;
          float crackAA=max(.04,fwidth(pavingSeam));
          float sealed=(1.-smoothstep(.055,.055+crackAA,abs(pavingSeam-.66)))*(1.-smoothstep(.14,.45,crackAA));
          diffuseColor.rgb*=1.-pavingApproach*readWear*sealed*.48;
        `:'';
        const wearBody=coat||patina?addRoadUse(h3Wear,patina+dry+approach+(coat??'')):h3Repair?h3Wear:withProductionWear;
        const priorCompile = source.onBeforeCompile;
        const priorKey = source.customProgramCacheKey();
        const isCivil = entry.owner === 'public';
        const isShoulder = entry.owner === 'shoulder';
        const isPaved = entry.owner === 'pavement' || entry.material === 'Civil asphalt';
        const pressed = entry.material === 'Pressed tire channels';
        const finish = entry.finish;
        const isGravel = region === 'ford' && !isPaved;
        // Wet-looking dawn asphalt is still aggregate, not the separate puddle/water mesh.
        const cedarMatte=r10Matte && region==='cedar' && (entry.owner==='pavement' || isShoulder);
        const teaSeam=r10Matte&&(region==='tea'||region==='joints'&&
          (entry.mesh===meshKey('tea_to_ford_continuous_asphalt')||entry.mesh===meshKey('tea_to_ford_shoulder_1')));
        const approachJoint=region==='joints' && entry.mesh.startsWith(meshKey('ranch to tea'));
        const paving=ranchPaving && (approachJoint || region==='tea') ? `
          {
            float z=vWrRoad.y;
            float transition=smoothstep(2101.,2135.,z)*(1.-smoothstep(2219.,2260.,z));
            float grit=wrRoadGrainAt(vWrRoad.xy,.38);
            vec3 binder=${isShoulder?'vec3(.167,.148,.113)':'vec3(.100,.103,.102)'};
            diffuseColor.rgb=mix(diffuseColor.rgb,binder*(1.+.12*grit),transition*.94);
            roughnessFactor=mix(roughnessFactor,.97,transition);
          }
        ` : '';
        const fordReturn=r10Matte && region==='ford' && entry.owner==='race';
        const a5Edge=(import.meta.env.DEV||import.meta.env.PROD) && (import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1') && (import.meta.env.PROD||import.meta.env.VITE_WR_A5_FORD_EDGE==='1') && region==='ford' && entry.owner==='race';
        const maps = authored?.[isGravel?'gravel':'asphalt'];
        const coarse = entry.material === 'Damp gravel' || entry.material === 'Mud' ? 0.56 :
                       entry.material === 'Washed bed' ? 0.32 : 0.72;
        const auth = maps ? new T.Vector4(isGravel ? coarse : isShoulder ? .43 : .52,
          isGravel ? 2.56 : 1.28, isGravel ? .18 : isPaved ? .19 : .0, Number(isGravel)) : new T.Vector4();

        material.onBeforeRender = source.onBeforeRender;
        material.onBeforeCompile = (shader, renderer) => {
          priorCompile.call(source, shader, renderer);
          const vertexAnchor = '#include <project_vertex>';
          const lightingAnchor = '#include <lights_physical_fragment>';
          if (!shader.vertexShader.includes(vertexAnchor) ||
              !shader.fragmentShader.includes(lightingAnchor)) {
            console.warn('WR road surface: prior shader retained; missing chunk',
              region, entry.mesh, entry.material);
            return;
          }

          Object.assign(shader.uniforms, {
            wrRoadTable: { value: route.texture },
            wrAuthColor: { value: maps?.[0] ?? null },
            wrAuthOrm: { value: maps?.[1] ?? null },
            wrAuth: {value: auth},
            wrRoadGrid: { value: route.grid },
            wrRoadFirstZ: { value: route.firstZ },
            wrRoadCivil: { value: Number(isCivil) },
            wrRoadToCourse: { value: toCourse },
            wrRoadTint: { value: new T.Vector3(...finish.tint) },
            wrRoadFinish: { value: new T.Vector4(
              finish.grain, finish.wheelPolish, finish.edgeRoughness,
              isPaved ? scale.asphaltCell : isShoulder ? scale.shoulderCell : scale.looseCell,
            ) },
            wrRoadMode: { value: new T.Vector4(
              Number(isPaved), Number(isCivil), Number(isShoulder), Number(pressed),
            ) },
            wrRoadWear: { value: wear },
            wrRoadDistance: { value: distanceFade },
            wrRoadFinishFade: { value: finishFade },
          });

          shader.vertexShader = vertexHeader + shader.vertexShader.replace(
            vertexAnchor, vertexAnchor + '\n' + vertexBody,
          );
          shader.fragmentShader = (coat?repairFootprint:'') + (authored ? fragmentHeader : fragmentHeader.replace(/uniform (sampler2D wrAuth\w+|vec4 wrAuth);[^\n]*\n/g,'')) + shader.fragmentShader.replace(
            lightingAnchor, (authored ? (productionWear ? wearBody : fragmentBody) : fragmentBody.replace(/  if \(wrAuth\.x > 0\.0\) \{[\s\S]*?\n  \}/,'')) + paving + (teaSeam ? teaSeamBody(isShoulder) : '') + (fordReturn ? fordReturnBody : '') + (a5Edge ? a5ReturnEdgeBody : '') + (cedarMatte ? '\nroughnessFactor = max(0.72, roughnessFactor);\n' : '\n') + lightingAnchor,
          );
          if(ranchPaving && approachJoint){
            const anchor='#include <tonemapping_fragment>';
            if(!shader.fragmentShader.includes(anchor))throw Error('R11 Ranch connector shader changed');
            shader.fragmentShader=shader.fragmentShader.replace(anchor,
              ranchEntryLight(isShoulder,'vWrRoad.xy','length(vViewPosition)','gl_FragColor.rgb')+anchor);
          }
        };
        material.customProgramCacheKey = () => priorKey + (paving?(isShoulder?'|r11-verge':'|r11-paving'):'') + (fordReturn?'|r10-ford-return':'') + (a5Edge?'|a5-ford-return-edge':'') + (teaSeam?(isShoulder?'|r10-tea-shoulder':'|r10-tea-road'):'') + (cedarMatte?'|r10-cedar-matte':'') + (approach?'|r8-tea-approach':'') + (dry?'|wr-h3-dry-paving-'+region:'') + (patina?'|wr-road-regional-patina-v2-'+region:'') + (coat?'|wr-road-use-v2-'+region:'') + (authored ? (productionWear ? (h3Repair ? '|wr-road-h3-repair' : '|wr-road-surface-authored-v3') : '|wr-road-surface-authored-v2') : '|wr-road-surface-wp01-v1');

        users++;
        const release = () => {
          material.removeEventListener('dispose', release);
          if (--users === 0&&!prepared) {
            route.texture.dispose();
            if (authored) Object.values(authored).flat().forEach(texture => texture.dispose());
          }
        };
        material.addEventListener('dispose', release);
        clones.set(source, material);
        return material;
      }

      if (Array.isArray(node.material)) {
        const before = node.material;
        const after = before.map(patch);
        if (after.some((material, i) => material !== before[i])) node.material = after;
      } else {
        const after = patch(node.material);
        if (after !== node.material) node.material = after;
      }
    });

    const missing = expected.filter(entry => !found.has(entry));
    if (missing.length) {
      console.warn('WR road surface: missing visible native bindings', region,
        missing.map(entry => `${entry.mesh} / ${entry.material}`));
    }
  }
  if (!users && authored && !prepared) Object.values(authored).flat().forEach(texture => texture.dispose());

}
