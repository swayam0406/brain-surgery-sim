import { t, onLangChange, getLang, setLang } from '../config/i18n';

/** Start screen with the educational disclaimer, shown before anything else. */
export function createStartScreen(root: HTMLElement, onStart: (demo: boolean) => void) {
  const el = document.createElement('div');
  el.className = 'start-screen';
  root.appendChild(el);

  function render() {
    el.innerHTML = `
      <div class="start-card panel">
        <button type="button" class="btn small start-lang" data-act="lang">${t('lang')}</button>
        <div class="eyebrow">${t('app.label')}</div>
        <h1>${t('title')}</h1>
        <p class="sub">${t('subtitle')}</p>
        <div class="disclaimer" role="note">
          <p>${t('disclaimer')}</p>
        </div>
        <div class="actions">
          <button class="btn primary" data-act="start">${t('start')}</button>
          <button class="btn" data-act="demo">${t('demo')}</button>
        </div>
        <p class="hint mono">${t('controls')}</p>
      </div>`;
    for (const action of ['start', 'demo']) {
      el.querySelector<HTMLButtonElement>(`[data-act="${action}"]`)!.onclick = () => {
        el.classList.add('hidden');
        el.inert = true;
        onStart(action === 'demo');
      };
    }
    el.querySelector<HTMLButtonElement>('[data-act="lang"]')!.onclick =
      () => setLang(getLang() === 'en' ? 'ja' : 'en');
  }
  render();
  onLangChange(render);

  return {
    el,
    show() {
      el.inert = false;
      el.classList.remove('hidden');
    },
  };
}
