import { t, getLang, setLang, onLangChange } from '../config/i18n';

/** Top bar: case title, operation clock and the EN / JA toggle. */
export function createHud(root: HTMLElement) {
  const bar = document.createElement('div');
  bar.className = 'topbar panel';
  root.appendChild(bar);

  const render = () => {
    bar.innerHTML = `
      <span class="dot"></span>
      <span class="case mono">R IC-PC · 6.6 mm · UNRUPTURED</span>
      <span class="sep"></span>
      <span class="title">${t('title')}</span>
      <span class="grow"></span>
      <span class="edu mono">EDU DEMO</span>
      <button class="btn small mono" data-act="lang">${t('lang')}</button>`;
    bar.querySelector<HTMLButtonElement>('[data-act="lang"]')!.onclick = () =>
      setLang(getLang() === 'en' ? 'ja' : 'en');
  };
  render();
  onLangChange(render);

  const hint = document.createElement('div');
  hint.className = 'controls-hint mono panel';
  root.appendChild(hint);
  const renderHint = () => (hint.textContent = t('controls'));
  renderHint();
  onLangChange(renderHint);

  return { bar, hint };
}
