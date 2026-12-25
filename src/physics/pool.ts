import * as THREE from 'three';
import { anatomy } from '../config/anatomy';
import { state } from '../core/state';
import { bus } from '../core/events';

/**
 * Fluid pooling in the depth of the field. Starts as clear CSF filling the
 * basal cisterns. Opening the arachnoid lets it drain; suction removes it,
 * which relaxes the brain (more room to retract). M4 adds blood to the pool.
 */

function rippleNormalMap(): THREE.CanvasTexture {
  const s = 128;
  const h = new Float32Array(s * s);
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const u = (x / s) * Math.PI * 2, v = (y / s) * Math.PI * 2;
      h[y * s + x] = Math.sin(u * 3 + Math.sin(v * 2)) * 0.5 + Math.sin(v * 5 + u) * 0.3 + Math.sin((u + v) * 7) * 0.2;
    }
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const img = g.createImageData(s, s);
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const dx = h[y * s + ((x + 1) % s)] - h[y * s + ((x - 1 + s) % s)];
      const dy = h[((y + 1) % s) * s + x] - h[((y - 1 + s) % s) * s + x];
      const n = new THREE.Vector3(-dx, -dy, 2).normalize();
      const i = (y * s + x) * 4;
      img.data[i] = (n.x * 0.5 + 0.5) * 255;
      img.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      img.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function createPool() {
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xd6e2e0,
    transparent: true,
    opacity: 0.22,
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    normalMap: rippleNormalMap(),
    normalScale: new THREE.Vector2(0.15, 0.15),
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(anatomy.csf.radius, 64), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 3;
  mesh.userData = { kind: 'pool', id: 'pool' };

  const bloodColor = new THREE.Color(0x71070b);
  let shownLevel = state.csfLevel;
  let announcedSlack = false;

  /** Suction at the surface for dt seconds. Returns mm actually removed. */
  function aspirate(dt: number): number {
    // CSF stays trapped in the cisterns until enough arachnoid is opened.
    const removedBlood = Math.min(state.bloodDepth, dt * 4.5);
    state.bloodDepth -= removedBlood;
    dt -= removedBlood / 4.5;
    const open = state.arachnoidCut.size;
    const rate = open >= 2 ? 3.2 : 0;
    const before = state.csfLevel;
    state.csfLevel = Math.max(state.csfMin, state.csfLevel - rate * dt);
    updateSlack();
    return before - state.csfLevel + removedBlood;
  }

  function updateSlack() {
    const s = 1 - (state.csfLevel - state.csfMin) / (state.csfInitial - state.csfMin);
    state.slack = THREE.MathUtils.clamp(s, 0, 1);
    bus.emit('csfDrained', { level: state.csfLevel, slack: state.slack });
    if (state.slack > 0.85 && !announcedSlack) announcedSlack = true;
  }

  function update(dt: number, time: number) {
    // CSF is produced continuously and slowly re-accumulates.
    const before = state.csfLevel;
    state.csfLevel = Math.min(state.csfInitial, state.csfLevel + 0.012 * dt);
    if (state.csfLevel !== before) updateSlack();
    shownLevel += (state.csfLevel + state.bloodDepth - shownLevel) * Math.min(1, dt * 4);
    mesh.position.y = anatomy.floorY + shownLevel;
    const nm = material.normalMap!;
    nm.offset.set(time * 0.01, time * 0.007);
    // Thin films look less glassy than deep pools.
    const blood = Math.min(1, state.bloodDepth / 5);
    material.color.set(0xd6e2e0).lerp(bloodColor, blood);
    material.opacity = Math.min(0.94, 0.05 + 0.006 * shownLevel + blood * 0.76);
  }

  return { mesh, material, aspirate, update, get announcedSlack() { return announcedSlack; } };
}

export type Pool = ReturnType<typeof createPool>;
