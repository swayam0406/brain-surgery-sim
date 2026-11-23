/** English / Japanese UI strings. Add keys here; read them with t('key'). */

export type Lang = 'en' | 'ja';

const strings = {
  en: {
    title: 'IC-PC Aneurysm Clipping',
    subtitle: 'Right pterional, transsylvian approach · microsurgical simulator',
    disclaimer:
      'Educational demonstration only. This is not clinical training, not a medical device, and not medical advice. Anatomy is simplified procedural geometry.',
    start: 'Begin procedure',
    demo: 'Watch demo',
    controls:
      'Left-drag: orbit · Right-drag: pan · Wheel: zoom · F: refocus · R: reset view',
    loading: 'Preparing operating microscope…',
    lang: '日本語',
  },
  ja: {
    title: '内頸動脈-後交通動脈分岐部動脈瘤クリッピング',
    subtitle: '右前頭側頭開頭・経シルビウス裂アプローチ · 顕微鏡手術シミュレーター',
    disclaimer:
      '教育・デモンストレーション専用です。臨床トレーニング、医療機器、医学的助言ではありません。解剖は簡略化した手続き的形状です。',
    start: '手術を開始',
    demo: 'デモを見る',
    controls: '左ドラッグ: 回転 · 右ドラッグ: 平行移動 · ホイール: ズーム · F: 再フォーカス · R: 視点リセット',
    loading: '手術用顕微鏡を準備中…',
    lang: 'English',
  },
} as const;

export type StringKey = keyof (typeof strings)['en'];

let current: Lang = 'en';
const listeners = new Set<() => void>();

export function t(key: StringKey): string {
  return strings[current][key] ?? strings.en[key];
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  document.documentElement.lang = lang;
  listeners.forEach((fn) => fn());
}

export function onLangChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
