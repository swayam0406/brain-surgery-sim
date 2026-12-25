import { onLangChange, t } from '../config/i18n';
import { state } from '../core/state';

export function clockText(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(value => String(value).padStart(2, '0')).join(':');
}

function ecgAmplitude(phase: number) {
  const wave = (center: number, width: number, height: number) => height * Math.exp(-(((phase - center) / width) ** 2));
  return wave(0.12, 0.027, 0.15) + wave(0.21, 0.013, -0.2) + wave(0.24, 0.013, 1) +
    wave(0.27, 0.019, -0.32) + wave(0.48, 0.066, 0.27);
}

export function createVitals(root: HTMLElement) {
  const panel = document.createElement('section');
  panel.className = 'vitals panel simulation-panel';
  const heading = document.createElement('h2');
  const canvas = document.createElement('canvas');
  canvas.width = 264;
  canvas.height = 50;
  const ctx = canvas.getContext('2d')!;
  const summary = document.createElement('div');
  const alarm = document.createElement('div');
  alarm.className = 'vital-alarm';
  panel.append(heading, canvas, summary, alarm);
  root.append(panel);

  const data = new Float32Array(canvas.width);
  let prev = 0;
  let nextReadout = -1;
  const v = state.vitals;

  function readout() {
    heading.textContent = t('vital.title');
    canvas.setAttribute('aria-label', t('vital.ecg'));
    summary.innerHTML = `<dl>${[
      [t('vital.hr'), Math.round(v.hr) + ' bpm'],
      [t('vital.bp'), Math.round(v.sys) + '/' + Math.round(v.dia)],
      [t('vital.map'), Math.round(v.map) + ' mmHg'],
      [t('vital.spo2'), Math.round(v.spo2) + '%'],
      [t('vital.time'), clockText(v.time)],
      [t('vital.occlusion'), clockText(v.occlusion)],
      [t('vital.ebl'), Math.round(v.ebl) + ' mL'],
      [t('vital.mep'), Math.round(v.mep) + '%'],
    ].map(([label, value]) => `<div><dt>${label}</dt><dd class="mono">${value}</dd></div>`).join('')}</dl>`;
    alarm.textContent = v.alarm ? t(v.alarm) : '';
    panel.classList.toggle('warning', !!v.alarm);
  }

  function render() {
    const current = Math.floor(v.time * 60);
    for (let i = Math.max(prev, current - data.length); i <= current; i++) {
      const phase = (1 + v.cardiacPhase - (current - i) * v.hr / 3600 % 1) % 1;
      data[i % data.length] = ecgAmplitude(phase);
    }
    prev = current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#4fe3a6';
    ctx.beginPath();
    for (let x = 0; x < data.length; x++) {
      const gap = (x - current % data.length + data.length) % data.length;
      const y = 32 - data[x] * 27;
      if (x === 0 || gap < 7) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (v.time >= nextReadout) {
      readout();
      nextReadout = v.time + 0.2;
    }
  }

  onLangChange(readout);
  readout();
  return { render };
}
