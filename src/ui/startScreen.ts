import { t, onLangChange } from '../config/i18n';

/** Start screen with the educational disclaimer, shown before anything else. */
export function createStartScreen(root: HTMLElement, onStart: () => void) {
  const el = document.createElement('div');
  el.className = 'start-screen';
  root.appendChild(el);

  function render() {
    el.innerHTML = `
      <div class="start-card panel">
        <div class="eyebrow mono">MICROSURGERY SIM · v0.1</div>
        <h1>${t('title')}</h1>
        <p class="sub">${t('subtitle')}</p>
        <div class="disclaimer" role="note">
          <span class="badge mono">EDU</span>
          <p>${t('disclaimer')}</p>
        </div>
        <div class="actions">
          <button class="btn primary" data-act="start">${t('start')}</button>
        </div>
        <p class="hint mono">${t('controls')}</p>
      </div>`;
    el.querySelector<HTMLButtonElement>('[data-act="start"]')!.onclick = () => {
      el.classList.add('hidden');
      onStart();
    };
  }
  render();
  onLangChange(render);

  return {
    el,
    show() {
      el.classList.remove('hidden');
    },
  };
}
