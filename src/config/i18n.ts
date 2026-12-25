/** English / Japanese UI strings. Add keys here; read them with t('key', vars). */

export type Lang = 'en' | 'ja';

const en = {
  title: 'IC-PC Aneurysm Clipping',
  subtitle: 'Right pterional, transsylvian approach · microsurgical simulator',
  disclaimer:
    'Educational demonstration only. This is not clinical training, not a medical device, and not medical advice. Anatomy is simplified procedural geometry.',
  start: 'Begin procedure',
  demo: 'Watch demo',
  controls: 'Left-drag: orbit (or use tool on tissue) · Right-drag: pan · Wheel: zoom · 1–0: tools · F: refocus · R: reset view',
  loading: 'Preparing operating microscope…',
  lang: '日本語',

  // Tools
  'tool.suction': 'Suction',
  'tool.scissors': 'Scissors',
  'tool.bipolar': 'Bipolar',
  'tool.dissector': 'Dissector',
  'tool.spatula': 'Spatula',
  'tool.clip': 'Clip',
  'tool.icg': 'ICG',
  'tool.doppler': 'Doppler',
  'tool.endoscope': 'Endoscope',
  'tool.tempclip': 'Temp clip',
  'help.suction': 'Hold on fluid to aspirate CSF or blood. Draining CSF relaxes the brain.',
  'help.scissors': 'Click an arachnoid membrane to cut it and open the fissure.',
  'help.bipolar': 'Hold on a bleeding point to coagulate. Avoid major arteries and the dome.',
  'help.dissector': 'Drag gently along the white bands around the neck to free them. Slow on the dome.',
  'help.spatula': 'Drag on a lobe, away from the fissure, to widen the opening.',
  'help.clip': 'Position, rotate and close a clip across the aneurysm neck. (Active in M5)',
  'help.icg': 'Fluorescence view showing which vessels are filling. (Active in M5)',
  'help.doppler': 'Touch a vessel: pulsatile tone means flow. (Active in M5)',
  'help.endoscope': 'Picture-in-picture view from behind the aneurysm. (Active in M5)',
  'help.tempclip': 'Briefly occlude the ICA to control bleeding; a timer runs. (Active in M5)',

  // Feedback
  'fb.arachnoidCut': 'Arachnoid opened ({n}/{total})',
  'fb.blockedArachnoid': 'Arachnoid in the way. Cut it first (2 · Scissors)',
  'fb.csfTrapped': 'CSF is trapped in the cisterns. Open more arachnoid to let it drain.',
  'fb.slack': 'CSF drained. The brain is relaxed and can be retracted further.',
  'fb.brainTight': 'Brain is tight. Drain CSF with suction before retracting further.',
  'fb.roughDome': 'Too rough on the dome. Slow down.',
  'fb.bipolarDome': 'Do not coagulate the aneurysm dome. Rupture risk rising.',
  'fb.bipolarArtery': 'Bipolar on a major artery risks occluding it.',
  'fb.adhesionFreed': 'Adhesion released ({n}/{total})',
  'fb.allAdhesions': 'Neck is free of adhesions.',
  'fb.m5': '{tool} becomes active in milestone M5.',
  'fb.retraction': 'Opening {pct}%',
};

type Strings = Record<keyof typeof en, string>;

const ja: Strings = {
  title: '内頸動脈-後交通動脈分岐部動脈瘤クリッピング',
  subtitle: '右前頭側頭開頭・経シルビウス裂アプローチ · 顕微鏡手術シミュレーター',
  disclaimer:
    '教育・デモンストレーション専用です。臨床トレーニング、医療機器、医学的助言ではありません。解剖は簡略化した手続き的形状です。',
  start: '手術を開始',
  demo: 'デモを見る',
  controls: '左ドラッグ: 回転(組織上では器具操作) · 右ドラッグ: 平行移動 · ホイール: ズーム · 1–0: 器具 · F: 再フォーカス · R: 視点リセット',
  loading: '手術用顕微鏡を準備中…',
  lang: 'English',

  'tool.suction': '吸引管',
  'tool.scissors': 'マイクロ剪刀',
  'tool.bipolar': 'バイポーラ',
  'tool.dissector': '剥離子',
  'tool.spatula': '脳ベラ',
  'tool.clip': 'クリップ',
  'tool.icg': 'ICG',
  'tool.doppler': 'ドップラー',
  'tool.endoscope': '内視鏡',
  'tool.tempclip': '一時遮断',
  'help.suction': '液体の上で押し続けると髄液や血液を吸引します。髄液を抜くと脳が緩みます。',
  'help.scissors': 'くも膜をクリックして切開し、シルビウス裂を開きます。',
  'help.bipolar': '出血点の上で押し続けて凝固します。主幹動脈とドームは避けてください。',
  'help.dissector': '頸部周囲の白い索状物に沿ってゆっくりドラッグして剥離します。ドームでは慎重に。',
  'help.spatula': '脳葉をシルビウス裂から離れる方向へドラッグして術野を広げます。',
  'help.clip': 'クリップを動脈瘤頸部に合わせ、回転して閉じます。(M5で有効)',
  'help.icg': '血流のある血管を蛍光で表示します。(M5で有効)',
  'help.doppler': '血管に当てると拍動音で血流を確認できます。(M5で有効)',
  'help.endoscope': '動脈瘤の裏側を小窓で表示します。(M5で有効)',
  'help.tempclip': '内頸動脈を一時遮断して出血を抑えます。タイマーが作動します。(M5で有効)',

  'fb.arachnoidCut': 'くも膜を切開 ({n}/{total})',
  'fb.blockedArachnoid': 'くも膜が邪魔です。先に切開してください (2 · 剪刀)',
  'fb.csfTrapped': '髄液が脳槽に閉じ込められています。くも膜をさらに開放してください。',
  'fb.slack': '髄液を排出しました。脳が緩み、さらに牽引できます。',
  'fb.brainTight': '脳が張っています。先に吸引で髄液を抜いてください。',
  'fb.roughDome': 'ドームの操作が乱暴です。ゆっくり動かしてください。',
  'fb.bipolarDome': '動脈瘤ドームを凝固しないでください。破裂リスクが上昇しています。',
  'fb.bipolarArtery': '主幹動脈へのバイポーラは閉塞の危険があります。',
  'fb.adhesionFreed': '癒着を剥離 ({n}/{total})',
  'fb.allAdhesions': '頸部の癒着がすべて剥離されました。',
  'fb.m5': '{tool}はマイルストーンM5で有効になります。',
  'fb.retraction': '開大 {pct}%',
};

const strings: Record<Lang, Strings> = { en, ja };

export type StringKey = keyof typeof en;

let current: Lang = 'en';
const listeners = new Set<() => void>();

export function t(key: StringKey, vars?: Record<string, string | number>): string {
  let s: string = strings[current][key] ?? en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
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
