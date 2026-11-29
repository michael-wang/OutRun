/** Absolute road station, setback, footprint scale and yaw of the landward parcels.
 * Paired yards share a use, but their doors, working aprons and rear masses face different ways. */
export type InlandBlock='rice'|'kiln'|'gallery'|'glasshouse'|'boatworks'|'netdry'|'loft';
type Parcel=readonly [number,number,InlandBlock,number,number];
export const landwardParcels:readonly Parcel[]=[
 [647,30,'glasshouse',.92,.05],[699,51,'rice',.93,-.16],[834,37,'gallery',.86,.21],
 [1171,36,'kiln',.91,-.12],[1286,48,'glasshouse',1.12,.10],[1455,37,'glasshouse',.88,-.16],
 [2739,44,'rice',1.12,-.20],[2794,34,'kiln',.94,.12],[2884,36,'glasshouse',1.08,-.14],
 [3055,42,'gallery',.94,.25],[3197,38,'kiln',1.06,-.12],[3466,35,'gallery',1.04,.15],
 [4883,49,'gallery',.91,-.24],[5050,33,'loft',1,.08],[5152,42,'gallery',1,.24],
 [5288,38,'loft',1.16,-.15],[5396,33,'gallery',.93,.16],[5476,44,'loft',.94,.18],
 [5587,35,'gallery',.95,-.14],[5787,43,'kiln',.96,.21],
 [6038,40,'netdry',1,-.13],[6110,49,'loft',1.02,.16],[6255,46,'boatworks',.93,.16],
 [6513,54,'kiln',1.11,-.19],[6602,34,'netdry',1.05,.08],[6773,43,'loft',.9,.20],
 [6926,36,'boatworks',1.13,-.19],[6992,54,'kiln',.92,.16],[7111,48,'loft',.97,-.12],
 [7329,38,'netdry',1.02,.20],[7418,46,'loft',1.1,-.15],[7578,39,'gallery',.88,.16],
 [9030,42,'glasshouse',1.06,.08],[9253,36,'kiln',.94,-.12],[9362,54,'rice',1.10,.22],
 [9465,35,'gallery',.96,-.15],[9618,42,'glasshouse',1.18,.13],[9837,34,'rice',.88,-.18],
 [9954,42,'gallery',1.04,.15],
];
// Compact, overlapping windbreak fingers on the hill flanks. Gaps run across the slope
// and reveal the original skyline; the roadside crown is smaller than the inland canopy.
export const hillGroves=[
 [1685,1950,23],[2120,2325,33],[2460,2570,29],[3608,3795,24],
 [3925,4135,25],[4290,4430,35],[4670,4790,26],[5835,5960,28],
 [6325,6420,46],[7725,7915,29],[8110,8240,46],[8730,8920,32],
] as const;
export const parcelOccupies=(d:number,x:number)=>landwardParcels.some(([s,l,,scale])=>Math.abs(s-d)<20*scale+3&&Math.abs(x-l)<9*scale+3);
