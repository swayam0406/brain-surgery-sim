import { Vector2, Vector3 } from 'three';
import type { AnatomyScene } from '../anatomy';
import { t, onLangChange } from '../config/i18n';
import { type ToolId } from '../core/state';
import type { Pool } from '../physics/pool';
import type { Stage } from '../scene/stage';
import type { Clips } from '../tools/clips';
import type { Hit, ToolManager } from '../tools/manager';
import type { Toast } from '../ui/toolbar';
import type { Procedure } from './procedure';

interface Position { x: number; y: number }

/** A virtual hand that uses the same screen-space rays, press, hold and release as the learner. */
export function createDemo(root: HTMLElement, stage: Stage, field: AnatomyScene, pool: Pool,
  tools: ToolManager, clips: Clips, procedure: Procedure, toast: Toast) {
  const status = document.createElement('div');
  status.className = 'demo-status panel';
  status.hidden = true;
  const cursor = document.createElement('div');
  cursor.className = 'demo-cursor';
  cursor.hidden = true;
  cursor.setAttribute('aria-hidden', 'true');
  root.append(status, cursor);
  const translate = () => (status.textContent = t('demo.running'));
  onLangChange(translate);
  translate();

  const dom = stage.renderer.domElement;
  let script: Generator | null = null;
  let dt = 0;
  let current = new Vector2(dom.clientWidth / 2, dom.clientHeight / 2);
  function move(x: number, y: number) {
    current.set(x, y);
    tools.move(x, y);
    cursor.style.transform = `translate(${x - 8}px, ${y - 8}px)`;
  }

  function* wait(seconds: number) {
    while (seconds > 0) {
      yield;
      seconds -= dt;
    }
  }

  function* travel(target: Position, seconds = 0.28) {
    const from = current.clone();
    const end = new Vector2(target.x, target.y);
    for (let time = 0; time < seconds; time += dt) {
      const point = from.clone().lerp(end, time / seconds);
      move(point.x, point.y);
      yield;
    }
    move(end.x, end.y);
    yield;
  }

  function* click(target: Position | null, hold = 0.12) {
    if (!target) return;
    yield* travel(target);
    tools.press();
    yield* wait(hold);
    tools.release();
  }

  function* touch(id: string, accepts: (hit: Hit) => boolean = () => true) {
    const structure = [...field.vessels.vessels, ...field.nerves.nerves].find(item => item.id === id);
    if (structure) yield* click(tools.locate(structure.curve.getSpacedPoints(65), hit => hit.id === id && accepts(hit)));
  }

  function* select(tool: ToolId) {
    tools.select(tool);
    yield* wait(0.23);
  }

  function screenPoint(point: Vector3) {
    stage.camera.updateMatrixWorld();
    const projected = point.clone().project(stage.camera);
    return { x: (projected.x + 1) * dom.clientWidth / 2, y: (1 - projected.y) * dom.clientHeight / 2 };
  }

  const stageIs = (index: number) => procedure.active === index;

  function* run() {
    yield* wait(0.65);
    yield* select('scissors');
    for (const membrane of field.arachnoid.segments) {
      const points = [-3, 0, 3].flatMap(x => [-2, 0, 2].map(z => membrane.position.clone().add(new Vector3(x, 0, z))));
      yield* click(tools.locate(points, hit => hit.kind === 'arachnoid'));
    }
    yield* select('suction');
    const fluid = [-10, -5, 0, 5, 10, 15].flatMap(x => [-4, -2, 0, 2, 4].map(z => new Vector3(x, pool.mesh.position.y, z)));
    yield* click(tools.locate(fluid, hit => hit.kind === 'pool'), 2.8);

    yield* select('spatula');
    const frontal = field.brain.frontal.position;
    const lobe = tools.locate([frontal], hit => hit.kind === 'lobe' && hit.id === 'frontal');
    if (lobe) {
      const origin = screenPoint(frontal);
      const edge = screenPoint(new Vector3(frontal.x, -1, 0));
      const away = new Vector2(origin.x - edge.x, origin.y - edge.y).normalize().multiplyScalar(142);
      yield* travel(lobe);
      if (tools.press()) yield* travel({ x: lobe.x + away.x, y: lobe.y + away.y }, 0.5);
      tools.release();
    }
    if (!stageIs(1)) return;

    yield* select('dissector');
    const junction = field.vessels.vessels.find(vessel => vessel.id === 'M1')!.curve.getPointAt(0);
    yield* touch('M1', hit => hit.point.distanceTo(junction) > 5);
    yield* touch('M1', hit => hit.point.distanceTo(junction) <= 5);
    yield* touch('ICA');
    yield* touch('optic');
    yield* touch('PCom');
    for (const strand of field.adhesions.strands) {
      if (strand.freed) continue;
      const target = tools.locate(strand.points, (hit, ray) =>
        hit.kind !== 'lobe' && strand.points.some(point =>
          point.distanceTo(hit.point) < 2.9 && ray.distanceSqToPoint(point) < 1));
      yield* click(target);
    }
    if (!stageIs(4)) return;

    yield* select('clip');
    yield* click(screenPoint(clips.center));
    yield* select('icg');
    yield* click(screenPoint(clips.center));
    yield* wait(1.15);
    yield* select('doppler');
    for (const vessel of ['ICA', 'PCom', 'AChA']) yield* touch(vessel);
  }

  function stop() {
    script = null;
    tools.release();
    cursor.hidden = true;
    status.hidden = true;
  }

  function update(frameTime: number) {
    if (!script) return;
    dt = frameTime;
    if (script.next().done) {
      stop();
      if (!procedure.complete) toast(t('demo.interrupted'), 'warn', 5500);
    }
  }

  for (const event of ['pointerdown', 'click', 'keydown']) {
    window.addEventListener(event, () => { if (script) stop(); }, { capture: true });
  }
  return {
    start() {
      script = run();
      move(dom.clientWidth / 2, dom.clientHeight / 2);
      cursor.hidden = false;
      status.hidden = false;
    },
    stop,
    update,
    get active() { return !!script; },
  };
}
