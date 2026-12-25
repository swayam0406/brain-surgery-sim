import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  BloomEffect,
  VignetteEffect,
  DepthOfFieldEffect,
  ToneMappingEffect,
  ToneMappingMode,
  HueSaturationEffect,
  BrightnessContrastEffect,
  OutlineEffect,
  BlendFunction,
} from 'postprocessing';
import { anatomy } from '../config/anatomy';

/**
 * Renderer, microscope camera, coaxial light and the post-processing stack
 * that makes the view read as "through an operating microscope":
 * shallow depth of field, soft bloom on wet highlights, warm halogen grade,
 * and a strong vignette (plus a round eyepiece mask in CSS).
 */
export function createStage(container: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({
    antialias: false, // post-processing handles the final image
    powerPreference: 'high-performance',
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050302);

  // Soft studio reflections so wet tissue and steel have something to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const focus = new THREE.Vector3(...anatomy.focus);
  const camera = new THREE.PerspectiveCamera(anatomy.camera.fov, container.clientWidth / container.clientHeight, 1, 1000);
  const homeOffset = new THREE.Vector3(...anatomy.camera.homeOffset);
  camera.position.copy(focus).add(homeOffset);

  // Microscope controls: orbit within a cone above the field, zoom, pan.
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(focus);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 28;
  controls.maxDistance = 220;
  controls.maxPolarAngle = anatomy.camera.maxPolarAngle; // ~55° from vertical; you cannot look under the brain
  controls.rotateSpeed = 0.5;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.6;
  controls.screenSpacePanning = true;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN,
  };
  controls.update();

  // Coaxial microscope light: a warm spotlight riding on the camera.
  const scopeLight = new THREE.SpotLight(0xffe0bd, 9000, 0, 0.42, 0.75, 2);
  scopeLight.castShadow = true;
  scopeLight.shadow.mapSize.set(2048, 2048);
  scopeLight.shadow.bias = -0.0004;
  scopeLight.shadow.camera.near = 10;
  scopeLight.shadow.camera.far = 400;
  scene.add(scopeLight, scopeLight.target);
  const fill = new THREE.HemisphereLight(0xffe6d0, 0x2a0e0a, 0.35);
  scene.add(fill);

  // ---- Post-processing ----
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));

  const dof = new DepthOfFieldEffect(camera, {
    focusDistance: camera.position.distanceTo(focus),
    focusRange: 22,
    bokehScale: 2.2,
    resolutionScale: 0.75,
  });
  const bloom = new BloomEffect({ intensity: 0.45, luminanceThreshold: 0.72, luminanceSmoothing: 0.25, mipmapBlur: true });
  const vignette = new VignetteEffect({ offset: 0.28, darkness: 0.72 });
  const warm = new HueSaturationEffect({ hue: -0.03, saturation: 0.12 });
  const contrast = new BrightnessContrastEffect({ brightness: 0.0, contrast: 0.08 });
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.AGX });
  // Hover highlight: thin outline around the structure a tool would act on.
  const outline = new OutlineEffect(scene, camera, {
    blendFunction: BlendFunction.SCREEN,
    edgeStrength: 2.2,
    pulseSpeed: 0,
    visibleEdgeColor: 0x4fe3a6,
    hiddenEdgeColor: 0x1d5a44,
    xRay: true,
    blur: false,
  });
  composer.addPass(new EffectPass(camera, dof));
  composer.addPass(new EffectPass(camera, outline));
  composer.addPass(new EffectPass(camera, bloom, warm, contrast, tone, vignette));

  // ---- Autofocus: keep the point under screen centre sharp ----
  const raycaster = new THREE.Raycaster();
  const centre = new THREE.Vector2(0, 0);
  let focusTarget = camera.position.distanceTo(focus);
  let focusables: THREE.Object3D[] = [];

  function refocus(ndc: THREE.Vector2 = centre) {
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(focusables, true).find((h) => h.object.visible);
    if (hit) focusTarget = hit.distance;
  }

  function resetView() {
    controls.enableDamping = false;
    controls.update();
    controls.target.copy(focus);
    camera.position.copy(focus).add(homeOffset);
    controls.update();
    controls.enableDamping = true;
    refocus();
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  }
  window.addEventListener('resize', resize);

  let autofocusTimer = 0;
  function render(dt: number) {
    controls.update();
    // Light rides with the microscope optics, aimed where we look.
    scopeLight.position.copy(camera.position);
    scopeLight.target.position.copy(controls.target);

    autofocusTimer += dt;
    if (autofocusTimer > 0.15) {
      autofocusTimer = 0;
      refocus();
    }
    // Ease focus like a motorised microscope.
    const cur = dof.cocMaterial.focusDistance;
    dof.cocMaterial.focusDistance = cur + (focusTarget - cur) * Math.min(1, dt * 6);
    composer.render(dt);
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    composer,
    dof,
    outline,
    render,
    resetView,
    refocus,
    setFocusables(objs: THREE.Object3D[]) {
      focusables = objs;
    },
  };
}

export type Stage = ReturnType<typeof createStage>;
