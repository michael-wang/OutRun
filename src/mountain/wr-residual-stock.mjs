import {gameDigest} from '../asset-digest.mjs';
const forest = /^Forest_mass_\d+_[012]$/;

async function digest(array) {
  const bytes = await gameDigest('SHA-256', array);
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

export async function stockMesh(mesh) {
  const g = mesh.geometry;
  const p = g?.getAttribute('position');

  // The existing swap clears groups. Only accept an ordinary, fully drawn,
  // single-material mesh where clearing groups has no rendering effect.
  if (mesh.type !== 'Mesh' || !p || p.itemSize !== 3 ||
      !mesh.material || Array.isArray(mesh.material) || g.groups.length ||
      Object.keys(g.morphAttributes).length || g.drawRange.start !== 0) {
    throw new Error(`Unsupported stock geometry: ${mesh.name}`);
  }

  const count = g.index?.count ?? p.count;
  if (!count || count % 3 || g.drawRange.count < count) {
    throw new Error(`Partial stock draw: ${mesh.name}`);
  }

  const positions = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    positions.set([p.getX(i), p.getY(i), p.getZ(i)], 3 * i);
  }

  const indices = new Uint32Array(count);
  for (let i = 0; i < count; i++) indices[i] = g.index ? g.index.getX(i) : i;

  return {
    vertices: p.count,
    positions: await digest(positions),
    topology: await digest(indices),
    matrix: mesh.matrixWorld.toArray(),
    indices: Array.from(indices)
  };
}

export async function snapshotStock(site, region, mode, glbSha, names) {
  if (mode !== ({cedar: 6, crest: 3})[region]) throw new Error('Wrong baseline mode');
  if (!/^[a-f0-9]{64}$/.test(glbSha)) throw new Error('Missing native GLB digest');

  site.updateWorldMatrix(true, true);
  const meshes = {};
  const requested = new Set(names);
  const objects = [];
  site.traverse(o => {
    if (requested.has(o.name)) objects.push(o);
  });

  for (const o of objects) {
    if (!forest.test(o.name) || Object.hasOwn(meshes, o.name)) {
      throw new Error(`Unexpected or duplicate stock mesh: ${o.name}`);
    }
    meshes[o.name] = await stockMesh(o);
  }

  if (Object.keys(meshes).length !== requested.size) throw new Error('Missing stock mesh');
  return {region, mode, glbSha, siteMatrix: site.matrixWorld.toArray(), meshes};
}

export function sameStamp(a, b) {
  return a.vertices === b.vertices && a.positions === b.positions &&
    a.topology === b.topology && a.matrix.length === b.matrix.length &&
    a.matrix.every((v, i) => v === b.matrix[i]);
}
