import {expect,it} from 'vitest';
import {mountSpeedHud} from '../src/arcade/speed-hud';
import {gearReadout} from '../src/speedometer';

it('shows the current speed and gear across launch, downhill overspeed and restart',()=>{
 const speed={textContent:''} as HTMLElement,gear={textContent:''} as HTMLElement;
 const hud=mountSpeedHud({speed,gear});
 hud.update(7.6,1);
 expect([speed.textContent,gear.textContent]).toEqual(['008','1']);
 hud.update(312,6);
 expect([speed.textContent,gear.textContent]).toEqual(['312','6']);
 hud.update(0,1);
 expect([speed.textContent,gear.textContent]).toEqual(['000','1']);
});

it('keeps the Coast gear format and restores the cruising band after braking',()=>{
 const speed={} as HTMLElement,gear={} as HTMLElement,bandRoot={dataset:{}} as HTMLElement;
 const hud=mountSpeedHud({speed,gear,bandRoot,formatGear:gearReadout});
 hud.update(240,5);
 expect([bandRoot.dataset.band,gear.textContent]).toEqual(['fast','G5/6']);
 hud.update(300,6);
 expect(bandRoot.dataset.band).toBe('redline');
 hud.update(120,3);
 expect([bandRoot.dataset.band,gear.textContent]).toEqual(['cruise','G3/6']);
});
