import { t, onLangChange, type StringKey } from '../config/i18n';
import { state, type ToolId } from '../core/state';
import { bus } from '../core/events';

export const TOOL_ORDER: { id: ToolId; key: string }[] = [
  { id: 'suction', key: '1' },
  { id: 'scissors', key: '2' },
  { id: 'bipolar', key: '3' },
  { id: 'dissector', key: '4' },
  { id: 'spatula', key: '5' },
  { id: 'clip', key: '6' },
  { id: 'icg', key: '7' },
  { id: 'doppler', key: '8' },
  { id: 'endoscope', key: '9' },
  { id: 'tempclip', key: '0' },
];

/** Line-art icons, 24×24, stroke = currentColor. */
const ICONS: Record<ToolId, string> = {
  suction: '<path d="M6 21 17 5"/><path d="M17 5l1.5-2"/><circle cx="9.5" cy="16" r="1"/>',
  scissors: '<path d="M5 21 13 9"/><path d="M8 21 13 9"/><path d="M13 9l3-6M13 9l5-4.5"/>',
  bipolar: '<path d="M7 21 14 4"/><path d="M11 21 16 4"/><path d="M13 7l1-.5M15 7l1-.5" opacity=".6"/>',
  dissector: '<path d="M6 21 16 6"/><path d="M16 6q2-1 1.5-3"/>',
  spatula: '<path d="M8 21 14 9"/><rect x="12.2" y="2.5" width="5" height="8" rx="2.2" transform="rotate(25 14.7 6.5)"/>',
  clip: '<path d="M9 4v9M15 4v9"/><circle cx="12" cy="15.5" r="3"/><path d="M12 18.5V21"/>',
  icg: '<circle cx="12" cy="12" r="6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  doppler: '<path d="M5 21 13 8"/><circle cx="14" cy="6.5" r="1.4"/><path d="M17 4.5q2 2 0 4M19 3q3.5 3.5 0 7"/>',
  endoscope: '<path d="M4 21 15 6"/><circle cx="16.3" cy="4.6" r="1.7"/><path d="M18.5 7.5l2 1M19 4.5h2.2" opacity=".7"/>',
  tempclip: '<path d="M10 5v7M14 5v7"/><circle cx="12" cy="14.5" r="2.5"/><path d="M12 17v4"/><path d="M4 9h3M17 9h3" opacity=".7"/>',
};

export function createToolbar(root: HTMLElement, select: (id: ToolId) => void) {
  const wrap = document.createElement('div');
  wrap.className = 'toolbar-wrap';
  const help = document.createElement('div');
  help.className = 'tool-help panel';
  const bar = document.createElement('div');
  bar.className = 'toolbar panel';
  wrap.append(help, bar);
  root.appendChild(wrap);

  function render() {
    bar.innerHTML = TOOL_ORDER.map(
      ({ id, key }) => `
      <button class="tool ${id === state.tool ? 'active' : ''}" data-tool="${id}" title="${t(`tool.${id}` as StringKey)} (${key})">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[id]}</svg>
        <span class="tname">${t(`tool.${id}` as StringKey)}</span>
        <span class="tkey mono">${key}</span>
      </button>`,
    ).join('');
    bar.querySelectorAll<HTMLButtonElement>('.tool').forEach((b) => {
      b.onclick = () => select(b.dataset.tool as ToolId);
    });
    help.textContent = t(`help.${state.tool}` as StringKey);
  }
  render();
  onLangChange(render);
  bus.on('toolChanged', render);
  return { el: wrap };
}

/** Short feedback messages above the toolbar. Same message is not repeated while visible. */
export function createToast(root: HTMLElement) {
  const box = document.createElement('div');
  box.className = 'toasts';
  root.appendChild(box);
  onLangChange(() => {
    for (const item of live.values()) clearTimeout(item.timer);
    live.clear();
    box.replaceChildren();
  });
  const live = new Map<string, { el: HTMLElement; timer: number }>();
  return function toast(text: string, kind: 'info' | 'good' | 'warn' = 'info', ms = 2600) {
    const existing = live.get(text);
    if (existing) {
      clearTimeout(existing.timer);
      existing.timer = window.setTimeout(() => remove(text), ms);
      return;
    }
    const el = document.createElement('div');
    el.className = `toast panel ${kind}`;
    el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 3) box.firstElementChild!.remove();
    const remove = (key: string) => {
      const item = live.get(key);
      if (!item) return;
      item.el.classList.add('out');
      setTimeout(() => item.el.remove(), 300);
      live.delete(key);
    };
    live.set(text, { el, timer: window.setTimeout(() => remove(text), ms) });
  };
}

export type Toast = ReturnType<typeof createToast>;
