import { bus } from '../core/events';
import { maxSafeRetraction, state } from '../core/state';

export function createPhysiology() {
  const v = state.vitals;
  let alarmAt = 0;
  function step(dt: number) {
    v.time += dt;
    if (state.temporary) {
      v.occlusion += dt;
      v.totalOcclusion += dt;
    } else {
      v.occlusion = 0;
    }
    const drift = Math.sin(v.time * 0.19);
    const pressureLoss = Math.min(45, v.ebl / 40);
    const targetHr = 72 + pressureLoss * 1.25 + drift * 2;
    v.hr += (targetHr - v.hr) * Math.min(1, dt * 1.1);
    v.sys = 120 - pressureLoss * 1.3 + drift * 2;
    v.dia = 75 - pressureLoss * 0.85 + drift;
    v.map = (v.sys + 2 * v.dia) / 3;
    v.spo2 = 99 - Math.max(0, pressureLoss - 15) / 5;
    const retractionStress = Math.max(0, state.retraction - maxSafeRetraction()) * 65 + state.retractionStress * 12;
    const ischemia = Math.max(0, v.occlusion - 300) * 0.65;
    const targetMep = Math.max(10, 100 - retractionStress - ischemia);
    v.mep += (targetMep - v.mep) * Math.min(1, dt * 0.6);
    v.lowestMep = Math.min(v.lowestMep, v.mep);
    state.retractionStress = Math.max(0, state.retractionStress - dt * 0.25);

    const previous = v.cardiacPhase;
    v.cardiacPhase = (v.cardiacPhase + dt * v.hr / 60) % 1;
    // The R wave is at phase .24 on the monitor.
    if (previous < 0.24 && v.cardiacPhase >= 0.24) bus.emit('heartbeat', { hr: v.hr });
    v.alarm = v.map < 70 ? 'alert.pressure' : v.mep < 80 ? 'alert.mep' :
      v.occlusion >= 180 ? 'alert.occlusion' : state.activeRupture ? 'alert.rupture' : null;
    if (v.alarm && v.time >= alarmAt) {
      alarmAt = v.time + 2.5;
      bus.emit('alarm', {});
    }
  }
  return { step };
}
