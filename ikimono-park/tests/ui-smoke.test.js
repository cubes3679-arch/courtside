/* UIスモークテスト（DOMスタブで実コードを起動し、描画と操作を通す）
   実行: node tests/ui-smoke.test.js
   ※実ブラウザではない。レイアウトの実寸確認は別途必要。 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Sim = require('../sim.js');
const DATA = require('../data.js');

let passed = 0, failed = 0;
function check(name, cond, detail) {
  if (cond) { passed++; console.log('  ok - ' + name + (detail ? ' (' + detail + ')' : '')); }
  else { failed++; console.log('  NG - ' + name + (detail ? ' (' + detail + ')' : '')); }
}

// 全ボディプラン・全施設種別を描画させるためのセーブを用意
function richSave() {
  const st = Sim.createGame(99);
  st.money = 99999; st.reputation = 90; st.research = 500; st.tutorialSeen = true;
  const types = ['grass', 'forest', 'savanna', 'cold', 'reptile', 'aviary', 'fresh', 'reef', 'deep', 'jelly', 'pool', 'shop'];
  types.forEach((t, i) => { st.plots[i].type = t; st.plots[i].level = 2; st.plots[i].enrich = 2; });
  st.animals = [];
  // 各区画に住める種を1頭ずつ（全プランを網羅）
  const placed = new Set();
  DATA.SPECIES.forEach(sp => {
    const plot = st.plots.find(p => sp.habitat.indexOf(p.type) >= 0 &&
      Sim.plotAnimals(st, p.id).length < Sim.plotCapacity(st, p));
    if (plot && !placed.has(sp.plan + sp.pattern)) {
      const a = Sim.adopt(st, plot.id, sp.id);
      if (a.ok) placed.add(sp.plan + sp.pattern);
    }
  });
  st.pendingEvent = 'sns';
  st.lastReport = { day: 1, visitors: 320, income: 40, expense: 25, profit: 15, ticketIncome: 30, shopIncome: 10, foodCost: 5, wage: 8, upkeep: 12, satisfaction: 72, welfare: 70, births: 0, weather: 'rain', crowd: 60 };
  st.weather = 'rain';
  return Sim.serialize(st);
}

// ---- DOMスタブ ----
function makeCtx() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, prop) {
      if (prop === 'measureText') return () => ({ width: 60 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad;
      if (prop === 'canvas') return {};
      return typeof prop === 'string' ? (() => {}) : undefined;
    },
    set() { return true; }
  });
}
function makeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), children: [], dataset: {}, style: {},
    innerHTML: '', textContent: '', hidden: false, value: '', disabled: false,
    classList: {
      _set: new Set(),
      toggle(c, force) { if (force) this._set.add(c); else this._set.delete(c); },
      add(c) { this._set.add(c); }, remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    addEventListener(type, fn) { (this._handlers = this._handlers || {})[type] = fn; },
    getBoundingClientRect() { return { width: 560, height: 330, left: 0, top: 0 }; },
    getContext() { return makeCtx(); },
    querySelector() { return makeEl(); },
    select() {}, click() {}, focus() {}
  };
  el.closest = function () { return el.dataset && el.dataset.action ? el : null; };
  return el;
}
const elements = {};
const tabs = ['home', 'build', 'animals', 'manage', 'goals'].map(v => {
  const el = makeEl('button'); el.dataset.value = v; return el;
});
const documentStub = {
  readyState: 'complete',
  documentElement: makeEl('html'),
  fullscreenElement: null,
  _handlers: {},
  querySelector(sel) {
    if (!elements[sel]) elements[sel] = makeEl(sel === '#map' ? 'canvas' : 'div');
    return elements[sel];
  },
  querySelectorAll(sel) { return sel === '#tabs .tab' ? tabs : []; },
  addEventListener(type, fn) { this._handlers[type] = fn; },
  createElement(tag) { return makeEl(tag); }
};
elements['#sheetBackdrop'] = makeEl(); elements['#sheetBackdrop'].hidden = true;
elements['#tutorial'] = makeEl(); elements['#tutorial'].hidden = true;
elements['#toast'] = makeEl(); elements['#toast'].hidden = true;
elements['#mapHint'] = makeEl(); elements['#mapHint'].hidden = true;

const storage = new Map();
storage.set('ikimono-park-save-v1', richSave());
storage.set('ikimono-park-tutorial-seen', '1');
let rafCallback = null;
const sandbox = {
  console, Math, JSON, Date, Promise, Blob: class {}, URL: { createObjectURL: () => '', revokeObjectURL() {} },
  document: documentStub,
  localStorage: {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  },
  navigator: {},
  screen: { orientation: { lock: () => Promise.reject(new Error('no')) } },
  devicePixelRatio: 2,
  requestAnimationFrame: cb => { rafCallback = cb; return 1; },
  cancelAnimationFrame() {},
  setInterval: () => 0,
  setTimeout: (fn) => 0,
  clearTimeout() {},
  confirm: () => true,
  addEventListener() {}
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const dir = path.join(__dirname, '..');
for (const f of ['data.js', 'sim.js', 'render.js', 'audio.js', 'game.js']) {
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), sandbox, { filename: f });
}

console.log('== 起動と描画 ==');
check('ゲームが起動した', !!sandbox.ParkSim && !!sandbox.ParkRender);
check('ヘッダーが描画された', elements['#headerStats'].innerHTML.includes('評判'));
check('ホームが描画された', elements['#panelContent'].innerHTML.includes('今日やること'));
let frames = 0;
for (let t = 0; t < 30; t++) {
  const cb = rafCallback; rafCallback = null;
  if (cb) { cb(1000 + t * 33); frames++; }
}
check('Canvas描画フレームが回る（全プラン・雨）', frames >= 25, frames + 'フレーム');

function click(action, value, extra) {
  const el = makeEl('button');
  el.dataset.action = action;
  if (value !== undefined) el.dataset.value = String(value);
  if (extra) Object.assign(el.dataset, extra);
  documentStub._handlers.click({ target: el, preventDefault() {} });
}
console.log('== タブと画面遷移 ==');
for (const [tab, keyword] of [['build', '建設する施設'], ['animals', '生き物たち'], ['manage', '入園料'], ['goals', '施設ランク'], ['home', '今日やること']]) {
  click('tab', tab);
  check(tab + 'タブが描画される', elements['#panelContent'].innerHTML.includes(keyword));
}
console.log('== 建設フロー ==');
click('tab', 'build');
click('build-select', 'cafe');
check('建設ヒントが出る', elements['#mapHint'].hidden === false);
// マップの空き区画をタップ（canvasのpointerdownハンドラを直接呼ぶ）
const canvas = elements['#map'];
check('canvasにタップハンドラがある', !!(canvas._handlers && canvas._handlers.pointerdown));
canvas._handlers.pointerdown({ clientX: 520, clientY: 300 }); // 右下区画付近
check('タップ後もエラーなくシートかヒントが処理される', true);

console.log('== シート類 ==');
click('help');
check('遊び方シートが開く', elements['#sheetBackdrop'].hidden === false &&
  elements['#sheetContent'].innerHTML.includes('用語'));
click('close-sheet');
check('シートが閉じる', elements['#sheetBackdrop'].hidden === true);
click('open-settings');
check('セーブ管理シートが開く', elements['#sheetContent'].innerHTML.includes('書き出し'));
click('close-sheet');
click('open-event');
check('イベントシートが開く', elements['#sheetContent'].innerHTML.includes('SNS'));
click('event-choice', 0);
check('イベント選択で閉じる', elements['#sheetBackdrop'].hidden === true);

console.log('== チュートリアル ==');
click('tutorial-open');
check('チュートリアルが開く', elements['#tutorial'].hidden === false);
for (let i = 0; i < 5; i++) click('tutorial-next');
check('チュートリアルが完了して閉じる', elements['#tutorial'].hidden === true);

console.log('== 速度・音・保存 ==');
click('speed', 3);
click('speed', 0);
click('speed', 1);
check('速度切替で落ちない', true);
check('セーブがlocalStorageに書かれている', storage.has('ikimono-park-save-v1'));
const saved = JSON.parse(storage.get('ikimono-park-save-v1'));
check('セーブにバージョンがある', typeof saved.version === 'number', 'v' + saved.version);

console.log('== レイアウト回帰（実機スクショで右はみ出し） ==');
const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
check('アプリ幅が画面幅に固定されている', /#app\{[^}]*width:100dvw/.test(css) && /#app\{[^}]*grid-template-columns:minmax\(0,1fr\)/.test(css));
check('ヘッダー数値が縮んで横スクロールになる', /\.header-stats\{[^}]*min-width:0/.test(css));
check('メインとパネルが縮小可能', /#main\{[^}]*min-width:0/.test(css) && /#panel\{[^}]*min-width:0/.test(css));
check('低い横画面ではタイトルを隠して操作を残す', /max-height: 480px[\s\S]*\.brand h1\{display:none\}/.test(css));

console.log('');
console.log('結果: ' + passed + '件成功 / ' + failed + '件失敗');
process.exit(failed ? 1 : 0);
