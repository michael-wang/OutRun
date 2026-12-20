export function raceScore(context:AudioContext,master:GainNode,url:string,settingKey:string,level:number,bpm:number|null):{
 preload():Promise<void> | undefined; scene(index:number):void; start():void; pause():void; reset():void; resume():void; setLevel(value:number):void; dispose():void;
 state():{active:boolean;musicLoaded:boolean;musicPlaying:boolean;level:number;offset:number};
};
