import * as THREE from 'three';
import type { AnatomyScene } from '../anatomy';
import { anatomy } from '../config/anatomy';
import { t, onLangChange } from '../config/i18n';
import type { Clips } from '../tools/clips';
import type { Stage } from './stage';

export function createInspection(ui: HTMLElement, stage: Stage, field: AnatomyScene, clips: Clips) {
  const original = new Map<THREE.Mesh, THREE.Material>();
  const signal = new Map<THREE.Mesh, THREE.MeshBasicMaterial>();
  const label = document.createElement('div');
  label.className = 'icg-legend panel';
  label.hidden = true;
  const pip = document.createElement('figure');
  pip.className = 'endoscope panel';
  pip.hidden = true;
  const caption = document.createElement('figcaption');
  pip.append(caption);
  ui.append(label, pip);
  const translate = () => {
    label.textContent = t('inspection.icg');
    caption.textContent = t('inspection.scope');
  };
  onLangChange(translate);
  translate();

  field.root.traverse(object => {
    if (!(object instanceof THREE.Mesh) || !object.userData.kind) return;
    original.set(object, object.material);
    signal.set(object, new THREE.MeshBasicMaterial({ color: 0x131918,
      side: object.material.side, transparent: object.material.transparent,
      opacity: object.material.opacity, depthWrite: object.material.depthWrite }));
  });

  const black = new THREE.Color(0x03100c);
  const dye = new THREE.Color(0x8fffc0).multiplyScalar(2);
  const camera = new THREE.PerspectiveCamera(62, 1.6, 0.5, 80);
  const scopeLight = new THREE.PointLight(0xffe9cc, 85, 42, 2);
  scopeLight.visible = false;
  stage.scene.add(scopeLight);
  let renderer: THREE.WebGLRenderer | null = null;
  let icg = false;
  let indocyanine = 0;
  let frameAt = 0;
  let pipFrames = 0;

  function toggleIcg() {
    icg = !icg;
    label.hidden = !icg;
    indocyanine = 0;
    for (const [mesh, material] of original) {
      mesh.material = icg ? signal.get(mesh)! : material;
      if (icg) signal.get(mesh)!.opacity = material.opacity;
    }
    return icg;
  }

  function toggleScope() {
    pip.hidden = !pip.hidden;
    if (pip.hidden) return;
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(224, 140);
      pip.prepend(renderer.domElement);
    }
    const target = field.aneurysm.domeCenterWorld;
    camera.position.copy(target).add(new THREE.Vector3(...anatomy.camera.endoscopeOffset));
    camera.lookAt(target);
    frameAt = 0;
  }

  function update(dt: number, time: number) {
    if (icg) {
      indocyanine += dt;
      for (const [mesh, material] of signal) {
        const { kind, id } = mesh.userData;
        if (kind === 'aneurysm' || kind === 'vessel') {
          const fill = Math.min(1, indocyanine * 1.8) * clips.flow(id) * (0.92 + 0.08 * Math.cos(time * 4));
          material.color.copy(black).lerp(dye, fill);
        }
      }
    }
    if (pip.hidden || !renderer || time < frameAt) return;
    frameAt = time + 0.15;
    scopeLight.position.copy(camera.position);
    scopeLight.visible = true;
    renderer.render(stage.scene, camera);
    scopeLight.visible = false;
    pipFrames++;
  }
  return { toggleIcg, toggleScope, update, get icg() { return icg; }, get pipFrames() { return pipFrames; } };
}

export type Inspection = ReturnType<typeof createInspection>;
