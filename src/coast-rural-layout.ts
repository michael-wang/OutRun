/** Finite, drive-by art experiment: Taiwan coastal farming hamlet.
 * All positions are absolute route metres; no per-frame layout work.
 * Visit with ?at=850 and drive through the opening 1.0km hamlet.
 */
export const COAST_RURAL_SHOWCASE={start:1008,end:1095,approachAt:850} as const;

/** Every prefab has its entrance on local -X. The actual road's right vector
 * points world -X in straight sections, so an extra PI flip faces the gate
 * toward the road. Positive relative angles reveal it toward incoming cars.
 */
export type RuralHouseKind='townhouse'|'farmhouse'|'courtyard';
export const COAST_RURAL_HOUSES:readonly {d:number;x:number;kind:RuralHouseKind;yaw:number}[]=[
 // A distant apartment is angled toward the road approaching from west.
 {d:1027,x:94,kind:'townhouse',yaw:.78},
 // Hero entrance: visible from ?at=850, with a three-quarter view of the
 // front gate AND side wings. Moving just 7m inland keeps its rotated yard
 // entirely beyond the irrigation canal at x<=34.
 {d:1056,x:53,kind:'courtyard',yaw:.48},
 // The smaller roadside farmhouse turns a different amount, so these do
 // not resemble four equally angled model houses.
 {d:1085,x:45,kind:'farmhouse',yaw:.62},
 // Outlying farm building follows an independent yard path, not the road.
 {d:1034,x:124,kind:'farmhouse',yaw:-1.06},
];

/** Replace just two primitive farm homes that occupy this hand-authored
 * demonstration pocket; leave the other eight farm homes untouched. */
export const ruralShowcaseReplacesFarmHome=(d:number)=>d===1015||d===1065;

export const RURAL_CREEK={start:1010,end:1092,left:22,right:29} as const;
const smooth=(a:number,b:number,v:number)=>{
 const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
 return t*t*(3-2*t);
};
/** A shallow watercourse cut into existing coastal grass mesh. Terrain,
 * banks and visual water all sample this same deterministic cross-section. */
export function coastRuralCreekCut(x:number,d:number){
 const along=smooth(1007,1020,d)*(1-smooth(1082,1097,d));
 const across=smooth(18,23,x)*(1-smooth(29,34,x));
 return .66*along*across;
}

/** A working yard has a wide loading opening; a home has a veranda and
 * inhabitable upper floor. Dimensions in metres, independently of paint. */
export type CoastalFrontage={
 family:'packing'|'house';bays:number;bayWidth:number;depth:number;
 storeys:number;veranda:number;pitch:number;finish:'lime'|'brick'|'slate';
};
export const COASTAL_FRONTAGES=[
 {family:'packing',bays:3,bayWidth:3.5,depth:8.4,storeys:1,veranda:2.8,pitch:1.9,finish:'brick'},
 {family:'packing',bays:2,bayWidth:4.2,depth:6.8,storeys:1,veranda:2.1,pitch:1.35,finish:'slate'},
 {family:'house',bays:2,bayWidth:3.1,depth:6.8,storeys:2,veranda:1.55,pitch:0,finish:'lime'},
 {family:'house',bays:3,bayWidth:2.8,depth:8.1,storeys:1,veranda:1.9,pitch:1.8,finish:'brick'},
 {family:'house',bays:3,bayWidth:3.2,depth:7.5,storeys:2,veranda:1.2,pitch:.75,finish:'slate'},
] as const satisfies readonly CoastalFrontage[];
export const COASTAL_COURTS=[
 {d:430,x:32,yaw:.45,profile:0},{d:457,x:40,yaw:-.35,profile:2},
 {d:489,x:34,yaw:.24,profile:3},{d:739,x:39,yaw:.32,profile:1},
 {d:776,x:31,yaw:-.21,profile:4},
 {d:3230,x:32,yaw:.27,profile:1},{d:3252,x:45,yaw:.08,profile:3},
 {d:3276,x:30,yaw:-.32,profile:2},{d:9125,x:34,yaw:.42,profile:0},
 {d:9155,x:46,yaw:-.16,profile:3},{d:9190,x:30,yaw:.23,profile:2},
] as const;

/** Absolute stations. Forecourts use the flat apron between the verge and the first crop bed.
 * Their inland edges break into trees and buildings; adjacent parcels share gaps for access. */
export const INLAND_PLACES=[
 {d:557,x:22,kind:'pump',angle:.12},{d:871,x:27,kind:'trellis',angle:-.12},
 {d:1242,x:23,kind:'trellis',angle:.25},{d:1516,x:25,kind:'pump',angle:-.28},
 {d:2908,x:22,kind:'packing',angle:.13},{d:3157,x:23,kind:'trellis',angle:.24},
 {d:3546,x:25,kind:'court',angle:-.16},
 {d:4910,x:26,kind:'court',angle:.25},{d:5317,x:20,kind:'shelter',angle:-.23},
 {d:5528,x:24,kind:'court',angle:.13},{d:5880,x:25,kind:'shelter',angle:.18},
 {d:6130,x:24,kind:'nets',angle:-.22},{d:6415,x:27,kind:'nets',angle:.30},
 {d:6710,x:23,kind:'packing',angle:-.15},{d:7035,x:27,kind:'nets',angle:.17},
 {d:7253,x:26,kind:'packing',angle:-.25},{d:7480,x:24,kind:'nets',angle:-.13},
 {d:7720,x:27,kind:'court',angle:.18},{d:9062,x:22,kind:'pump',angle:.20},
 {d:9370,x:24,kind:'trellis',angle:-.28},{d:9742,x:22,kind:'packing',angle:.11},
 {d:9904,x:26,kind:'pump',angle:-.13},
] as const;
export type InlandUse=typeof INLAND_PLACES[number]['kind'];
// Windbreaks sit alongside the road in fingers, with space between clumps to see the fields.
export const INLAND_GROVES=[
 [515,31,5,3],[850,30,6,4],[1203,37,7,3],[1630,33,7,4],
 [1890,34,5,4],[2145,38,8,7],[2304,31,5,3],[2575,46,8,5],
 [2970,26,5,3],[3178,37,7,4],[3750,32,7,5],[3910,38,8,6],
 [4140,28,6,4],[4310,35,7,5],[4480,45,9,6],[4710,30,8,3],
 [4945,29,5,4],[5240,39,8,5],[5560,31,7,4],[5825,28,6,3],
 [6090,37,5,4],[6400,36,6,4],[6680,33,6,3],[7000,29,7,5],
 [7290,38,7,4],[7560,33,6,5],[7950,35,8,6],[8210,39,8,8],
 [8420,32,6,4],[8670,36,7,6],[8920,44,8,6],[9200,34,6,4],
 [9470,29,6,4],[9790,39,6,4],[10038,35,7,3],
] as const;

// Each place has a short worked apron and a public entrance, separated by stretches of open landscape.
export const INLAND_YARDS=[
 {d:557,from:-32,to:41,edge:16,kind:'farm'},{d:1242,from:-28,to:34,edge:17,kind:'farm'},
 {d:2908,from:-48,to:38,edge:16,kind:'farm'},{d:3546,from:-41,to:45,edge:18,kind:'village'},
 {d:4910,from:-37,to:43,edge:17,kind:'village'},{d:5317,from:-32,to:42,edge:15.8,kind:'village'},
 {d:5528,from:-29,to:43,edge:18,kind:'village'},
 {d:6130,from:-34,to:49,edge:17,kind:'quay'},{d:6710,from:-43,to:58,edge:17,kind:'quay'},
 {d:7035,from:-55,to:44,edge:16.5,kind:'quay'},{d:7253,from:-33,to:45,edge:17.5,kind:'quay'},
 {d:9062,from:-40,to:37,edge:16.5,kind:'farm'},{d:9742,from:-43,to:53,edge:16,kind:'farm'}
] as const;
