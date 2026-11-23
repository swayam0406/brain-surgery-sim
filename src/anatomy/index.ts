import * as THREE from 'three';
import { anatomy } from '../config/anatomy';
import { createMaterials, pulseUniforms } from './materials';
import { buildVessels, buildNerves, buildAneurysm } from './vessels';
import { buildBrain, buildArachnoid } from './brain';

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

  root.add(brain.group, vessels.group, nerves.group, aneurysm.group, arachnoid.group);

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

  function update(cardiacPhase: number) {
    const p = pulseWave(cardiacPhase);
    pulseUniforms.uPulse.value = p;
    // The brain itself moves very slightly with each beat.
    const s = 1 + p * 0.0025;
    brain.frontal.scale.set(1, s, 1);
    brain.temporal.scale.set(1, s, 1);
  }

  return { root, mats, brain, vessels, nerves, aneurysm, arachnoid, update, pulseWave };
}

export type AnatomyScene = ReturnType<typeof buildAnatomy>;
