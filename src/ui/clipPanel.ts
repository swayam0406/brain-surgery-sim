import { onLangChange, t } from '../config/i18n';
import { state } from '../core/state';
import { bus } from '../core/events';
import type { Clips } from '../tools/clips';

export function createClipPanel(root: HTMLElement, clips: Clips, adjust: (key: string) => boolean) {
  const panel = document.createElement('div');
  panel.className = 'clip-settings panel';
  root.append(panel);
  function render() {
    panel.hidden = state.tool !== 'clip';
    if (panel.hidden) return;
    const { length, curved, angle, depth } = clips.settings;
    panel.innerHTML = `<span class="mono">${Math.round(angle * 180 / Math.PI)}° · ${depth.toFixed(2)} mm</span>
      <button class="btn small" data-adjust="c">${t(curved ? 'clip.curved' : 'clip.straight')} · C</button>
      <button class="btn small" data-adjust="l">${length} mm · L</button>
      ${clips.result ? `<button class="btn small" data-adjust="x">${t('clip.remove')} · X</button>` : ''}`;
    panel.querySelectorAll<HTMLButtonElement>('button').forEach(button => {
      button.onclick = () => { if (adjust(button.dataset.adjust!)) render(); };
    });
  }
  onLangChange(render);
  bus.on('toolChanged', render);
  bus.on('clipChanged', render);
  render();
}
