/* いきものパーク経営記 - シミュレーション中核 (DOM非依存 / Nodeテスト可) */
(function (root) {
  'use strict';
  var DATA = root.ParkData || (typeof require !== 'undefined' ? require('./data.js') : null);
  var SAVE_VERSION = 3;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rng(state) { // mulberry32
    state.rngState = (state.rngState + 0x6D2B79F5) >>> 0;
    var t = state.rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(state, arr) { return arr[Math.floor(rng(state) * arr.length)]; }

  function createGame(seed) {
    var st = {
      version: SAVE_VERSION, day: 1, hour: 9, money: 520, debt: 0, lastLoanDay: -999,
      reputation: 35, research: 0, conservation: 0, cleanliness: 82,
      ticket: 1200,
      policy: { food: 1, enrich: 1, marketing: 0, researchFocus: 'welfare' }, // food/enrich 0..2, marketing 0..3
      staff: { keeper: 1, aqua: 1, vet: 0, educator: 0, cleaner: 1 },
      staffLevel: { keeper: 1, aqua: 1, vet: 1, educator: 1, cleaner: 1 },
      plots: [], animals: [], nextAnimalId: 1,
      weather: 'sunny', weatherDays: 2, buzz: 0, // SNS話題などの一時ブースト(残日数)
      ledger: [], log: [], missionsDone: [], achievements: [],
      stats: { visitorsTotal: 0, babies: 0, deaths: 0, eventsSeen: 0, bestProfit: 0 },
      pendingEvent: null, nextEventDay: 6, lastEventId: null, tutorialSeen: false,
      rngState: (seed || 20261230) >>> 0, lastReport: null, satisfaction: 62
    };
    for (var i = 0; i < 12; i++) st.plots.push({ id: i, type: null, level: 1, enrich: 0 });
    st.plots[0].type = 'grass'; st.plots[1].type = 'fresh'; st.plots[2].type = 'toilet'; st.plots[3].type = 'rest';
    addAnimal(st, 0, 'capybara', 'f', 3); addAnimal(st, 0, 'capybara', 'm', 4);
    addAnimal(st, 1, 'koi', 'f', 2); addAnimal(st, 1, 'koi', 'm', 3); addAnimal(st, 1, 'koi', 'f', 1);
    addAnimal(st, 1, 'axolotl', 'f', 1); addAnimal(st, 1, 'axolotl', 'm', 2);
    log(st, '🎉', 'いきものパークが開園しました。小さな園から、少しずつ育てていきましょう。');
    return st;
  }

  function log(st, icon, text) {
    st.log.unshift({ day: st.day, icon: icon, text: text });
    if (st.log.length > 80) st.log.length = 80;
  }

  function addAnimal(st, plotId, speciesId, sex, ageYears) {
    var sp = DATA.speciesById[speciesId];
    var used = st.animals.map(function (a) { return a.name; });
    var name = pick(st, DATA.NAMES), guard = 0;
    while (used.indexOf(name) >= 0 && guard++ < 30) name = pick(st, DATA.NAMES);
    if (used.indexOf(name) >= 0) name = name + '・' + st.nextAnimalId;
    var a = {
      id: st.nextAnimalId++, species: speciesId, plot: plotId, name: name,
      sex: sex || (rng(st) < 0.5 ? 'f' : 'm'),
      ageDays: Math.round((ageYears != null ? ageYears : 1 + rng(st) * 3) * 365),
      health: 82 + rng(st) * 14, happy: 66 + rng(st) * 14, hunger: 30 + rng(st) * 20,
      stress: 25 + rng(st) * 20, pregnant: 0, born: false
    };
    st.animals.push(a);
    return a;
  }

  function plotAnimals(st, plotId) { return st.animals.filter(function (a) { return a.plot === plotId; }); }
  function plotCapacity(st, plot) {
    var f = DATA.FACILITIES[plot.type];
    if (!f || f.kind !== 'exhibit') return 0;
    return Math.round(f.cap * (1 + 0.5 * (plot.level - 1)));
  }
  function isUnlocked(st, def) {
    if (!def || !def.unlock) return true;
    if (def.unlock.rep && st.reputation < def.unlock.rep) return false;
    if (def.unlock.research && st.research < def.unlock.research) return false;
    return true;
  }
  function facilityCount(st, type) { return st.plots.filter(function (p) { return p.type === type; }).length; }
  function facilityLevelSum(st, type) {
    return st.plots.filter(function (p) { return p.type === type; })
      .reduce(function (s, p) { return s + p.level; }, 0);
  }
  function speciesPresent(st) {
    var set = {};
    st.animals.forEach(function (a) { set[a.species] = (set[a.species] || 0) + 1; });
    return set;
  }
  function isAquatic(sp) { return ['fresh', 'reef', 'deep', 'jelly', 'pool'].some(function (h) { return sp.habitat.indexOf(h) >= 0; }) &&
    ['grass', 'forest', 'savanna', 'cold', 'aviary'].every(function (h) { return sp.habitat.indexOf(h) < 0; }); }

  function appeal(st) {
    var present = speciesPresent(st), total = 0;
    Object.keys(present).forEach(function (id) {
      var sp = DATA.speciesById[id];
      total += (sp.pop / 100) * (1 + 0.18 * Math.min(4, present[id] - 1));
    });
    return total;
  }
  function avgHappy(st) {
    if (!st.animals.length) return 0;
    return st.animals.reduce(function (s, a) { return s + a.happy; }, 0) / st.animals.length;
  }
  function staffRatio(st) {
    var land = 0, aqua = 0;
    st.animals.forEach(function (a) { if (isAquatic(DATA.speciesById[a.species])) aqua++; else land++; });
    var kEff = st.staff.keeper * (0.8 + 0.2 * st.staffLevel.keeper);
    var aEff = st.staff.aqua * (0.8 + 0.2 * st.staffLevel.aqua);
    return {
      land: land === 0 ? 1 : clamp(kEff / Math.max(0.6, land / 7), 0, 1.6),
      aqua: aqua === 0 ? 1 : clamp(aEff / Math.max(0.6, aqua / 9), 0, 1.6),
      landCount: land, aquaCount: aqua
    };
  }

  function welfareTarget(st, a) {
    var sp = DATA.speciesById[a.species], plot = st.plots[a.plot];
    var mates = plotAnimals(st, a.plot);
    var cap = Math.max(1, plotCapacity(st, plot));
    var space = clamp(1 - mates.length / (cap * 1.15), 0, 1); // 混み合うほど下がる
    var sameSpecies = mates.filter(function (m) { return m.species === a.species; }).length;
    var social = sp.social === 'group' ? clamp(sameSpecies / 3, 0.35, 1)
      : sp.social === 'pair' ? (sameSpecies >= 2 ? 1 : 0.55)
      : (sameSpecies <= 1 ? 1 : 0.45);
    var ratio = staffRatio(st);
    var staff = isAquatic(sp) ? ratio.aqua : ratio.land;
    var t = 20
      + space * 14
      + (plot.enrich * 6 + st.policy.enrich * 5)
      + st.policy.food * 7
      + clamp(staff, 0, 1.2) * 10
      + social * 8
      + (facilityCount(st, 'hospital') ? 3 : 0)
      + (st.policy.researchFocus === 'welfare' ? 3 : 0);
    return clamp(t, 5, 98);
  }

  function seasonOf(day) {
    var d = ((day - 1) % 365);
    if (d < 80) return 'spring'; if (d < 172) return 'summer';
    if (d < 264) return 'autumn'; return 'winter';
  }
  function dateLabel(st) {
    var year = Math.floor((st.day - 1) / 365) + 1;
    var d = ((st.day - 1) % 365);
    var month = Math.floor(d / 30.4) + 1; if (month > 12) month = 12;
    var dom = Math.floor(d - (month - 1) * 30.4) + 1;
    var seasons = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
    var dow = ['月', '火', '水', '木', '金', '土', '日'][(st.day - 1) % 7];
    return { year: year, month: month, dom: dom, dow: dow, season: seasons[seasonOf(st.day)],
      text: year + '年目 ' + month + '月' + dom + '日（' + dow + '）' + seasons[seasonOf(st.day)] };
  }
  function isWeekend(st) { var d = (st.day - 1) % 7; return d === 5 || d === 6; }

  function rankStars(st) {
    var score = st.reputation + Object.keys(speciesPresent(st)).length * 2.2 + st.conservation / 10 + st.animals.length * 0.35;
    if (score >= 165) return 5; if (score >= 128) return 4; if (score >= 94) return 3;
    if (score >= 62) return 2; return 1;
  }

  // ---------- プレイヤー操作 ----------
  function build(st, plotId, type) {
    var plot = st.plots[plotId], f = DATA.FACILITIES[type];
    if (!plot || !f) return { ok: false, msg: '建てられません' };
    if (plot.type) return { ok: false, msg: 'すでに施設があります' };
    if (!isUnlocked(st, f)) return { ok: false, msg: 'まだ解禁されていません（評判' + (f.unlock.rep || 0) + '〜）' };
    if (st.money < f.cost) return { ok: false, msg: '資金が足りません（' + f.cost + '万円必要）' };
    st.money -= f.cost; plot.type = type; plot.level = 1; plot.enrich = 0;
    log(st, f.icon, f.name + 'を建設しました（-' + f.cost + '万円）');
    checkMissions(st);
    return { ok: true, msg: f.name + 'を建設しました' };
  }
  function upgradeCost(plot) { var f = DATA.FACILITIES[plot.type]; return Math.round(f.cost * 0.7 * plot.level); }
  function upgrade(st, plotId) {
    var plot = st.plots[plotId];
    if (!plot || !plot.type) return { ok: false, msg: '施設がありません' };
    if (plot.level >= 3) return { ok: false, msg: 'すでに最大レベルです' };
    var cost = upgradeCost(plot);
    if (st.money < cost) return { ok: false, msg: '資金が足りません（' + cost + '万円必要）' };
    st.money -= cost; plot.level++;
    log(st, '⬆️', DATA.FACILITIES[plot.type].name + 'をLv' + plot.level + 'に拡張しました');
    return { ok: true, msg: 'Lv' + plot.level + 'になりました' };
  }
  function enrichCost(plot) { return 25 + plot.enrich * 25; }
  function addEnrichment(st, plotId) {
    var plot = st.plots[plotId];
    if (!plot || !plot.type || DATA.FACILITIES[plot.type].kind !== 'exhibit') return { ok: false, msg: '展示区画だけに設置できます' };
    if (plot.enrich >= 3) return { ok: false, msg: 'エンリッチメントは最大です' };
    var cost = enrichCost(plot);
    if (st.money < cost) return { ok: false, msg: '資金が足りません（' + cost + '万円必要）' };
    st.money -= cost; plot.enrich++;
    log(st, '🧩', DATA.FACILITIES[plot.type].name + 'にエンリッチメントを追加（Lv' + plot.enrich + '）');
    return { ok: true, msg: 'エンリッチメントLv' + plot.enrich };
  }
  function demolish(st, plotId) {
    var plot = st.plots[plotId];
    if (!plot || !plot.type) return { ok: false, msg: '施設がありません' };
    if (plotAnimals(st, plotId).length) return { ok: false, msg: '生き物がいる区画は撤去できません' };
    var refund = Math.round(DATA.FACILITIES[plot.type].cost * 0.3);
    log(st, '🚧', DATA.FACILITIES[plot.type].name + 'を撤去しました（+' + refund + '万円）');
    st.money += refund; plot.type = null; plot.level = 1; plot.enrich = 0;
    return { ok: true, msg: '撤去しました（+' + refund + '万円）' };
  }
  function adopt(st, plotId, speciesId) {
    var plot = st.plots[plotId], sp = DATA.speciesById[speciesId];
    if (!plot || !sp) return { ok: false, msg: '迎えられません' };
    if (!plot.type || sp.habitat.indexOf(plot.type) < 0)
      return { ok: false, msg: sp.name + 'はこの区画では暮らせません' };
    if (!isUnlocked(st, sp)) return { ok: false, msg: 'まだ解禁されていません（評判' + (sp.unlock.rep || 0) + '〜）' };
    if (plotAnimals(st, plotId).length >= plotCapacity(st, plot))
      return { ok: false, msg: '区画がいっぱいです（拡張するか別の区画へ）' };
    if (st.money < sp.cost) return { ok: false, msg: '資金が足りません（' + sp.cost + '万円必要）' };
    // 同種ペアになるよう性別を寄せる
    var same = plotAnimals(st, plotId).filter(function (a) { return a.species === speciesId; });
    var sex = same.length === 1 ? (same[0].sex === 'f' ? 'm' : 'f') : null;
    st.money -= sp.cost;
    var a = addAnimal(st, plotId, speciesId, sex);
    log(st, sp.icon, sp.name + 'の「' + a.name + '」を迎えました（-' + sp.cost + '万円）');
    checkMissions(st);
    return { ok: true, msg: a.name + 'を迎えました', animal: a };
  }
  function hire(st, role) {
    var def = DATA.STAFF[role];
    if (!def) return { ok: false, msg: '不明な職種です' };
    if (st.money < def.hire) return { ok: false, msg: '資金が足りません（採用費' + def.hire + '万円）' };
    st.money -= def.hire; st.staff[role]++;
    log(st, def.icon, def.name + 'を1人雇用しました（合計' + st.staff[role] + '人）');
    checkMissions(st);
    return { ok: true, msg: def.name + 'を雇用しました' };
  }
  function trainCost(st, role) { return 30 * st.staffLevel[role]; }
  function train(st, role) {
    if (!DATA.STAFF[role] || st.staff[role] === 0) return { ok: false, msg: 'まず雇用してください' };
    if (st.staffLevel[role] >= 5) return { ok: false, msg: '研修は最大レベルです' };
    var cost = trainCost(st, role);
    if (st.money < cost) return { ok: false, msg: '資金が足りません（' + cost + '万円必要）' };
    st.money -= cost; st.staffLevel[role]++;
    log(st, '🎓', DATA.STAFF[role].name + 'の研修レベルが' + st.staffLevel[role] + 'になりました');
    return { ok: true, msg: '研修Lv' + st.staffLevel[role] };
  }
  function fire(st, role) {
    if (!DATA.STAFF[role] || st.staff[role] <= 0) return { ok: false, msg: 'スタッフがいません' };
    st.staff[role]--;
    log(st, '👋', DATA.STAFF[role].name + 'が1人退職しました');
    return { ok: true, msg: '退職しました' };
  }

  // ---------- 日次シミュレーション ----------
  function weatherFactor(w) { return { sunny: 1.12, cloudy: 1.0, rain: 0.62, snow: 0.72, heat: 0.82 }[w] || 1; }
  function rollWeather(st) {
    if (--st.weatherDays > 0) return;
    var season = seasonOf(st.day), r = rng(st);
    if (season === 'winter') st.weather = r < 0.35 ? 'snow' : r < 0.65 ? 'cloudy' : 'sunny';
    else if (season === 'summer') st.weather = r < 0.25 ? 'heat' : r < 0.45 ? 'rain' : r < 0.65 ? 'cloudy' : 'sunny';
    else st.weather = r < 0.22 ? 'rain' : r < 0.5 ? 'cloudy' : 'sunny';
    st.weatherDays = 1 + Math.floor(rng(st) * 3);
  }

  function advanceDay(st) {
    rollWeather(st);
    var present = speciesPresent(st);
    var diversity = Object.keys(present).length;
    var ap = appeal(st);
    var seasonF = { spring: 1.08, summer: 1.15, autumn: 1.05, winter: 0.82 }[seasonOf(st.day)];
    var priceF = Math.pow(1200 / Math.max(200, st.ticket), 0.85);
    var marketingF = 1 + st.policy.marketing * 0.13;
    var buzzF = st.buzz > 0 ? 1.35 : 1;
    var effAp = 9 * (1 - Math.exp(-ap / 9)); // 種類が増えるほど来園者の伸びは緩やかに
    var expected = effAp * 38 * (0.55 + st.reputation / 110) * priceF * weatherFactor(st.weather)
      * (isWeekend(st) ? 1.5 : 1) * seasonF * marketingF * buzzF;
    if (st.animals.length === 0) expected = 0;
    var visitors = Math.max(0, Math.round(expected * (0.88 + rng(st) * 0.24)));
    if (st.buzz > 0) st.buzz--;

    // 収容と混雑
    var exhibits = st.plots.filter(function (p) { return p.type && DATA.FACILITIES[p.type].kind === 'exhibit'; }).length;
    var capacity = 90 + exhibits * 75 + facilityLevelSum(st, 'rest') * 45 + facilityLevelSum(st, 'cafe') * 25;
    var crowd = visitors / Math.max(1, capacity);

    // 清潔さ
    var cleanerEff = st.staff.cleaner * (0.8 + 0.2 * st.staffLevel.cleaner);
    var dirt = visitors / 30 + exhibits * 0.8;
    st.cleanliness = clamp(st.cleanliness + cleanerEff * 5.5 - dirt, 5, 100);

    // 満足度
    var welfare = avgHappy(st);
    var sat = 40
      + clamp(welfare - 45, -18, 22) * 0.45
      + (st.cleanliness - 60) * 0.18
      + Math.min(8, diversity * 0.7)
      + facilityLevelSum(st, 'sign') * 2.2
      + facilityLevelSum(st, 'cafe') * 1.6
      + facilityLevelSum(st, 'rest') * 1.4
      + (facilityCount(st, 'toilet') ? 3 : -9)
      + Math.min(6, st.staff.educator * (0.8 + 0.2 * st.staffLevel.educator) * 1.8)
      - Math.max(0, crowd - 0.85) * 34
      - Math.max(0, (st.ticket - 1600) / 220)
      + (st.weather === 'rain' && facilityCount(st, 'cafe') ? 2 : 0);
    sat = clamp(sat, 5, 98);
    st.satisfaction = sat;
    // 評判は満足度へゆっくり寄る。福祉が低いと追加で下がる
    var repTarget = clamp(sat * 0.88 + (welfare < 45 ? -14 : welfare > 75 ? 5 : 0), 2, 99);
    repTarget = Math.min(repTarget, 30 + diversity * 4 + exhibits * 3); // 小さな園のままでは評判は頭打ち
    st.reputation = clamp(st.reputation + (repTarget - st.reputation) * 0.045, 0, 100);

    // 収入
    var ticketIncome = visitors * st.ticket / 10000;
    var shopIncome = visitors * 0.022 * facilityLevelSum(st, 'shop') * (0.7 + sat / 160);
    var cafeIncome = visitors * 0.026 * facilityLevelSum(st, 'cafe') * (0.7 + sat / 160);
    var photoIncome = visitors * 0.006 * facilityLevelSum(st, 'photo');
    var income = ticketIncome + shopIncome + cafeIncome + photoIncome;

    // 支出
    var foodCost = st.animals.reduce(function (s, a) {
      return s + DATA.speciesById[a.species].food * 2.0 * (0.65 + st.policy.food * 0.45);
    }, 0);
    var wage = Object.keys(DATA.STAFF).reduce(function (s, role) {
      return s + st.staff[role] * DATA.STAFF[role].wage * 1.5 * (0.85 + 0.15 * st.staffLevel[role]);
    }, 0);
    var upkeep = st.plots.reduce(function (s, p) {
      return p.type ? s + DATA.FACILITIES[p.type].upkeep * 1.45 * (0.8 + 0.35 * (p.level - 1)) : s;
    }, 0);
    var marketingCost = [0, 2, 5, 10][st.policy.marketing];
    var enrichCostDay = st.policy.enrich * Math.max(1, exhibits) * 0.35;
    var interest = st.debt > 0 ? st.debt * 0.0015 : 0;
    var expense = foodCost + wage + upkeep + marketingCost + enrichCostDay + interest;
    var profit = income - expense;
    st.money += profit;
    // 借入返済
    if (st.debt > 0 && st.money > 80) {
      var repay = Math.min(st.debt, 3, st.money - 60);
      if (repay > 0) { st.money -= repay; st.debt -= repay; }
    }
    // 資金ショート救済（即ゲームオーバーにしない）
    if (st.money < 0 && st.day - st.lastLoanDay > 45) {
      st.lastLoanDay = st.day; st.money += 220; st.debt += 240;
      st.reputation = clamp(st.reputation - 2, 0, 100);
      log(st, '🏦', '資金が不足したため、銀行から220万円の融資を受けました。返済は利益から少しずつ行われます。');
    } else if (st.money < -120) {
      st.money += 150; st.conservation = Math.max(0, st.conservation - 5);
      log(st, '🤝', '自治体から保全活動への緊急補助金150万円が交付されました。');
    }

    // 研究と保全
    var researchGain = st.staff.educator * 0.15 * (0.8 + 0.2 * st.staffLevel.educator)
      + facilityLevelSum(st, 'research') * 0.8
      + diversity * 0.02
      + (st.policy.researchFocus === 'research' ? 1.2 : 0);
    st.research += researchGain;
    var consGain = 0;
    st.animals.forEach(function (a) {
      var sp = DATA.speciesById[a.species];
      if (sp.cons !== '低懸念' && a.happy > 65) consGain += 0.012;
    });
    if (st.policy.researchFocus === 'conservation') consGain += 0.1;
    st.conservation += consGain;

    // 生き物の1日
    var births = [], deaths = [];
    st.animals.slice().forEach(function (a) {
      var sp = DATA.speciesById[a.species];
      a.ageDays++;
      var target = welfareTarget(st, a);
      a.happy = clamp(a.happy + (target - a.happy) * 0.16 + (rng(st) - 0.5) * 2, 2, 99);
      a.hunger = clamp(72 - st.policy.food * 22 + (rng(st) - 0.5) * 14, 2, 98);
      a.stress = clamp(88 - a.happy + Math.max(0, crowd - 0.9) * 26 + (rng(st) - 0.5) * 8, 2, 98);
      var healthTarget = clamp(a.happy * 0.82 + 16 + st.staff.vet * 2.5 + facilityCount(st, 'hospital') * 5
        - Math.max(0, a.ageDays / 365 - sp.life * 0.75) * 4, 4, 99);
      a.health = clamp(a.health + (healthTarget - a.health) * 0.07 + (rng(st) - 0.5) * 1.6, 1, 100);
      if (a.health < 32 && rng(st) < 0.05) { a.health = clamp(a.health - 12, 1, 100); log(st, '🤒', a.name + '（' + sp.name + '）の体調が悪そうです。獣医と環境を見直しましょう。'); }
      // 繁殖
      var ageY = a.ageDays / 365;
      if (a.sex === 'f' && a.pregnant === 0 && ageY > 1.6 && ageY < sp.life * 0.72 && a.happy > 66 && a.health > 55) {
        var mate = st.animals.some(function (m) {
          return m.species === a.species && m.plot === a.plot && m.sex === 'm' && m.ageDays / 365 > 1.6 && m.happy > 60;
        });
        var plot = st.plots[a.plot];
        var room = plotAnimals(st, a.plot).length < plotCapacity(st, plot);
        var pBreed = (sp.social === 'group' ? 0.0035 : 0.0025) * (facilityCount(st, 'hospital') ? 1.5 : 1)
          * (st.policy.researchFocus === 'conservation' ? 1.4 : 1);
        if (mate && room && rng(st) < pBreed) a.pregnant = 18 + Math.floor(rng(st) * 24);
      }
      if (a.pregnant > 0 && --a.pregnant === 0) {
        var plot2 = st.plots[a.plot];
        if (plotAnimals(st, a.plot).length < plotCapacity(st, plot2)) {
          var baby = addAnimal(st, a.plot, a.species, null, 0);
          baby.born = true; baby.health = 92; baby.happy = 80;
          births.push(baby); st.stats.babies++;
          if (sp.cons !== '低懸念') st.conservation += 4;
          log(st, '👶', sp.name + 'の赤ちゃん「' + baby.name + '」が生まれました！ お母さんは' + a.name + 'です。');
        }
      }
      // 老衰（穏やかに）
      if (ageY > sp.life && rng(st) < 0.006 + (ageY - sp.life) * 0.004) deaths.push(a);
      else if (a.health <= 2 && rng(st) < 0.02) deaths.push(a);
    });
    deaths.forEach(function (a) {
      st.animals = st.animals.filter(function (x) { return x.id !== a.id; });
      st.stats.deaths++;
      log(st, '🌈', DATA.speciesById[a.species].name + 'の「' + a.name + '」が、穏やかに旅立ちました。ありがとう。');
    });

    st.stats.visitorsTotal += visitors;
    if (profit > st.stats.bestProfit) st.stats.bestProfit = profit;

    var report = {
      day: st.day, visitors: visitors, income: round1(income), expense: round1(expense),
      profit: round1(profit), ticketIncome: round1(ticketIncome), shopIncome: round1(shopIncome + cafeIncome + photoIncome),
      foodCost: round1(foodCost), wage: round1(wage), upkeep: round1(upkeep + marketingCost + enrichCostDay + interest),
      satisfaction: Math.round(sat), welfare: Math.round(welfare), births: births.length,
      weather: st.weather, crowd: Math.round(crowd * 100)
    };
    st.ledger.push(report);
    if (st.ledger.length > 60) st.ledger.shift();
    st.lastReport = report;

    checkMissions(st); checkAchievements(st);

    st.day++; st.hour = 9;
    // イベント発生（保留中は重ねない）
    if (!st.pendingEvent && st.day >= st.nextEventDay && st.day > 4) {
      var pool = DATA.EVENTS.filter(function (e) { return e.id !== st.lastEventId; });
      var ev = pick(st, pool);
      st.pendingEvent = ev.id; st.lastEventId = ev.id; st.stats.eventsSeen++;
      st.nextEventDay = st.day + 8 + Math.floor(rng(st) * 9);
    }
    return report;
  }
  function round1(v) { return Math.round(v * 10) / 10; }

  function applyEventChoice(st, choiceIdx) {
    if (!st.pendingEvent) return { ok: false, msg: 'イベントがありません' };
    var ev = DATA.EVENTS.filter(function (e) { return e.id === st.pendingEvent; })[0];
    if (!ev || !ev.choices[choiceIdx]) return { ok: false, msg: '選択肢がありません' };
    var effect = ev.choices[choiceIdx].effect, msg = '';
    function pay(n) { st.money -= n; }
    switch (effect) {
      case 'rescue_yes': {
        pay(30); st.conservation += 8; st.reputation = clamp(st.reputation + 3, 0, 100);
        var candidates = DATA.SPECIES.filter(function (sp) {
          return st.plots.some(function (p) { return p.type && sp.habitat.indexOf(p.type) >= 0 &&
            plotAnimals(st, p.id).length < plotCapacity(st, p); });
        });
        if (candidates.length) {
          var sp = pick(st, candidates);
          var plot = st.plots.filter(function (p) { return p.type && sp.habitat.indexOf(p.type) >= 0 &&
            plotAnimals(st, p.id).length < plotCapacity(st, p); })[0];
          var a = addAnimal(st, plot.id, sp.id); a.health = 62;
          msg = sp.name + 'の「' + a.name + '」を受け入れました。保全スコア+8、評判+3。';
        } else msg = '受け入れ先の区画がなかったため、支援金として寄付しました。保全スコア+8。';
        break; }
      case 'rescue_no': msg = '今回は見送りました。無理のない運営も大切です。'; break;
      case 'heat_care': pay(25); st.animals.forEach(function (a) { a.happy = clamp(a.happy + 4, 0, 99); });
        st.reputation = clamp(st.reputation + 2, 0, 100); msg = 'ミストと日陰で、生き物も来園者もほっとしました。幸福度+4、評判+2。'; break;
      case 'heat_ignore': st.animals.forEach(function (a) { a.stress = clamp(a.stress + 8, 0, 98); a.happy = clamp(a.happy - 3, 0, 99); });
        msg = '暑さで少し疲れた様子です。幸福度-3。'; break;
      case 'fix_now': pay(40); msg = '設備は完全に直りました。水質も安定しています。'; break;
      case 'fix_cheap': pay(10); st.animals.forEach(function (a) { if (isAquatic(DATA.speciesById[a.species])) a.health = clamp(a.health - 5, 1, 100); });
        msg = '応急処置でしのぎましたが、水生生物の健康が少し下がりました（-5）。'; break;
      case 'school_yes': st.reputation = clamp(st.reputation + 4, 0, 100); st.research += 6; st.money += 12;
        msg = '子どもたちが目を輝かせて帰りました。評判+4、研究+6、謝礼+12万円。'; break;
      case 'school_no': msg = '日程が合わず見送りました。'; break;
      case 'sns_push': pay(15); st.buzz = 5; st.reputation = clamp(st.reputation + 2, 0, 100);
        msg = '話題が広がりました。5日間、来園者が増えます。評判+2。'; break;
      case 'sns_calm': st.buzz = 3; msg = '自然に広がり、3日間来園者が増えます。'; break;
      case 'sick_check': pay(30); st.animals.forEach(function (a) { a.health = clamp(a.health + 7, 0, 100); });
        msg = '全頭健診で早期発見できました。全員の健康+7。'; break;
      case 'sick_wait':
        if (rng(st) < 0.5) { st.animals.forEach(function (a) { a.health = clamp(a.health - 6, 1, 100); });
          msg = '症状が広がってしまいました。全員の健康-6。'; }
        else msg = '大事には至りませんでした。ほっと一息。';
        break;
      case 'donate_cons': st.money += 90; st.conservation += 6; st.reputation = clamp(st.reputation + 3, 0, 100);
        msg = '寄付90万円を受け、保全活動に使うと公表しました。保全+6、評判+3。'; break;
      case 'donate_facility': st.money += 120; st.reputation = clamp(st.reputation + 1, 0, 100);
        msg = '寄付120万円を受け、施設改善に使うと公表しました。評判+1。'; break;
      case 'rain_event': pay(20); st.buzz = Math.max(st.buzz, 2); st.reputation = clamp(st.reputation + 2, 0, 100);
        msg = '雨の日イベントが好評でした。2日間来園者増、評判+2。'; break;
      case 'rain_normal': msg = '通常営業で乗り切ります。'; break;
      case 'uni_yes': st.research += 18; st.conservation += 3; msg = '共同研究が始まりました。研究+18、保全+3。'; break;
      case 'uni_no': msg = '今は現場を優先します。'; break;
      case 'food_bulk': pay(50); st.animals.forEach(function (a) { a.happy = clamp(a.happy + 3, 0, 99); });
        msg = '良質な餌をまとめ買いしました。幸福度+3。'; break;
      case 'food_normal': msg = '通常購入を続けます。'; break;
      case 'vol_yes': st.reputation = clamp(st.reputation + 2, 0, 100); st.cleanliness = clamp(st.cleanliness + 8, 0, 100);
        msg = 'ボランティアの方が手伝ってくれています。清潔さ+8、評判+2。'; break;
      case 'vol_no': msg = '体制が整ったら声をかけることにしました。'; break;
      case 'night_yes': pay(35); st.money += 55; st.buzz = Math.max(st.buzz, 3); st.reputation = clamp(st.reputation + 3, 0, 100);
        msg = '夜の園は大好評！ 収入+55万円、3日間来園者増、評判+3。'; break;
      case 'night_no': msg = '今年は見送り、来年の楽しみにします。'; break;
      default: msg = '対応しました。';
    }
    log(st, ev.icon, ev.title + '：' + msg);
    st.pendingEvent = null;
    checkMissions(st);
    return { ok: true, msg: msg };
  }

  function missionMet(st, check) {
    switch (check) {
      case 'build1': return st.plots.filter(function (p) { return p.type && DATA.FACILITIES[p.type].kind === 'exhibit'; }).length >= 3;
      case 'animals10': return st.animals.length >= 10;
      case 'shopcafe': return facilityCount(st, 'shop') + facilityCount(st, 'cafe') >= 1;
      case 'rep40': return st.reputation >= 40;
      case 'staff6': return Object.keys(st.staff).reduce(function (s, r) { return s + st.staff[r]; }, 0) >= 6;
      case 'species8': return Object.keys(speciesPresent(st)).length >= 8;
      case 'baby1': return st.stats.babies >= 1;
      case 'rep60': return st.reputation >= 60;
      case 'rank3': return rankStars(st) >= 3;
      case 'aqua10': return st.animals.filter(function (a) { return isAquatic(DATA.speciesById[a.species]); }).length >= 10;
      case 'rep80': return st.reputation >= 80;
      case 'rank5': return rankStars(st) >= 5;
      default: return false;
    }
  }
  function checkMissions(st) {
    DATA.MISSIONS.forEach(function (m) {
      if (st.missionsDone.indexOf(m.id) < 0 && missionMet(st, m.check)) {
        st.missionsDone.push(m.id); st.money += m.reward;
        log(st, '🎯', 'ミッション達成「' + m.text + '」報酬+' + m.reward + '万円');
      }
    });
  }
  function nextMission(st) {
    for (var i = 0; i < DATA.MISSIONS.length; i++)
      if (st.missionsDone.indexOf(DATA.MISSIONS[i].id) < 0) return DATA.MISSIONS[i];
    return null;
  }
  function checkAchievements(st) {
    var cond = {
      a_first_baby: st.stats.babies >= 1,
      a_10000vis: st.stats.visitorsTotal >= 10000,
      a_species15: Object.keys(speciesPresent(st)).length >= 15,
      a_welfare: st.animals.length >= 5 && avgHappy(st) >= 85,
      a_black: st.stats.bestProfit >= 50,
      a_year: st.day >= 365,
      a_cons: st.conservation >= 100
    };
    DATA.ACHIEVEMENTS.forEach(function (a) {
      if (st.achievements.indexOf(a.id) < 0 && cond[a.id]) {
        st.achievements.push(a.id);
        log(st, a.icon, '実績「' + a.name + '」を達成しました！');
      }
    });
  }

  // ---------- セーブ ----------
  function serialize(st) { return JSON.stringify(st); }
  function migrate(raw) {
    var st = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!st || typeof st !== 'object') throw new Error('セーブデータが壊れています');
    var base = createGame(1);
    // 欠けた項目を初期値で補う（旧セーブ互換の土台）
    Object.keys(base).forEach(function (k) { if (st[k] === undefined) st[k] = base[k]; });
    if (!Array.isArray(st.plots) || st.plots.length !== 12) st.plots = base.plots;
    st.plots.forEach(function (p, i) {
      p.id = i;
      if (!DATA.FACILITIES[p.type]) p.type = null;
      p.level = clamp(Math.round(p.level) || 1, 1, 3);
      p.enrich = clamp(Math.round(p.enrich) || 0, 0, 3);
    });
    // 数値の健全化（改変・破損セーブ対策）
    ['money', 'debt', 'research', 'conservation'].forEach(function (k) {
      if (!Number.isFinite(st[k])) st[k] = base[k];
    });
    st.day = Math.max(1, Math.round(st.day) || 1);
    st.hour = clamp(Number(st.hour) || 9, 9, 18.9);
    st.reputation = clamp(Number(st.reputation) || 0, 0, 100);
    st.cleanliness = clamp(Number(st.cleanliness) || 80, 0, 100);
    st.ticket = clamp(Math.round(st.ticket) || 1200, 400, 4000);
    st.policy.food = clamp(Math.round(st.policy.food) || 0, 0, 2);
    st.policy.enrich = clamp(Math.round(st.policy.enrich) || 0, 0, 2);
    st.policy.marketing = clamp(Math.round(st.policy.marketing) || 0, 0, 3);
    if (['welfare', 'research', 'conservation'].indexOf(st.policy.researchFocus) < 0) st.policy.researchFocus = 'welfare';
    if (!DATA.EVENTS.some(function (e) { return e.id === st.pendingEvent; })) st.pendingEvent = null;
    if (!Array.isArray(st.animals)) st.animals = [];
    st.animals = st.animals.filter(function (a) {
      return DATA.speciesById[a.species] && st.plots[a.plot] && st.plots[a.plot].type &&
        DATA.speciesById[a.species].habitat.indexOf(st.plots[a.plot].type) >= 0;
    });
    st.animals.forEach(function (a) {
      ['health', 'happy', 'hunger', 'stress'].forEach(function (k) { a[k] = clamp(Number(a[k]) || 50, 0, 100); });
      a.ageDays = Math.max(0, Math.round(a.ageDays) || 0);
      a.pregnant = Math.max(0, Math.round(a.pregnant) || 0);
      if (a.sex !== 'f' && a.sex !== 'm') a.sex = 'f';
      if (typeof a.name !== 'string' || !a.name) a.name = 'ななし';
    });
    ['keeper', 'aqua', 'vet', 'educator', 'cleaner'].forEach(function (r) {
      if (typeof st.staff[r] !== 'number') st.staff[r] = 0;
      if (typeof st.staffLevel[r] !== 'number') st.staffLevel[r] = 1;
    });
    st.version = SAVE_VERSION;
    return st;
  }

  var Sim = {
    SAVE_VERSION: SAVE_VERSION, createGame: createGame, build: build, upgrade: upgrade,
    upgradeCost: upgradeCost, addEnrichment: addEnrichment, enrichCost: enrichCost,
    demolish: demolish, adopt: adopt, hire: hire, train: train, trainCost: trainCost, fire: fire,
    advanceDay: advanceDay, applyEventChoice: applyEventChoice,
    plotAnimals: plotAnimals, plotCapacity: plotCapacity, isUnlocked: isUnlocked,
    facilityCount: facilityCount, speciesPresent: speciesPresent, appeal: appeal,
    avgHappy: avgHappy, staffRatio: staffRatio, welfareTarget: welfareTarget,
    dateLabel: dateLabel, seasonOf: seasonOf, isWeekend: isWeekend, rankStars: rankStars,
    nextMission: nextMission, serialize: serialize, migrate: migrate, log: log, clamp: clamp,
    isAquatic: isAquatic
  };
  root.ParkSim = Sim;
  if (typeof module !== 'undefined' && module.exports) module.exports = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
