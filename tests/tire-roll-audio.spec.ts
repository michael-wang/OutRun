import {test,expect} from '@playwright/test';
test('gravel has conspicuous stone chatter against the real Riviera motor',async({page})=>{
 await page.goto('/');
 const measurements=await page.evaluate(async()=>{
  const url='/src/arcade/riviera-voice.ts';
  const {rivieraVoice}=await import(url);
  const meters=[];
  for(const smallSpeaker of [false,true]){
   for(const [speed,rpm] of [[24,3100],[47,5200],[76,6300]]){
    const levels:Record<string,number>={};
    for(const material of ['engine','asphalt','concrete','joint','stone','mixedStone']){
     const sampleRate=24000,ctx=new OfflineAudioContext(1,sampleRate*8,sampleRate);
     let out:AudioNode=ctx.destination;
     if(smallSpeaker){
      const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=240;hp.Q.value=.707;hp.connect(out);out=hp;
     }
     const master=ctx.createGain();master.gain.value=.35;master.connect(out);
     const voice=rivieraVoice(ctx,master,ctx.createBuffer(1,sampleRate,sampleRate),.20/.35);
     if(material==='engine'||material==='mixedStone')voice.update(speed,1,rpm,1,0,true,0);
     if(material!=='engine')voice.road(speed,1,Number(material==='stone'||material==='mixedStone'),Number(material==='concrete'||material==='joint'),Number(material==='joint'));
     const samples=(await ctx.startRendering()).getChannelData(0);
     let energy=0,peak=0;
     for(let i=sampleRate;i<samples.length;i++){energy+=samples[i]**2;peak=Math.max(peak,Math.abs(samples[i]));}
     levels[material]=Math.sqrt(energy/(samples.length-sampleRate));
     if(material==='mixedStone')levels.peak=peak;
    }
    meters.push({speed,smallSpeaker,levels});
   }
  }
  return meters;
 });
 for(const {speed,smallSpeaker,levels:row} of measurements){
  const label=JSON.stringify({speed,smallSpeaker,...row});
  for(const key of ['asphalt','concrete','joint']){
   expect(row[key]/row.engine,label).toBeGreaterThan(.07);
   expect(row[key]/row.engine,label).toBeLessThan(.39);
  }
  expect(row.stone/row.engine,label).toBeGreaterThan(.32);
  expect(row.stone/row.engine,label).toBeLessThan(.95);
  expect(row.stone/row.asphalt,label).toBeGreaterThan(3.8);
  expect(row.joint,label).toBeGreaterThan(row.concrete);
  expect(row.peak,label).toBeLessThan(.55);
 }
});
