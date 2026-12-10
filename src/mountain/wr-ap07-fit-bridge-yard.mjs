/**
 * Source is the unmodified gltf.scene returned by THREE.GLTFLoader for this kit.
 * All heights are synchronous Crest-local metres, sampled on the original terrain.
 * Returns a detached instance. Source geometry, shared textures and materials stay owned by the caller.
 */
export function fitBridgeYard(source, layout, terrainY) {
  const root = source.clone(true);
  const owned = new Set();
  const [baseX, baseZ] = layout.anchorCrestXZ;
  const yaw = layout.yawRadians;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const cache = new Map();

  function ground(x, z) {
    const key = x + ',' + z;
    if (cache.has(key)) return cache.get(key);
    const gx = baseX + c * x + s * z;
    const gz = baseZ - s * x + c * z;
    const h = terrainY(gx, gz);
    if (!Number.isFinite(h)) {
      throw new Error('Bridge yard: no terrain height at Crest XZ ' + gx + ', ' + gz);
    }
    cache.set(key, h);
    return h;
  }

  function mesh(name) {
    const item = root.getObjectByName(name);
    if (!item?.isMesh) throw new Error('Bridge yard: missing mesh ' + name);
    return item;
  }

  function deform(item, heightAt) {
    const geometry = item.geometry.clone();
    owned.add(geometry);
    const pos = geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, heightAt(pos.getX(i), pos.getY(i), pos.getZ(i)));
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    item.geometry = geometry;
  }

  function releaseOwned() {
    for (const geometry of owned) geometry.dispose();
    owned.clear();
  }

  try {
    const baseY = ground(0, 0);
    root.position.set(baseX, baseY, baseZ);
    root.rotation.set(0, yaw, 0);
    for (const name of layout.drapedMeshes) {
      deform(mesh(name), (x, y, z) => ground(x, z) - baseY + y);
    }

    for (const fixture of layout.fixtures) {
      const body = mesh(fixture.body);
      const support = mesh(fixture.support);
      let datum = ground(...fixture.localAnchorXZ);
      const feet = support.geometry.getAttribute('position');
      for (let i = 0; i < feet.count; i++) {
        datum = Math.max(datum, ground(feet.getX(i), feet.getZ(i)));
      }
      // Only the real underside can demand more clearance. An empty high-side
      // corner of the bounding box must not lift the drum onto stilts.
      const shell = body.geometry.getAttribute('position');
      for (let i = 0; i < shell.count; i++) {
        const terrain = ground(shell.getX(i), shell.getZ(i));
        datum = Math.max(datum, terrain - shell.getY(i) + 0.06);
      }
      body.position.y += datum - baseY;
      deform(support, (x, y, z) => (y < 0 ? ground(x, z) : datum) - baseY + y);
    }
  } catch (error) {
    releaseOwned();
    throw error;
  }

  root.name = 'R05_BridgeServiceYard';
  root.updateMatrixWorld(true);
  return {
    group: root,
    dispose() {
      root.removeFromParent();
      releaseOwned();
    }
  };
}
