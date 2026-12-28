import { inflateSync } from 'three/addons/libs/fflate.module.js';

// Each part stores positions followed by normals in the same triangle order.
// The normal browser path exposes two views over the decompressed bytes.
export function readPart(base64: string, count: number) {
  const packed = atob(base64),
    input = new Uint8Array(packed.length);
  for (let i = 0; i < packed.length; i++) input[i] = packed.charCodeAt(i);
  const bytes = inflateSync(input);
  if (bytes.byteLength !== count * 8) throw new Error('Invalid rival geometry length');
  const data = new Float32Array(bytes.buffer, bytes.byteOffset, count * 2);
  if (new Uint8Array(new Uint16Array([1]).buffer)[0] !== 1) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0; i < data.length; i++) data[i] = view.getFloat32(i * 4, true);
  }
  return { p: data.subarray(0, count), n: data.subarray(count) };
}
