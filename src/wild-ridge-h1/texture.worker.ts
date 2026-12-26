import {ridgePixels} from './texture-data';

const pixels=ridgePixels();
self.postMessage(pixels,{transfer:[pixels.cloud.buffer,pixels.grain.buffer,pixels.pebbles.buffer]});
