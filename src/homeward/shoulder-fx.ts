import type {Scene} from 'three';
import {point,sample} from './route';
import {setup} from './shoulder-settings';
import {shoulderFX as createFX} from '../arcade/shoulder-fx';

export function shoulderFX(scene:Scene,compact:boolean,signal:AbortSignal){
 return createFX(scene,compact,{point,sample},setup,signal);
}
