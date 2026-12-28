import { deflateRawSync } from 'node:zlib';
import { resolve } from 'node:path';
import { normalizePath, type Plugin } from 'vite';

// The editable export stays in source. The public build needs only the exact
// Float32 buffers Three creates from it. Keep them in the existing import graph
// so the offline cache and the start sequence require no extra fetch.
export function packRivalMeshes(): Plugin {
  const target = normalizePath(resolve('src/rival-v04-meshes.ts'));
  return {
    name: 'pack-rival-meshes',
    apply: 'build',
    enforce: 'pre',
    transform(source, id) {
      if (normalizePath(id) !== target) return;
      const match = /^\s*export const rivalV04Meshes\s*=\s*(\{[\s\S]*\})\s*as const;?\s*$/.exec(source);
      if (!match) this.error('Unexpected rival mesh export');
      const models: Record<string, { p: number[]; n: number[] }[]> = JSON.parse(match[1]);
      const modelsJS = Object.entries(models).map(([name, parts]) => {
        const geometry = parts.map(({ p, n }) => {
          if (p.length !== n.length || !p.length || p.length % 9)
            throw new Error('Invalid rival triangles in ' + name);
          const bytes = Buffer.allocUnsafe(p.length * 8);
          for (const [i, array] of [p, n].entries())
            for (let j = 0; j < array.length; j++) {
              if (!Number.isFinite(array[j])) throw new Error('Invalid rival vertex in ' + name);
              bytes.writeFloatLE(array[j], 4 * (j + i * p.length));
            }
          const data = deflateRawSync(bytes, { level: 9 }).toString('base64');
          return 'readPart(' + JSON.stringify(data) + ',' + p.length + ')';
        });
        return JSON.stringify(name) + ':[' + geometry.join(',') + ']';
      });
      return {
        code:
          "import {readPart} from './rival-mesh-reader';\nexport const rivalV04Meshes={" +
          modelsJS.join(',') +
          '};',
        map: null,
      };
    },
  };
}
