import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';

/** Small visual effects for tool actions: bipolar sparks and coagulation marks. */
export function createFx(scene: THREE.Scene) {
  // Radial soft sprite texture, reused by sparks.
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.3, 'rgba(170,215,255,0.8)');
  grad.addColorStop(1, 'rgba(120,170,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const sparkTex = new THREE.CanvasTexture(c);

  // Coagulation mark: blanched centre, brown char ring, soft edge.
  const d = document.createElement('canvas');
  d.width = d.height = 64;
  const dg = d.getContext('2d')!;
  const dgrad = dg.createRadialGradient(32, 32, 0, 32, 32, 32);
  dgrad.addColorStop(0, 'rgba(235,215,190,0.95)');
  dgrad.addColorStop(0.45, 'rgba(150,90,60,0.85)');
  dgrad.addColorStop(0.75, 'rgba(90,40,30,0.5)');
  dgrad.addColorStop(1, 'rgba(90,40,30,0)');
  dg.fillStyle = dgrad;
  dg.fillRect(0, 0, 64, 64);
  const decalTex = new THREE.CanvasTexture(d);
  decalTex.colorSpace = THREE.SRGBColorSpace;
  const decalMat = new THREE.MeshStandardMaterial({
    map: decalTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    roughness: 0.6,
  });

  const stainMat = decalMat.clone();
  stainMat.color.set(0x8a1718);
  const sparks: { s: THREE.Sprite; t: number }[] = [];

  function spark(at: THREE.Vector3) {
    const mat = new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    const s = new THREE.Sprite(mat);
    s.position.copy(at);
    s.scale.setScalar(1.5 + Math.random() * 1.5);
    scene.add(s);
    sparks.push({ s, t: 0 });
  }

  /** Burn mark that sticks to the mesh (survives retraction & moves with lobes). */
  function coagMark(mesh: THREE.Mesh, point: THREE.Vector3, normal: THREE.Vector3, size = 1.6, material = decalMat) {
    const m = new THREE.Matrix4().lookAt(point, point.clone().add(normal), new THREE.Vector3(0, 1, 0));
    const euler = new THREE.Euler().setFromRotationMatrix(m);
    euler.z = Math.random() * Math.PI * 2;
    mesh.updateMatrixWorld();
    const geom = new DecalGeometry(mesh, point, euler, new THREE.Vector3(size, size, size * 1.5));
    geom.applyMatrix4(mesh.matrixWorld.clone().invert());
    const decal = new THREE.Mesh(geom, material);
    decal.renderOrder = 1;
    mesh.add(decal);
  }

  function update(dt: number) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.t += dt;
      const k = sp.t / 0.12;
      (sp.s.material as THREE.SpriteMaterial).opacity = 1 - k;
      if (k >= 1) {
        scene.remove(sp.s);
        sp.s.material.dispose();
        sparks.splice(i, 1);
      }
    }
  }

  return { spark, coagMark, update, stain: (mesh: THREE.Mesh, point: THREE.Vector3, normal: THREE.Vector3) =>
    coagMark(mesh, point, normal, 2.8, stainMat) };
}

export type Fx = ReturnType<typeof createFx>;
