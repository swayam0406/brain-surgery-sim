import './style.css';
import { createStage } from './scene/stage';
import { buildAnatomy } from './anatomy';
import { createStartScreen } from './ui/startScreen';
import { createHud } from './ui/hud';
import { bus } from './core/events';

/**
 * Boot: build the scene, show the start screen, then run two loops:
 *  - a fixed 60 Hz simulation tick (physiology, bleeding — same at any FPS)
 *  - a render loop at the display's frame rate
 */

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

createHud(ui);
let running = false;
createStartScreen(ui, () => {
  running = true;
  document.body.classList.add('in-procedure');
});

// ---- Simulation state (grows in later milestones) ----
const sim = {
  time: 0,
  hr: 72,
  cardiacPhase: 0,
};

const SIM_DT = 1 / 60;
function simStep(dt: number) {
  sim.time += dt;
  const prev = sim.cardiacPhase;
  sim.cardiacPhase = (sim.cardiacPhase + (dt * sim.hr) / 60) % 1;
  if (sim.cardiacPhase < prev) bus.emit('heartbeat', { hr: sim.hr });
}

// ---- Keyboard ----
window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') stage.resetView();
  if (e.key === 'f' || e.key === 'F') stage.refocus();
});

// ---- Loop ----
let last = performance.now();
let acc = 0;
function frame(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= SIM_DT) {
    simStep(SIM_DT);
    acc -= SIM_DT;
  }
  anatomyScene.update(sim.cardiacPhase);
  stage.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a handle for debugging in the browser console (and headless tests).
(window as any).__sim = { sim, stage, anatomyScene, get running() { return running; } };
