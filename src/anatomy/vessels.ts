import * as THREE from 'three';
import type { V3, VesselDef, NerveDef, Anatomy } from '../config/anatomy';
import type { Materials } from './materials';
import { noise3 } from '../core/noise';

const v = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

/**
 * A tube along a Catmull-Rom spline whose radius tapers from start to end.
 * TubeGeometry has a constant radius, so we rescale each ring afterwards.
 */
export function taperedTube(
  points: V3[],
  r0: number,
  r1: number,
  tubular = 64,
  radial = 20,
): { geometry: THREE.TubeGeometry; curve: THREE.CatmullRomCurve3 } {
  const curve = new THREE.CatmullRomCurve3(points.map(v), false, 'centripetal');
  const geometry = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    curve.getPointAt(t, c);
    // Slight irregularity so vessels are not perfect pipes.
    const r = THREE.MathUtils.lerp(r0, r1, t) * (0.96 + 0.08 * noise3(c.x * 0.4, c.y * 0.4, c.z * 0.4));
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      p.fromBufferAttribute(pos, idx);
      p.sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, p.x, p.y, p.z);
    }
  }
  geometry.computeVertexNormals();
  return { geometry, curve };
}

export interface VesselObject {
  id: string;
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  def: VesselDef;
}

export function buildVessels(anatomy: Anatomy, mats: Materials): { group: THREE.Group; vessels: VesselObject[] } {
  const group = new THREE.Group();
  group.name = 'vessels';
  const vessels: VesselObject[] = [];

  for (const def of anatomy.vessels) {
    const { geometry, curve } = taperedTube(def.path, def.radius, def.radiusEnd ?? def.radius);
    const mesh = new THREE.Mesh(geometry, mats.artery);
    mesh.name = def.id;
    mesh.userData = { kind: 'vessel', id: def.id };
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);

    // Rounded caps hide the seams where branches meet.
    for (const [pt, r] of [
      [def.path[0], def.radius],
      [def.path[def.path.length - 1], def.radiusEnd ?? def.radius],
    ] as [V3, number][]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 20, 14), mats.arteryCap);
      cap.position.copy(v(pt));
      cap.userData = { kind: 'vessel', id: def.id };
      cap.castShadow = true;
      group.add(cap);
    }
    vessels.push({ id: def.id, mesh, curve, def });
  }
  return { group, vessels };
}

export interface NerveObject {
  id: string;
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
}

export function buildNerves(anatomy: Anatomy, mats: Materials): { group: THREE.Group; nerves: NerveObject[] } {
  const group = new THREE.Group();
  group.name = 'nerves';
  const nerves: NerveObject[] = [];
  for (const def of anatomy.nerves as readonly NerveDef[]) {
    const { geometry, curve } = taperedTube(def.path, def.radius, def.radius * 0.92, 64, 18);
    // Nerves are a little flattened (ribbon-like) compared to arteries.
    const mesh = new THREE.Mesh(geometry, mats.nerve);
    mesh.name = def.id;
    mesh.userData = { kind: 'nerve', id: def.id };
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    nerves.push({ id: def.id, mesh, curve });
  }
  return { group, nerves };
}

/**
 * The aneurysm: a narrow neck that flares into a near-spherical dome,
 * built as a lathe profile around the projection axis, plus a small bleb.
 */
export function buildAneurysm(anatomy: Anatomy, mats: Materials) {
  const cfg = anatomy.aneurysm;
  const R = cfg.diameter / 2;
  const rn = Math.min(cfg.neckWidth / 2, R * 0.95);
  const neckLen = cfg.neckLength;
  // Height of the sphere centre so the sphere meets the neck radius at neckLen.
  const hc = neckLen + Math.sqrt(R * R - rn * rn);
  const profile: THREE.Vector2[] = [];
  const steps = 48;
  // Neck: flares slightly at the base where it joins the ICA.
  for (let i = 0; i <= 6; i++) {
    const h = (i / 6) * neckLen;
    profile.push(new THREE.Vector2(rn * (1 + 0.1 * (1 - h / neckLen) ** 2), h - cfg.neckBaseOverlap));
  }
  // Dome: sphere from the neck junction up to the apex.
  const a0 = Math.asin(-Math.sqrt(R * R - rn * rn) / R);
  for (let i = 1; i <= steps; i++) {
    const a = a0 + (i / steps) * (Math.PI / 2 - a0);
    profile.push(new THREE.Vector2(Math.max(R * Math.cos(a), 0.0001), hc + R * Math.sin(a) - cfg.neckBaseOverlap));
  }
  const geom = new THREE.LatheGeometry(profile, 48);
  // Gentle lumpiness: real aneurysms are rarely perfect spheres.
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (p.y > neckLen) {
      const n = noise3(p.x * 0.5 + 3, p.y * 0.5, p.z * 0.5) - 0.5;
      const radial = new THREE.Vector3(p.x, p.y - (hc - cfg.neckBaseOverlap), p.z).normalize();
      p.addScaledVector(radial, n * R * 0.12);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
  }
  geom.computeVertexNormals();

  const dir = v(cfg.direction).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

  const group = new THREE.Group();
  group.name = 'aneurysm';
  group.position.copy(v(cfg.neckCenter));
  group.quaternion.copy(quat);

  const sac = new THREE.Mesh(geom, mats.aneurysm);
  sac.userData = { kind: 'aneurysm', id: 'dome' };
  sac.castShadow = sac.receiveShadow = true;
  group.add(sac);

  // Bleb: a daughter sac on the dome — thinnest wall, highest rupture risk.
  const domeCenterLocal = new THREE.Vector3(0, hc - cfg.neckBaseOverlap, 0);
  const blebDirWorld = dir.clone().add(v(cfg.bleb.offset)).normalize();
  const blebDirLocal = blebDirWorld.applyQuaternion(quat.clone().invert());
  const bleb = new THREE.Mesh(new THREE.SphereGeometry(cfg.bleb.diameter / 2, 20, 14), mats.bleb);
  bleb.position.copy(domeCenterLocal).addScaledVector(blebDirLocal, R * 0.95);
  bleb.userData = { kind: 'aneurysm', id: 'bleb' };
  group.add(bleb);

  /** World-space landmarks other systems need (clip evaluation, endoscope…). */
  const neckWorld = v(cfg.neckCenter);
  const domeCenterWorld = neckWorld.clone().addScaledVector(dir, hc - cfg.neckBaseOverlap);
  return { group, sac, bleb, dir, neckWorld, domeCenterWorld, radius: R, neckRadius: rn };
}
