import * as THREE from 'three';
import type { Anatomy } from '../config/anatomy';

/**
 * Thin arachnoid bands tethering the aneurysm to nearby structures.
 * They must be freed with the dissector before a clip can be placed safely.
 */
export function buildAdhesions(
  anatomy: Anatomy,
  dome: { center: THREE.Vector3; radius: number },
  material: THREE.Material,
) {
  const group = new THREE.Group();
  group.name = 'adhesions';
  const strands: { mesh: THREE.Mesh; points: THREE.Vector3[]; freed: boolean }[] = [];
  anatomy.adhesions.strands.forEach((s, i) => {
    const dir = new THREE.Vector3(...s.from).normalize();
    const a = dome.center.clone().addScaledVector(dir, dome.radius * 0.96);
    const b = new THREE.Vector3(...s.to);
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.6; // bands sag a little
    const curve = new THREE.CatmullRomCurve3([a, mid, b]);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, anatomy.adhesions.radius, 6, false), material);
    mesh.userData = { kind: 'adhesion', id: `adhesion-${i}`, index: i };
    group.add(mesh);
    strands.push({ mesh, points: curve.getSpacedPoints(24), freed: false });
  });
  return { group, strands };
}
