import type { Vector3 } from 'three';
import { bus } from '../core/events';
import { state } from '../core/state';
import type { StringKey } from '../config/i18n';

export const STEPS = [
  { title: 'step.open', tasks: ['task.cut', 'task.drain', 'task.retract'] },
  { title: 'step.m1', tasks: ['task.traceM1', 'task.junction'] },
  { title: 'step.landmarks', tasks: ['task.ica', 'task.optic'] },
  { title: 'step.dissection', tasks: ['task.pcom', 'task.bands'] },
  { title: 'step.clip', tasks: ['task.clip'] },
  { title: 'step.flow', tasks: ['task.icg', 'task.dopplerIca', 'task.dopplerPcom', 'task.dopplerAcha'] },
] as const satisfies ReadonlyArray<{ title: StringKey; tasks: readonly StringKey[] }>;

export type Task = (typeof STEPS)[number]['tasks'][number];

export function createProcedure(junction: Vector3) {
  let active = 0;
  const checked = new Set<Task>();
  function mark(task: Task) {
    const step = STEPS[active];
    if (!step || !(step.tasks as readonly Task[]).includes(task) || checked.has(task)) return;
    checked.add(task);
    if (step.tasks.every(item => checked.has(item))) active++;
    bus.emit('procedureChanged', { active });
  }

  bus.on('arachnoidCut', ({ total }) => {
    if (state.arachnoidCut.size === total) mark('task.cut');
  });
  bus.on('csfDrained', ({ slack }) => {
    if (slack >= 0.85) mark('task.drain');
  });
  bus.on('retractionChanged', ({ value }) => {
    if (value >= 0.68 && checked.has('task.cut') && checked.has('task.drain')) mark('task.retract');
  });
  bus.on('touched', ({ id, point, tool }) => {
    const step = active;
    if (tool !== 'dissector' && tool !== 'doppler' && tool !== 'suction') return;
    if (step === 1 && id === 'M1' && point.distanceTo(junction) > 5) mark('task.traceM1');
    if (step === 1 && (id === 'ICA' || id === 'M1') && point.distanceTo(junction) <= 5 &&
      checked.has('task.traceM1')) mark('task.junction');
    if (step === 2 && id === 'ICA') mark('task.ica');
    if (step === 2 && id === 'optic') mark('task.optic');
    if (step === 3 && id === 'PCom') mark('task.pcom');
  });
  bus.on('adhesionReleased', ({ total }) => {
    if (state.adhesionsFreed.size === total) mark('task.bands');
  });
  function clipChanged(closed: boolean) {
    if (active < 4 || active >= STEPS.length) return;
    for (const task of STEPS[5].tasks) checked.delete(task);
    checked.delete('task.clip');
    active = 4;
    if (closed) mark('task.clip');
    else bus.emit('procedureChanged', { active });
  }

  return {
    mark,
    clipChanged,
    checked,
    get active() { return active; },
    get percent() {
      const step = STEPS[active];
      if (!step) return 100;
      return Math.round(100 * step.tasks.filter(task => checked.has(task)).length / step.tasks.length);
    },
    get complete() { return active === STEPS.length; },
  };
}

export type Procedure = ReturnType<typeof createProcedure>;
