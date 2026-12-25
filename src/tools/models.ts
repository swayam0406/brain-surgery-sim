import * as THREE from 'three';
import type { ToolId } from '../core/state';

/**
 * Cursor models: simplified microsurgical instruments. Every model is built
 * with its working tip at the local origin and its shaft running up +Y, so
 * the tool manager can put the tip on the tissue and lean the shaft out of
 * the field towards the surgeon's hand.
 */

export interface InstrumentModel {
  group: THREE.Group;
  /** 0 = closed, 1 = open (scissors, bipolar, clip appliers). */
  setOpen?: (v: number) => void;
  /** Glow on/off (bipolar current, endoscope light…). */
  setActive?: (on: boolean) => void;
}

const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 1, roughness: 0.25, envMapIntensity: 4 });
const darkSteel = new THREE.MeshStandardMaterial({ color: 0x6d7378, metalness: 1, roughness: 0.4, envMapIntensity: 3 });
const insulation = new THREE.MeshStandardMaterial({ color: 0x2f5d7c, roughness: 0.35, metalness: 0.1 });
const titanium = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 1, roughness: 0.18, envMapIntensity: 5 });
const gold = new THREE.MeshStandardMaterial({ color: 0xd8a84a, metalness: 1, roughness: 0.22, envMapIntensity: 5 });
const hole = new THREE.MeshBasicMaterial({ color: 0x050505 });

/** Cylinder from y = y0 to y = y1. */
function rod(r0: number, r1: number, y0: number, y1: number, mat: THREE.Material, seg = 16) {
  const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, seg);
  g.translate(0, (y0 + y1) / 2, 0);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

function suction(): InstrumentModel {
  const group = new THREE.Group();
  group.add(rod(0.9, 0.9, 0, 70, steel));
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), hole);
  mouth.rotation.x = Math.PI / 2;
  mouth.position.y = -0.01;
  group.add(mouth);
  group.add(rod(1.4, 1.4, 70, 110, darkSteel)); // handle with thumb port
  return { group };
}

function scissors(): InstrumentModel {
  const group = new THREE.Group();
  group.add(rod(0.55, 0.7, 6, 90, steel));
  const bladeGeom = new THREE.BoxGeometry(0.42, 6, 0.14);
  bladeGeom.translate(0, -3, 0); // pivot at the top of the blade
  const pivot = new THREE.Group();
  pivot.position.y = 6;
  const a = new THREE.Mesh(bladeGeom, steel);
  const b = new THREE.Mesh(bladeGeom, steel);
  a.castShadow = b.castShadow = true;
  pivot.add(a, b);
  group.add(pivot);
  return {
    group,
    setOpen: (v) => {
      a.rotation.z = 0.22 * v;
      b.rotation.z = -0.22 * v;
    },
  };
}

function bipolar(): InstrumentModel {
  const group = new THREE.Group();
  const prongs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const p = new THREE.Group();
    p.add(rod(0.22, 0.4, 0, 9, steel)); // bare tip
    p.add(rod(0.45, 0.55, 9, 75, insulation)); // insulated shaft
    p.position.y = 0;
    prongs.push(p);
    group.add(p);
    p.userData.side = side;
  }
  const glow = new THREE.PointLight(0xa8d8ff, 0, 6, 2);
  glow.position.y = 0.3;
  group.add(glow);
  const setOpen = (v: number) => {
    // Tips separate by ~0.4–2 mm; prongs pivot near the handle.
    prongs.forEach((p) => {
      const s = p.userData.side as number;
      p.position.x = s * (0.25 + 0.75 * v);
      p.rotation.z = -s * (0.004 + 0.01 * v);
    });
  };
  setOpen(1);
  return { group, setOpen, setActive: (on) => (glow.intensity = on ? 30 : 0) };
}

function dissector(): InstrumentModel {
  const group = new THREE.Group();
  group.add(rod(0.45, 0.6, 1.2, 90, steel));
  // Small round-tipped hook, bent away from the shaft.
  const tip = rod(0.28, 0.4, 0, 1.6, steel);
  tip.rotation.z = 0.5;
  group.add(tip);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8), steel);
  group.add(ball);
  return { group };
}

function spatula(): InstrumentModel {
  const group = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(4, 28, 0.25), steel);
  blade.geometry.translate(0, 14, 0);
  blade.castShadow = true;
  group.add(blade, rod(1.2, 1.2, 28, 90, darkSteel));
  return { group };
}

function clipApplier(clipMat: THREE.Material, bladeLen: number): InstrumentModel {
  const group = new THREE.Group();
  group.add(rod(0.8, 1.0, bladeLen + 2.5, 95, darkSteel));
  // Jaws holding the clip
  const jaws = rod(0.7, 0.85, bladeLen, bladeLen + 2.5, steel);
  group.add(jaws);
  const bladeGeom = new THREE.BoxGeometry(0.55, bladeLen, 0.3);
  bladeGeom.translate(0, bladeLen / 2, 0);
  const a = new THREE.Mesh(bladeGeom, clipMat);
  const b = new THREE.Mesh(bladeGeom, clipMat);
  a.castShadow = b.castShadow = true;
  // Spring coil at the clip's head
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.18, 8, 20), clipMat);
  coil.position.y = bladeLen + 0.1;
  coil.rotation.y = Math.PI / 2;
  group.add(a, b, coil);
  const setOpen = (v: number) => {
    a.position.x = -(0.15 + 0.9 * v);
    b.position.x = 0.15 + 0.9 * v;
    a.rotation.z = -0.12 * v;
    b.rotation.z = 0.12 * v;
  };
  setOpen(1);
  return { group, setOpen };
}

function icgReticle(): InstrumentModel {
  // ICG is a microscope mode, not an instrument: show a targeting reticle.
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x7dffb2, transparent: true, opacity: 0.85, depthTest: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.07, 6, 48), mat);
  ring.rotation.x = Math.PI / 2;
  ring.renderOrder = 10;
  group.add(ring);
  for (let i = 0; i < 4; i++) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.1), mat);
    const a = (i * Math.PI) / 2;
    tick.position.set(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2);
    tick.rotation.y = -a;
    tick.renderOrder = 10;
    group.add(tick);
  }
  group.userData.flat = true; // lies on the surface instead of leaning
  return { group };
}

function doppler(): InstrumentModel {
  const group = new THREE.Group();
  group.add(rod(0.4, 0.55, 0.4, 80, darkSteel));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), steel);
  tip.position.y = 0.45;
  group.add(tip);
  return { group };
}

function endoscope(): InstrumentModel {
  const group = new THREE.Group();
  group.add(rod(1.35, 1.35, 0, 100, steel));
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.y = -0.01;
  group.add(lens);
  const light = new THREE.SpotLight(0xfff4e0, 0, 30, 0.7, 0.6, 2);
  light.position.set(0, 0, 0);
  light.target.position.set(0, -10, 0);
  group.add(light, light.target);
  return { group, setActive: (on) => (light.intensity = on ? 400 : 0) };
}

export function buildInstrument(id: ToolId): InstrumentModel {
  switch (id) {
    case 'suction': return suction();
    case 'scissors': return scissors();
    case 'bipolar': return bipolar();
    case 'dissector': return dissector();
    case 'spatula': return spatula();
    case 'clip': return clipApplier(titanium, 7);
    case 'icg': return icgReticle();
    case 'doppler': return doppler();
    case 'endoscope': return endoscope();
    case 'tempclip': return clipApplier(gold, 5);
  }
}
