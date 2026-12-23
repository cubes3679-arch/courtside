'use strict';

// Tutorial and glossary. Progress is kept separately from the game save so
// existing saves (format v1) stay untouched.
const GUIDE_KEY = 'courtside.guide.v1';
function guideState() {
  try {
    const saved = JSON.parse(localStorage.getItem(GUIDE_KEY));
    if (saved && typeof saved === 'object') return { done: !!saved.done, seen: saved.seen || {} };
  } catch {}
  return { done: false, seen: {} };
}
function saveGuide(state) {
  try { localStorage.setItem(GUIDE_KEY, JSON.stringify(state)); } catch {}
}
const tutorialSteps = [
  {
    title: 'ホームで「今日やること」を押す',
    body: '迷ったら、右下の大きなボタンが次の一手です。次戦までの日数、方針の準備、選手との約束、疲れている選手は短いチェックで確認できます。',
    action: 'ホームを見る', run: "closeDialog();navigate('練習')"
  },
  {
    title: '練習カードで日を進める',
    body: 'カードを選ぶと、その日数だけ練習して時間が進みます。次戦の方針に合う練習をすると、試合で効く準備メーターが上がります。疲労がたまったら休養も大事です。',
    action: '練習カードを開く', run: "closeDialog();navigate('練習');openCards26()"
  },
  {
    title: '選手と先発5人を決める',
    body: '選手画面では能力、スキル、疲労、成長を見ます。編成画面ではポジション適性を見ながら先発5人を決めます。総合値だけでなく、疲労と適性も比べてください。',
    action: '編成を見る', run: "closeDialog();navigate('編成')"
  },
  {
    title: '試合では作戦・交代・勝負手',
    body: '試合中の操作は主にこの3つです。発揮したスキルや戦術は、選手名と補正値つきでコート上に表示されます。補正の数字は成功確率への上乗せ（pt）です。',
    action: '用語を見る', run: 'guideView()'
  },
  {
    title: '記録と部室で振り返る',
    body: '試合後は記録で成績と振り返りを確認できます。部室では週間計画、施設、順位、大会、記念館など、少し先の準備や歴史を見られます。全部を毎回見る必要はありません。',
    action: '記録を見る', run: "closeDialog();navigate('記録')"
  }
];
function tutorial(step = 0) {
  const i = Math.max(0, Math.min(tutorialSteps.length - 1, step));
  const item = tutorialSteps[i];
  const dots = tutorialSteps.map((_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('');
  dialog('はじめ方 ' + (i + 1) + ' / ' + tutorialSteps.length,
    '<div class="tutorial"><div class="tutorial-dots">' + dots + '</div>' +
    '<h2>' + item.title + '</h2><p>' + item.body + '</p>' +
    '<div class="actions">' +
    (i > 0 ? btn('戻る', 'tutorial(' + (i - 1) + ')') : btn('あとで', 'finishTutorial()')) +
    btn(item.action, item.run) +
    (i < tutorialSteps.length - 1
      ? btn('次へ', 'tutorial(' + (i + 1) + ')', 'primary')
      : btn('はじめる', 'finishTutorial()', 'primary')) +
    '</div><p class="muted">この説明は、ホームの「はじめ方」からいつでも見直せます。</p></div>');
}
function finishTutorial() {
  const state = guideState();
  state.done = true;
  saveGuide(state);
  closeDialog();
  render();
}
function guideView() {
  dialog('はじめ方・用語ガイド',
    '<div class="guide">' +
    '<section><h3>基本の流れ</h3><p>ホームの「今日やること」を押す → 練習カードで日を進める → 試合前に編成する → 試合で作戦・交代・勝負手を使う → 記録で振り返る。この繰り返しです。</p>' +
    btn('5ステップで見る', 'tutorial(0)', 'primary') + '</section>' +
    '<section><h3>用語</h3><dl>' +
    '<dt>次戦の方針</dt><dd>パスで崩す／外から狙う／守り切るの3つ。合う練習をすると準備メーターが上がり、次戦で選んだ方針だけ成功率に効きます。</dd>' +
    '<dt>選手との約束</dt><dd>控え選手への出場や先発の約束。達成すると成長や潜在能力、連係が伸びます。無理に毎回受ける必要はありません。</dd>' +
    '<dt>勝負手</dt><dd>試合中に2回まで使える特別な指示。一点突破、封鎖、立て直しの3種類があります。</dd>' +
    '<dt>スキル補正（pt）</dt><dd>コート上のチップに出る数字は、シュート成功確率への上乗せです。＋5なら成功確率が約5ポイント上がっています。</dd>' +
    '<dt>適性</dt><dd>選手がそのポジションでどれだけ力を出せるか。総合値が高くても、適性が低いと試合で伸びにくくなります。</dd>' +
    '<dt>疲労</dt><dd>高いと試合の成功率や成長に影響します。休養カードや交代で回復させてください。</dd>' +
    '</dl></section>' +
    '<section><h3>どこを見ればいい？</h3><ul>' +
    '<li><b>今日の判断</b>：ホーム</li>' +
    '<li><b>選手の成長</b>：選手</li>' +
    '<li><b>先発と交代方針</b>：編成</li>' +
    '<li><b>試合の振り返り</b>：記録</li>' +
    '<li><b>計画・施設・順位・記念館</b>：ホーム下部の部室・施設</li>' +
    '</ul></section></div>');
}
const screenHints = {
  '練習': '迷ったら右下の「今日やること」。練習カードで日を進め、次戦の方針に合う練習で準備を整えます。',
  '部員': '選手の能力・スキル・疲労を確認する画面です。最初は総合値と疲労だけ見れば十分です。',
  '編成': '先発5人を決める画面です。総合値だけでなく、ポジション適性と疲労も比べてください。',
  '記録': '試合結果と個人成績の振り返りです。次の練習や編成の参考にします。',
  '試合': '操作は「作戦・交代・勝負手」が中心です。発揮したスキルは選手名と補正値つきで表示されます。'
};
function dismissHint(tabName) {
  const state = guideState();
  state.seen[tabName] = true;
  saveGuide(state);
  render();
}
function insertScreenHint() {
  const app = document.querySelector('#app');
  if (!app || !screenHints[tab]) return;
  const state = guideState();
  if (state.seen[tab]) return;
  const hint = document.createElement('div');
  hint.className = 'guide-hint';
  hint.innerHTML = '<span>' + screenHints[tab] + '</span>' +
    btn('はじめ方', 'guideView()') +
    btn('わかった', "dismissHint('" + tab + "')", 'primary');
  app.prepend(hint);
}
