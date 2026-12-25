import './style.css';
import { setLang } from './config/i18n';
import { createStage } from './scene/stage';
import { buildAnatomy } from './anatomy';
import { createStartScreen } from './ui/startScreen';
import { createHud } from './ui/hud';
import { bus } from './core/events';
import { createPool } from './physics/pool';
import { createFx } from './tools/fx';
import { createToolManager } from './tools/manager';
import { createToolbar, createToast, TOOL_ORDER } from './ui/toolbar';
import { audio } from './audio/audio';
import { state } from './core/state';
import { createProcedure } from './procedure/procedure';
import { createBleeding } from './physics/bleeding';
import { createPhysiology } from './physics/physiology';
import { createClips } from './tools/clips';
import { createInspection } from './scene/inspection';
import { createDemo } from './procedure/demo';
import { createDebrief } from './ui/debrief';
import { createClipPanel } from './ui/clipPanel';
import { createVitals } from './ui/vitals';
import { createProcedurePanels } from './ui/procedurePanel';

/**
 * Boot: build the scene, show the start screen, then run two loops:
 *  - a fixed 60 Hz simulation tick (physiology, bleeding — same at any FPS)
 *  - a render loop at the display's frame rate
 */

setLang(new URLSearchParams(location.search).get('lang') === 'ja' ? 'ja' : 'en');
const app = document.getElementById('app')!;
const viewport = document.createElement('div');
viewport.className = 'viewport';
app.appendChild(viewport);

const eyepiece = document.createElement('div');
eyepiece.className = 'eyepiece';
app.appendChild(eyepiece);

const ui = document.createElement('div');
ui.className = 'ui';
app.appendChild(ui);

const stage = createStage(viewport);
const anatomyScene = buildAnatomy();
stage.scene.add(anatomyScene.root);
stage.setFocusables([anatomyScene.root]);

const pool = createPool();
stage.scene.add(pool.mesh);
const fx = createFx(stage.scene);
const bleeding = createBleeding(stage.scene, anatomyScene.aneurysm.sac, fx);
const physiology = createPhysiology();
const vitals = createVitals(ui);
bus.on('heartbeat', () => audio.tick(880, 0.12));
bus.on('alarm', () => audio.tick(1540, 0.32));

createHud(ui, finish);
const junction = anatomyScene.vessels.vessels.find(vessel => vessel.id === 'M1')!.curve.getPointAt(0);
const procedure = createProcedure(junction);
createProcedurePanels(ui, procedure);
const toast = createToast(ui);
const clips = createClips(stage.scene, anatomyScene);
const inspection = createInspection(ui, stage, anatomyScene, clips);
const tools = createToolManager({ stage, anatomy: anatomyScene, pool, fx, toast, clips, inspection, procedure, enabled: () => running });
createToolbar(ui, tools.select);
function adjustClip(key: string) {
  if (state.tool !== 'clip') return false;
  if (key === 'x' && clips.result) {
    clips.remove();
    procedure.clipChanged(false);
  } else if (!clips.adjust(key)) return false;
  bus.emit('clipChanged', {});
  return true;
}
createClipPanel(ui, clips, adjustClip);

const demo = createDemo(ui, stage, anatomyScene, pool, tools, clips, procedure, toast);
const debrief = createDebrief(ui, procedure);
let running = false;
let finished = false;
function finish() {
  if (!running || finished) return;
  finished = true;
  running = false;
  demo.stop();
  stage.controls.enabled = false;
  document.body.classList.add('run-finished');
  for (const element of ui.children) {
    if (element instanceof HTMLElement && !element.classList.contains('debrief')) element.inert = true;
  }
  debrief.show(clips.result);
}
bus.on('procedureChanged', () => {
  if (procedure.complete) queueMicrotask(finish);
});
createStartScreen(ui, (watch) => {
  running = true;
  audio.unlock();
  document.body.classList.add('in-procedure');
  if (watch) demo.start();
});

const sim = state.vitals;
const SIM_DT = 1 / 60;
function simStep(dt: number) {
  if (!running) return;
  bleeding.step(dt);
  physiology.step(dt);
}

// ---- Keyboard ----
window.addEventListener('keydown', (e) => {
  if (!running || e.repeat) return;
  if (adjustClip(e.key.toLowerCase())) return;
  if (e.key === 'r' || e.key === 'R') stage.resetView();
  if (e.key === 'f' || e.key === 'F') stage.refocus();
  const tool = TOOL_ORDER.find((x) => x.key === e.key);
  if (tool) tools.select(tool.id);
});

// ---- Loop ----
let last = performance.now();
let acc = 0;
function frame(now: number) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= SIM_DT) {
    simStep(SIM_DT);
    acc -= SIM_DT;
  }
  anatomyScene.update(sim.cardiacPhase, dt);
  if (running) pool.update(dt, sim.time);
  if (running) {
    demo.update(dt);
    tools.update(dt);
    vitals.render();
    inspection.update(dt, sim.time);
  }
  fx.update(dt);
  stage.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a handle for debugging in the browser console (and headless tests).
const debug = { sim, bleeding, clips, demo, inspection, audio, adjustClip, step: (frames: number) => {
  for (let i = 0; i < frames; i++) simStep(SIM_DT);
}, state, stage, procedure, anatomyScene, pool, tools, get running() { return running; } };
if (import.meta.env.DEV || import.meta.env.MODE === 'test') Object.assign(window, { __sim: debug });
