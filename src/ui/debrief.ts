import { anatomy } from '../config/anatomy';
import { getLang, onLangChange, setLang, t, type StringKey } from '../config/i18n';
import { state } from '../core/state';
import type { Procedure } from '../procedure/procedure';
import { PATENCY, type ClipResult } from '../tools/clips';
import { clockText } from './vitals';

function runTips(result: ClipResult | null, procedure: Procedure): StringKey[] {
  const tips: StringKey[] = [
    state.ruptured ? 'tip.rupture' : state.vitals.ebl > 0.5 ? 'tip.ooze' :
      state.roughEvents > 0 ? 'tip.handling' : 'tip.noBleed',
    !result || result.closure !== 100 ? 'tip.residual' : PATENCY.some(id => result.flow[id] < 1) ?
      'tip.branch' : procedure.complete ? 'tip.confirmed' : 'tip.verify',
    state.vitals.totalOcclusion > 180 ? 'tip.occlusion' : state.vitals.lowestMep < 95 ? 'tip.retract' :
      (procedure.checked.has('task.drain') ? 'tip.relax' : 'tip.drain'),
  ];
  return tips;
}

export function createDebrief(root: HTMLElement, procedure: Procedure) {
  const overlay = document.createElement('div');
  overlay.className = 'debrief';
  overlay.hidden = true;
  root.append(overlay);
  let finalClip: ClipResult | null = null;
  function render() {
    if (overlay.hidden) return;
    const v = state.vitals;
    const rows: [StringKey, string][] = [
      ['vital.time', clockText(v.time)], ['vital.ebl', Math.round(v.ebl) + ' mL'],
      ['debrief.occlusion', clockText(v.totalOcclusion)], ['debrief.rupture', t(state.ruptured ? 'yes' : 'no')],
      ['debrief.closure', (finalClip?.closure ?? 0) + '%'],
      ['debrief.residual', (finalClip?.residual ?? anatomy.aneurysm.neckWidth).toFixed(2) + ' mm'],
      ...PATENCY.map(id => [`debrief.${id}`, finalClip ? Math.round(100 * finalClip.flow[id]) + '%' : t('debrief.unmeasured')] as [StringKey, string]),
      ['debrief.lowest', Math.round(v.lowestMep) + '%'], ['debrief.events', String(state.roughEvents)],
    ];
    overlay.innerHTML = `<section class="panel debrief-card" role="dialog" aria-modal="true" aria-labelledby="debrief-title">
      <button type="button" class="btn small debrief-lang" data-lang>${t('lang')}</button>
      <h1 id="debrief-title">${t('debrief.title')}</h1>
      <p class="debrief-outcome">${t(procedure.complete ? 'ui.complete' : 'debrief.ended')}</p>
      <dl>${rows.map(([key, value]) => `<div><dt>${t(key)}</dt><dd class="mono" data-stat="${key}">${value}</dd></div>`).join('')}</dl>
      <h2>${t('debrief.tips')}</h2>
      <ul>${runTips(finalClip, procedure).map(tip => `<li>${t(tip)}</li>`).join('')}</ul>
      <button type="button" class="btn primary" data-restart>${t('debrief.restart')}</button>
    </section>`;
    overlay.querySelector<HTMLButtonElement>('[data-lang]')!.onclick =
      () => setLang(getLang() === 'en' ? 'ja' : 'en');
    overlay.querySelector<HTMLButtonElement>('[data-restart]')!.onclick = () => {
      const url = new URL(location.href);
      if (getLang() === 'ja') url.searchParams.set('lang', 'ja');
      else url.searchParams.delete('lang');
      if (url.href === location.href) location.reload();
      else location.replace(url);
    };
  }
  onLangChange(render);
  return {
    show(clip: ClipResult | null) {
      finalClip = clip;
      overlay.hidden = false;
      render();
      overlay.querySelector<HTMLButtonElement>('[data-restart]')?.focus({ preventScroll: true });
    },
  };
}
