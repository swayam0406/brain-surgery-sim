import * as THREE from 'three';
import type { Anatomy, V3 } from '../config/anatomy';
import type { Materials } from './materials';
import { ridged3, fbm3 } from '../core/noise';

/**
 * Frontal and temporal lobes, the arachnoid over the sylvian fissure,
 * the skull-base floor, and the brain spatulas.
 */

function lobeGeometry(radii: V3, gyri: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 160, 110);
  g.rotateZ(Math.PI / 2); // poles (UV pinch) point laterally, out of view
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    n.fromBufferAttribute(pos, i); // unit sphere normal
    p.set(n.x * radii[0], n.y * radii[1], n.z * radii[2]);
    // Sulci: thin valleys from ridged noise; gyri: the rounded crests between.
    const s = 0.11;
    const ridge = ridged3(p.x * s + seed, p.y * s, p.z * s);
    const valley = Math.pow(ridge, 6); // narrow, deep grooves
    const crest = fbm3(p.x * 0.07 + seed, p.y * 0.07, p.z * 0.07) - 0.5;
    const d = -valley * gyri * 1.6 + crest * gyri * 0.8;
    p.addScaledVector(n, d);
    pos.setXYZ(i, p.x, p.y, p.z);
    // Sulci are darker and redder (shadowed, with vessels running in them).
    const shade = 1 - valley * 0.45;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * (1 - valley * 0.12);
    colors[i * 3 + 2] = shade * (1 - valley * 0.1);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function buildBrain(anatomy: Anatomy, mats: Materials) {
  const L = anatomy.lobes;
  const group = new THREE.Group();
  group.name = 'brain';

  const frontal = new THREE.Mesh(lobeGeometry(L.frontal.radii, L.gyriDepth, 11), mats.brain);
  frontal.name = 'frontal';
  frontal.userData = { kind: 'lobe', id: 'frontal' };
  frontal.receiveShadow = frontal.castShadow = true;

  const temporalMat = mats.brain.clone();
  temporalMat.map = mats.brain.map!.clone();
  temporalMat.map.offset.set(0.37, 0.21);
  const temporal = new THREE.Mesh(lobeGeometry(L.temporal.radii, L.gyriDepth, 47), temporalMat);
  temporal.name = 'temporal';
  temporal.userData = { kind: 'lobe', id: 'temporal' };
  temporal.receiveShadow = temporal.castShadow = true;

  const pialMaterial = new THREE.MeshStandardMaterial({ color: 0x9b4c48, roughness: 0.48 });
  for (const [index, lobe] of [frontal, temporal].entries()) {
    // Solve surface height against the same displaced geometry seen in the microscope.
    const ray = new THREE.Raycaster();
    const path = L.pial[index].map(([x, z]) => {
      ray.set(new THREE.Vector3(x, L.frontal.radii[1] * 3, z), new THREE.Vector3(0, -1, 0));
      const point = ray.intersectObject(lobe)[0]?.point ?? new THREE.Vector3(x, 0, z);
      point.y += L.pialLift;
      return point;
    });
    const vessel = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 32, L.pialRadius, 8),
      pialMaterial);
    vessel.userData = { kind: 'pial', id: String(index) };
    lobe.add(vessel);
  }
  group.add(frontal, temporal);

  // Dura reflected around the craniotomy: frames the field like a real window.
  const dura = new THREE.Mesh(new THREE.RingGeometry(anatomy.dura.inner, anatomy.dura.outer, 96, 4), mats.dura);
  dura.rotation.x = -Math.PI / 2;
  dura.position.y = anatomy.dura.y;
  dura.receiveShadow = true;
  dura.userData = { kind: 'dura' };
  group.add(dura);

  // Skull base / deep cisterns: the dark floor that gives the field depth.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(anatomy.floorRadius, 64), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = anatomy.floorY;
  floor.receiveShadow = true;
  floor.userData = { kind: 'floor' };
  group.add(floor);

  // Brain spatulas: malleable ribbon retractors bent over each lobe. Each one
  // hugs the lobe's medial wall (inside the fissure) and curves up and away,
  // so it is parented to its lobe and moves with it during retraction.
  const spatulaFrontal = spatulaRibbon(L.frontal.radii, L.spatulaPositions[0], -1, mats.metal, 'frontal');
  const spatulaTemporal = spatulaRibbon(L.temporal.radii, L.spatulaPositions[1], 1, mats.metal, 'temporal');
  frontal.add(spatulaFrontal);
  temporal.add(spatulaTemporal);

  /** 0 = fissure closed, 1 = fully retracted. */
  let retraction: number = L.initialRetraction;

  function applyRetraction() {
    const off = retraction * L.maxRetraction;
    frontal.position.set(L.frontal.center[0], L.frontal.center[1], L.frontal.center[2] + off);
    temporal.position.set(L.temporal.center[0], L.temporal.center[1], L.temporal.center[2] - off);
    const show = retraction > 0.05;
    spatulaFrontal.visible = spatulaTemporal.visible = show;
  }
  applyRetraction();

  return {
    group,
    frontal,
    temporal,
    spatulas: [spatulaFrontal, spatulaTemporal],
    get retraction() {
      return retraction;
    },
    setRetraction(v: number) {
      retraction = THREE.MathUtils.clamp(v, 0, 1);
      applyRetraction();
    },
  };
}

/**
 * A ribbon retractor in lobe-local space. `side` = -1 when the fissure is on
 * the lobe's -z side (frontal), +1 when on its +z side (temporal).
 */
function spatulaRibbon(radii: V3, xWorldOffset: number, side: number, mat: THREE.Material, id: string) {
  const [rx, ry, rz] = radii;
  const x = xWorldOffset; // lobe-local x (lobe centres are near x = 0..8)
  const k = Math.sqrt(Math.max(0.05, 1 - (x / rx) ** 2)); // cross-section shrink at this x
  const a = ry * k + 1.1, b = rz * k + 1.1; // ellipse just outside the gyri
  const pts: THREE.Vector3[] = [];
  // Tip below the equator on the medial wall, then over the shoulder...
  for (let i = 0; i <= 24; i++) {
    const phi = -0.32 + (i / 24) * 1.25;
    pts.push(new THREE.Vector3(x, a * Math.sin(phi), side * b * Math.cos(phi)));
  }
  // ...then the straight handle leaving the field upwards and outwards.
  const last = pts[pts.length - 1];
  const tan = last.clone().sub(pts[pts.length - 2]).normalize();
  tan.y = Math.max(tan.y, 0.9);
  tan.normalize();
  for (let i = 1; i <= 6; i++) pts.push(last.clone().addScaledVector(tan, i * 6));

  const half = 2.8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  pts.forEach((p, i) => {
    // Rounded tip: narrower for the first few samples.
    const w = i < 3 ? half * (0.55 + 0.15 * i) : half;
    positions.push(p.x - w, p.y, p.z, p.x + w, p.y, p.z);
    uvs.push(0, i / (pts.length - 1), 1, i / (pts.length - 1));
    if (i > 0) {
      const o = (i - 1) * 2;
      index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.userData = { kind: 'spatula', id };
  return m;
}

/** Arachnoid membranes across the fissure, superficial to deep. */
export function buildArachnoid(anatomy: Anatomy, mats: Materials) {
  const group = new THREE.Group();
  group.name = 'arachnoid';
  const segments: THREE.Mesh[] = [];
  anatomy.arachnoid.segments.forEach((seg, i) => {
    const geom = new THREE.PlaneGeometry(seg.size[0], seg.size[1], 24, 16);
    const pos = geom.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k);
      // Membranes sag and wrinkle a little.
      pos.setZ(k, (fbm3(x * 0.3 + i * 5, y * 0.3, 0) - 0.5) * 1.2 - 0.6 * Math.cos((y / seg.size[1]) * Math.PI));
    }
    geom.computeVertexNormals();
    const mat = mats.arachnoid.clone();
    mat.opacity = anatomy.arachnoid.opacity;
    const m = new THREE.Mesh(geom, mat);
    m.rotation.set(-Math.PI / 2 + seg.tiltX, 0, 0);
    m.position.set(seg.center[0], seg.center[1], seg.center[2]);
    m.renderOrder = 2;
    m.userData = { kind: 'arachnoid', id: `arachnoid-${i}`, index: i, cut: false };
    segments.push(m);
    group.add(m);
  });
  return { group, segments };
}
