import {MATERIALS,tireRollSample,type TireSamples} from './tire-roll-audio';

self.onmessage=({data:rate}:MessageEvent<number>)=>{
 const samples={} as TireSamples;
 for(const material of MATERIALS)samples[material]=tireRollSample(material,rate);
 self.postMessage(samples,{transfer:MATERIALS.map(material=>samples[material].buffer)});
};
