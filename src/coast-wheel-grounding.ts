import * as THREE from 'three';
import { touring, mandarin } from './touring';
import { WheelContactPatch } from './wheel-contact-patch';
import { coastShadowTechniqueEnabled } from './coast-shadow-techniques';
import { coastPuddleAt } from './coast-farm-puddles';
import { coastSurfaceAt } from './coast-surface-profile';
import type { createState } from './handling';
import type { createWorld } from './world';
import type { TireContact } from './tire-effects';

export type CoastContact = TireContact & {
  point: number[];
  roadStation: number;
  roadLateral: number;
  water: number;
  side: number;
};

// Contact rays and shadows belong to the scene. A restart may replace the driving state.
export function createCoastWheelGrounding(world: ReturnType<typeof createWorld>, deferTrafficDraw: boolean) {
  const down = new THREE.Vector3(0, -1, 0),
    contactRay = new THREE.Raycaster(new THREE.Vector3(), down, 0, 12),
    contactShadows = Array.from({ length: 4 }, () => {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(0.34, 16),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.24, depthWrite: false })
      );
      m.visible = false;
      world.scene.add(m);
      return m;
    });
  const wheelPatch = new WheelContactPatch(deferTrafficDraw);
  const wheelGroups: THREE.Group[] = [];
  const wheelBottom = new THREE.Vector3(),
    wheelAxis = new THREE.Vector3(),
    tireRadial = new THREE.Vector3();
  const parentUp = new THREE.Vector3(),
    wheelDelta = new THREE.Vector3();
  const shadowUp = new THREE.Vector3(0, 1, 0),
    shadowNormal = new THREE.Vector3();
  const meshHits: THREE.Intersection[] = [];
  const wheelSurfaces = world.scene.children.filter((o) => o.name === 'driving-surface' || o.name === 'shoulder');
  let surfacesReady = false;

  const wheelRadius = touring ? mandarin.wheelRadius : 0.46;
  function updateWheelBottom(pivot: THREE.Group) {
    pivot.updateWorldMatrix(false, false);
    wheelAxis.set(1, 0, 0).transformDirection(pivot.matrixWorld);
    tireRadial.set(0, 1, 0).addScaledVector(wheelAxis, -wheelAxis.y).normalize();
    wheelBottom
      .setFromMatrixPosition(pivot.matrixWorld)
      .addScaledVector(tireRadial, -wheelRadius)
      .addScaledVector(wheelAxis, -Math.sign(wheelAxis.y) * (touring ? 0.105 : 0.135));
  }

  function probeWheel(usePatch: boolean, distance: number) {
    contactRay.ray.origin.copy(wheelBottom);
    contactRay.ray.origin.y += 4;
    if (usePatch) return wheelPatch.intersect(contactRay);
    const hit = world.streamer
      ? world.streamer.raycastContacts(contactRay, distance)[0]
      : contactRay.intersectObjects(wheelSurfaces, true, meshHits)[0];
    meshHits.length = 0;
    if (!hit) return false;
    wheelPatch.point.copy(hit.point);
    if (hit.face) wheelPatch.normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    else wheelPatch.normal.copy(shadowUp);
    wheelPatch.onRoad = hit.object.name === 'driving-surface';
    return true;
  }

  return function groundWheels(
    state: Pick<ReturnType<typeof createState>, 'distance' | 'lateral'>,
    playing: boolean
  ): CoastContact[] {
    const pivots = world.car.userData.wheelPivots as THREE.Group[];
    if (!surfacesReady) {
      world.scene.updateMatrixWorld(true);
      surfacesReady = true;
    }
    const usePatch = world.streamer
      ? wheelPatch.prepare(world.streamer.contactSurfaces(state.distance, wheelGroups), state.distance)
      : false;
    wheelGroups.length = 0;
    const road = world.sample(state.distance),
      right = road.right,
      tangent = road.tangent;
    const alongInv = 1 / Math.hypot(tangent.x, tangent.z);
    return pivots.map((pivot, index) => {
      pivot.position.y = wheelRadius;
      const parent = pivot.parent!;
      parent.updateWorldMatrix(true, false);
      parentUp.setFromMatrixColumn(parent.matrixWorld, 1);
      updateWheelBottom(pivot);
      let hit = probeWheel(usePatch, state.distance);
      for (let i = 0; hit && i < 2; i++) {
        const denominator = wheelPatch.normal.dot(parentUp);
        if (Math.abs(denominator) < 0.2) break;
        const offset = pivot.position.y - wheelRadius;
        const correction = THREE.MathUtils.clamp(
          wheelPatch.normal.dot(wheelDelta.subVectors(wheelPatch.point, wheelBottom)) / denominator,
          -0.4 - offset,
          0.4 - offset
        );
        const oldY = pivot.position.y;
        pivot.position.y += correction;
        // Only reuse a hit when this pivot did not move at all. A tilted suspension
        // can cross a triangle or material boundary even on its final small correction.
        if (pivot.position.y === oldY) break;
        updateWheelBottom(pivot);
        hit = probeWheel(usePatch, state.distance);
        if (Math.abs(correction) < 0.001) break;
      }
      const shadow = contactShadows[index];
      shadow.visible = hit && coastShadowTechniqueEnabled('contactDecals');
      if (shadow.visible) {
        shadowNormal.copy(wheelPatch.normal);
        if (shadowNormal.y < 0) shadowNormal.negate();
        shadow.position.copy(wheelPatch.point).addScaledVector(shadowNormal, 0.025);
        shadow.quaternion.setFromUnitVectors(shadowUp, shadowNormal);
      }
      const foot = hit ? wheelPatch.point : wheelBottom;
      const sx = foot.x - road.position.x,
        sz = foot.z - road.position.z;
      const roadStation = state.distance + (sx * tangent.x + sz * tangent.z) * alongInv;
      const roadLateral = sx * right.x + sz * right.z;
      const water = hit && wheelPatch.onRoad ? coastPuddleAt(roadStation, roadLateral) : 0;
      return {
        name: pivot.name,
        gap: hit ? wheelBottom.y - wheelPatch.point.y : null,
        point: wheelBottom.toArray(),
        surface: hit ? wheelPatch.point.toArray() : null,
        normal: hit ? wheelPatch.normal.toArray() : undefined,
        onRoad: hit && wheelPatch.onRoad,
        roadStation,
        roadLateral,
        water,
        side: Math.sign(roadLateral - state.lateral) || 1,
        roadDust:
          playing && hit && wheelPatch.onRoad
            ? (1 - water) * coastSurfaceAt(roadStation, undefined, roadLateral).gravel
            : 0,
      };
    });
  };
}
