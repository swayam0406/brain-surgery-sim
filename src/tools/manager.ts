import * as THREE from 'three';
import type { Stage } from '../scene/stage';
import type { AnatomyScene } from '../anatomy';
import type { Pool } from '../physics/pool';
import type { Fx } from './fx';
import type { Toast } from '../ui/toolbar';
import { buildInstrument, type InstrumentModel } from './models';
import { state, maxSafeRetraction, type ToolId } from '../core/state';
import { bus } from '../core/events';
import { audio } from '../audio/audio';
import type { Clips } from './clips';
import type { Inspection } from '../scene/inspection';
import type { Procedure, Task } from '../procedure/procedure';
import { t, type StringKey } from '../config/i18n';

/** What the instrument tip is touching. */
export interface Hit {
  object: THREE.Mesh;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  kind: string;
  id: string;
  /** True when an uncut arachnoid membrane is in the way of this tool. */
  blocked: boolean;
}

/** Tools that act through the transparent arachnoid (it does not block them). */
const PASS_ARACHNOID = new Set<ToolId>(['spatula', 'icg', 'endoscope']);
/** Hand the instrument comes from: suction in the left hand, everything else right. */
const HAND: Partial<Record<ToolId, number>> = { suction: -1 };

const MAJOR_ARTERIES = new Set(['ICA', 'M1', 'M2sup', 'M2inf', 'A1', 'PCom', 'AChA']);

/** Which structures each tool can act on (and so get the hover outline). */
function isTarget(tool: ToolId, h: Hit): boolean {
  if (h.blocked) return false;
  switch (tool) {
    case 'suction': return h.kind !== 'dura' && h.kind !== 'lobe' && h.kind !== 'spatula';
    case 'scissors': return ['arachnoid', 'aneurysm'].includes(h.kind) || h.id === 'AChA' || h.kind === 'pial';
    case 'bipolar': return ['lobe', 'vessel', 'aneurysm', 'nerve', 'floor', 'dura', 'adhesion', 'pial'].includes(h.kind);
    case 'dissector': return ['adhesion', 'aneurysm', 'vessel', 'nerve', 'floor', 'lobe', 'pial'].includes(h.kind);
    case 'spatula': return h.kind === 'lobe' || h.kind === 'spatula';
    case 'clip': return h.kind === 'aneurysm';
    case 'doppler': return h.kind === 'vessel' || h.kind === 'aneurysm';
    case 'tempclip': return h.kind === 'vessel' && h.id === 'ICA';
    case 'icg':
    case 'endoscope': return true;
  }
}

function visibleInTree(o: THREE.Object3D): boolean {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  const m = (o as THREE.Mesh).material as THREE.Material | undefined;
  return !m || m.visible !== false;
}

export function createToolManager(opts: {
  stage: Stage;
  anatomy: AnatomyScene;
  pool: Pool;
  fx: Fx;
  toast: Toast;
  clips: Clips;
  inspection: Inspection;
  procedure: Procedure;
  enabled: () => boolean;
}) {
  const { stage, anatomy: A, pool, fx, toast, clips, inspection, procedure } = opts;
  const dom = stage.renderer.domElement;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pointer = { x: 0, y: 0, inside: false, dx: 0, dy: 0, lastX: 0, lastY: 0 };

  const instruments = new THREE.Group();
  instruments.name = 'instruments';
  stage.scene.add(instruments);
  const models = new Map<ToolId, InstrumentModel>();
  function model(id: ToolId) {
    if (!models.has(id)) {
      const m = buildInstrument(id);
      m.group.visible = false;
      instruments.add(m.group);
      models.set(id, m);
    }
    return models.get(id)!;
  }

  let hover: Hit | null = null;
  let roughContact = false;
  let active = false; // pointer captured by a tool
  let holdTimer = 0;
  let lastTip: THREE.Vector3 | null = null;
  let lastMark: THREE.Vector3 | null = null;
  let spatulaGrab: { away: THREE.Vector2 } | null = null;
  let openAnim = 0; // scissors snip animation timer
  let warnTimer = 0; // throttle repeated warnings
  let slackAnnounced = false;
  let hoverDistance = 0; // distance from camera to the current hit
  let glowing: THREE.MeshStandardMaterial | null = null; // hovered arachnoid membrane

  // ---------- Picking ----------
  function pick(): Hit | null {
    if (!pointer.inside) return null;
    ndc.set((pointer.x / dom.clientWidth) * 2 - 1, -(pointer.y / dom.clientHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, stage.camera);
    const hits = raycaster.intersectObjects([A.root, pool.mesh], true);
    for (const h of hits) {
      const obj = h.object as THREE.Mesh;
      const ud = obj.userData ?? {};
      if (!ud.kind || !obj.isMesh || !visibleInTree(obj)) continue;
      if (ud.kind === 'pial' && !['scissors', 'dissector', 'bipolar'].includes(state.tool)) continue;
      if (ud.kind === 'pool' && state.tool !== 'suction') continue;
      if (ud.kind === 'adhesion' && ud.freed) continue;
      const normal = h.face ? h.face.normal.clone().transformDirection(obj.matrixWorld) : new THREE.Vector3(0, 1, 0);
      if (normal.dot(raycaster.ray.direction) > 0) normal.negate();
      const base = { object: obj, point: h.point.clone(), normal, kind: ud.kind as string, id: String(ud.id ?? '') };
      hoverDistance = h.distance;
      if (ud.kind === 'arachnoid') {
        if (ud.cut) continue;
        if (state.tool === 'scissors') return { ...base, blocked: false };
        if (PASS_ARACHNOID.has(state.tool)) continue;
        return { ...base, blocked: true };
      }
      return { ...base, blocked: false };
    }
    return null;
  }

  // ---------- Tool switching ----------
  function select(id: ToolId) {
    if (active) release();
    for (const [tid, m] of models) m.group.visible = tid === id && m.group.visible;
    state.tool = id;
    lastTip = null;
    bus.emit('toolChanged', { tool: id });
  }

  // ---------- Actions ----------
  function warn(key: StringKey, vars?: Record<string, string | number>) {
    if (warnTimer > 0) return;
    warnTimer = 1.2;
    toast(t(key, vars), 'warn');
  }

  function down(h: Hit) {
    bus.emit('touched', { tool: state.tool, kind: h.kind, id: h.id, point: h.point.clone() });
    holdTimer = 0;
    lastTip = h.point.clone();
    switch (state.tool) {
      case 'doppler': {
        const flow = clips.flow(h.id);
        audio.doppler(flow, state.vitals.cardiacPhase);
        const tasks: Record<string, Task> = { ICA: 'task.dopplerIca', PCom: 'task.dopplerPcom', AChA: 'task.dopplerAcha' };
        if (tasks[h.id] && flow >= 0.995 && clips.result?.flow.ICA === 1) procedure.mark(tasks[h.id]);
        toast(t(flow > 0.08 ? 'clip.flow' : 'clip.noFlow'), flow > 0.08 ? 'good' : 'warn');
        break;
      }
      case 'scissors': {
        openAnim = 0.25;
        if (h.kind !== 'arachnoid') {
          bus.emit('injury', { ...h, pierce: h.kind === 'aneurysm' });
          break;
        }
        const idx = h.object.userData.index as number;
        if (A.cutArachnoid(idx)) {
          state.arachnoidCut.add(idx);
          audio.snip();
          const total = A.arachnoid.segments.length;
          bus.emit('arachnoidCut', { index: idx, total });
          toast(t('fb.arachnoidCut', { n: state.arachnoidCut.size, total }), 'good');
        }
        break;
      }
      case 'bipolar':
        audio.loop('bipolar', true);
        model('bipolar').setActive?.(true);
        zap(h);
        break;
      case 'tempclip':
        clips.toggleTemporary(h.point);
        audio.tick();
        break;
      case 'suction':
        audio.loop('suction', true);
        break;
      case 'spatula': {
        // Screen direction pointing away from the fissure on the grabbed side.
        const lobe = h.kind === 'spatula' ? (h.id === 'frontal' ? A.brain.frontal : A.brain.temporal) : h.object;
        const c = lobe.getWorldPosition(new THREE.Vector3());
        const edge = new THREE.Vector3(c.x, -1, 0);
        const a = c.clone().project(stage.camera);
        const b = edge.clone().project(stage.camera);
        const away = new THREE.Vector2(a.x - b.x, -(a.y - b.y)).normalize();
        spatulaGrab = { away };
        break;
      }
    }
  }

  function zap(h: Hit) {
    fx.spark(h.point.clone().addScaledVector(h.normal, 0.3));
    if (!lastMark || lastMark.distanceTo(h.point) > 0.8) {
      fx.coagMark(h.object, h.point, h.normal, h.kind === 'vessel' ? 1.0 : 1.6);
      lastMark = h.point.clone();
    }
    state.coagulations++;
    bus.emit('coagulate', { kind: h.kind, id: h.id, point: h.point.clone() });
    if (h.kind === 'aneurysm') {
      state.ruptureRisk = Math.min(1, state.ruptureRisk + 0.06);
      state.roughEvents++;
      warn('fb.bipolarDome');
    } else if (h.kind === 'vessel' && MAJOR_ARTERIES.has(h.id)) {
      state.roughEvents++;
      warn('fb.bipolarArtery');
    }
  }

  function hold(h: Hit | null, dt: number) {
    holdTimer += dt;
    switch (state.tool) {
      case 'doppler': {
        const contact = h && isTarget('doppler', h);
        audio.doppler(contact ? clips.flow(h.id) : 0, state.vitals.cardiacPhase);
        break;
      }
      case 'suction': {
        // The tip draws fluid from around it: anywhere deep in the cistern works.
        const atFluid = h && !h.blocked && h.kind !== 'lobe' && (h.kind === 'pool' || h.point.y <= pool.mesh.position.y + 6);
        if (atFluid) {
          pool.aspirate(dt);
          if (state.arachnoidCut.size < 2) warn('fb.csfTrapped');
          if (state.slack > 0.85 && !slackAnnounced) {
            slackAnnounced = true;
            toast(t('fb.slack'), 'good', 3500);
          }
        }
        break;
      }
      case 'bipolar':
        if (h && isTarget('bipolar', h) && holdTimer > 0.3) {
          holdTimer = 0;
          zap(h);
        }
        break;
      case 'dissector': {
        if (!h || h.blocked) break;
        const speed = lastTip ? lastTip.distanceTo(h.point) / Math.max(dt, 1e-3) : 0;
        lastTip = h.point.clone();
        // Free any adhesion band the tip sweeps across: a band counts if it lies
        // close to the line of sight and not far behind the surface we touch.
        const ray = raycaster.ray;
        A.adhesions.strands.forEach((s, i) => {
          if (s.freed) return;
          const near = s.points.some((p) => {
            const along = p.clone().sub(ray.origin).dot(ray.direction);
            return along < hoverDistance + 3 && ray.distanceSqToPoint(p) < 1.3 * 1.3;
          });
          if (near && procedure.active < 3) warn('fb.dissectionEarly');
          if (near && procedure.active >= 3 && A.freeAdhesion(i)) {
            state.adhesionsFreed.add(i);
            audio.tick(900, 0.3);
            const total = A.adhesions.strands.length;
            bus.emit('adhesionReleased', { index: i, total });
            toast(t('fb.adhesionFreed', { n: state.adhesionsFreed.size, total }), 'good');
            if (state.adhesionsFreed.size === total) toast(t('fb.allAdhesions'), 'good', 3500);
          }
        });
        if ((h.kind === 'pial' || h.id === 'AChA') && speed > 33) bus.emit('injury', { ...h, pierce: false });
        // Rough handling of the dome raises a hidden rupture risk.
        if (h.kind === 'aneurysm') {
          const limit = 28; // mm/s: faster than this on the dome is rough
          const rough = speed > limit;
          if (rough) {
            if (!roughContact) state.roughEvents++;
            const factor = h.id === 'bleb' ? 2 : 1;
            state.ruptureRisk = Math.min(1, state.ruptureRisk + (speed - limit) * 0.0035 * dt * factor);
            warn('fb.roughDome');
          }
          roughContact = rough;
          bus.emit('domeHandled', { speed, rough });
        } else {
          roughContact = false;
        }
        break;
      }
      case 'spatula': {
        if (!spatulaGrab) break;
        const along = pointer.dx * spatulaGrab.away.x + pointer.dy * spatulaGrab.away.y;
        const want = state.retraction + along / 420;
        const cap = maxSafeRetraction();
        if (want > cap + 0.002 && along > 0) {
          warn('fb.brainTight');
          if (state.retractionStress === 0) state.roughEvents++;
          state.retractionStress = Math.min(2, state.retractionStress + along / 150);
        }
        const next = THREE.MathUtils.clamp(want, 0.15, Math.max(cap, state.retraction));
        if (next !== state.retraction) {
          state.retraction = next;
          A.brain.setRetraction(next);
          bus.emit('retractionChanged', { value: next });
        }
        break;
      }
    }
  }

  function release() {
    active = false;
    roughContact = false;
    stage.controls.enabled = true;
    audio.loop('suction', false);
    audio.loop('bipolar', false);
    audio.doppler(0, 0);
    models.get('bipolar')?.setActive?.(false);
    spatulaGrab = null;
    lastTip = null;
  }

  function move(x: number, y: number) {
    pointer.x = x;
    pointer.y = y;
    pointer.inside = true;
  }

  function press() {
    pointer.lastX = pointer.x;
    pointer.lastY = pointer.y;
    const h = pick();
    hover = h;
    if (state.tool === 'icg') {
      if (inspection.toggleIcg() && clips.result && !state.temporary) procedure.mark('task.icg');
      return true;
    }
    if (state.tool === 'endoscope') {
      inspection.toggleScope();
      return true;
    }
    if (!h) return false;
    if (h.blocked) {
      warn('fb.blockedArachnoid');
      return false; // fall through to orbit
    }
    if (state.tool === 'clip' && h.kind !== 'lobe' && h.kind !== 'dura') {
      if (procedure.active < 4) {
        warn('clip.early');
        return false;
      }
      if (state.activeRupture && (!state.temporary || state.bloodDepth > 2)) {
        warn('clip.bleeding');
        return false;
      }
      const result = clips.apply(raycaster.ray);
      if (result) {
        procedure.clipChanged(result.closure === 100);
        bus.emit('clipChanged', {});
        const compromised = Object.values(result.flow).some(flow => flow < 1);
        if (compromised) state.roughEvents++;
        toast(t(result.closure !== 100 ? 'clip.residual' : compromised ? 'clip.flowWarning' : 'clip.applied'),
          result.closure !== 100 || compromised ? 'warn' : 'good');
        audio.tick();
        return true;
      }
      return false;
    }
    if (!isTarget(state.tool, h)) return false;
    active = true;
    stage.controls.enabled = false;
    down(h);
    return true;
  }

  /** Project candidate points and check that the instrument can reach them. */
  function locate(points: readonly THREE.Vector3[], accept: (hit: Hit, ray: THREE.Ray) => boolean) {
    const previous = { ...pointer };
    stage.scene.updateMatrixWorld(true);
    stage.camera.updateMatrixWorld();
    for (const point of points) {
      const clip = point.clone().project(stage.camera);
      if (Math.abs(clip.x) >= 0.98 || Math.abs(clip.y) >= 0.98) continue;
      const x = (clip.x + 1) * dom.clientWidth / 2;
      const y = (1 - clip.y) * dom.clientHeight / 2;
      move(x, y);
      const hit = pick();
      if (hit && !hit.blocked && accept(hit, raycaster.ray)) {
        Object.assign(pointer, previous);
        return { x, y };
      }
    }
    Object.assign(pointer, previous);
    return null;
  }

  // ---------- Pointer wiring ----------
  const setPointer = (e: PointerEvent) => {
    const r = dom.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.inside = true;
  };

  // Capture phase so we decide before OrbitControls whether this drag is a tool action.
  dom.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || e.altKey || !opts.enabled()) return;
      audio.unlock();
      setPointer(e);
      if (press()) {
        if (active) dom.setPointerCapture(e.pointerId);
        else e.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  dom.addEventListener('pointermove', setPointer);
  dom.addEventListener('pointerleave', () => {
    if (!active) pointer.inside = false;
  });
  dom.addEventListener('lostpointercapture', () => { if (active) release(); });
  window.addEventListener('pointerup', () => {
    if (active) release();
  });

  // ---------- Per-frame ----------
  const tmp = { toCam: new THREE.Vector3(), right: new THREE.Vector3(), down: new THREE.Vector3() };
  const basis = new THREE.Matrix4();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();

  function poseInstrument(m: InstrumentModel, h: Hit, dt: number) {
    const g = m.group;
    const tip = h.point.clone().addScaledVector(h.normal, g.userData.flat ? 0.25 : 0.12);
    const k = g.visible ? 1 - Math.exp(-dt * 30) : 1;
    g.position.lerp(tip, k);
    g.visible = true;
    if (g.userData.flat) {
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), h.normal);
      return;
    }
    const cam = stage.camera;
    tmp.toCam.copy(cam.position).sub(g.position).normalize();
    tmp.right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    tmp.down.set(0, -1, 0).applyQuaternion(cam.quaternion);
    const side = HAND[state.tool] ?? 1;
    Y.copy(tmp.toCam).addScaledVector(tmp.down, 0.7).addScaledVector(tmp.right, side * 0.45).normalize();
    X.crossVectors(Y, tmp.toCam);
    if (X.lengthSq() < 1e-6) X.set(1, 0, 0);
    X.normalize();
    Z.crossVectors(X, Y).normalize();
    basis.makeBasis(X, Y, Z);
    const q = new THREE.Quaternion().setFromRotationMatrix(basis);
    g.quaternion.slerp(q, k);
  }

  function update(dt: number) {
    warnTimer = Math.max(0, warnTimer - dt);
    pointer.dx = pointer.x - pointer.lastX;
    pointer.dy = pointer.y - pointer.lastY;
    pointer.lastX = pointer.x;
    pointer.lastY = pointer.y;

    hover = pick();
    if (active) hold(hover, dt);

    // Instrument cursor
    clips.show(hover && !hover.blocked ? raycaster.ray : null, state.tool === 'clip' && procedure.active >= 4);
    const m = model(state.tool);
    for (const [tid, mm] of models) if (tid !== state.tool) mm.group.visible = false;
    if (hover) poseInstrument(m, hover, dt);
    else m.group.visible = false;
    dom.style.cursor = hover ? 'none' : 'grab';

    // Tip animations
    if (state.tool === 'scissors') {
      openAnim = Math.max(0, openAnim - dt);
      m.setOpen?.(openAnim > 0 ? Math.abs(Math.sin((openAnim / 0.25) * Math.PI)) : 1);
    }
    if (state.tool === 'bipolar') m.setOpen?.(active ? 0.15 : 1);

    // Arachnoid: brighten the membrane itself (an outline would show its card edges).
    const arachMat = hover && hover.kind === 'arachnoid' ? (hover.object.material as THREE.MeshStandardMaterial) : null;
    if (glowing && glowing !== arachMat) glowing.emissive.setRGB(0, 0, 0);
    glowing = arachMat;
    if (arachMat) arachMat.emissive.set(hover!.blocked ? 0x3a2a08 : 0x0f3a28);

    // Hover outline: green = you can act, amber = something is in the way
    const outline = stage.outline;
    if (hover && hover.kind !== 'arachnoid' && (hover.blocked || isTarget(state.tool, hover)) && hover.kind !== 'pool' && hover.kind !== 'floor' && hover.kind !== 'dura' && !['suction', 'icg', 'endoscope'].includes(state.tool)) {
      outline.visibleEdgeColor.set(hover.blocked ? 0xf3b54a : 0x4fe3a6);
      outline.hiddenEdgeColor.set(hover.blocked ? 0x5a4218 : 0x1d5a44);
      const key = hover.kind === 'spatula' ? `lobe:${hover.id}` : `${hover.kind}:${hover.id}`;
      outline.selection.set(A.byKey.get(key) ?? [hover.object]);
    } else {
      outline.selection.clear();
    }
  }

  return { select, update, move, locate, press, release, get hover() { return hover; }, get active() { return active; } };
}

export type ToolManager = ReturnType<typeof createToolManager>;
