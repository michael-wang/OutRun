import * as THREE from 'three';
import type { createWorld } from './world';
import { angleDifference, type createState } from './handling';
import { requiredSteering } from './challenges';
import { worldSpeed } from './pace';
import { CANYON_BEND } from './canyon-identity';
import { COAST_SUN } from './coast-sun-direction';

// Read the current state on request, including after replay and checkpoint recovery.
export function coastSceneQueries(
  world: ReturnType<typeof createWorld>,
  camera: THREE.PerspectiveCamera,
  drive: () => ReturnType<typeof createState>
) {
  const down = new THREE.Vector3(0, -1, 0);
  return {
    centerRoad: () => {
      const p = world.sample(drive().distance),
        ray = new THREE.Raycaster(p.position.clone().add(new THREE.Vector3(0, 10, 0)), down, 0, 20);
      return (
        world.streamer
          ?.raycastContacts(ray, drive().distance)
          .some((h) => Math.abs(h.point.y - p.position.y) < 0.08) ?? true
      );
    },
    coastNature: () => {
      let batches = 0,
        visible = 0,
        instances = 0,
        triangles = 0;
      const materials = new Set(),
        textures = new Set();
      world.scene.traverse((o) => {
        if (!(o instanceof THREE.InstancedMesh) || !o.userData.nature) return;
        batches++;
        const m = o.material as THREE.MeshStandardMaterial;
        materials.add(m);
        if (m.map) textures.add(m.map);
        if (o.visible) {
          visible++;
          instances += o.count;
          triangles += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * o.count;
        }
      });
      return { batches, visible, instances, triangles, materials: materials.size, textures: textures.size };
    },
    railClearance: () => {
      const p = world.sample(drive().distance),
        v = new THREE.Vector3();
      let edge = -Infinity;
      world.car.updateMatrixWorld(true);
      world.car.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const a = o.geometry.getAttribute('position');
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).sub(p.position);
          edge = Math.max(edge, v.dot(p.right));
        }
      });
      return CANYON_BEND.railOffset - CANYON_BEND.railHalfThickness - edge;
    },
    boundaryClearance: () => {
      const p = world.sample(drive().distance),
        right = new THREE.Vector3(p.right.x, 0, p.right.z),
        v = new THREE.Vector3();
      let lo = Infinity,
        hi = -Infinity;
      world.car.updateMatrixWorld(true);
      world.car.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const a = o.geometry.getAttribute('position');
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).sub(p.position);
          const x = v.dot(right);
          lo = Math.min(lo, x);
          hi = Math.max(hi, x);
        }
      });
      const b = world.boundaries?.(drive().distance);
      return {
        left: b?.left === undefined ? null : lo - b.left,
        right: b?.right === undefined ? null : b.right - hi,
      };
    },
    bridgeAudit: () => {
      const p = world.sample(drive().distance),
        ray = new THREE.Raycaster(),
        targets = ['terrain', 'road-detail', 'road-support', 'shoulder'].flatMap(
          (n) => world.scene.getObjectByName(n)?.children ?? []
        );
      world.scene.updateMatrixWorld(true);
      return [0, 25, -25].map((x) => {
        const origin = p.position.clone().addScaledVector(p.right, x);
        origin.y -= x === 0 ? 2 : -5;
        ray.set(origin, new THREE.Vector3(0, -1, 0));
        return {
          x,
          origin: origin.toArray(),
          hits: ray
            .intersectObjects(targets, true)
            .slice(0, 3)
            .map((h) => ({ kind: h.object.userData.roadKind, y: h.point.y })),
        };
      });
    },
    supportAudit: () => {
      const group = world.scene.getObjectByName('road-support')!,
        children = (world.streamer ? group.children.flatMap((c) => c.children) : group.children)
          .filter((o): o is THREE.Mesh => o instanceof THREE.Mesh)
          .sort((a, b) => (a.userData.chunkIndex ?? 0) - (b.userData.chunkIndex ?? 0));
      let maxSeam = 0,
        nonFinite = 0,
        maxTopError = 0;
      for (let i = 0; i < children.length; i++) {
        const pos = children[i].geometry.getAttribute('position'),
          index = children[i].userData.chunkIndex ?? i,
          span = world.streamer?.chunkLength ?? 1200,
          start = index * span,
          end = Math.min(world.length, start + span),
          n = pos.count / 4 - 1;
        for (let row = 0; row <= n; row++) {
          const d = start + ((end - start) * row) / n,
            p = world.sample(d),
            width = world.halfAt(d);
          for (let side = 0; side < 2; side++) {
            const expected = p.position
              .clone()
              .addScaledVector(
                p.right,
                (side ? 1 : -1) *
                  (width + (world.shoulders ? (side ? world.shoulders(d).right : world.shoulders(d).left) : 6))
              );
            expected.y -= 0.1;
            maxTopError = Math.max(
              maxTopError,
              expected.distanceTo(new THREE.Vector3().fromBufferAttribute(pos, row * 4 + side * 2))
            );
          }
        }
        for (let j = 0; j < pos.count; j++)
          if (!Number.isFinite(pos.getX(j) + pos.getY(j) + pos.getZ(j))) nonFinite++;
        if (i && (!world.streamer || index === children[i - 1].userData.chunkIndex + 1)) {
          const prev = children[i - 1].geometry.getAttribute('position');
          for (let j = 0; j < 4; j++) {
            const a = new THREE.Vector3().fromBufferAttribute(prev, prev.count - 4 + j),
              b = new THREE.Vector3().fromBufferAttribute(pos, j);
            maxSeam = Math.max(maxSeam, a.distanceTo(b));
          }
        }
      }
      return { chunks: children.length, maxSeam, maxTopError, nonFinite };
    },
    roadChunks: () => {
      const road = world.scene.getObjectByName('driving-surface')!;
      return { count: road.children.length, cullable: road.children.every((o) => o.frustumCulled) };
    },
    sceneFingerprint: () => {
      const values: number[] = [];
      world.scene.getObjectByName('scenery')!.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) values.push(...o.instanceMatrix.array);
      });
      for (const name of ['driving-surface', 'lane-markings']) {
        const mesh = world.scene.getObjectByName(name)!;
        mesh.traverse((o) => {
          const geometry = (o as THREE.Mesh).geometry;
          if (geometry?.attributes.position) for (const n of geometry.attributes.position.array) values.push(n);
        });
      }
      let hash = 2166136261;
      for (const n of values) {
        hash ^= Math.round(n * 1000);
        hash = Math.imul(hash, 16777619);
      }
      return { hash: hash >>> 0, count: values.length };
    },
    lookahead: (seconds = 2) => {
      const p = world.sample(drive().distance),
        travel = worldSpeed(drive().speed),
        rows = [];
      for (let t = 0; t <= seconds + 0.001; t += 0.1) {
        const q = world.sample(drive().distance + travel * t),
          projected = q.position.clone().project(camera);
        rows.push({
          seconds: t,
          position: q.position.toArray(),
          screenX: projected.x,
          screenY: projected.y,
          headingChange: angleDifference(q.roadHeading - p.roadHeading),
        });
      }
      return {
        curvature: p.curvature,
        requiredSteer: requiredSteering(p.curvature, drive().speed),
        renderedBodyYaw: drive().heading,
        skidState: drive().drifting,
        rows,
      };
    },
    roadSight: (offsets: number[]) => {
      // Static sight preview for a moved connector, sampled only on request.
      // Traffic can further reduce visibility during the actual drive.
      const eye = camera.position;
      world.scene.updateMatrixWorld(true);
      const objects = world.scene.children.filter((o) =>
        ['driving-surface', 'terrain', 'shoulder', 'inland-ridge', 'distant-ridge'].includes(o.name)
      );
      return offsets
        .filter((m) => Number.isFinite(m) && m > 0 && m <= 300)
        .map((m) => {
          const d = drive().distance + m,
            point = world.sample(d).position.clone();
          point.y += 0.6; // Centre of a low obstacle on the road.
          const delta = point.clone().sub(eye),
            range = delta.length();
          const ndc = point.clone().project(camera);
          const ray = new THREE.Raycaster(eye, delta.normalize(), 0.1, Math.max(0.1, range - 0.1));
          const obstruction = ray.intersectObjects(objects, true).find((hit) => {
            for (let node: THREE.Object3D | null = hit.object; node; node = node.parent)
              if (!node.visible) return false;
            return true;
          });
          return {
            station: d,
            ahead: m,
            range,
            loaded: world.streamer?.roadReady(d) ?? true,
            inFrame: Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1 && ndc.z >= -1 && ndc.z <= 1,
            hitM: obstruction?.distance ?? null,
          };
        });
    },
    sunSight: (azimuths: number[]) => {
      // Read-only DEV diagnostic against the actual loaded terrain/prop meshes.
      // Rendering remains the visual authority (alpha materials/clipping differ).
      world.scene.updateMatrixWorld(true);
      const objects = world.scene.children.filter(
        (o) =>
          o.name.startsWith('coast-mountains-') ||
          [
            'terrain',
            'shoulder',
            'distant-ridge',
            'inland-ridge',
            'inland-ledge',
            'scenery',
            'authored-static-props',
          ].includes(o.name)
      );
      const elevation = Math.asin(COAST_SUN.y),
        horizontal = Math.cos(elevation);
      return azimuths.map((degrees) => {
        const a = (degrees * Math.PI) / 180,
          direction = new THREE.Vector3(Math.sin(a) * horizontal, COAST_SUN.y, Math.cos(a) * horizontal),
          ray = new THREE.Raycaster(camera.position, direction, 0, 12000);
        const hits = ray.intersectObjects(objects, true).filter((h) => {
          let o: THREE.Object3D | null = h.object;
          while (o) {
            if (!o.visible) return false;
            o = o.parent;
          }
          return true;
        });
        return {
          degrees,
          eye: camera.position.toArray(),
          direction: direction.toArray(),
          hits: hits
            .slice(0, 3)
            .map((h) => ({ name: h.object.name, range: h.distance, point: h.point.toArray() })),
        };
      });
    },
  };
}
