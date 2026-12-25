import * as THREE from 'three';
import type { AnatomyScene } from '../anatomy';
import { anatomy } from '../config/anatomy';
import { state } from '../core/state';

export type Patency = 'ICA' | 'PCom' | 'AChA';
export const PATENCY: readonly Patency[] = ['ICA', 'PCom', 'AChA'];

export interface ClipResult {
  closure: number;
  residual: number;
  flow: Record<Patency, number>;
}

export function createClips(scene: THREE.Scene, field: AnatomyScene) {
  const { neckWorld, dir, neckRadius } = field.aneurysm;
  const config = anatomy.aneurysm;
  const center = neckWorld.clone().addScaledVector(dir, config.clipPlaneOffset);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(dir, center);
  const axis = new THREE.Vector3(...config.bladeDirection);
  axis.addScaledVector(dir, -axis.dot(dir)).normalize();
  const cross = dir.clone().cross(axis);
  const rayOrigin = new THREE.Vector3();
  const guide = new THREE.Mesh(new THREE.RingGeometry(neckRadius * 0.84, neckRadius * 0.93, 48),
    new THREE.MeshBasicMaterial({ color: 0x4fe3a6, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthTest: false }));
  guide.position.copy(center);
  guide.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  guide.renderOrder = 10;
  guide.visible = false;
  scene.add(guide);

  const preview = new THREE.Group();
  const applied = new THREE.Group();
  const temporary = new THREE.Group();
  for (const group of [preview, applied, temporary]) {
    scene.add(group);
    group.visible = false;
  }

  const steel = new THREE.MeshStandardMaterial({ color: 0xd2e1e8, metalness: 0.46, roughness: 0.23 });
  const previewSteel = new THREE.MeshStandardMaterial({ color: 0x4fe3a6, metalness: 0.2, emissive: 0x184731 });
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8);
  const vesselSamples = new Map(field.vessels.vessels.map(vessel => [vessel.id, {
    points: vessel.curve.getSpacedPoints(130), radius: vessel.def.radius, radiusEnd: vessel.def.radiusEnd ?? vessel.def.radius,
  }]));
  let angle = 0;
  let depth = 0;
  let curved = false;
  let lengthIndex = 1;
  const lengths = config.clipLengths;
  let result: ClipResult | null = null;
  let lastPreview = '';

  function bladePoints() {
    const half = lengths[lengthIndex] / 2;
    const u = axis.clone().applyAxisAngle(dir, angle);
    const v = dir.clone().cross(u);
    return Array.from({ length: 9 }, (_, i) => {
      const t = i / 4 - 1;
      return u.clone().multiplyScalar(t * half).addScaledVector(v, curved ? 0.48 * (t * t - 0.4) : 0);
    });
  }

  function renderClip(group: THREE.Group, points: readonly THREE.Vector3[], open: number, material: THREE.Material) {
    group.clear();
    const u = points.at(-1)!.clone().sub(points[0]).normalize();
    const side = dir.clone().cross(u);
    const connection = points[0].clone().addScaledVector(u, -0.65);
    for (const sign of [-1, 1]) {
      const shifted = points.map(point => point.clone().addScaledVector(side, sign * open));
      const path = [connection, ...shifted];
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        const segment = new THREE.Mesh(cylinder, material);
        segment.scale.set(0.18, a.distanceTo(b) + 0.07, 0.18);
        segment.position.copy(a).lerp(b, 0.5);
        segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        group.add(segment);
      }
    }
    const joint = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 8, 20), material);
    joint.position.copy(connection).addScaledVector(u, -0.25);
    joint.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    group.add(joint);
  }

  function evaluate(at: THREE.Vector3): ClipResult {
    const points = bladePoints().map(point => point.add(at));
    const segments = points.slice(1).map((point, index) => new THREE.Line3(points[index], point));
    const nearest = new THREE.Vector3();
    const local = at.clone().sub(center);
    const u = axis.clone().applyAxisAngle(dir, angle);
    const v = cross.clone().applyAxisAngle(dir, angle);
    const covered = Math.min(neckRadius, local.dot(u) + lengths[lengthIndex] / 2) -
      Math.max(-neckRadius, local.dot(u) - lengths[lengthIndex] / 2);
    const offset = Math.abs(local.dot(v)) + Math.abs(local.dot(dir)) * 1.2;
    const closure = Math.round(100 * THREE.MathUtils.clamp(covered / (neckRadius * 2), 0, 1) *
      (1 - THREE.MathUtils.smoothstep(offset, curved ? 0.28 : 0.42, neckRadius)));
    const flow = { ICA: 1, PCom: 1, AChA: 1 };
    for (const id of PATENCY) {
      const vessel = vesselSamples.get(id)!;
      for (const [i, point] of vessel.points.entries()) {
        const radius = THREE.MathUtils.lerp(vessel.radius, vessel.radiusEnd, i / (vessel.points.length - 1));
        const distance = Math.sqrt(Math.min(...segments.map(segment =>
          segment.closestPointToPoint(point, true, nearest).distanceToSquared(point))));
        // Blade contact with the simplified lumen sets remaining flow.
        const compression = THREE.MathUtils.smoothstep(radius + 0.12 - distance, 0, radius * 0.82);
        flow[id] = Math.min(flow[id], 1 - compression);
      }
      flow[id] = flow[id] >= 0.995 ? 1 : flow[id] <= 0.08 ? 0 : flow[id];
    }
    return { closure, residual: config.neckWidth * (1 - closure / 100), flow };
  }

  function position(ray: THREE.Ray) {
    const point = ray.intersectPlane(plane, rayOrigin);
    return point ? point.clone().addScaledVector(dir, depth) : null;
  }

  function show(ray: THREE.Ray | null, available: boolean) {
    const at = ray && position(ray);
    guide.visible = available;
    preview.visible = !!at && available && at.distanceTo(center) < 18;
    if (!preview.visible || !at) return;
    const key = [angle, lengthIndex, curved].join('/');
    if (key !== lastPreview) {
      renderClip(preview, bladePoints(), 0.65, previewSteel);
      lastPreview = key;
    }
    preview.position.copy(at);
    const good = at.distanceTo(center) < 1;
    previewSteel.color.set(good ? 0x4fe3a6 : 0xf3b54a);
  }

  function apply(ray: THREE.Ray) {
    const at = position(ray);
    if (!at || at.distanceTo(center) > 18) return null;
    result = evaluate(at);
    applied.position.copy(at);
    renderClip(applied, bladePoints(), 0.15, steel);
    applied.visible = true;
    state.neckClosed = result.closure === 100;
    return result;
  }

  function remove() {
    applied.visible = false;
    result = null;
    state.neckClosed = false;
  }

  function toggleTemporary(hit: THREE.Vector3) {
    state.temporary = !state.temporary;
    temporary.visible = state.temporary;
    if (state.temporary) {
      const vessel = vesselSamples.get('ICA')!;
      const point = vessel.points.reduce((a, b) => a.distanceToSquared(hit) <= b.distanceToSquared(hit) ? a : b);
      temporary.position.copy(point);
      renderClip(temporary, [-2.7, 2.7].map(x => new THREE.Vector3(x, 0, 0)), 0.3, steel);
    }
  }

  function adjust(key: string) {
    switch (key) {
      case 'q': angle -= Math.PI / 24; break;
      case 'e': angle += Math.PI / 24; break;
      case 'w': depth = Math.min(4, depth + 0.25); break;
      case 's': depth = Math.max(-4, depth - 0.25); break;
      case 'c': curved = !curved; break;
      case 'l': lengthIndex = (lengthIndex + 1) % lengths.length; break;
      default: return false;
    }
    return true;
  }

  function flow(id: string) {
    if (state.temporary) return 0;
    if (id === 'dome' || id === 'bleb') return 1 - (result?.closure ?? 0) / 100;
    return PATENCY.includes(id as Patency) ? result?.flow[id as Patency] ?? 1 : result?.flow.ICA ?? 1;
  }

  return { center, show, apply, adjust, remove, flow, toggleTemporary,
    get settings() { return { angle, depth, curved, length: lengths[lengthIndex] }; },
    get result() { return result; } };
}

export type Clips = ReturnType<typeof createClips>;
