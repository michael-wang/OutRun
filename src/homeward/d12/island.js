import {MathUtils as math} from 'three'

// Positive crossfall raises the right edge. The exposed side is on the
// left at Stone Gate, then to the right from the hairpin to the beach.
// Keep the descent by the windmills and ease the transition at the cove.
export const grades=new Map([[18830,.022],[19350,-.025],[19800,-.036],[20220,-.066],[20610,-.034]])

// Between the last houses and the harbour. Keep the centreline, two 4 m
// lanes and 2.5 m shoulders. Taper the road outside of the sharp bends.
export function taper(s){
 return math.smoothstep(s,18556,18712)-math.smoothstep(s,20716,20996)
}
export const edge=s=>12-5.5*taper(s)
export const shoulder=s=>4-1.5*taper(s)
