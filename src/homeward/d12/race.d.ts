import type {Group} from 'three';
export function install(car:Group,signal:AbortSignal,stage:'coast'|'city'|'canyon'):Promise<void>;
