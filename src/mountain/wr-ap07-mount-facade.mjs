/**
 * Returns a detached Three.js mesh in the same axis-aligned frame as bodyBounds.
 * It shares geometry/material with gltf.scene. Remove the instance at teardown.
 * house-local boxes and Crest-local boxes both work; use the matching parent.
 */
export function mountFacadeMarker(sourceScene, placement, bodyBounds = placement.candidateBodyBoundsCrest) {
  const source = sourceScene.getObjectByName(placement.node);
  if (!source?.isMesh) throw new Error('Missing wall asset ' + placement.node);
  const [lo, hi] = bodyBounds;
  if (![lo, hi].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) ||
      !lo.every((v, i) => v < hi[i])) throw new Error('Expected a body box in model axes, in metres.');
  const {front, eaveDropM} = placement;
  if (!Number.isFinite(eaveDropM) || eaveDropM < 0 || eaveDropM >= hi[1] - lo[1]) {
    throw new Error('Invalid eave setback for ' + placement.node);
  }
  // +U runs along the approach face. The shorter leg wraps around the -U end.
  const corners = {
    '-Z': [hi[0], lo[2], Math.PI],
    '+Z': [lo[0], hi[2], 0],
    '+X': [hi[0], hi[2], Math.PI / 2],
    '-X': [lo[0], lo[2], -Math.PI / 2]
  };
  const corner = corners[front];
  if (!corner) throw new Error('Unsupported wall normal ' + front);
  const copy = source.clone(false);
  copy.position.set(corner[0], hi[1] - eaveDropM, corner[1]);
  copy.rotation.set(0, corner[2], 0);
  copy.updateMatrix();
  return copy;
}
