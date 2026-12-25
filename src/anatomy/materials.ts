import * as THREE from 'three';
import { mulberry32 } from '../core/noise';

/**
 * Shared tissue materials. Everything living is "moist": a clearcoat layer
 * gives the wet specular highlight you see under an operating microscope.
 */

/** Uniforms shared by every pulsating material (driven by the heartbeat). */
export const pulseUniforms = {
  uPulse: { value: 0 },
};

/**
 * Inject a radial "swell" into a material's vertex shader. Vertices move
 * along their normal by uPulse * amplitude, so tubes widen with each beat.
 */
function addPulse(mat: THREE.Material, amplitude: number): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPulse = pulseUniforms.uPulse;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uPulse;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\ntransformed += objectNormal * uPulse * ${amplitude.toFixed(3)};`,
      );
  };
  // Different amplitudes compile to different shaders; give each its own cache key.
  mat.customProgramCacheKey = () => `pulse-${amplitude}`;
}

/** Procedural pial surface: pink cortex with fine surface vessels. */
function brainTexture(): THREE.CanvasTexture {
  const w = 1024, h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d8a196';
  g.fillRect(0, 0, w, h);
  const rnd = mulberry32(7);
  // mottling
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 22;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const tone = rnd() < 0.5 ? '200,120,110' : '235,180,165';
    grad.addColorStop(0, `rgba(${tone},0.10)`);
    grad.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // pial vessels: wandering branching lines
  const vessel = (x: number, y: number, ang: number, width: number, depth: number) => {
    g.beginPath();
    g.moveTo(x, y);
    const steps = 18 + Math.floor(rnd() * 20);
    for (let i = 0; i < steps; i++) {
      ang += (rnd() - 0.5) * 0.5;
      x += Math.cos(ang) * 6;
      y += Math.sin(ang) * 6;
      g.lineTo(x, y);
      if (depth < 3 && rnd() < 0.08) {
        g.stroke();
        vessel(x, y, ang + (rnd() < 0.5 ? 0.9 : -0.9), width * 0.65, depth + 1);
        g.beginPath();
        g.moveTo(x, y);
      }
    }
    g.lineWidth = width;
    g.strokeStyle = depth === 0 ? 'rgba(125,25,35,0.55)' : 'rgba(150,45,55,0.4)';
    g.stroke();
  };
  g.lineCap = 'round';
  for (let i = 0; i < 16; i++) vessel(rnd() * w, rnd() * h, rnd() * Math.PI * 2, 1.4 + rnd() * 1.6, 0);
  // bluish veins
  for (let i = 0; i < 8; i++) {
    g.save();
    g.globalAlpha = 0.6;
    g.strokeStyle = 'rgba(70,40,90,0.7)';
    vessel(rnd() * w, rnd() * h, rnd() * Math.PI * 2, 2.2, 2);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Fibrous, cobweb-like arachnoid texture. */
function arachnoidTexture(): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(235,232,225,0.16)';
  g.fillRect(0, 0, s, s);
  const rnd = mulberry32(21);
  for (let i = 0; i < 320; i++) {
    g.strokeStyle = `rgba(255,252,245,${0.08 + rnd() * 0.3})`;
    g.lineWidth = 0.6 + rnd() * 1.6;
    g.beginPath();
    const x = rnd() * s, y = rnd() * s, a = rnd() * Math.PI;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * 80 + (rnd() - 0.5) * 60, y + Math.sin(a) * 80, x + Math.cos(a) * 170, y + Math.sin(a) * 170);
    g.stroke();
  }
  // Fade the edges so membranes blend into the fissure instead of looking like cards.
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createRadialGradient(s / 2, s / 2, s * 0.22, s / 2, s / 2, s * 0.5);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Artery wall: deep red with faint longitudinal fibres and vasa vasorum. */
function vesselTexture(): THREE.CanvasTexture {
  const w = 256, h = 64; // u = along the vessel, v = around it
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#8c1d1c');
  grad.addColorStop(0.5, '#a8302a');
  grad.addColorStop(1, '#8c1d1c');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  const rnd = mulberry32(3);
  for (let i = 0; i < 140; i++) {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(220,120,110,0.10)' : 'rgba(60,0,10,0.12)';
    g.lineWidth = 0.5 + rnd();
    const y = rnd() * h, x = rnd() * w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 20 + rnd() * 60, y + (rnd() - 0.5) * 4);
    g.stroke();
  }
  g.strokeStyle = 'rgba(70,0,20,0.35)';
  for (let i = 0; i < 14; i++) {
    g.lineWidth = 0.6;
    g.beginPath();
    let x = rnd() * w, y = rnd() * h;
    g.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += 3 + rnd() * 4; y += (rnd() - 0.5) * 5; g.lineTo(x, y); }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

/** Generic mottled wet-tissue texture (dura, skull-base floor). */
function tissueTexture(base: string, spot: string, seed: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);
  const rnd = mulberry32(seed);
  g.globalAlpha = 0.18;
  for (let i = 0; i < 900; i++) {
    const x = rnd() * s, y = rnd() * s, r = 3 + rnd() * 30;
    g.fillStyle = rnd() < 0.5 ? spot : '#000';
    g.beginPath();
    g.ellipse(x, y, r, r * (0.4 + rnd() * 0.6), rnd() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  // fine fibres / small vessels
  g.globalAlpha = 0.25;
  g.strokeStyle = '#6a1a18';
  for (let i = 0; i < 60; i++) {
    g.lineWidth = 0.5 + rnd() * 1.5;
    g.beginPath();
    let x = rnd() * s, y = rnd() * s, a = rnd() * 6.28;
    g.moveTo(x, y);
    for (let k = 0; k < 20; k++) { a += (rnd() - 0.5) * 0.6; x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createMaterials() {
  const brainMap = brainTexture();
  const brain = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: brainMap,
    roughness: 0.55,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffd0c0),
  });

  const artery = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: vesselTexture(),
    roughness: 0.45,
    clearcoat: 0.9,
    clearcoatRoughness: 0.16,
  });
  addPulse(artery, 0.07);
  // Branch-point caps: same look without the tube texture (it stretches on spheres).
  const arteryCap = new THREE.MeshPhysicalMaterial({ color: 0x9a2a24, roughness: 0.45, clearcoat: 0.9, clearcoatRoughness: 0.16 });
  addPulse(arteryCap, 0.07);

  // Aneurysm wall is thinner and paler than the parent artery.
  const aneurysm = new THREE.MeshPhysicalMaterial({
    color: 0xb3372f,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    transmission: 0.0,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffa090),
  });
  addPulse(aneurysm, 0.12);

  const bleb = aneurysm.clone();
  bleb.color.set(0xd86a5c);
  addPulse(bleb, 0.1);

  const nerve = new THREE.MeshPhysicalMaterial({
    color: 0xe9dcc0,
    roughness: 0.5,
    clearcoat: 0.8,
    clearcoatRoughness: 0.25,
  });

  const arachnoid = new THREE.MeshStandardMaterial({
    color: 0xf2eee6,
    map: arachnoidTexture(),
    transparent: true,
    opacity: 0.85,
    roughness: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const floor = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tissueTexture('#4a1d17', '#7a3427', 3),
    roughness: 0.6,
    clearcoat: 0.6,
    clearcoatRoughness: 0.3,
  });

  const dura = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tissueTexture('#b99a86', '#8f6b5c', 5),
    roughness: 0.5,
    clearcoat: 0.7,
    clearcoatRoughness: 0.3,
  });

  const metal = new THREE.MeshStandardMaterial({
    color: 0xd4d8dc,
    metalness: 1,
    roughness: 0.22,
    envMapIntensity: 5,
    side: THREE.DoubleSide,
  });

  return { brain, artery, arteryCap, aneurysm, bleb, nerve, arachnoid, floor, dura, metal };
}

export type Materials = ReturnType<typeof createMaterials>;
