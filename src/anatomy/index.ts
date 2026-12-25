import * as THREE from 'three';
import { anatomy } from '../config/anatomy';
import { createMaterials, pulseUniforms } from './materials';
import { buildVessels, buildNerves, buildAneurysm } from './vessels';
import { buildBrain, buildArachnoid } from './brain';
import { buildAdhesions } from './adhesions';

interface Anim {
  t: number;
  dur: number;
  step: (k: number) => void; // k: 0..1
  done?: () => void;
}

/** Builds the whole surgical field from the anatomy config. */
export function buildAnatomy() {
  const mats = createMaterials();
  const root = new THREE.Group();
  root.name = 'anatomy';

  const brain = buildBrain(anatomy, mats);
  const vessels = buildVessels(anatomy, mats);
  const nerves = buildNerves(anatomy, mats);
  const aneurysm = buildAneurysm(anatomy, mats);
  const arachnoid = buildArachnoid(anatomy, mats);
  const adhesionMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, transparent: true, opacity: 0.8, roughness: 0.35 });
  const adhesions = buildAdhesions(anatomy, { center: aneurysm.domeCenterWorld, radius: aneurysm.radius }, adhesionMat);

  root.add(brain.group, vessels.group, nerves.group, aneurysm.group, arachnoid.group, adhesions.group);

  /** Index of meshes by "kind:id" so a whole structure can be highlighted at once. */
  const byKey = new Map<string, THREE.Object3D[]>();
  function reindex() {
    byKey.clear();
    root.traverse((o) => {
      const { kind, id } = o.userData ?? {};
      if (!kind || !(o as THREE.Mesh).isMesh) return;
      const key = `${kind}:${id ?? ''}`;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key)!.push(o);
    });
  }
  reindex();

  const anims: Anim[] = [];
  const animate = (a: Anim) => anims.push(a);

  /** Snip an arachnoid segment: it retracts towards the lobes and fades. */
  function cutArachnoid(index: number) {
    const seg = arachnoid.segments[index];
    if (!seg || seg.userData.cut) return false;
    seg.userData.cut = true;
    const mat = seg.material as THREE.MeshStandardMaterial;
    const o0 = mat.opacity;
    animate({
      t: 0,
      dur: 0.8,
      step: (k) => {
        const e = 1 - (1 - k) ** 3;
        seg.scale.set(1 - 0.15 * e, 1 - 0.75 * e, 1); // local y = across the fissure
        mat.opacity = o0 * (1 - e);
      },
      done: () => (seg.visible = false),
    });
    return true;
  }

  /** Dissector breaks an adhesion: the band snaps and recoils to its anchor. */
  function freeAdhesion(index: number) {
    const s = adhesions.strands[index];
    if (!s || s.freed) return false;
    s.freed = true;
    s.mesh.userData.freed = true;
    const mat = (s.mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
    s.mesh.material = mat;
    const anchor = s.points[s.points.length - 1].clone();
    animate({
      t: 0,
      dur: 0.45,
      step: (k) => {
        const sc = 1 - k * 0.9;
        s.mesh.position.copy(anchor).multiplyScalar(1 - sc);
        s.mesh.scale.setScalar(sc);
        mat.opacity = 0.8 * (1 - k);
      },
      done: () => (s.mesh.visible = false),
    });
    return true;
  }

  /**
   * Arterial pressure waveform, 0..1 over one cardiac cycle: fast systolic
   * upstroke, decay, and a small dicrotic notch bump (aortic valve closure).
   */
  function pulseWave(phase: number): number {
    if (phase < 0.1) return Math.sin((phase / 0.1) * (Math.PI / 2));
    const decay = Math.exp(-(phase - 0.1) * 4.2);
    const notch = 0.12 * Math.exp(-(((phase - 0.36) / 0.05) ** 2));
    return Math.min(1, decay + notch);
  }

  function update(cardiacPhase: number, dt: number) {
    const p = pulseWave(cardiacPhase);
    pulseUniforms.uPulse.value = p;
    // The brain itself moves very slightly with each beat.
    const s = 1 + p * 0.0025;
    brain.frontal.scale.set(1, s, 1);
    brain.temporal.scale.set(1, s, 1);

    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i];
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.step(k);
      if (k >= 1) {
        a.done?.();
        anims.splice(i, 1);
      }
    }
  }

  return {
    root,
    mats,
    brain,
    vessels,
    nerves,
    aneurysm,
    arachnoid,
    adhesions,
    byKey,
    update,
    pulseWave,
    cutArachnoid,
    freeAdhesion,
    animate,
  };
}

export type AnatomyScene = ReturnType<typeof buildAnatomy>;
