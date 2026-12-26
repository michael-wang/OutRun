import * as T from 'three';
import {shingleBytes,shingleSide} from './texture-data';

// Original, seamless beds of gravel. Build from coarse sand to overlapping
// polished stones. Alpha stores relief so shallow water can reveal the tops.
export function shingle(rgba:Uint8Array|null=shingleBytes()){
 const n=shingleSide;
 const map=new T.DataTexture(rgba,n,n,T.RGBAFormat);
 map.colorSpace=T.SRGBColorSpace;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.anisotropy=4;map.generateMipmaps=true;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
 return map;
}
