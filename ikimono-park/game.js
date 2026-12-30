/* いきものパーク経営記 - UI制御 */
(function () {
  'use strict';
  var DATA = window.ParkData, Sim = window.ParkSim;
  var SAVE_KEY = 'ikimono-park-save-v1';
  var TUTORIAL_KEY = 'ikimono-park-tutorial-seen';
  var VERSION = 'v1.0';

  var state = null;
  var speed = 1; // 0=停止 1=通常 3=高速
  var currentTab = 'home';
  var buildSelection = null; // 建設予定の施設type
  var buildFilter = 'all';
  var animalFilter = 'all';
  var selectedPlot = -1;
  var sheetAnimalId = null;
  var eventShownFor = null;
  var saveTimer = null;
  var renderer = null;
  var tutorialStep = 0;
  var audioStarted = false;

  function $(sel) { return document.querySelector(sel); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtMoney(v) { return Math.round(v).toLocaleString('ja-JP') + '万円'; }
  function fmtSigned(v) { return (v >= 0 ? '+' : '') + (Math.round(v * 10) / 10).toLocaleString('ja-JP') + '万円'; }
  function barClass(v) { return v >= 65 ? '' : v >= 45 ? 'mid' : 'low'; }
  function barRow(label, v, cls) {
    v = Math.round(Math.max(0, Math.min(100, v)));
    return '<div class="bar-row"><span>' + label + '</span><div class="bar"><i class="' +
      (cls || barClass(v)) + '" style="width:' + v + '%"></i></div><span>' + v + '</span></div>';
  }
  var WEATHER = { sunny: ['☀️', '晴れ'], cloudy: ['☁️', '曇り'], rain: ['🌧️', '雨'], snow: ['❄️', '雪'], heat: ['🥵', '猛暑'] };

  // ---------- セーブ ----------
  function save() {
    try {
      localStorage.setItem(SAVE_KEY, Sim.serialize(state));
      var el = $('#saveState');
      if (el) el.textContent = '💾 保存済み';
    } catch (e) { /* 容量不足などは無視 */ }
  }
  function saveSoon() {
    var el = $('#saveState');
    if (el) el.textContent = '💾 保存中…';
    clearTimeout(saveTimer); saveTimer = setTimeout(save, 400);
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
    if (raw) {
      try { return { state: Sim.migrate(raw), existed: true }; }
      catch (e) { /* 壊れたセーブは新規開始 */ }
    }
    return { state: Sim.createGame(Date.now() % 2147483647), existed: false };
  }

  // ---------- トースト ----------
  var toastTimer = null;
  function toast(msg, ms) {
    var el = $('#toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, ms || 3400);
  }

  // ---------- ヘッダー ----------
  function renderHeader() {
    var d = Sim.dateLabel(state);
    var w = WEATHER[state.weather] || WEATHER.sunny;
    var stars = Sim.rankStars(state);
    var html =
      '<span class="hstat">📅 ' + d.text + ' ' + Math.floor(state.hour) + '時</span>' +
      '<span class="hstat">' + w[0] + ' ' + w[1] + '</span>' +
      '<span class="hstat' + (state.money < 60 ? ' warn' : '') + '">💰 ' + fmtMoney(state.money) + '</span>' +
      '<span class="hstat">⭐ <small>評判</small> ' + Math.round(state.reputation) + '</span>' +
      '<span class="hstat">😊 <small>幸福度</small> ' + Math.round(Sim.avgHappy(state)) + '</span>' +
      '<span class="hstat">🔬 <small>研究</small> ' + Math.floor(state.research) + '</span>' +
      '<span class="hstat">🏆 ' + '★'.repeat(stars) + '☆'.repeat(5 - stars) + '</span>' +
      '<span class="hstat" id="saveState">💾 保存済み</span>';
    $('#headerStats').innerHTML = html;
    var rep = state.lastReport;
    $('#dayBadge').textContent = '📅 ' + d.text + ' ' + Math.floor(state.hour) + ':00 ' + w[0] +
      (rep ? '　昨日 ' + rep.visitors.toLocaleString() + '人 ' + fmtSigned(rep.profit) : '　開園初日');
    [0, 1, 3].forEach(function (s) {
      $('#speed' + s).classList.toggle('active', speed === s);
    });
  }

  // ---------- ホーム ----------
  function checklistItems() {
    var items = [];
    var unhappy = state.animals.filter(function (a) { return a.happy < 45; });
    var sick = state.animals.filter(function (a) { return a.health < 45; });
    var ratio = Sim.staffRatio(state);
    if (state.pendingEvent) items.push({ bad: true, icon: '📣', text: '対応が必要な出来事があります', action: 'open-event', btn: '対応する' });
    if (sick.length) items.push({ bad: true, icon: '🤒', text: '体調の悪い生き物が' + sick.length + '頭います', action: 'tab', value: 'animals', btn: '見る' });
    if (unhappy.length) items.push({ bad: true, icon: '💧', text: '幸福度の低い生き物が' + unhappy.length + '頭。広さ・餌・スタッフを見直そう', action: 'tab', value: 'animals', btn: '見る' });
    if (ratio.land < 0.75 && ratio.landCount) items.push({ bad: true, icon: '🧑‍🌾', text: '飼育員が足りていません', action: 'tab', value: 'manage', btn: '雇用' });
    if (ratio.aqua < 0.75 && ratio.aquaCount) items.push({ bad: true, icon: '🤿', text: 'アクアリストが足りていません', action: 'tab', value: 'manage', btn: '雇用' });
    if (state.cleanliness < 45) items.push({ bad: true, icon: '🧹', text: '園内が汚れてきました（清潔さ' + Math.round(state.cleanliness) + '）', action: 'tab', value: 'manage', btn: '対策' });
    if (state.money < 80) items.push({ bad: true, icon: '💰', text: '資金が少なくなっています', action: 'tab', value: 'manage', btn: '財務' });
    if (!items.length) items.push({ good: true, icon: '🌈', text: '園は穏やかです。生き物たちも落ち着いています' });
    var m = Sim.nextMission(state);
    if (m) items.push({ icon: m.icon, text: '次の目標：' + m.text, action: 'tab', value: 'goals', btn: '目標' });
    return items;
  }
  function primaryAction() {
    if (state.pendingEvent) return { label: '📣 出来事に対応する', action: 'open-event' };
    var m = Sim.nextMission(state);
    if (m) {
      if (m.check === 'build1' || m.check === 'shopcafe') return { label: '🏗️ 建設をはじめる', action: 'tab', value: 'build' };
      if (m.check === 'animals10' || m.check === 'species8' || m.check === 'aqua10') return { label: '🐾 生き物を迎える（区画をタップ）', action: 'hint-adopt' };
      if (m.check === 'staff6') return { label: '🧑‍🌾 スタッフを雇用する', action: 'tab', value: 'manage' };
    }
    return { label: '▶ 1日進める（高速）', action: 'advance-fast' };
  }
  function renderHome() {
    var m = Sim.nextMission(state);
    var rep = state.lastReport;
    var pa = primaryAction();
    var html = '';
    html += '<div class="card mission-card"><h2>🎯 今日やること</h2>';
    if (m) html += '<div class="mission-text">' + m.icon + ' ' + esc(m.text) + '</div>' +
      '<div class="mission-reward">達成報酬 +' + m.reward + '万円</div>';
    else html += '<div class="mission-text">👑 全ミッション達成！ 自由に園を育てよう</div>';
    html += '<div style="height:10px"></div><button class="btn accent big" data-action="' + pa.action + '"' +
      (pa.value ? ' data-value="' + pa.value + '"' : '') + '>' + pa.label + '</button></div>';

    html += '<div class="card"><h2>📋 チェックリスト</h2><ul class="checklist">';
    checklistItems().forEach(function (it) {
      html += '<li class="' + (it.bad ? 'bad' : it.good ? 'good' : '') + '"><span>' + it.icon + '</span>' +
        '<span class="grow">' + esc(it.text) + '</span>' +
        (it.btn ? '<button class="btn small ghost" data-action="' + it.action + '"' +
          (it.value ? ' data-value="' + it.value + '"' : '') + '>' + it.btn + '</button>' : '') + '</li>';
    });
    html += '</ul></div>';

    html += '<div class="card"><h2>🌳 園の様子</h2><div class="stat-grid">' +
      statBox('🐾', state.animals.length + '頭', '生き物') +
      statBox('🌈', Object.keys(Sim.speciesPresent(state)).length + '種', '種類') +
      statBox('😊', Math.round(Sim.avgHappy(state)), '平均幸福度') +
      statBox('⭐', Math.round(state.reputation), '評判') +
      statBox('✨', Math.round(state.cleanliness), '清潔さ') +
      statBox('🌏', Math.floor(state.conservation), '保全スコア') +
      '</div>';
    if (rep) {
      html += '<h3>昨日の決算（' + rep.day + '日目）</h3>' +
        '<div class="hint-text">来園者 ' + rep.visitors.toLocaleString() + '人 ／ 満足度 ' + rep.satisfaction +
        ' ／ 混雑 ' + rep.crowd + '%</div>' +
        '<table class="ledger"><tr><td>収入（入園料 ' + rep.ticketIncome + ' ＋ 店舗 ' + rep.shopIncome + '）</td><td class="pos">' + fmtSigned(rep.income) + '</td></tr>' +
        '<tr><td>支出（餌 ' + rep.foodCost + ' ＋ 人件費 ' + rep.wage + ' ＋ 維持等 ' + rep.upkeep + '）</td><td class="neg">-' + rep.expense + '万円</td></tr>' +
        '<tr><td><b>利益</b></td><td class="' + (rep.profit >= 0 ? 'pos' : 'neg') + '">' + fmtSigned(rep.profit) + '</td></tr></table>';
    } else {
      html += '<p class="hint-text">まだ初日です。区画をタップして生き物を迎えたり、空き区画に新しい展示を建ててみましょう。</p>';
    }
    html += '</div>';

    html += '<div class="card"><h2>📰 園のニュース</h2>' + logHtml(6) + '</div>';
    return html;
  }
  function statBox(icon, val, lab) {
    return '<div class="stat-box"><div class="ic">' + icon + '</div><div class="val">' + val +
      '</div><div class="lab">' + lab + '</div></div>';
  }
  function logHtml(n) {
    if (!state.log.length) return '<p class="hint-text">まだニュースはありません。</p>';
    return '<ul class="log-list">' + state.log.slice(0, n).map(function (l) {
      return '<li><span>' + l.icon + '</span><span class="grow" style="flex:1">' + esc(l.text) +
        '</span><span class="d">' + l.day + '日目</span></li>';
    }).join('') + '</ul>';
  }

  // ---------- 建設 ----------
  function renderBuild() {
    var html = '<div class="section-title">🏗️ 建設する施設を選んで、空き区画をタップ</div>';
    html += '<div class="chip-row">' +
      [['all', 'すべて'], ['exhibit', '🐾 展示区画'], ['service', '🛍️ 施設']].map(function (f) {
        return '<button class="chip' + (buildFilter === f[0] ? ' active' : '') +
          '" data-action="build-filter" data-value="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div>';
    html += '<div class="catalog">';
    Object.keys(DATA.FACILITIES).forEach(function (type) {
      var f = DATA.FACILITIES[type];
      if (buildFilter !== 'all' && f.kind !== buildFilter) return;
      var unlocked = Sim.isUnlocked(state, f);
      var count = Sim.facilityCount(state, type);
      html += '<button class="cat-card' + (buildSelection === type ? ' selected' : '') + (unlocked ? '' : ' locked') +
        '" data-action="build-select" data-value="' + type + '">' +
        (unlocked ? '' : '<span class="lock-badge">🔒 評判' + (f.unlock.rep || 0) + '〜</span>') +
        '<span class="ic">' + f.icon + '</span><span class="nm">' + f.name + (count ? '（' + count + '）' : '') + '</span>' +
        '<span class="desc">' + f.desc + (f.kind === 'exhibit' ? ' 定員' + f.cap + '頭。' : '') + '</span>' +
        '<span class="cost">' + f.cost + '万円 <small>維持 ' + f.upkeep + '万円/日</small></span></button>';
    });
    html += '</div>';
    html += '<p class="hint-text" style="margin-top:10px">💡 建てた区画をタップすると、拡張（Lvアップ）・エンリッチメント追加・撤去・生き物の受け入れができます。評判と研究が上がると新しい施設が解禁されます。</p>';
    return html;
  }

  // ---------- 生き物一覧 ----------
  function renderAnimals() {
    var html = '<div class="section-title">🐾 生き物たち（' + state.animals.length + '頭）</div>';
    html += '<div class="chip-row">' +
      [['all', 'すべて'], ['land', '🌿 陸上'], ['aqua', '🌊 水生'], ['attention', '⚠️ 要注意']].map(function (f) {
        return '<button class="chip' + (animalFilter === f[0] ? ' active' : '') +
          '" data-action="animal-filter" data-value="' + f[0] + '">' + f[1] + '</button>';
      }).join('') + '</div>';
    var list = state.animals.slice().sort(function (a, b) { return a.happy - b.happy; });
    var shown = 0;
    list.forEach(function (a) {
      var sp = DATA.speciesById[a.species];
      var aqua = Sim.isAquatic(sp);
      if (animalFilter === 'land' && aqua) return;
      if (animalFilter === 'aqua' && !aqua) return;
      if (animalFilter === 'attention' && a.happy >= 50 && a.health >= 50) return;
      shown++;
      var plot = state.plots[a.plot];
      html += '<button class="animal-row" data-action="open-animal" data-value="' + a.id + '">' +
        '<span class="ic">' + sp.icon + '</span>' +
        '<span class="info"><span class="nm">' + esc(a.name) + '</span> <span class="sub">' +
        (a.sex === 'f' ? '♀' : '♂') + ' ' + Math.floor(a.ageDays / 365) + '歳' + (a.pregnant ? ' 🤰' : '') + '</span>' +
        '<div class="sub">' + sp.name + ' ／ ' + DATA.FACILITIES[plot.type].name + '</div></span>' +
        '<span class="mini-bar"><div class="lab">😊 ' + Math.round(a.happy) + '</div><div class="bar"><i class="' +
        barClass(a.happy) + '" style="width:' + Math.round(a.happy) + '%"></i></div>' +
        '<div class="lab">❤️ ' + Math.round(a.health) + '</div><div class="bar"><i class="pink" style="width:' +
        Math.round(a.health) + '%"></i></div></span></button>';
    });
    if (!shown) html += '<div class="card"><p class="hint-text">該当する生き物はいません。区画をタップして新しい仲間を迎えましょう。</p></div>';
    html += '<p class="hint-text">💡 幸福度が高いペアは繁殖することがあります。広さ・エンリッチメント・餌の質・スタッフの充足が幸福度を決めます。</p>';
    return html;
  }

  // ---------- 運営 ----------
  function segHtml(action, options, current, cols) {
    return '<div class="seg c' + cols + '">' + options.map(function (o) {
      return '<button class="' + (String(current) === String(o[0]) ? 'active' : '') +
        '" data-action="' + action + '" data-value="' + o[0] + '">' + o[1] +
        (o[2] ? '<small>' + o[2] + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function renderManage() {
    var html = '<div class="card"><h2>🎟️ 入園料</h2>' +
      '<div class="stepper"><button data-action="ticket" data-value="-100" aria-label="値下げ">−</button>' +
      '<div class="val">' + state.ticket.toLocaleString() + '円<small>安いと来園者増・高いと収入増（満足度は下がる）</small></div>' +
      '<button data-action="ticket" data-value="100" aria-label="値上げ">＋</button></div>' +
      '<input type="range" min="400" max="4000" step="100" value="' + state.ticket + '" data-action-input="ticket-range" aria-label="入園料スライダー"></div>';

    html += '<div class="card"><h2>🌿 飼育方針</h2>' +
      '<div class="policy-label">🍽️ 餌の質 <small>幸福度と健康に効く</small></div>' +
      segHtml('policy-food', [[0, '節約', '餌代-35%'], [1, '標準', ''], [2, '上質', '餌代+45%']], state.policy.food, 3) +
      '<div class="policy-label">🧩 エンリッチメント予算 <small>遊び・隠れ場所などの工夫</small></div>' +
      segHtml('policy-enrich', [[0, 'なし', ''], [1, '標準', ''], [2, '手厚く', '幸福度UP']], state.policy.enrich, 3) +
      '<div class="policy-label">📣 宣伝費 <small>来園者が増える</small></div>' +
      segHtml('policy-marketing', [[0, 'なし', '0万円/日'], [1, '少し', '2万円/日'], [2, 'しっかり', '5万円/日'], [3, '全力', '10万円/日']], state.policy.marketing, 4) +
      '<div class="policy-label">🔬 研究方針</div>' +
      segHtml('policy-research', [['welfare', '💚 福祉', '幸福度+'], ['research', '🔬 研究', '研究pt+'], ['conservation', '🌏 保全', '繁殖・保全+']], state.policy.researchFocus, 3) +
      '</div>';

    html += '<div class="card"><h2>🧑‍🤝‍🧑 スタッフ</h2>';
    Object.keys(DATA.STAFF).forEach(function (role) {
      var def = DATA.STAFF[role];
      html += '<div class="staff-row"><span class="ic">' + def.icon + '</span>' +
        '<div class="info"><div class="nm">' + def.name + ' <span class="sub">研修Lv' + state.staffLevel[role] + '</span></div>' +
        '<div class="sub">' + def.desc + ' 給料' + def.wage + '万円/日</div></div>' +
        '<button class="icon-btn" data-action="fire" data-value="' + role + '" ' + (state.staff[role] ? '' : 'disabled') + ' aria-label="減らす">−</button>' +
        '<div class="cnt">' + state.staff[role] + '人<small>採用' + def.hire + '万</small></div>' +
        '<button class="icon-btn" data-action="hire" data-value="' + role + '" aria-label="雇用する">＋</button>' +
        '<button class="btn small ghost" data-action="train" data-value="' + role + '">🎓研修<br>' + Sim.trainCost(state, role) + '万</button></div>';
    });
    var ratio = Sim.staffRatio(state);
    html += '<p class="hint-text">充足率：陸上 ' + Math.round(Math.min(1.6, ratio.land) * 100) + '%（' + ratio.landCount +
      '頭）／ 水生 ' + Math.round(Math.min(1.6, ratio.aqua) * 100) + '%（' + ratio.aquaCount + '頭）。100%前後が目安です。</p></div>';

    html += '<div class="card"><h2>📈 財務（直近30日）</h2>' +
      '<canvas id="financeChart" width="640" height="220" style="width:100%;height:auto"></canvas>';
    if (state.debt > 0) html += '<p class="hint-text">🏦 借入残高 ' + fmtMoney(state.debt) + '（利益から少しずつ返済中）</p>';
    if (state.ledger.length) {
      html += '<table class="ledger"><tr><th>日</th><th>来園者</th><th>収入</th><th>支出</th><th>利益</th></tr>' +
        state.ledger.slice(-7).reverse().map(function (r) {
          return '<tr><td>' + r.day + '日目</td><td>' + r.visitors.toLocaleString() + '人</td><td>' + r.income +
            '</td><td>' + r.expense + '</td><td class="' + (r.profit >= 0 ? 'pos' : 'neg') + '">' + fmtSigned(r.profit) + '</td></tr>';
        }).join('') + '</table>';
    } else html += '<p class="hint-text">まだ決算がありません。1日進むと記録されます。</p>';
    html += '</div>';
    return html;
  }
  function drawFinanceChart() {
    var cv = $('#financeChart');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var data = state.ledger.slice(-30);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fdf6e9'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (!data.length) {
      ctx.fillStyle = '#6b7d74'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('まだデータがありません', cv.width / 2, cv.height / 2);
      return;
    }
    var maxAbs = Math.max(10, Math.max.apply(null, data.map(function (r) { return Math.abs(r.profit); })));
    var maxVis = Math.max(50, Math.max.apply(null, data.map(function (r) { return r.visitors; })));
    var bw = cv.width / 30, midY = cv.height * 0.58, scale = (cv.height * 0.42) / maxAbs;
    ctx.strokeStyle = '#c9d6c4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(cv.width, midY); ctx.stroke();
    data.forEach(function (r, i) {
      var x = i * bw + 2, h = Math.abs(r.profit) * scale;
      ctx.fillStyle = r.profit >= 0 ? '#3ba272' : '#d9534f';
      if (r.profit >= 0) ctx.fillRect(x, midY - h, bw - 4, h);
      else ctx.fillRect(x, midY, bw - 4, h);
    });
    ctx.strokeStyle = '#2f96c4'; ctx.lineWidth = 3; ctx.beginPath();
    data.forEach(function (r, i) {
      var x = i * bw + bw / 2, y = cv.height - 14 - (r.visitors / maxVis) * (cv.height - 44);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#2e7d5b'; ctx.fillText('■ 1日の利益（万円）', 10, 24);
    ctx.fillStyle = '#2f96c4'; ctx.fillText('― 来園者数', 240, 24);
  }

  // ---------- 目標 ----------
  function renderGoals() {
    var stars = Sim.rankStars(state);
    var html = '<div class="card" style="text-align:center"><h2>🏆 施設ランク</h2>' +
      '<div class="stars">' + '★'.repeat(stars) + '<span class="off">' + '★'.repeat(5 - stars) + '</span></div>' +
      '<p class="hint-text">評判・種類の多さ・保全スコア・頭数で上がります。累計来園者 ' +
      state.stats.visitorsTotal.toLocaleString() + '人 ／ 誕生 ' + state.stats.babies + '頭</p></div>';
    html += '<div class="card"><h2>🎯 ミッション</h2>';
    DATA.MISSIONS.forEach(function (m) {
      var done = state.missionsDone.indexOf(m.id) >= 0;
      html += '<div class="mission-row' + (done ? ' done' : '') + '"><span>' + (done ? '✅' : m.icon) +
        '</span><span class="grow">' + esc(m.text) + '</span><span class="rw">+' + m.reward + '万円</span></div>';
    });
    html += '</div><div class="card"><h2>🏅 実績</h2>';
    DATA.ACHIEVEMENTS.forEach(function (a) {
      var got = state.achievements.indexOf(a.id) >= 0;
      html += '<div class="mission-row' + (got ? '' : ' done') + '"><span>' + (got ? a.icon : '🔒') +
        '</span><span class="grow">' + esc(a.name) + '<div class="hint-text">' + esc(a.desc) + '</div></span></div>';
    });
    html += '</div>';
    html += '<div class="card"><h2>⚙️ 設定・セーブ</h2>' +
      '<div class="action-row">' +
      '<button class="btn ghost" data-action="open-settings">💾 セーブ管理</button>' +
      '<button class="btn ghost" data-action="tutorial-open">🎓 チュートリアル</button></div>' +
      '<div class="action-row">' +
      '<button class="btn ghost" data-action="help">📖 遊び方・用語</button>' +
      '<button class="btn ghost" data-action="sound">🔊 音 ' + (window.ParkAudio.isMuted() ? 'OFF' : 'ON') + '</button></div>' +
      '<label class="policy-label">🔈 音量</label>' +
      '<input type="range" min="0" max="100" value="' + Math.round(window.ParkAudio.getVolume() * 100) +
      '" data-action-input="volume" aria-label="音量"></div>';
    html += '<div class="card"><h2>📰 すべてのニュース</h2>' + logHtml(30) + '</div>';
    return html;
  }

  function renderPanel() {
    var html = currentTab === 'home' ? renderHome()
      : currentTab === 'build' ? renderBuild()
      : currentTab === 'animals' ? renderAnimals()
      : currentTab === 'manage' ? renderManage()
      : renderGoals();
    $('#panelContent').innerHTML = html;
    document.querySelectorAll('#tabs .tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.value === currentTab);
      if (t.setAttribute) t.setAttribute('aria-selected', t.dataset.value === currentTab ? 'true' : 'false');
    });
    if (currentTab === 'manage') drawFinanceChart();
  }
  function refresh() { renderHeader(); renderPanel(); }

  // ---------- シート（詳細画面） ----------
  function openSheet(html) {
    $('#sheetContent').innerHTML = html;
    $('#sheetBackdrop').hidden = false;
  }
  function closeSheet() {
    $('#sheetBackdrop').hidden = true;
    sheetAnimalId = null;
    if (renderer) renderer.setSelected(-1);
    selectedPlot = -1;
  }
  function sheetOpen() { return !$('#sheetBackdrop').hidden; }

  function openPlotSheet(plotId) {
    selectedPlot = plotId;
    if (renderer) renderer.setSelected(plotId);
    var plot = state.plots[plotId];
    if (!plot.type) {
      openSheet('<div class="sheet-hero"><div class="ic">🌱</div><div><h2>空き区画</h2>' +
        '<div class="sub">ここに新しい展示や施設を建てられます</div></div></div>' +
        '<button class="btn accent big" data-action="goto-build">🏗️ 建設メニューへ</button>' +
        '<p class="hint-text" style="margin-top:10px">展示区画を増やすと迎えられる生き物が増え、種類が増えるほど来園者と評判が伸びます。</p>');
      return;
    }
    var f = DATA.FACILITIES[plot.type];
    var animals = Sim.plotAnimals(state, plotId);
    var html = '<div class="sheet-hero"><div class="ic">' + f.icon + '</div><div><h2>' + f.name +
      ' <span class="sub">Lv' + plot.level + '</span></h2><div class="sub">' + f.desc + '<br>維持費 ' +
      (Math.round(f.upkeep * (0.8 + 0.35 * (plot.level - 1)) * 10) / 10) + '万円/日' +
      (f.kind === 'exhibit' ? ' ／ 定員 ' + animals.length + '/' + Sim.plotCapacity(state, plot) + '頭' +
        ' ／ エンリッチメント Lv' + plot.enrich : '') + '</div></div></div>';

    if (f.kind === 'exhibit') {
      if (animals.length) {
        html += '<div class="section-title">ここで暮らす生き物</div>';
        animals.forEach(function (a) {
          var sp = DATA.speciesById[a.species];
          html += '<button class="animal-row" data-action="open-animal" data-value="' + a.id + '">' +
            '<span class="ic">' + sp.icon + '</span><span class="info"><span class="nm">' + esc(a.name) +
            '</span><div class="sub">' + sp.name + ' ' + (a.sex === 'f' ? '♀' : '♂') + ' ' +
            Math.floor(a.ageDays / 365) + '歳</div></span>' +
            '<span class="mini-bar"><div class="lab">😊 ' + Math.round(a.happy) + '</div><div class="bar"><i class="' +
            barClass(a.happy) + '" style="width:' + Math.round(a.happy) + '%"></i></div></span></button>';
        });
      } else html += '<p class="hint-text">まだ生き物がいません。下から迎えましょう。</p>';

      html += '<div class="section-title">🐾 新しい仲間を迎える</div><div class="catalog">';
      DATA.SPECIES.filter(function (sp) { return sp.habitat.indexOf(plot.type) >= 0; })
        .sort(function (a, b) { return b.pop - a.pop; })
        .forEach(function (sp) {
          var unlocked = Sim.isUnlocked(state, sp);
          var full = animals.length >= Sim.plotCapacity(state, plot);
          html += '<button class="cat-card' + (unlocked ? '' : ' locked') + '" data-action="adopt" data-value="' +
            sp.id + '" data-plot="' + plotId + '"' + (unlocked && !full ? '' : ' disabled') + '>' +
            (unlocked ? '' : '<span class="lock-badge">🔒 評判' + (sp.unlock.rep || 0) + '〜</span>') +
            '<span class="ic">' + sp.icon + '</span><span class="nm">' + sp.name + '</span>' +
            '<span class="desc">人気' + sp.pop + ' ／ ' + sp.cons + ' ／ ' +
            (sp.social === 'group' ? '群れ向き' : sp.social === 'pair' ? 'ペア向き' : '単独向き') + '</span>' +
            '<span class="cost">' + sp.cost + '万円 <small>餌 ' + sp.food + '万円/日</small></span></button>';
        });
      html += '</div>';
    }

    html += '<div class="action-row">';
    if (plot.level < 3) html += '<button class="btn primary" data-action="upgrade" data-value="' + plotId +
      '">⬆️ 拡張 Lv' + (plot.level + 1) + '（' + Sim.upgradeCost(plot) + '万円）</button>';
    if (f.kind === 'exhibit' && plot.enrich < 3)
      html += '<button class="btn ghost" data-action="enrich" data-value="' + plotId +
        '">🧩 エンリッチメント（' + Sim.enrichCost(plot) + '万円）</button>';
    html += '<button class="btn danger" data-action="demolish" data-value="' + plotId + '">🚧 撤去</button></div>';
    if (f.kind === 'exhibit')
      html += '<p class="hint-text" style="margin-top:8px">💡 拡張で定員が増え、エンリッチメントで幸福度が上がります。生き物がいる区画は撤去できません。</p>';
    openSheet(html);
  }

  function openAnimalSheet(animalId) {
    var a = state.animals.filter(function (x) { return x.id === animalId; })[0];
    if (!a) return;
    sheetAnimalId = animalId;
    selectedPlot = a.plot;
    if (renderer) renderer.setSelected(a.plot);
    var sp = DATA.speciesById[a.species];
    var plot = state.plots[a.plot];
    var ageY = Math.floor(a.ageDays / 365);
    var html = '<div class="sheet-hero"><div class="ic">' + sp.icon + '</div><div><h2>' + esc(a.name) +
      '</h2><div class="sub">' + sp.name + ' ' + (a.sex === 'f' ? '♀ メス' : '♂ オス') + ' ／ ' + ageY + '歳' +
      (a.born ? ' ／ この園生まれ' : '') + (a.pregnant ? ' ／ 🤰 妊娠中' : '') +
      '<br>' + DATA.FACILITIES[plot.type].name + 'で暮らしています ／ 保全状況：' + sp.cons + '</div></div></div>';
    html += '<div class="card" style="margin-bottom:0">' +
      barRow('😊 幸福度', a.happy) + barRow('❤️ 健康', a.health, 'pink') +
      barRow('🍽️ 空腹感', a.hunger, a.hunger > 65 ? 'low' : 'mid') +
      barRow('💢 ストレス', a.stress, a.stress > 60 ? 'low' : 'blue') + '</div>';
    html += '<div class="fact-box"><b>なぜ？</b> ' + esc(sp.fact) + '</div>';
    var target = Sim.welfareTarget(state, a);
    html += '<p class="hint-text">この子の幸福度は今後 <b>' + Math.round(target) + '</b> 前後に落ち着く見込みです。' +
      '広さ（定員' + Sim.plotCapacity(state, plot) + '頭中' + Sim.plotAnimals(state, a.plot).length + '頭）・' +
      'エンリッチメントLv' + plot.enrich + '・餌の質・スタッフ充足・仲間の数で決まります。</p>';
    // 引っ越し先
    var dests = state.plots.filter(function (p) {
      return p.id !== a.plot && p.type && sp.habitat.indexOf(p.type) >= 0 &&
        Sim.plotAnimals(state, p.id).length < Sim.plotCapacity(state, p);
    });
    if (dests.length) {
      html += '<div class="section-title">🚚 引っ越し</div><div class="chip-row">' +
        dests.map(function (p) {
          return '<button class="chip" data-action="move-animal" data-value="' + p.id + '">' +
            DATA.FACILITIES[p.type].icon + ' ' + DATA.FACILITIES[p.type].name + 'へ</button>';
        }).join('') + '</div>';
    }
    html += '<div class="section-title">✏️ 名前を変える</div>' +
      '<input class="name-input" id="renameInput" value="' + esc(a.name) + '" maxlength="12">' +
      '<div class="action-row"><button class="btn primary" data-action="rename">名前を決める</button>' +
      '<button class="btn ghost" data-action="back-plot" data-value="' + a.plot + '">区画に戻る</button></div>';
    openSheet(html);
  }

  function openEventSheet() {
    if (!state.pendingEvent) return;
    var ev = DATA.EVENTS.filter(function (e) { return e.id === state.pendingEvent; })[0];
    if (!ev) return;
    eventShownFor = state.pendingEvent + ':' + state.stats.eventsSeen;
    window.ParkAudio.se('event');
    openSheet('<div class="sheet-hero"><div class="ic">' + ev.icon + '</div><div><h2>' + esc(ev.title) +
      '</h2><div class="sub">園で起きた出来事です。どう対応しますか？</div></div></div>' +
      '<p style="font-size:14.5px;line-height:1.75;margin:0">' + esc(ev.text) + '</p>' +
      '<div class="event-choices">' + ev.choices.map(function (c, i) {
        return '<button class="btn ' + (i === 0 ? 'accent' : 'ghost') + ' big" data-action="event-choice" data-value="' +
          i + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      '<p class="hint-text" style="margin-top:10px">あとで対応することもできます（ホームの「今日やること」から開けます）。</p>');
  }

  function openHelp() {
    openSheet('<div class="sheet-hero"><div class="ic">📖</div><div><h2>遊び方・用語</h2>' +
      '<div class="sub">いきものパーク経営記 ' + VERSION + '</div></div></div>' +
      '<div class="fact-box"><b>目的</b> 生き物の福祉を守りながら、来園者に喜んでもらい、施設ランク★★★★★を目指します。' +
      '儲けるだけでも、福祉だけでも評判は伸びません。バランスが鍵です。</div>' +
      '<h3>基本の流れ</h3><p class="hint-text">①空き区画に展示を建てる → ②区画をタップして生き物を迎える → ' +
      '③スタッフと餌・エンリッチメントで幸福度を保つ → ④入園料と宣伝で来園者を増やす → ⑤利益で拡張・新種解禁。</p>' +
      '<h3>用語</h3><p class="hint-text">' +
      '😊<b>幸福度</b>：広さ・エンリッチメント・餌の質・スタッフ・仲間で決まる。繁殖と評判に効く。<br>' +
      '⭐<b>評判</b>：来園者の満足度で上下する。新種・新施設の解禁条件。<br>' +
      '🔬<b>研究</b>：解説員・研究棟・種類の多さでたまる。珍しい生き物の解禁に必要。<br>' +
      '🌏<b>保全スコア</b>：絶滅危惧種を幸せに飼育・繁殖させると上がる。<br>' +
      '🧩<b>エンリッチメント</b>：遊具・隠れ場所・餌の工夫など、生き物の暮らしを豊かにする取り組み。<br>' +
      '✨<b>清潔さ</b>：来園者が増えるほど汚れる。清掃スタッフで保つ。</p>' +
      '<h3>コツ</h3><p class="hint-text">・種類を増やすほど来園者が増えます。同じ種ばかりより多様に。<br>' +
      '・混雑しすぎると満足度が下がります。休憩所・カフェ・展示の拡張で受け止めましょう。<br>' +
      '・資金が尽きても融資や補助金で続けられます。焦らず立て直しましょう。<br>' +
      '・セーブは自動です。目標タブの「セーブ管理」から書き出し・読み込みもできます。</p>');
  }

  function openSettings() {
    openSheet('<div class="sheet-hero"><div class="ic">💾</div><div><h2>セーブ管理</h2>' +
      '<div class="sub">セーブはこのブラウザに自動保存されます</div></div></div>' +
      '<div class="section-title">書き出し（バックアップ）</div>' +
      '<textarea class="save-box" id="exportBox" readonly>' + esc(Sim.serialize(state)) + '</textarea>' +
      '<div class="action-row"><button class="btn primary" data-action="export-download">⬇️ ファイルに保存</button>' +
      '<button class="btn ghost" data-action="export-copy">📋 コピー</button></div>' +
      '<div class="section-title">読み込み</div>' +
      '<textarea class="save-box" id="importBox" placeholder="書き出したデータを貼り付け"></textarea>' +
      '<div class="action-row"><button class="btn primary" data-action="import-paste">⬆️ 貼り付けから読み込む</button>' +
      '<label class="btn ghost" style="cursor:pointer">📂 ファイルから<input type="file" id="importFile" accept=".json,.txt" hidden></label></div>' +
      '<div class="section-title">はじめから</div>' +
      '<button class="btn danger big" data-action="reset-game">🗑️ データを消して最初から始める</button>' +
      '<p class="hint-text" style="margin-top:8px">リセットすると今の園は消えます。先に書き出しておくと安心です。</p>');
    var fileInput = $('#importFile');
    if (fileInput) fileInput.addEventListener('change', function () {
      var file = fileInput.files[0];
      if (!file) return;
      file.text().then(function (text) { importSave(text); });
    });
  }
  function importSave(text) {
    try {
      state = Sim.migrate(text);
      closeSheet(); refresh(); save();
      toast('✅ セーブデータを読み込みました');
      window.ParkAudio.se('decide');
    } catch (e) {
      toast('⚠️ 読み込めませんでした。データを確認してください');
      window.ParkAudio.se('error');
    }
  }

  // ---------- チュートリアル ----------
  var TUTORIAL = [
    { icon: '🦁', title: 'ようこそ、いきものパークへ！', text: 'あなたは動物園と水族館が一体になった施設の園長です。生き物の福祉を守りながら、来園者に喜んでもらい、施設ランク★★★★★を目指しましょう。' },
    { icon: '🗺️', title: 'マップを見てみよう', text: '区画の中で生き物が実際に歩いたり泳いだりしています。区画や生き物をタップすると詳細が開きます。来園者は人気の区画に集まります。' },
    { icon: '🏗️', title: '建てて、迎えよう', text: '「建設」タブで施設を選んで空き区画をタップすると建てられます。建てた区画をタップすると、そこで暮らせる生き物を迎えられます。種類が増えるほど来園者が増えます。' },
    { icon: '😊', title: '幸福度がすべての鍵', text: '広さ・エンリッチメント・餌の質・スタッフが足りると幸福度が上がり、繁殖や評判につながります。福祉を無視すると評判が落ちていきます。' },
    { icon: '🎯', title: '迷ったら「今日やること」', text: 'ホームの一番大きなボタンが、次の一手を教えてくれます。まずはミッションを1つ達成してみましょう。セーブは自動なので、安心して遊んでください。' }
  ];
  function showTutorial(step) {
    tutorialStep = step;
    var t = TUTORIAL[step];
    $('#tutorialBody').innerHTML = '<div class="ic">' + t.icon + '</div><h2>' + t.title + '</h2><p>' + t.text + '</p>';
    $('#tutorialNext').textContent = step === TUTORIAL.length - 1 ? 'はじめる！' : '次へ';
    $('#tutorialDots').innerHTML = TUTORIAL.map(function (_, i) {
      return '<i class="' + (i === step ? 'on' : '') + '"></i>';
    }).join('');
    $('#tutorial').hidden = false;
  }
  function endTutorial() {
    $('#tutorial').hidden = true;
    state.tutorialSeen = true;
    try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch (e) {}
    saveSoon();
  }

  // ---------- 時間進行 ----------
  var lastTick = Date.now();
  function tick() {
    var now = Date.now();
    var dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;
    if (speed > 0 && !sheetOpen() && $('#tutorial').hidden) {
      state.hour += dt * speed / 2.4; // 1倍速で1日(10時間)≈24秒
      if (state.hour >= 19) {
        var report = Sim.advanceDay(state);
        if (report.births > 0) { window.ParkAudio.se('baby'); toast('👶 赤ちゃんが生まれました！'); }
        else if (report.profit >= 20) { window.ParkAudio.se('money'); }
        refresh(); saveSoon();
        if (state.pendingEvent && eventShownFor !== state.pendingEvent + ':' + state.stats.eventsSeen) openEventSheet();
      } else {
        renderHeader();
      }
    }
  }

  // ---------- アクション ----------
  function afterAction(result, se) {
    if (result.ok) {
      toast('✅ ' + result.msg);
      window.ParkAudio.se(se || 'decide');
      refresh(); saveSoon();
    } else {
      toast('⚠️ ' + result.msg);
      window.ParkAudio.se('error');
    }
    return result.ok;
  }
  function onMapTap(hit) {
    startAudio();
    if (buildSelection) {
      if (hit.kind === 'plot' && !state.plots[hit.plot].type) {
        var type = buildSelection;
        var result = Sim.build(state, hit.plot, type);
        if (afterAction(result, 'build')) {
          buildSelection = null;
          renderer.setBuildMode(false);
          $('#mapHint').hidden = true;
          openPlotSheet(hit.plot);
        }
        return;
      }
      toast('⚠️ 空き区画をタップしてください（上の表示をタップでやめられます）');
      window.ParkAudio.se('error');
      return;
    }
    window.ParkAudio.se('tap');
    if (hit.kind === 'animal') openAnimalSheet(hit.animal.id);
    else openPlotSheet(hit.plot);
  }
  function startAudio() {
    if (!audioStarted) { audioStarted = window.ParkAudio.start(); }
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    startAudio();
    if (ev.target.id === 'sheetBackdrop') { closeSheet(); return; }
    if (!el) return;
    var action = el.dataset.action, value = el.dataset.value;
    switch (action) {
      case 'tab': currentTab = value; window.ParkAudio.se('tap'); renderPanel(); break;
      case 'speed': speed = Number(value); renderHeader(); window.ParkAudio.se('tap'); break;
      case 'sound': {
        var muted = window.ParkAudio.setMuted(!window.ParkAudio.isMuted());
        $('#soundBtn').textContent = muted ? '🔇' : '🔊';
        toast(muted ? '🔇 音をオフにしました' : '🔊 音をオンにしました');
        if (currentTab === 'goals') renderPanel();
        break; }
      case 'fullscreen': {
        var doc = document;
        if (doc.fullscreenElement) { doc.exitFullscreen().catch(function () {}); }
        else if (doc.documentElement.requestFullscreen) {
          doc.documentElement.requestFullscreen().then(function () {
            if (screen.orientation && screen.orientation.lock)
              screen.orientation.lock('landscape').catch(function () {});
            setTimeout(function () { if (renderer) renderer.resize(); }, 350);
          }).catch(function () { toast('この環境では全画面にできませんでした'); });
        } else toast('この環境では全画面にできませんでした');
        break; }
      case 'help': openHelp(); break;
      case 'close-sheet': closeSheet(); break;
      case 'open-event': openEventSheet(); break;
      case 'event-choice': {
        var r = Sim.applyEventChoice(state, Number(value));
        closeSheet();
        if (r.ok) { toast('📣 ' + r.msg, 5200); window.ParkAudio.se('decide'); refresh(); saveSoon(); }
        break; }
      case 'hint-adopt': toast('🗺️ マップの展示区画をタップすると、生き物を迎えられます', 4200); break;
      case 'advance-fast':
        speed = 3; renderHeader();
        toast('⏩ 高速で進めます（止めるときは⏸）');
        break;
      case 'build-cancel':
        buildSelection = null; renderer.setBuildMode(false); $('#mapHint').hidden = true;
        toast('建設をやめました'); renderPanel();
        break;
      case 'goto-build': closeSheet(); currentTab = 'build'; renderPanel(); break;
      case 'build-filter': buildFilter = value; renderPanel(); break;
      case 'animal-filter': animalFilter = value; renderPanel(); break;
      case 'build-select': {
        var f = DATA.FACILITIES[value];
        if (!Sim.isUnlocked(state, f)) {
          toast('🔒 ' + f.name + 'は評判' + (f.unlock.rep || 0) +
            (f.unlock.research ? '・研究' + f.unlock.research : '') + 'で解禁されます');
          window.ParkAudio.se('error'); break;
        }
        if (buildSelection === value) {
          buildSelection = null; renderer.setBuildMode(false); $('#mapHint').hidden = true;
          toast('建設をやめました');
        } else {
          buildSelection = value; renderer.setBuildMode(true);
          var hint = $('#mapHint');
          hint.textContent = f.icon + ' ' + f.name + '：空き区画をタップ（✕でやめる）';
          hint.hidden = false;
          window.ParkAudio.se('tap');
        }
        renderPanel();
        break; }
      case 'adopt': {
        var res = Sim.adopt(state, Number(el.dataset.plot), value);
        if (afterAction(res, 'decide')) openPlotSheet(Number(el.dataset.plot));
        break; }
      case 'upgrade': if (afterAction(Sim.upgrade(state, Number(value)), 'build')) openPlotSheet(Number(value)); break;
      case 'enrich': if (afterAction(Sim.addEnrichment(state, Number(value)), 'decide')) openPlotSheet(Number(value)); break;
      case 'demolish': if (afterAction(Sim.demolish(state, Number(value)), 'build')) closeSheet(); break;
      case 'open-animal': openAnimalSheet(Number(value)); break;
      case 'back-plot': openPlotSheet(Number(value)); break;
      case 'move-animal': {
        var a = state.animals.filter(function (x) { return x.id === sheetAnimalId; })[0];
        if (a) {
          a.plot = Number(value);
          toast('🚚 ' + a.name + 'が引っ越しました');
          window.ParkAudio.se('splash');
          openAnimalSheet(a.id); refresh(); saveSoon();
        }
        break; }
      case 'rename': {
        var a2 = state.animals.filter(function (x) { return x.id === sheetAnimalId; })[0];
        var input = $('#renameInput');
        if (a2 && input && input.value.trim()) {
          a2.name = input.value.trim().slice(0, 12);
          toast('✏️ 名前を「' + a2.name + '」にしました');
          openAnimalSheet(a2.id); refresh(); saveSoon();
        }
        break; }
      case 'ticket':
        state.ticket = Math.max(400, Math.min(4000, state.ticket + Number(value)));
        window.ParkAudio.se('tap'); renderPanel(); saveSoon();
        break;
      case 'policy-food': state.policy.food = Number(value); afterPolicy(); break;
      case 'policy-enrich': state.policy.enrich = Number(value); afterPolicy(); break;
      case 'policy-marketing': state.policy.marketing = Number(value); afterPolicy(); break;
      case 'policy-research': state.policy.researchFocus = value; afterPolicy(); break;
      case 'hire': afterAction(Sim.hire(state, value), 'decide'); break;
      case 'train': afterAction(Sim.train(state, value), 'fanfare'); break;
      case 'fire': afterAction(Sim.fire(state, value), 'tap'); break;
      case 'open-settings': openSettings(); break;
      case 'export-download': {
        var blob = new Blob([Sim.serialize(state)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url; link.download = 'ikimono-park-save-day' + state.day + '.json';
        link.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        toast('⬇️ セーブファイルを保存しました');
        break; }
      case 'export-copy': {
        var box = $('#exportBox');
        box.select();
        if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(function () { toast('📋 コピーしました'); });
        else { document.execCommand('copy'); toast('📋 コピーしました'); }
        break; }
      case 'import-paste': importSave($('#importBox').value); break;
      case 'reset-game':
        if (confirm('本当に最初から始めますか？ 今の園のデータは消えます。')) {
          try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
          state = Sim.createGame(Date.now() % 2147483647);
          closeSheet(); currentTab = 'home'; refresh(); save();
          toast('🌱 新しい園が開園しました');
          window.ParkAudio.se('fanfare');
        }
        break;
      case 'tutorial-open': closeSheet(); showTutorial(0); break;
      case 'tutorial-next':
        window.ParkAudio.se('tap');
        if (tutorialStep >= TUTORIAL.length - 1) endTutorial();
        else showTutorial(tutorialStep + 1);
        break;
      case 'tutorial-skip': endTutorial(); break;
    }
  });
  function afterPolicy() { window.ParkAudio.se('decide'); renderPanel(); saveSoon(); }
  document.addEventListener('input', function (ev) {
    var kind = ev.target.dataset && ev.target.dataset.actionInput;
    if (kind === 'ticket-range') { state.ticket = Number(ev.target.value); renderPanel(); saveSoon(); }
    if (kind === 'volume') window.ParkAudio.setVolume(Number(ev.target.value) / 100);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { closeSheet(); }
    if (ev.key === ' ' && !sheetOpen()) { ev.preventDefault(); speed = speed === 0 ? 1 : 0; renderHeader(); }
  });
  window.addEventListener('resize', function () { if (renderer) renderer.resize(); });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { if (renderer) renderer.resize(); }, 300);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) save();
    lastTick = Date.now();
  });

  // ---------- 初期化 ----------
  function init() {
    var loaded = load();
    state = loaded.state;
    $('#versionLabel').textContent = VERSION;
    renderer = window.ParkRender.create($('#map'), function () { return state; }, onMapTap);
    renderer.start();
    refresh();
    setInterval(tick, 200);
    var tutorialSeen = state.tutorialSeen;
    try { tutorialSeen = tutorialSeen || localStorage.getItem(TUTORIAL_KEY) === '1'; } catch (e) {}
    if (loaded.existed) tutorialSeen = true; // 既存セーブには強制しない
    if (!tutorialSeen) showTutorial(0);
    else if (state.pendingEvent) setTimeout(openEventSheet, 600);
    if (window.innerHeight > window.innerWidth)
      setTimeout(function () { toast('📱 横画面にするとマップが大きく見えます（⛶で全画面）', 4200); }, 900);
    save();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
