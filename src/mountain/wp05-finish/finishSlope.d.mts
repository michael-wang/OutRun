import type * as T from 'three';
import type site from './finish-site.json';

export function buildFinishSlope(three: typeof T, input: {
  meshes: T.Mesh[];
  crestRoot: T.Object3D;
  layout: typeof site;
  groundY(x: number, z: number): number;
  clearanceXZ(x: number, z: number): number;
}): {
  status: string;
  entries: {
    source: T.Mesh;
    geometry: T.BufferGeometry;
    report: {
      moved: number; cutM: number; fillM: number; offSurface: number;
      sourceTriangles: number; outputTriangles: number;
    };
  }[];
  wallProbes: {
    worldXZ: number[]; nativeY: number; clearanceM: number; adjustM: number;
    fittedY?: number | null; onBase?: boolean;
  }[];
  contactY?: number;
  dispose(): void;
};
