import * as THREE from 'three';
import { state } from '../core/state';
import { bus } from '../core/events';
import { anatomy } from '../config/anatomy';
import type { Fx } from '../tools/fx';

interface Wound {
  object: THREE.Mesh;
  anchor: THREE.Vector3;
  fraction: number;
  particles: number;
}

export function createBleeding(scene: THREE.Scene, dome: THREE.Mesh, fx: Fx) {
  const wounds: Wound[] = [];
  const threshold = 0.58 + Math.random() * 0.33;
  let rupturePoint = new THREE.Vector3();
  let spawnBudget = 0;
  const geometry = new THREE.BufferGeometry();
  const size = 260;
  const positions = new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  const spray = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xd32728, size: 0.62, sizeAttenuation: true, transparent: true, opacity: 0.83,
  }));
  spray.frustumCulled = false;
  scene.add(spray);
  const drops = Array.from({ length: size }, () => ({
    point: new THREE.Vector3(), velocity: new THREE.Vector3(), age: 0,
  }));
  let cursor = 0;
  let bleedingRate = 0;

  function ooze(object: THREE.Mesh, point: THREE.Vector3, normal: THREE.Vector3) {
    const anchor = object.worldToLocal(point.clone());
    if (wounds.some(wound => wound.object === object && wound.anchor.distanceTo(anchor) < 2)) return;
    wounds.push({ object, anchor, fraction: 0.12, particles: 0 });
    state.roughEvents++;
    fx.stain(object, point, normal);
  }

  function rupture(point?: THREE.Vector3) {
    if (state.activeRupture || state.neckClosed) return;
    rupturePoint = point?.clone() ?? dome.getWorldPosition(new THREE.Vector3());
    state.activeRupture = true;
    state.ruptured = true;
  }

  bus.on('injury', ({ object, point, normal, pierce }) => {
    if (!pierce) {
      ooze(object, point, normal);
      return;
    }
    state.roughEvents++;
    rupture(point);
  });
  bus.on('coagulate', ({ point }) => {
    const index = wounds.findIndex(wound => wound.object.localToWorld(wound.anchor.clone()).distanceTo(point) < 2.5);
    if (index >= 0) wounds.splice(index, 1);
  });

  function emit(point: THREE.Vector3, speed: number) {
    const drop = drops[cursor];
    cursor = (cursor + 1) % size;
    drop.point.copy(point);
    drop.velocity.set((Math.random() - 0.5) * speed, speed * (0.4 + Math.random() * 0.6),
      (Math.random() - 0.5) * speed);
    drop.age = 1;
  }

  function step(dt: number) {
    if (state.neckClosed) state.activeRupture = false;
    else if (state.ruptured) state.activeRupture = true;
    else if (state.ruptureRisk >= threshold) rupture();
    const pulse = state.vitals.cardiacPhase < 0.32 ? 1.55 : 0.75;
    const jet = state.activeRupture ? pulse * (state.temporary ? 0.15 : 1) : 0;
    bleedingRate = jet + wounds.reduce((sum, wound) => sum + wound.fraction, 0);
    state.bloodDepth = Math.min(24, state.bloodDepth + dt * bleedingRate);
    state.vitals.ebl += dt * bleedingRate * 28;
    spawnBudget += jet * 100 * dt;
    while (spawnBudget >= 1) {
      emit(rupturePoint, 20 * (state.temporary ? 0.4 : 1));
      spawnBudget--;
    }
    for (const wound of wounds) {
      wound.particles += dt * 9;
      if (wound.particles >= 1) {
        emit(wound.object.localToWorld(wound.anchor.clone()), 5);
        wound.particles--;
      }
    }
    let count = 0;
    for (const drop of drops) {
      if (drop.age <= 0) continue;
      drop.age -= dt;
      drop.velocity.y -= 53 * dt;
      drop.point.addScaledVector(drop.velocity, dt);
      if (drop.point.y < anatomy.floorY + state.csfLevel + state.bloodDepth) drop.age = 0;
      positions.setXYZ(count++, drop.point.x, drop.point.y, drop.point.z);
    }
    positions.needsUpdate = true;
    geometry.setDrawRange(0, count);
  }
  return { step, ooze, rupture, get wounds() { return wounds.length; }, get rate() { return bleedingRate; } };
}
