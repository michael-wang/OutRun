// Assign a traffic policy at authoring / spawn time. Render geometry and player
// effects (e.g. tumbling triangles) are independent of a driver's decision.
// Unrecognised solid road obstacles stay blocking until explicitly classified.
export const roadUse={
 leaves:{avoid:false},triangle:{avoid:false},raceMarker:{avoid:false},
 breakdown:{avoid:true},slide:{avoid:true},boulder:{avoid:true},works:{avoid:true},
 animal:{avoid:true},rockfall:{avoid:true},
} as const;
export function obstacleUse(kind:string){
 return Object.hasOwn(roadUse,kind)?roadUse[kind as keyof typeof roadUse]:{avoid:true};
}
