/** English / Japanese UI strings. Add keys here; read them with t('key', vars). */

export type Lang = 'en' | 'ja';

const en = {
  "inspection.icg": "ICG fluorescence · Bright vessels are filling",
  "inspection.scope": "Endoscope · posterior view",
  "clip.straight": "Straight",
  "clip.curved": "Curved",
  "clip.remove": "Remove",
  "clip.early": "Expose the neck and free the adhesions first.",
  "clip.applied": "Clip applied. Check flow with ICG and Doppler.",
  "clip.residual": "Residual neck. Reposition the clip.",
  "clip.flowWarning": "Flow is compromised. Check the branches and reposition the clip.",
  "clip.flow": "Pulsatile flow",
  "clip.noFlow": "No flow signal",
  "vital.title": "Vitals",
  "vital.ecg": "Sweeping ECG",
  "vital.hr": "Heart rate",
  "vital.bp": "Arterial BP",
  "vital.map": "Mean pressure",
  "vital.spo2": "SpO₂",
  "vital.time": "Elapsed",
  "vital.occlusion": "ICA occlusion",
  "vital.ebl": "Blood loss",
  "vital.mep": "MEP",
  "alert.pressure": "Low arterial pressure",
  "alert.mep": "MEP decreased",
  "alert.occlusion": "Prolonged temporary occlusion",
  "alert.rupture": "Arterial bleeding in the field",
  "ui.checklist": "Procedure",
  "ui.mentor": "Mentor",
  "ui.complete": "Procedure complete",
  "ui.adhesionHint": "If M1 hides a band, left-drag outside the tissue to tilt the microscope.",
  "step.open": "Open the sylvian fissure",
  "step.m1": "Identify M1",
  "step.landmarks": "Identify the ICA and optic nerve",
  "step.dissection": "Confirm PCom and free the neck",
  "step.clip": "Clip the aneurysm",
  "step.flow": "Confirm vessel patency",
  "task.cut": "2 · Cut all five translucent membranes with scissors.",
  "task.drain": "1 · Hold suction over the exposed cistern until the brain relaxes.",
  "task.retract": "5 · Drag either lobe away from the fissure with the spatula.",
  "task.traceM1": "4 · Touch the long red artery running across the fissure toward the fork on the right.",
  "task.junction": "4 · Follow M1 left to the junction where it meets the ICA.",
  "task.ica": "4 · Touch the ICA just below the junction.",
  "task.optic": "4 · Touch the broad, pale optic nerve medial to the ICA.",
  "task.pcom": "4 · Touch the small posterior branch beside the aneurysm.",
  "task.bands": "4 · Sweep the dissector gently across all six white bands.",
  "task.clip": "6 · Position a clip across the exposed neck and close it.",
  "task.icg": "7 · Run ICG to check filling.",
  "task.dopplerIca": "8 · Check ICA flow with Doppler.",
  "task.dopplerPcom": "8 · Check PCom flow with Doppler.",
  "task.dopplerAcha": "8 · Check AChA flow with Doppler.",
  "fb.dissectionEarly": "Identify the landmarks before freeing the neck.",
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
  'help.clip': 'Aim at the neck guide. Q/E rotate, W/S set depth, C changes shape, L changes length, click to close.',
  'help.icg': 'Click the field to toggle fluorescence. Bright vessels are filling.',
  'help.doppler': 'Touch a vessel: pulsatile tone means flow.',
  'help.endoscope': 'Click the field to toggle a view from behind the aneurysm.',
  'help.tempclip': 'Click the ICA to toggle temporary occlusion. Watch the timer.',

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
  "inspection.icg": "ICG蛍光造影 ・ 光る血管に血流あり",
  "inspection.scope": "内視鏡 ・ 後方からの視野",
  "clip.straight": "直型",
  "clip.curved": "湾曲型",
  "clip.remove": "取り外す",
  "clip.early": "先に頸部を露出し、癒着を剥離します。",
  "clip.applied": "クリップを装着しました。蛍光造影とドップラーで血流を確認します。",
  "clip.residual": "残存頸部があります。クリップの位置を調整します。",
  "clip.flowWarning": "血流が低下しています。分枝を確認してクリップの位置を調整します。",
  "clip.flow": "拍動性血流あり",
  "clip.noFlow": "血流信号なし",
  "vital.title": "バイタル",
  "vital.ecg": "心電図波形",
  "vital.hr": "心拍数",
  "vital.bp": "動脈血圧",
  "vital.map": "平均動脈圧",
  "vital.spo2": "SpO₂",
  "vital.time": "経過時間",
  "vital.occlusion": "内頸動脈遮断",
  "vital.ebl": "推定出血量",
  "vital.mep": "運動誘発電位",
  "alert.pressure": "動脈血圧低下",
  "alert.mep": "運動誘発電位低下",
  "alert.occlusion": "一時遮断が長時間経過",
  "alert.rupture": "術野内に動脈性出血",
  "ui.checklist": "手順",
  "ui.mentor": "ガイド",
  "ui.complete": "手順完了",
  "ui.adhesionHint": "M1の陰に癒着がある場合は、組織の外をドラッグして顕微鏡を傾けます。",
  "step.open": "シルビウス裂を開放",
  "step.m1": "M1を同定",
  "step.landmarks": "内頸動脈と視神経を同定",
  "step.dissection": "後交通動脈の確認と頸部剥離",
  "step.clip": "動脈瘤をクリッピング",
  "step.flow": "血管の開存を確認",
  "task.cut": "2 ・ 剪刀で半透明なくも膜を5枚すべて切開します。",
  "task.drain": "1 ・ 脳が緩むまで露出した脳槽で吸引管を押し続けます。",
  "task.retract": "5 ・ 脳ベラで脳葉を裂から離れる方向へドラッグします。",
  "task.traceM1": "4 ・ 裂を横切り右の分岐に続く長い赤い動脈を剥離子で触れます。",
  "task.junction": "4 ・ M1を左へたどり、内頸動脈との分岐部に触れます。",
  "task.ica": "4 ・ 分岐のすぐ下にある内頸動脈に触れます。",
  "task.optic": "4 ・ 内頸動脈の内側にある幅広い白色の視神経に触れます。",
  "task.pcom": "4 ・ 動脈瘤の横にある細い後交通動脈に触れます。",
  "task.bands": "4 ・ 剥離子で白い癒着を6本すべてそっと剥離します。",
  "task.clip": "6 ・ 露出した動脈瘤頸部にクリップを合わせて閉じます。",
  "task.icg": "7 ・ 蛍光造影で血流を確認します。",
  "task.dopplerIca": "8 ・ ドップラーで内頸動脈の血流を確認します。",
  "task.dopplerPcom": "8 ・ ドップラーで後交通動脈の血流を確認します。",
  "task.dopplerAcha": "8 ・ ドップラーで前脈絡叢動脈の血流を確認します。",
  "fb.dissectionEarly": "頸部を剥離する前に目印となる構造を確認します。",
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
  'help.clip': '頸部の目印に合わせます。Q/Eで回転、W/Sで深さ、Cで形状、Lで長さを調整し、クリックで閉じます。',
  'help.icg': '術野をクリックして蛍光造影を切り替えます。光る血管に血流があります。',
  'help.doppler': '血管に当てると拍動音で血流を確認できます。',
  'help.endoscope': '術野をクリックして動脈瘤の裏側の小窓を切り替えます。',
  'help.tempclip': '内頸動脈をクリックして一時遮断を開始または解除します。タイマーを確認してください。',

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
