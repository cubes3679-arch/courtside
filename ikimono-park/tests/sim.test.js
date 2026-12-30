/* いきものパーク経営記 自動テスト
   実行: node tests/sim.test.js
   シミュレーション中核をDOMなしで365日×複数戦略回し、不変条件とバランスを検証する。 */
'use strict';
const Sim = require('../sim.js');
const DATA = require('../data.js');

let passed = 0, failed = 0;
function check(name, cond, detail) {
  if (cond) { passed++; console.log('  ok - ' + name + (detail ? ' (' + detail + ')' : '')); }
  else { failed++; console.log('  NG - ' + name + (detail ? ' (' + detail + ')' : '')); }
}
function invariants(st, label) {
  const nums = [st.money, st.reputation, st.research, st.conservation, st.cleanliness, st.satisfaction];
  check(label + ': 数値が有限', nums.every(Number.isFinite), nums.map(n => Math.round(n)).join(','));
  check(label + ': 評判0-100', st.reputation >= 0 && st.reputation <= 100, st.reputation.toFixed(1));
  check(label + ': 清潔さ0-100', st.cleanliness >= 0 && st.cleanliness <= 100);
  check(label + ': 生き物の状態が範囲内', st.animals.every(a =>
    [a.health, a.happy, a.hunger, a.stress].every(v => Number.isFinite(v) && v >= 0 && v <= 100)));
  check(label + ': 定員超過なし', st.plots.every(p =>
    !p.type || DATA.FACILITIES[p.type].kind !== 'exhibit' ||
    Sim.plotAnimals(st, p.id).length <= Sim.plotCapacity(st, p) + 2));
  check(label + ': 区画参照が正しい', st.animals.every(a => st.plots[a.plot] && st.plots[a.plot].type));
}

// 戦略: 定期的に投資・雇用・方針変更を行う自動プレイヤー
function autoPlay(st, strategy, days) {
  let profitSum = 0;
  for (let d = 0; d < days; d++) {
    if (d % 7 === 0 && strategy !== 'idle') act(st, strategy);
    const r = Sim.advanceDay(st);
    profitSum += r.profit;
    if (st.pendingEvent) Sim.applyEventChoice(st, (strategy === 'neglect' || strategy === 'idle') ? 1 : 0);
  }
  return profitSum / days;
}
function act(st, strategy) {
  if (strategy === 'neglect') {
    st.policy.food = 0; st.policy.enrich = 0; st.ticket = 2600;
    return;
  }
  if (strategy === 'welfare') { st.policy.food = 2; st.policy.enrich = 2; st.ticket = 1000; }
  if (strategy === 'premium') { st.ticket = 2400; st.policy.marketing = 2; }
  if (strategy === 'balanced') { st.ticket = 1300; st.policy.marketing = st.reputation > 45 ? 1 : 0; }

  // 空き区画に優先順で建設
  const want = ['forest', 'shop', 'aviary', 'reef', 'cafe', 'sign', 'jelly', 'savanna', 'cold', 'research', 'hospital', 'photo', 'pool', 'deep', 'reptile', 'rest'];
  for (const type of want) {
    if (Sim.facilityCount(st, type) > 0) continue;
    const empty = st.plots.find(p => !p.type);
    if (!empty) break;
    if (st.money > DATA.FACILITIES[type].cost + 120) Sim.build(st, empty.id, type);
    break;
  }
  // 展示区画に人気順で生き物を迎える（種類の多様性優先）
  const present = Sim.speciesPresent(st);
  const candidates = DATA.SPECIES
    .filter(sp => Sim.isUnlocked(st, sp))
    .sort((a, b) => ((present[b.id] ? 0 : 40) + b.pop) - ((present[a.id] ? 0 : 40) + a.pop));
  for (const sp of candidates) {
    if (st.money < sp.cost + 100) continue;
    const plot = st.plots.find(p => p.type && sp.habitat.indexOf(p.type) >= 0 &&
      Sim.plotAnimals(st, p.id).length < Sim.plotCapacity(st, p) - 1);
    if (plot) { Sim.adopt(st, plot.id, sp.id); break; }
  }
  // スタッフ充足
  const ratio = Sim.staffRatio(st);
  if (ratio.land < 0.95 && st.money > 150) Sim.hire(st, 'keeper');
  else if (ratio.aqua < 0.95 && st.money > 150) Sim.hire(st, 'aqua');
  else if (st.cleanliness < 55 && st.money > 120) Sim.hire(st, 'cleaner');
  else if (st.staff.vet === 0 && st.animals.length > 14 && st.money > 200) Sim.hire(st, 'vet');
  else if (st.staff.educator < 2 && st.money > 250) Sim.hire(st, 'educator');
  // エンリッチメント
  if (strategy === 'welfare' || strategy === 'balanced') {
    const plot = st.plots.find(p => p.type && DATA.FACILITIES[p.type].kind === 'exhibit' &&
      p.enrich < 2 && Sim.plotAnimals(st, p.id).length > 0);
    if (plot && st.money > 220) Sim.addEnrichment(st, plot.id);
  }
}

console.log('== データ整合性 ==');
check('生き物30種以上', DATA.SPECIES.length >= 30, DATA.SPECIES.length + '種');
check('施設15種以上', Object.keys(DATA.FACILITIES).length >= 15, Object.keys(DATA.FACILITIES).length + '種');
check('イベント10種以上', DATA.EVENTS.length >= 10, DATA.EVENTS.length + '種');
check('全種に生息区画がある', DATA.SPECIES.every(sp => sp.habitat.every(h => DATA.FACILITIES[h])));
check('全種に「なぜ？」がある', DATA.SPECIES.every(sp => sp.fact && sp.fact.length > 10));
check('陸上と水生の両方がいる',
  DATA.SPECIES.some(sp => Sim.isAquatic(sp)) && DATA.SPECIES.some(sp => !Sim.isAquatic(sp)));

console.log('== 基本操作のガード ==');
{
  const st = Sim.createGame(123);
  check('初期資金で建設できる', Sim.build(st, 4, 'forest').ok);
  check('同じ区画に二重建設できない', !Sim.build(st, 4, 'grass').ok);
  check('生き物がいる区画は撤去できない', !Sim.demolish(st, 0).ok);
  check('空の施設は撤去できる', Sim.demolish(st, 4).ok);
  check('合わない区画には迎えられない', !Sim.adopt(st, 1, 'tiger').ok);
  check('合う区画に迎えられる', Sim.adopt(st, 0, 'deer').ok);
  check('未解禁の種は迎えられない', !Sim.adopt(st, 0, 'elephant').ok);
  st.money = 0;
  check('資金不足で建設できない', !Sim.build(st, 5, 'grass').ok);
  check('資金不足で雇用できない', !Sim.hire(st, 'keeper').ok);
}

console.log('== セーブ往復とマイグレーション ==');
{
  const st = Sim.createGame(777);
  autoPlay(st, 'balanced', 60);
  const json = Sim.serialize(st);
  const restored = Sim.migrate(json);
  check('セーブ/ロードで日付が一致', restored.day === st.day);
  check('セーブ/ロードで資金が一致', Math.abs(restored.money - st.money) < 0.001);
  check('セーブ/ロードで頭数が一致', restored.animals.length === st.animals.length);
  const old = JSON.parse(json);
  delete old.conservation; delete old.staffLevel; delete old.buzz; // 旧バージョン想定
  const migrated = Sim.migrate(old);
  check('旧セーブの欠けた項目が補われる',
    migrated.conservation === 0 && migrated.staffLevel.keeper === 1);
  const broken = JSON.parse(json);
  broken.money = 'abc'; broken.ticket = 999999; broken.reputation = 500;
  broken.plots[0].type = 'unknown_facility'; broken.policy.food = 99;
  const sanitized = Sim.migrate(broken);
  check('改変セーブの数値が健全化される',
    Number.isFinite(sanitized.money) && sanitized.ticket === 4000 &&
    sanitized.reputation === 100 && sanitized.plots[0].type === null && sanitized.policy.food === 2);
  check('区画を失った生き物は除外される',
    sanitized.animals.every(a => sanitized.plots[a.plot].type));
  let threw = false;
  try { Sim.migrate('{broken'); } catch (e) { threw = true; }
  check('壊れたセーブはエラーになる', threw);
}

console.log('== 365日×戦略シミュレーション ==');
const results = {};
for (const strategy of ['idle', 'balanced', 'premium', 'welfare', 'neglect']) {
  const st = Sim.createGame(20261230);
  const avgProfit = autoPlay(st, strategy, 365);
  results[strategy] = { st, avgProfit };
  console.log('  [' + strategy + '] 資金' + Math.round(st.money) + '万円 評判' + st.reputation.toFixed(1) +
    ' 幸福度' + Sim.avgHappy(st).toFixed(0) + ' 頭数' + st.animals.length +
    ' 種類' + Object.keys(Sim.speciesPresent(st)).length +
    ' 平均利益' + avgProfit.toFixed(2) + '万円/日 ランク★' + Sim.rankStars(st) +
    ' 誕生' + st.stats.babies + ' 累計来園者' + st.stats.visitorsTotal.toLocaleString());
  invariants(st, strategy);
}
check('放置では無限に儲からない（平均利益<3万円/日）', results.idle.avgProfit < 3,
  results.idle.avgProfit.toFixed(2));
check('放置では評判が頭打ち（<62）', results.idle.st.reputation < 62, results.idle.st.reputation.toFixed(1));
check('バランス戦略で黒字化できる', results.balanced.avgProfit > 0.5, results.balanced.avgProfit.toFixed(2));
check('バランス戦略で評判が育つ（>55）', results.balanced.st.reputation > 55, results.balanced.st.reputation.toFixed(1));
check('福祉重視は幸福度が高い（>70）', Sim.avgHappy(results.welfare.st) > 70, Sim.avgHappy(results.welfare.st).toFixed(0));
check('福祉無視は評判が落ちる', results.neglect.st.reputation < results.balanced.st.reputation - 12,
  results.neglect.st.reputation.toFixed(1) + ' vs ' + results.balanced.st.reputation.toFixed(1));
check('福祉無視は幸福度が低い', Sim.avgHappy(results.neglect.st) < Sim.avgHappy(results.welfare.st) - 12);
check('繁殖が起きる（いずれかの戦略）',
  Object.values(results).some(r => r.st.stats.babies > 0),
  Object.values(results).map(r => r.st.stats.babies).join('/'));
check('イベントが発生する', results.balanced.st.stats.eventsSeen >= 10, results.balanced.st.stats.eventsSeen + '回');
check('ミッションが進む', results.balanced.st.missionsDone.length >= 4, results.balanced.st.missionsDone.length + '件');

console.log('== 資金ショート救済 ==');
{
  const st = Sim.createGame(55);
  st.money = -30; st.ticket = 400; st.policy.marketing = 3;
  for (let d = 0; d < 30; d++) { Sim.advanceDay(st); if (st.pendingEvent) Sim.applyEventChoice(st, 1); }
  check('資金ショートでも破綻しない（融資/補助金）', st.money > -200 && Number.isFinite(st.money),
    '資金' + Math.round(st.money) + ' 借入' + Math.round(st.debt));
}

console.log('== 繁殖の条件 ==');
{
  // 幸福度が高いペアがいる園では、複数シードのうちで誕生が起きる
  let totalBabies = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const st = Sim.createGame(seed);
    st.policy.food = 2; st.policy.enrich = 2;
    Sim.build(st, 4, 'forest');
    Sim.adopt(st, 4, 'redpanda'); Sim.adopt(st, 4, 'redpanda');
    Sim.addEnrichment(st, 4);
    for (let d = 0; d < 365; d++) { Sim.advanceDay(st); if (st.pendingEvent) Sim.applyEventChoice(st, 0); }
    totalBabies += st.stats.babies;
  }
  check('良い環境では繁殖する（5シード合計）', totalBabies >= 2, totalBabies + '頭');
}

console.log('== 複数シードの安定性（365日） ==');
{
  let balancedGood = 0, idleCalm = 0, welfareHappy = 0;
  for (const seed of [11, 222, 3333, 44444, 555555]) {
    const b = Sim.createGame(seed); autoPlay(b, 'balanced', 365);
    if (b.reputation > 52 && b.money > -150) balancedGood++;
    const i = Sim.createGame(seed); const ip = autoPlay(i, 'idle', 365);
    if (ip < 3 && i.reputation < 62) idleCalm++;
    const w = Sim.createGame(seed); autoPlay(w, 'welfare', 365);
    if (Sim.avgHappy(w) > 68) welfareHappy++;
    console.log('  seed' + seed + ': balanced 評判' + b.reputation.toFixed(0) + ' 資金' + Math.round(b.money) +
      ' / idle 利益' + ip.toFixed(2) + '/日 評判' + i.reputation.toFixed(0) +
      ' / welfare 幸福度' + Sim.avgHappy(w).toFixed(0));
  }
  check('バランス戦略は5シード中4つ以上で安定', balancedGood >= 4, balancedGood + '/5');
  check('放置は5シードとも儲けすぎない', idleCalm === 5, idleCalm + '/5');
  check('福祉重視は5シード中4つ以上で幸福度が高い', welfareHappy >= 4, welfareHappy + '/5');
}

console.log('');
console.log('結果: ' + passed + '件成功 / ' + failed + '件失敗');
process.exit(failed ? 1 : 0);
