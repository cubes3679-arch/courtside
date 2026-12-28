"use strict";
/* 栄冠バレー v6 — 横画面・全画面対応の高校バレーボール育成ゲーム */
const VERSION = "v6";
const SAVE_KEY = "volleyball-eikan.v1";
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);

const ABILITIES = [
  { key: "serve",   icon: "🎯", name: "サーブ", desc: "サーブの威力・安定感" },
  { key: "receive", icon: "🛡️", name: "レシーブ", desc: "サーブレシーブとディグ" },
  { key: "toss",    icon: "🤲", name: "トス", desc: "トスの精度・組み立て" },
  { key: "spike",   icon: "💥", name: "スパイク", desc: "スパイクの決定力" },
  { key: "block",   icon: "🧱", name: "ブロック", desc: "ブロックの高さ・読み" },
  { key: "speed",   icon: "⚡", name: "スピード", desc: "移動と反応の速さ" },
  { key: "stamina", icon: "🔋", name: "スタミナ", desc: "疲れにくさ・終盤の粘り" },
  { key: "mental",  icon: "🧠", name: "メンタル", desc: "勝負どころの強さ・ミスの少なさ" },
];
const POS = {
  S:  { name: "セッター",       short: "S",  group: "setter" },
  OH: { name: "アウトサイド",   short: "OH", group: "spike" },
  OP: { name: "オポジット",     short: "OP", group: "spike" },
  MB: { name: "ミドルブロッカー", short: "MB", group: "block" },
  L:  { name: "リベロ",         short: "L",  group: "libero" },
};
const GROUPS = [
  { key: "setter", icon: "🤲", name: "セッター組",   desc: "S" },
  { key: "libero", icon: "🛡️", name: "リベロ組",     desc: "L" },
  { key: "spike",  icon: "💥", name: "スパイカー組", desc: "OH・OP" },
  { key: "block",  icon: "🧱", name: "ブロッカー組", desc: "MB" },
];
const DEFAULT_GROUP_MENUS = { setter: "toss", libero: "receive", spike: "attack", block: "block" };
/* 練習メニュー: gain=伸びる能力, fit=ポジション適性（0=ほぼ意味なし） */
const MENUS = [
  { key: "serve",   icon: "🎯", name: "サーブ練習",   gain: { serve: 1 },            fit: { S: .8, OH: 1, OP: 1, MB: .7, L: 0 } },
  { key: "attack",  icon: "💥", name: "アタック練習", gain: { spike: 1 },            fit: { S: .3, OH: 1, OP: 1, MB: .9, L: 0 } },
  { key: "receive", icon: "🛡️", name: "レシーブ練習", gain: { receive: 1 },          fit: { S: .8, OH: 1, OP: .6, MB: .4, L: 1 } },
  { key: "toss",    icon: "🤲", name: "トス練習",     gain: { toss: 1 },             fit: { S: 1, OH: .5, OP: .4, MB: .3, L: .8 } },
  { key: "block",   icon: "🧱", name: "ブロック練習", gain: { block: 1 },            fit: { S: .5, OH: .7, OP: .8, MB: 1, L: 0 } },
  { key: "defense", icon: "🏃", name: "守備・つなぎ", gain: { receive: .6, speed: .6 }, fit: { S: .9, OH: .9, OP: .7, MB: .6, L: 1 } },
  { key: "physical",icon: "💪", name: "フィジカル",   gain: { stamina: .7, speed: .5 }, fit: { S: .8, OH: 1, OP: 1, MB: 1, L: .8 } },
  { key: "mental",  icon: "🧠", name: "メンタル・座学", gain: { mental: 1 },         fit: { S: 1, OH: .8, OP: .8, MB: .8, L: .8 } },
  { key: "team",    icon: "🤝", name: "チーム連携",   gain: { toss: .4, receive: .4, mental: .4 }, fit: { S: 1, OH: .9, OP: .9, MB: .9, L: 1 } },
  { key: "rest",    icon: "😴", name: "休養",         gain: {},                      fit: { S: 1, OH: 1, OP: 1, MB: 1, L: 1 } },
];
const menuByKey = k => MENUS.find(m => m.key === k);

/* スキル40種: phase=発動場面, power=効果% */
const SKILLS = [
  ["大砲","💥","spike",18,"強打の威力UP"],["強肩","🎯","serve",16,"サーブの威力UP"],
  ["守護神","🛡️","receive",18,"レシーブ範囲UP"],["職人のトス","🤲","toss",16,"トスの精度UP"],
  ["鉄壁","🧱","block",18,"ブロック成功率UP"],["読みの達人","👀","receive",14,"相手の打つコースを読む"],
  ["フェイント名人","🪶","spike",13,"フェイントが決まりやすい"],["ジャンプサーブ","🚀","serve",15,"跳んで打つ強烈サーブ"],
  ["フローター","🍃","serve",13,"揺れる無回転サーブ"],["ワンタッチ職人","✋","block",13,"ワンタッチで勢いを殺す"],
  ["クイック攻撃","⚡","spike",15,"速攻が決まりやすい"],["バックアタック","🔙","spike",14,"後衛から打つ攻撃UP"],
  ["二段トス","🔄","toss",13,"乱れた場面でも上げられる"],["ツーアタック","🎭","toss",12,"セッターの奇襲攻撃"],
  ["粘りの守備","🐙","receive",14,"拾ってつなぐ力がUP"],["フライングレシーブ","🦅","receive",13,"飛び込んで拾う"],
  ["ブロックアウト狙い","🎯","spike",13,"手に当てて弾くのが上手い"],["コース打ち分け","🧭","spike",13,"クロスとストレートの打ち分け"],
  ["高打点","📏","spike",14,"高いところから打てる"],["滞空時間","🕊️","spike",12,"空中で待てる"],
  ["シャットアウト","🚪","block",15,"真下に落とすブロック"],["コミットブロック","📌","block",13,"速攻に張るブロック"],
  ["リードブロック","📖","block",13,"トスを見てから跳ぶ"],["サーブレシーブ職人","🧲","receive",15,"サーブレシーブが安定"],
  ["ピンチサーバー","🆘","serve",14,"交代直後のサーブが強い"],["狙い撃ち","🔭","serve",12,"弱い選手を狙える"],
  ["声出し番長","📣","mental",12,"チームの士気が上がる"],["勝負強さ","🔥","mental",15,"終盤に強くなる"],
  ["冷静沈着","🧊","mental",13,"ミスが減る"],["切り替え上手","🌈","mental",11,"失点を引きずらない"],
  ["ムードメーカー","😆","mental",11,"ベンチも含めて盛り上げる"],["信頼の柱","🤝","mental",12,"味方のミスを減らす"],
  ["鉄人","🦾","stamina",14,"疲れにくい"],["瞬足","🐆","speed",14,"コートを駆け回る"],
  ["反応速度","⏱️","speed",13,"一歩目が速い"],["バネ","🌀","speed",12,"跳躍力がUP"],
  ["器用貧乏","🧰","toss",11,"何でもそつなくこなす"],["成長株","🌱","mental",10,"練習の伸びが良い"],
  ["天才肌","✨","spike",16,"たまに神がかったプレー"],["努力家","📚","stamina",11,"地道に伸び続ける"],
].map(([name, icon, phase, power, desc], i) => ({ id: i, name, icon, phase, power, desc }));

const CARD_TEMPLATES = [
  { icon: "🏐", name: "通常練習", days: [1, 2], fatigue: 8,  boost: 1 },
  { icon: "🔥", name: "猛練習", days: [2, 3], fatigue: 16, boost: 1.6 },
  { icon: "🌤️", name: "軽めの調整", days: [1, 1], fatigue: 3, boost: .7 },
  { icon: "🏃", name: "走り込み合宿", days: [3, 4], fatigue: 20, boost: 1.9 },
  { icon: "📹", name: "ビデオ研究", days: [1, 2], fatigue: 2, boost: 1.1, mental: true },
  { icon: "🤝", name: "練習試合", days: [2, 2], fatigue: 12, boost: 1.4, rep: 2 },
  { icon: "😴", name: "完全休養", days: [1, 2], fatigue: -30, boost: 0 },
  { icon: "🍙", name: "マネージャー飯", days: [1, 1], fatigue: -12, boost: .9, trust: 3 },
];
const FIRST_NAMES = ["翔","大輝","健太","悠真","蓮","颯太","海翔","陸","空","大和","陽向","蒼","樹","湊","律","晴","朝陽","光","翼","隼","駿","拓海","和真","涼太","航","大地","悠斗","颯","圭","直樹"];
const LAST_NAMES = ["佐藤","鈴木","高橋","田中","伊藤","渡辺","山本","中村","小林","加藤","吉田","山田","佐々木","山口","松本","井上","木村","林","斎藤","清水","森","池田","橋本","阿部","石川","前田","藤田","岡田","後藤","長谷川"];
const HAIR = ["#1c1c22","#3a2a1c","#5a4028","#22283a","#4a2f22","#14100c"];
const SKIN = ["#f2c9a4","#eab98f","#f7d7b5","#e0a878"];

function rankOf(v) {
  if (v >= 90) return "S"; if (v >= 80) return "A"; if (v >= 70) return "B";
  if (v >= 60) return "C"; if (v >= 50) return "D"; if (v >= 40) return "E";
  if (v >= 30) return "F"; return "G";
}
const rankBadge = v => `<span class="rankBadge r${rankOf(v)}">${rankOf(v)}</span>`;

let uidSeq = 1;
function makePlayer(grade, pos, weak) {
  const base = weak ? rnd(16, 34) : rnd(28, 52);
  const ab = {};
  for (const a of ABILITIES) ab[a.key] = clamp(Math.round(base + rnd(-7, 9)), 8, 92);
  const boost = { S: "toss", OH: "spike", OP: "spike", MB: "block", L: "receive" }[pos];
  ab[boost] = clamp(ab[boost] + irnd(6, 12), 8, 95);
  if (pos === "L") { ab.serve = irnd(5, 15); ab.spike = irnd(5, 15); ab.block = irnd(5, 15); }
  return {
    id: uidSeq++, name: pick(LAST_NAMES) + " " + pick(FIRST_NAMES),
    grade, pos, height: pos === "L" ? irnd(162, 174) : pos === "MB" ? irnd(180, 192) : irnd(170, 186),
    number: 0, ab, condition: irnd(45, 75), fatigue: irnd(0, 20), trust: irnd(30, 60),
    skills: [], menuOverride: null, growth: rnd(.8, 1.35),
    look: { hair: pick(HAIR), skin: pick(SKIN), hairStyle: irnd(0, 3), build: rnd(.9, 1.12) },
    stats: { spikePts: 0, blockPts: 0, servePts: 0, digs: 0 }, lastGain: {},
  };
}
function overall(p) {
  const w = { S: ["toss","receive","mental"], OH: ["spike","receive","serve"], OP: ["spike","block","serve"],
              MB: ["block","spike","speed"], L: ["receive","speed","mental"] }[p.pos];
  return Math.round(w.reduce((s, k) => s + p.ab[k], 0) / w.length * .7 +
    ABILITIES.reduce((s, a) => s + p.ab[a.key], 0) / 8 * .3);
}

/* 日程: 1シーズン84日。マスの種類を決める */
const SEASON_DAYS = 84;
const MATCH_DAYS = { 21: 0, 42: 1, 63: 2, 84: 3 };
const OPPONENTS = [
  { name: "港南高校", level: 32, color: "#2563eb" },
  { name: "城北工業", level: 42, color: "#7c3aed" },
  { name: "白鷺学園", level: 52, color: "#0891b2" },
  { name: "王者・鳳凰高校", level: 64, color: "#b91c1c" },
];
function squareType(day) {
  if (MATCH_DAYS[day] !== undefined) return "match";
  if (day % 14 === 7) return "skill";
  if (day % 10 === 5) return "event";
  if (day % 9 === 3) return "funds";
  if (day % 7 === 0) return "rest";
  if (day % 11 === 4) return "boost";
  if (day % 13 === 6) return "bad";
  return "normal";
}
const SQUARE_INFO = {
  normal: { icon: "🏐", label: "練習" }, skill: { icon: "✨", label: "スキル" },
  event: { icon: "🎲", label: "イベント" }, funds: { icon: "💰", label: "部費" },
  rest: { icon: "😴", label: "休養" }, match: { icon: "🏆", label: "大会" },
  boost: { icon: "⭐", label: "練習効率UP" }, bad: { icon: "☔", label: "注意" },
};

function newGame() {
  uidSeq = 1;
  const rosterSpec = [
    [3,"OH"],[3,"MB"],[3,"S"],[2,"OH"],[2,"MB"],[2,"OP"],[2,"L"],
    [1,"OH"],[1,"S"],[1,"MB"],[1,"L"],[1,"OP"],
  ];
  const players = rosterSpec.map(([g, pos]) => makePlayer(g, pos, true));
  players.forEach((p, i) => p.number = i + 1);
  const byPos = pos => players.filter(p => p.pos === pos).sort((a, b) => overall(b) - overall(a));
  const lineup = [byPos("OH")[0], byPos("MB")[0], byPos("S")[0], byPos("OP")[0], byPos("MB")[1], byPos("OH")[1]]
    .map(p => p.id);
  const state = {
    year: 1, day: 1, players, lineup, liberoId: byPos("L")[0].id,
    reputation: 10, funds: 30, popularity: 12,
    facilities: { court: 1, gym: 1, video: 0 }, manager: 1,
    groupMenus: { ...DEFAULT_GROUP_MENUS },
    hand: [], wins: 0, losses: 0, champion: false, playedMatches: [],
    tutorialStep: 0, tutorialDone: false, unlocked: { lineup: false, club: false, tactics: false },
    log: ["🏐 青葉台高校バレーボール部、始動！まずは練習カードで選手を育てよう。"],
    muted: false, speed: "slow",
  };
  drawHand(state);
  return state;
}
function drawHand(state) {
  state.hand = shuffle(CARD_TEMPLATES).slice(0, 4).map(t => ({
    icon: t.icon, name: t.name, days: irnd(t.days[0], t.days[1]),
    fatigue: t.fatigue, boost: t.boost, mental: !!t.mental, rep: t.rep || 0, trust: t.trust || 0,
  }));
}
let S = null;
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    /* v2以前: セッターとリベロが「つなぎ組(link)」で一緒だったので分ける */
    const gm = s.groupMenus || {};
    if (gm.link !== undefined && gm.setter === undefined && gm.libero === undefined) {
      gm.libero = gm.link;
      gm.setter = gm.link === "receive" ? "toss" : gm.link;
      delete gm.link;
    }
    s.groupMenus = { ...DEFAULT_GROUP_MENUS, ...gm };
    if (!Array.isArray(s.playedMatches)) s.playedMatches = [];
    /* v3で試合後に止まったセーブの救済：勝敗数から消化済み大会を復元 */
    const playedCount = (s.wins || 0) + (s.losses || 0);
    Object.keys(MATCH_DAYS).map(Number).sort((a, b) => a - b).forEach((d, i) => {
      if (playedCount > i && s.day >= d && !s.playedMatches.includes(d)) s.playedMatches.push(d);
    });
    if (MATCH_DAYS[s.day] !== undefined && s.playedMatches.includes(s.day) && s.day < SEASON_DAYS)
      s.day += 1;
    s.players.forEach(p => { if (!p.lastGain) p.lastGain = {};
      if (!p.stats) p.stats = { spikePts: 0, blockPts: 0, servePts: 0, digs: 0 }; });
    uidSeq = Math.max(...s.players.map(p => p.id)) + 1;
    return s;
  } catch (e) { return null; }
}
const playerById = id => S.players.find(p => p.id === id);
function addLog(msg) { S.log.unshift(msg); S.log = S.log.slice(0, 40); }

/* ===== キャラ描画（等身寄り・陰影つき） ===== */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round((n >> 16) * f), 0, 255),
        g = clamp(Math.round((n >> 8 & 255) * f), 0, 255),
        b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}
/* pose: {crouch, jump, armL, armR, lean, legSpread, face} arm角度はラジアン(下=0) */
function drawFigure(ctx, x, y, h, look, jersey, number, pose) {
  const p = Object.assign({ crouch: 0, jump: 0, armL: .25, armR: -.25, lean: 0, legSpread: .16, run: 0 }, pose || {});
  const u = h / 100;                       // 単位
  const hipY = y - (46 - p.crouch * 12) * u - p.jump * u;
  const shoulderY = hipY - (30 - p.crouch * 6) * u;
  const leanX = p.lean * 10 * u;
  const shX = x + leanX, headR = 9.5 * u * (look.build ? 1 : 1);
  const headY = shoulderY - headR - 3 * u;
  const w = 13 * u * (look.build || 1);
  ctx.save();
  ctx.lineCap = "round";
  /* 脚 */
  const footSpread = (p.legSpread * 60 + p.crouch * 6) * u;
  const runOff = Math.sin(p.run) * 8 * u, runOff2 = Math.sin(p.run + Math.PI) * 8 * u;
  const leg = (side, footDx, footDy) => {
    const hipX = x + side * w * .38;
    const footX = x + side * footSpread + footDx, footY = y - p.jump * u + footDy;
    const kneeX = (hipX + footX) / 2 + side * 2 * u + p.crouch * 5 * u;
    const kneeY = (hipY + footY) / 2 - 2 * u;
    ctx.strokeStyle = shade(look.skin, .92); ctx.lineWidth = 6.4 * u;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
    ctx.strokeStyle = "#1f2a44"; ctx.lineWidth = 7.2 * u;   // 膝サポーター
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY - 3 * u); ctx.lineTo(kneeX, kneeY + 3 * u); ctx.stroke();
    ctx.strokeStyle = "#f5f7fa"; ctx.lineWidth = 5.6 * u;   // ソックス
    ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY - 3 * u); ctx.stroke();
    ctx.fillStyle = "#e8edf5";                              // シューズ
    ctx.beginPath(); ctx.ellipse(footX + 2.5 * u, footY - 1.6 * u, 6 * u, 2.6 * u, 0, 0, 7); ctx.fill();
    ctx.fillStyle = shade(jersey, .8);
    ctx.beginPath(); ctx.ellipse(footX + 2.5 * u, footY - .6 * u, 6 * u, 1.2 * u, 0, 0, 7); ctx.fill();
  };
  leg(-1, runOff, Math.max(0, Math.cos(p.run)) * -4 * u);
  leg(1, runOff2, Math.max(0, Math.cos(p.run + Math.PI)) * -4 * u);
  /* ショーツ */
  ctx.fillStyle = shade(jersey, .55);
  ctx.beginPath();
  ctx.moveTo(x - w * .62, hipY - 9 * u); ctx.lineTo(x + w * .62, hipY - 9 * u);
  ctx.lineTo(x + w * .72, hipY + 7 * u); ctx.lineTo(x + w * .18, hipY + 7 * u);
  ctx.lineTo(x, hipY + 1 * u); ctx.lineTo(x - w * .18, hipY + 7 * u);
  ctx.lineTo(x - w * .72, hipY + 7 * u); ctx.closePath(); ctx.fill();
  /* 胴（ユニフォーム・陰影） */
  const grad = ctx.createLinearGradient(shX - w, 0, shX + w, 0);
  grad.addColorStop(0, shade(jersey, .62)); grad.addColorStop(.45, jersey);
  grad.addColorStop(.75, shade(jersey, 1.25)); grad.addColorStop(1, shade(jersey, .7));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(shX - w * .78, shoulderY); ctx.lineTo(shX + w * .78, shoulderY);
  ctx.lineTo(x + w * .58, hipY - 7 * u); ctx.lineTo(x - w * .58, hipY - 7 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillRect(shX - w * .78, shoulderY + 3 * u, w * 1.56, 2.2 * u);
  if (number) {
    ctx.fillStyle = "#fff"; ctx.font = `800 ${13 * u}px sans-serif`;
    ctx.textAlign = "center"; ctx.fillText(number, shX, shoulderY + 20 * u);
  }
  /* 腕 */
  const arm = (side, ang) => {
    const sx = shX + side * w * .8, sy = shoulderY + 2 * u;
    const len1 = 17 * u, len2 = 15 * u;
    const ex = sx + Math.sin(ang) * len1, ey = sy + Math.cos(ang) * len1;
    const bend = ang + side * .35;
    const hx = ex + Math.sin(bend) * len2, hy = ey + Math.cos(bend) * len2;
    ctx.strokeStyle = shade(jersey, .9); ctx.lineWidth = 6.8 * u;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.sin(ang) * 7 * u, sy + Math.cos(ang) * 7 * u); ctx.stroke();
    ctx.strokeStyle = look.skin; ctx.lineWidth = 5.4 * u;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = shade(jersey, .75); ctx.lineWidth = 6 * u;  // アームスリーブ
    ctx.beginPath(); ctx.moveTo(ex, ey);
    ctx.lineTo(ex + (hx - ex) * .55, ey + (hy - ey) * .55); ctx.stroke();
    ctx.fillStyle = look.skin;
    ctx.beginPath(); ctx.arc(hx, hy, 3.4 * u, 0, 7); ctx.fill();
    return { hx, hy };
  };
  const handL = arm(-1, p.armL), handR = arm(1, p.armR);
  /* 首・頭・顔・髪 */
  ctx.fillStyle = shade(look.skin, .9);
  ctx.fillRect(shX - 3 * u, shoulderY - 6 * u, 6 * u, 7 * u);
  const faceGrad = ctx.createRadialGradient(shX - headR * .4, headY - headR * .4, headR * .2, shX, headY, headR * 1.15);
  faceGrad.addColorStop(0, shade(look.skin, 1.12)); faceGrad.addColorStop(1, shade(look.skin, .88));
  ctx.fillStyle = faceGrad;
  ctx.beginPath(); ctx.ellipse(shX, headY, headR * .86, headR, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#26222a";
  ctx.beginPath(); ctx.ellipse(shX - headR * .34, headY + headR * .05, 1.5 * u, 2.2 * u, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shX + headR * .34, headY + headR * .05, 1.5 * u, 2.2 * u, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = look.hair; ctx.lineWidth = 1.8 * u;   // 眉
  ctx.beginPath(); ctx.moveTo(shX - headR * .52, headY - headR * .22);
  ctx.lineTo(shX - headR * .18, headY - headR * .3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shX + headR * .52, headY - headR * .22);
  ctx.lineTo(shX + headR * .18, headY - headR * .3); ctx.stroke();
  ctx.strokeStyle = "rgba(120,70,50,.8)"; ctx.lineWidth = 1.3 * u;
  ctx.beginPath(); ctx.arc(shX, headY + headR * .48, 2.6 * u, .15 * Math.PI, .85 * Math.PI); ctx.stroke();
  ctx.fillStyle = look.hair;
  ctx.beginPath();
  if (look.hairStyle === 0) {          // 短髪
    ctx.ellipse(shX, headY - headR * .42, headR * .92, headR * .62, 0, Math.PI, 0);
    ctx.rect(shX - headR * .92, headY - headR * .48, headR * 1.84, headR * .3);
  } else if (look.hairStyle === 1) {   // ツンツン
    for (let i = -3; i <= 3; i++) {
      ctx.moveTo(shX + i * headR * .26 - 2.4 * u, headY - headR * .55);
      ctx.lineTo(shX + i * headR * .3, headY - headR * (1.25 - Math.abs(i) * .12));
      ctx.lineTo(shX + i * headR * .26 + 2.4 * u, headY - headR * .55);
    }
    ctx.ellipse(shX, headY - headR * .5, headR * .9, headR * .45, 0, Math.PI, 0);
  } else if (look.hairStyle === 2) {   // マッシュ
    ctx.ellipse(shX, headY - headR * .3, headR * .98, headR * .78, 0, Math.PI * .95, Math.PI * .05);
    ctx.rect(shX - headR * .98, headY - headR * .35, headR * 1.96, headR * .42);
  } else {                             // 坊主寄り
    ctx.ellipse(shX, headY - headR * .18, headR * .88, headR * .85, 0, Math.PI, 0);
  }
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.28)";
  ctx.beginPath(); ctx.ellipse(shX - headR * .35, headY - headR * .72, headR * .4, headR * .16, -.5, 0, 7); ctx.fill();
  ctx.restore();
  return { handL, handR, headY, headR };
}
function avatarCanvas(p, jersey) {
  const c = document.createElement("canvas");
  c.width = 92; c.height = 132;
  const ctx = c.getContext("2d");
  drawFigure(ctx, 46, 126, 118, p.look, jersey || "#f97316", p.number,
    { crouch: .15, armL: .5, armR: -.5, legSpread: .2 });
  return c;
}

/* ===== 画面遷移 ===== */
let currentTab = "home", detailId = null, selCard = 0, selSlot = null;
let filterPos = "ALL", sortKey = "overall";
const TUTORIAL = [
  ["🏐 ようこそ青葉台高校へ！", "弱小バレー部を全国へ導く育成ゲームだよ。最初は選手が弱いけど、練習で少しずつ強くなる。"],
  ["🃏 練習カードを選ぼう", "練習画面でカードを選ぶと日程マスが進む。止まるマスはカレンダー上で光るよ。組ごとに練習メニューも選べる。"],
  ["✨ スキルマスを狙おう", "✨マスに止まるとスキルを覚えられる。スキルは40種類、試合で発動するとバッジが出るよ。"],
  ["🏆 大会で勝とう", "21日ごとに大会がある。編成を整えて、作戦を選んで試合に臨もう。"],
  ["⛶ 横画面・全画面", "右上の「全画面」ボタンで横向き全画面にできるよ。試合はデフォルトゆっくり再生。"],
];
function checkUnlocks() {
  const before = JSON.stringify(S.unlocked);
  if (S.day >= 3) S.unlocked.lineup = true;
  if (S.day >= 7) S.unlocked.club = true;
  if (S.day >= 14) S.unlocked.tactics = true;
  if (JSON.stringify(S.unlocked) !== before) toast("🔓 新しい要素が解禁された！");
}
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hidden"), 2600);
}
let modalOnClose = null;
function showModal(html, onClose) {
  $("#modalCard").innerHTML = html; $("#modal").classList.remove("hidden");
  modalOnClose = onClose || null;
}
function hideModal() {
  $("#modal").classList.add("hidden");
  const cb = modalOnClose; modalOnClose = null;
  if (cb) cb();
}
function nextMatchDay() {
  for (let d = S.day; d <= SEASON_DAYS; d++)
    if (MATCH_DAYS[d] !== undefined && !(S.playedMatches || []).includes(d)) return d;
  return null;
}
function reputationRank() {
  return S.reputation >= 90 ? "👑 名門" : S.reputation >= 65 ? "🔥 強豪"
    : S.reputation >= 40 ? "⭐ 中堅" : S.reputation >= 20 ? "🌱 新興" : "🐣 弱小";
}
function topAbilities(p, n) {
  return ABILITIES.slice().sort((a, b) => p.ab[b.key] - p.ab[a.key]).slice(0, n || 3);
}
function miniAbilityHTML(p) {
  return topAbilities(p, 3).map(a =>
    `<span class="miniAb">${a.icon}${rankOf(p.ab[a.key])}<b>${Math.floor(p.ab[a.key])}</b></span>`).join("");
}
function renderStatus() {
  const nm = nextMatchDay();
  $("#statusBar").innerHTML =
    `<span class="statChip">📅 ${S.year}年目 ${S.day}日目</span>` +
    `<span class="statChip">🏆 次の大会 ${nm ? `あと${nm - S.day}日` : "—"}</span>` +
    `<span class="statChip">⭐ 評判 <b>${S.reputation}</b></span>` +
    `<span class="statChip">💰 部費 <b>${S.funds}万</b></span>` +
    `<span class="statChip">📣 人気 <b>${S.popularity}</b></span>` +
    `<span class="statChip">🏅 ${S.wins}勝${S.losses}敗</span>`;
  $$("#tabs button").forEach(b => {
    const tab = b.dataset.tab;
    const locked = (tab === "lineup" && !S.unlocked.lineup) || (tab === "club" && !S.unlocked.club);
    b.classList.toggle("locked", locked);
    b.classList.toggle("active", tab === currentTab);
    const icon = b.querySelector(".tabIcon");
    if (icon && locked && !icon.dataset.orig) { icon.dataset.orig = icon.textContent; icon.textContent = "🔒"; }
    if (icon && !locked && icon.dataset.orig) { icon.textContent = icon.dataset.orig; delete icon.dataset.orig; }
  });
}
function boardHTML(landDay) {
  let html = `<div class="board">`;
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const t = squareType(d), info = SQUARE_INFO[t];
    const cls = ["square", t + "Sq"];
    if (d < S.day) cls.push("done");
    if (d === S.day) cls.push("today");
    if (landDay && d > S.day && d < landDay) cls.push("path");
    if (landDay && d === landDay) cls.push("land");
    html += `<div class="${cls.join(" ")}" title="${d}日目 ${info.label}">${d === S.day ? "🚩" : info.icon}<small>${d}</small></div>`;
  }
  return html + `</div><div class="legend">` +
    Object.values(SQUARE_INFO).map(i => `<span>${i.icon}${i.label}</span>`).join("") +
    `<span>🚩今日</span><span>🎯止まるマス</span></div>`;
}
function conditionIcon(p) { return p.condition >= 70 ? "😄好調" : p.condition >= 45 ? "🙂普通" : "😖不調"; }
function fatigueIcon(p) { return p.fatigue >= 70 ? "🥵限界" : p.fatigue >= 40 ? "😓疲れ" : "💪元気"; }

function renderHome(app) {
  const nm = nextMatchDay();
  const opp = nm ? OPPONENTS[MATCH_DAYS[nm]] : null;
  const tired = S.players.filter(p => p.fatigue >= 65);
  const starters = S.lineup.map(playerById).filter(Boolean);
  app.innerHTML = `<div class="screen"><div class="homeGrid">
    <div class="panel bigAction">
      <h3>🎯 今日やること</h3>
      ${nm === S.day
        ? `<button class="primaryBtn" id="goMatch">🏆 大会へ！ vs ${opp.name}</button>`
        : !nm && (S.playedMatches || []).includes(SEASON_DAYS)
        ? `<button class="primaryBtn" id="goNextYear">🌸 翌年へ進む</button>`
        : `<button class="primaryBtn" id="goTrain">🃏 練習カードを選ぶ</button>`}
      <ul class="checkList">
        <li>📅 ${S.year}年目 ${S.day}日目 ${nm ? `／ 次の大会まであと${nm - S.day}日` : ""}</li>
        <li>${opp ? `⚔️ 次の相手：${opp.name}（強さ目安 ${opp.level}）` : "🏁 シーズン終了"}</li>
        <li>${tired.length ? `🥵 疲れている選手：${tired.map(p => p.name).join("、")}` : "💪 全員コンディション良好"}</li>
        <li>${S.unlocked.lineup ? "🧩 編成OK" : "🔒 編成は3日目に解禁"} ／ ${S.unlocked.club ? "🏫 部活OK" : "🔒 部活は7日目に解禁"}</li>
        <li>${reputationRank()}（評判 ${S.reputation}）／ 🎯 目標：84日目の決勝で全国制覇</li>
      </ul>
      ${!S.tutorialDone ? `<button class="ghostBtn" id="tutBtn">📖 チュートリアルを見る（${S.tutorialStep + 1}/${TUTORIAL.length}）</button>` : ""}
    </div>
    <div class="panel scrollY">
      <h3>👥 スタメン（ローテーション順）</h3>
      <div class="miniRoster" id="miniRoster"></div>
      <h3 style="margin-top:10px">📰 部活日誌</h3>
      <div class="resultList">${S.log.slice(0, 6).map(l => `<div>${l}</div>`).join("")}</div>
    </div>
  </div></div>`;
  const mr = $("#miniRoster");
  starters.concat([playerById(S.liberoId)]).filter(Boolean).forEach((p, i) => {
    const d = document.createElement("div"); d.className = "miniCard";
    d.appendChild(avatarCanvas(p, p.id === S.liberoId ? "#2563eb" : "#f97316"));
    d.insertAdjacentHTML("beforeend",
      `<div>${i < 6 ? "①②③④⑤⑥"[i] : "L"} ${p.name}</div><div>${POS[p.pos].short} ${rankBadge(overall(p))} ${overall(p)}</div><div>${miniAbilityHTML(p)}</div>`);
    mr.appendChild(d);
  });
  const gt = $("#goTrain"); if (gt) gt.onclick = () => switchTab("train");
  const gm = $("#goMatch"); if (gm) gm.onclick = () => switchTab("match");
  const gn = $("#goNextYear"); if (gn) gn.onclick = () => nextYear();
  const tb = $("#tutBtn"); if (tb) tb.onclick = showTutorial;
}
function showTutorial() {
  const [title, body] = TUTORIAL[S.tutorialStep];
  showModal(`<h2>${title}</h2><p>${body}</p>
    <div class="choiceRow">
      ${S.tutorialStep < TUTORIAL.length - 1
        ? `<button class="primaryBtn" id="tutNext">次へ ▶</button>`
        : `<button class="primaryBtn" id="tutNext">はじめる！</button>`}
      <button class="ghostBtn" id="tutSkip">スキップ</button>
    </div>`);
  $("#tutNext").onclick = () => {
    S.tutorialStep++;
    if (S.tutorialStep >= TUTORIAL.length) { S.tutorialDone = true; hideModal(); }
    else showTutorial();
    save(); render();
  };
  $("#tutSkip").onclick = () => { S.tutorialDone = true; hideModal(); save(); render(); };
}

/* ===== 練習 ===== */
function greatChance(card) {
  return clamp(Math.round(8 + S.manager * 3 + (S.facilities.court - 1) * 2 +
    (card.boost >= 1.4 ? 4 : 0)), 5, 40);
}
function landingDay(card) {
  let d = S.day + card.days;
  const nm = nextMatchDay();
  if (nm && d > nm) d = nm;
  return Math.min(d, SEASON_DAYS);
}
function renderTrain(app) {
  const card = S.hand[selCard] || S.hand[0];
  const land = landingDay(card);
  app.innerHTML = `<div class="screen trainScreen">
    <div class="trainTop">
      <div class="panel trainCal">
        <h3>📅 日程カレンダー（止まるマスが光るよ）</h3>
        ${boardHTML(land)}
      </div>
      <div class="trainSide">
        <div class="cardRow">
          ${S.hand.map((c, i) => `<button class="pCard ${i === selCard ? "sel" : ""}" data-card="${i}">
            <div class="pIcon">${c.icon}</div><div class="pName">${c.name}</div>
            <div class="pMeta">📅 ${c.days}日進む ／ ${c.fatigue >= 0 ? `🥵 疲労+${c.fatigue}` : `😴 疲労${c.fatigue}`}<br>
            📈 効果×${c.boost}${c.rep ? ` ／ ⭐評判+${c.rep}` : ""}${c.trust ? ` ／ 🤝信頼+${c.trust}` : ""}<br>
            ✨ 大成功 ${greatChance(c)}%</div>
          </button>`).join("")}
        </div>
        <div class="trainAction">
          <div class="trainSummary">🎯 ${land}日目の「${SQUARE_INFO[squareType(land)].icon}${SQUARE_INFO[squareType(land)].label}」マスに止まる
            ${squareType(land) === "boost" ? "（練習効果1.5倍！）" : squareType(land) === "skill" ? "（スキル習得）" : ""}
            ／ 📌は個別指定中</div>
          <button class="primaryBtn" id="doTrain">▶ この練習で進む</button>
        </div>
      </div>
    </div>
    <div class="groupRow">
      ${GROUPS.map(g => {
        const members = S.players.filter(p => POS[p.pos].group === g.key);
        return `<div class="groupBox"><h4>${g.icon} ${g.name}（${g.desc}）</h4>
          <div class="members">${members.map(p => `${p.name.split(" ")[0]}${p.menuOverride ? "📌" : ""}`).join("、")}</div>
          <div class="menuBtns">${MENUS.map(m =>
            `<button data-group="${g.key}" data-menu="${m.key}" title="${m.name}" class="${S.groupMenus[g.key] === m.key ? "on" : ""}">${m.icon}${({serve:"サーブ",attack:"攻撃",receive:"守備",toss:"トス",block:"壁",defense:"つなぎ",physical:"体力",mental:"座学",team:"連携",rest:"休養"})[m.key]}</button>`).join("")}
          </div></div>`;
      }).join("")}
    </div>
  </div>`;
  $$(".pCard", app).forEach(b => b.onclick = () => { selCard = +b.dataset.card; render(); });
  $$("[data-group]", app).forEach(b => b.onclick = () => {
    S.groupMenus[b.dataset.group] = b.dataset.menu; save(); render();
  });
  $("#doTrain").onclick = () => doTraining(card);
}
function doTraining(card) {
  const land = landingDay(card);
  const sq0 = squareType(land);
  const great = card.boost > 0 && Math.random() * 100 < greatChance(card);
  const squareBoost = sq0 === "boost" ? 1.5 : 1;
  const results = [];
  for (const p of S.players) {
    const menuKey = p.menuOverride || S.groupMenus[POS[p.pos].group];
    const menu = menuByKey(menuKey);
    const fit = menu.fit[p.pos];
    let gained = []; p.lastGain = {};
    if (card.boost > 0 && menuKey !== "rest") {
      for (const [abKey, rate] of Object.entries(menu.gain)) {
        const facilityBonus = 1 + (S.facilities.court - 1) * .12 + (S.facilities.gym - 1) * .08;
        let amount = rate * card.boost * fit * p.growth * facilityBonus * rnd(1.2, 2.6)
          * squareBoost * (great ? 1.8 : 1);
        if (card.mental && abKey !== "mental") amount *= .4;
        if (p.skills.some(id => SKILLS[id].name === "成長株")) amount *= 1.25;
        if (amount >= .35) {
          const before = p.ab[abKey];
          p.ab[abKey] = clamp(Math.round((p.ab[abKey] + amount) * 10) / 10, 5, 99);
          const upAmt = Math.floor(p.ab[abKey]) - Math.floor(before);
          if (upAmt > 0) {
            p.lastGain[abKey] = upAmt;
            const rankUp = rankOf(p.ab[abKey]) !== rankOf(before);
            gained.push(`${ABILITIES.find(a => a.key === abKey).icon}${rankOf(p.ab[abKey])}${Math.floor(p.ab[abKey])} <span class="up">+${upAmt}${rankUp ? " ランクUP!" : ""}</span>`);
          }
        }
      }
    }
    p.fatigue = clamp(p.fatigue + card.fatigue + (menuKey === "rest" ? -25 : 0) -
      (p.skills.some(id => SKILLS[id].name === "鉄人") ? 4 : 0), 0, 100);
    p.condition = clamp(p.condition + irnd(-6, 6) + (p.fatigue > 70 ? -8 : 2), 5, 100);
    if (card.trust) p.trust = clamp(p.trust + card.trust, 0, 100);
    if (gained.length) results.push(`${p.name}（${menu.icon}${menu.name}）<span class="up">${gained.join(" ")}</span>`);
    else if (fit === 0 && menuKey !== "rest")
      results.push(`${p.name}（${menu.icon}${menu.name}）<span class="warn">ポジション的に効果なし…</span>`);
  }
  if (card.rep) { S.reputation += card.rep; S.popularity += 1; }
  const from = S.day;
  S.day = land;
  drawHand(S); selCard = 0;
  checkUnlocks(); save();
  const sq = squareType(land);
  let extra = "";
  if (sq === "funds") { const f = irnd(8, 18); S.funds += f; extra = `<p>💰 後援会から部費 ${f}万円が届いた！</p>`; }
  if (sq === "rest") { S.players.forEach(p => p.fatigue = clamp(p.fatigue - 20, 0, 100)); extra = `<p>😴 休養マスで全員の疲労が回復した。</p>`; }
  if (sq === "boost") extra = `<p>⭐ 練習効率UPマス！この練習の効果が1.5倍になった。</p>`;
  if (sq === "bad") { const p = pick(S.players); p.condition = clamp(p.condition - 18, 5, 100);
    extra = `<p>☔ ${p.name}が軽い捻挫…調子が下がった。無理は禁物。</p>`; }
  if (great) extra = `<p class="up">✨✨ 大成功！練習の効果が大きく上がった！</p>` + extra;
  addLog(`🃏 ${card.name}で${from}日目→${land}日目へ進んだ。`);
  save();
  showModal(`<h2>${card.icon} ${card.name}の結果</h2>
    <div class="resultList scrollY" style="max-height:46dvh">${results.length ? results.map(r => `<div>${r}</div>`).join("") : "大きな変化はなかった。"}</div>
    ${extra}
    <div class="choiceRow">
      ${sq === "skill" ? `<button class="primaryBtn" id="sqSkill">✨ スキル取得へ</button>` : ""}
      ${sq === "event" ? `<button class="primaryBtn" id="sqEvent">🎲 イベント発生！</button>` : ""}
      ${sq === "match" ? `<button class="primaryBtn" id="sqMatch">🏆 大会へ進む</button>` : ""}
      <button class="ghostBtn" id="sqClose">閉じる</button>
    </div>`);
  $("#sqClose").onclick = () => { hideModal(); render(); };
  const sk = $("#sqSkill"); if (sk) sk.onclick = skillSquare;
  const ev = $("#sqEvent"); if (ev) ev.onclick = eventSquare;
  const ma = $("#sqMatch"); if (ma) ma.onclick = () => { modalOnClose = null; hideModal(); switchTab("match"); };
  renderStatus();
}
function skillSquare() {
  const candidates = S.players.filter(p => p.skills.length < 6);
  const p = pick(candidates.length ? candidates : S.players);
  const options = shuffle(SKILLS.filter(s => !p.skills.includes(s.id))).slice(0, 3);
  showModal(`<h2>✨ スキル取得マス！</h2>
    <p>${p.name}（${POS[p.pos].name}）が新しいスキルを覚えられそう。どれにする？</p>
    <div class="choiceRow" style="flex-direction:column;align-items:stretch">
      ${options.map(s => `<button class="skillBox" data-skill="${s.id}" style="text-align:left;color:#eef4ff">
        <b>${s.icon} ${s.name}</b>（効果+${s.power}%）<br>${s.desc}</button>`).join("")}
    </div>`);
  $$("[data-skill]").forEach(b => b.onclick = () => {
    const s = SKILLS[+b.dataset.skill];
    p.skills.push(s.id);
    addLog(`✨ ${p.name}がスキル「${s.name}」を覚えた！`);
    save(); hideModal(); toast(`✨ ${p.name}が「${s.name}」を習得！`); render();
  });
}
function eventSquare() {
  const events = [
    () => { const p = pick(S.players); p.trust = clamp(p.trust + 12, 0, 100);
      return `🤝 ${p.name}とじっくり話した。信頼が上がった！`; },
    () => { S.popularity += 4; return `📣 地元紙に取り上げられた！人気+4`; },
    () => { const p = pick(S.players); p.condition = clamp(p.condition + 25, 0, 100);
      return `🌈 ${p.name}の調子が急上昇！`; },
    () => { S.funds = Math.max(0, S.funds - 5); return `🧹 ボールが破れて買い替えた。部費-5万`; },
    () => { S.players.forEach(p => p.fatigue = clamp(p.fatigue - 10, 0, 100));
      return `🍙 マネージャーの差し入れで全員回復！`; },
  ];
  const msg = pick(events)();
  addLog("🎲 " + msg); save();
  showModal(`<h2>🎲 イベント</h2><p>${msg}</p>
    <div class="choiceRow"><button class="primaryBtn" id="evClose">OK</button></div>`);
  $("#evClose").onclick = () => { hideModal(); render(); };
}

/* ===== 編成 ===== */
const SLOT_POS = [ // ローテーション位置 1..6（自コート左半分、ネットは中央）
  { x: 16, y: 78 }, { x: 38, y: 76 }, { x: 38, y: 50 },
  { x: 38, y: 24 }, { x: 16, y: 22 }, { x: 16, y: 50 },
];
function renderLineup(app) {
  if (!S.unlocked.lineup) {
    app.innerHTML = `<div class="screen"><div class="panel"><h2>🔒 編成は3日目に解禁</h2>
      <p>まずは練習カードで日程を進めよう。</p></div></div>`; return;
  }
  const bench = S.players.filter(p => !S.lineup.includes(p.id) && p.id !== S.liberoId);
  app.innerHTML = `<div class="screen">
    <div style="display:flex;gap:10px;align-items:center">
      <h2>🧩 編成</h2>
      <div style="font-size:13px">${selSlot === null
        ? "① 入れ替えたい選手をタップ → ② 相手をタップ"
        : `① ${playerById(selSlot).name} 選択中 → ② 入れ替えたい選手をタップ`}</div>
      ${selSlot !== null ? `<button class="smallBtn" id="cancelSel">キャンセル</button>` : ""}
    </div>
    <div class="courtDiagram" id="courtDiagram">
      <div class="netLine"></div>
      <div class="attackLine" style="left:33%"></div>
      <div class="attackLine" style="left:67%"></div>
      <div style="position:absolute;right:12px;top:8px;color:#fff;font-weight:700">相手コート →</div>
    </div>
    <div class="benchRow" id="benchRow"></div>
  </div>`;
  const cd = $("#courtDiagram");
  S.lineup.forEach((id, i) => {
    const p = playerById(id);
    const slot = document.createElement("button");
    slot.className = "slot" + (selSlot === id ? " sel" : "");
    slot.style.left = SLOT_POS[i].x + "%"; slot.style.top = SLOT_POS[i].y + "%";
    slot.appendChild(avatarCanvas(p));
    slot.insertAdjacentHTML("beforeend",
      `<div><span class="posLabel">${"①②③④⑤⑥"[i]} ${POS[p.pos].short}</span> ${p.name}</div>
       <div>${rankBadge(overall(p))} ${overall(p)} ${conditionIcon(p)}</div>
       <div>${miniAbilityHTML(p)}</div>
       <div>${p.skills.length ? p.skills.map(id => SKILLS[id].icon).join("") : ""}</div>`);
    slot.onclick = () => tapPlayer(id);
    cd.appendChild(slot);
  });
  const lib = playerById(S.liberoId);
  const libSlot = document.createElement("button");
  libSlot.className = "slot" + (selSlot === lib.id ? " sel" : "");
  libSlot.style.left = "8%"; libSlot.style.top = "50%";
  libSlot.appendChild(avatarCanvas(lib, "#2563eb"));
  libSlot.insertAdjacentHTML("beforeend",
    `<div><span class="posLabel">L リベロ</span> ${lib.name}</div><div>${rankBadge(overall(lib))} ${overall(lib)}</div>`);
  libSlot.onclick = () => tapPlayer(lib.id);
  cd.appendChild(libSlot);
  const br = $("#benchRow");
  br.innerHTML = `<span style="align-self:center;font-size:13px">🪑 ベンチ：</span>`;
  bench.forEach(p => {
    const b = document.createElement("button");
    b.className = "benchChip" + (selSlot === p.id ? " sel" : "");
    b.innerHTML = `${POS[p.pos].short} ${p.name} ${rankBadge(overall(p))}${overall(p)} ${conditionIcon(p)} ${miniAbilityHTML(p)}`;
    b.onclick = () => tapPlayer(p.id);
    br.appendChild(b);
  });
  const cs = $("#cancelSel"); if (cs) cs.onclick = () => { selSlot = null; render(); };
}
function tapPlayer(id) {
  if (selSlot === null) { selSlot = id; render(); return; }
  if (selSlot === id) { selSlot = null; render(); return; }
  const a = selSlot, b = id;
  const swapIn = arr => {
    const ia = arr.indexOf(a), ib = arr.indexOf(b);
    if (ia >= 0 && ib >= 0) { [arr[ia], arr[ib]] = [arr[ib], arr[ia]]; return true; }
    if (ia >= 0) { arr[ia] = b; return true; }
    if (ib >= 0) { arr[ib] = a; return true; }
    return false;
  };
  if (a === S.liberoId || b === S.liberoId) {
    const other = a === S.liberoId ? b : a;
    const li = S.lineup.indexOf(other);
    if (li >= 0) { S.lineup[li] = S.liberoId; }
    S.liberoId = other;
  } else swapIn(S.lineup);
  selSlot = null; save(); toast("🔄 入れ替えた！"); render();
}

/* ===== 選手一覧・詳細 ===== */
function renderPlayers(app) {
  if (detailId !== null) return renderDetail(app);
  let list = S.players.filter(p => filterPos === "ALL" || p.pos === filterPos);
  const keyFn = p => sortKey === "overall" ? overall(p) : sortKey === "grade" ? p.grade : p.ab[sortKey];
  list = list.slice().sort((a, b) => keyFn(b) - keyFn(a));
  app.innerHTML = `<div class="screen">
    <div class="filterRow"><h2 style="margin-right:6px">👥 選手</h2>
      ${["ALL","S","OH","OP","MB","L"].map(k =>
        `<button class="smallBtn ${filterPos === k ? "on" : ""}" data-filter="${k}">${k === "ALL" ? "全員" : POS[k].short}</button>`).join("")}
      <span style="margin-left:8px">並び替え：</span>
      <select id="sortSel" style="font-size:13px;padding:4px;border-radius:8px">
        <option value="overall">総合</option><option value="grade">学年</option>
        ${ABILITIES.map(a => `<option value="${a.key}">${a.icon}${a.name}</option>`).join("")}
      </select>
    </div>
    <div class="playerGrid scrollY" id="playerGrid" style="align-content:start"></div>
  </div>`;
  $("#sortSel").value = sortKey;
  $("#sortSel").onchange = e => { sortKey = e.target.value; render(); };
  $$("[data-filter]", app).forEach(b => b.onclick = () => { filterPos = b.dataset.filter; render(); });
  const grid = $("#playerGrid");
  list.forEach(p => {
    const card = document.createElement("button");
    card.className = "playerCard";
    card.appendChild(avatarCanvas(p, p.id === S.liberoId ? "#2563eb" : "#f97316"));
    card.insertAdjacentHTML("beforeend", `<div class="pInfo">
      <div class="pName">#${p.number} ${p.name}</div>
      <div>${p.grade}年 ${POS[p.pos].name} ${p.height}cm</div>
      <div>総合 ${rankBadge(overall(p))} <b>${overall(p)}</b> ${conditionIcon(p)} ${fatigueIcon(p)}</div>
      <div>${miniAbilityHTML(p)}</div>
      <div>${p.skills.length ? p.skills.map(id => SKILLS[id].icon).join("") : "スキルなし"}</div>
    </div>`);
    card.onclick = () => { detailId = p.id; render(); };
    grid.appendChild(card);
  });
}
function renderDetail(app) {
  const p = playerById(detailId);
  if (!p) { detailId = null; return renderPlayers(app); }
  const idx = S.players.indexOf(p);
  app.innerHTML = `<div class="screen">
    <div style="display:flex;gap:8px;align-items:center">
      <button class="ghostBtn" id="backBtn">← 選手一覧</button>
      <h2>#${p.number} ${p.name}</h2>
      <span>${p.grade}年生 ／ ${POS[p.pos].name} ／ ${p.height}cm</span>
      <span style="flex:1"></span>
      <button class="smallBtn" id="prevP">◀ 前の選手</button>
      <span>${idx + 1}/${S.players.length}人</span>
      <button class="smallBtn" id="nextP">次の選手 ▶</button>
    </div>
    <div class="cols">
      <div class="panel" style="flex:0 0 190px;text-align:center" id="detailAvatar">
        <div style="font-size:15px;margin-top:4px">総合 ${rankBadge(overall(p))} <b style="font-size:22px">${overall(p)}</b></div>
        <div style="font-size:13px;line-height:1.9;text-align:left">
          ${conditionIcon(p)} 調子 ${Math.round(p.condition)}<br>
          ${fatigueIcon(p)} 疲労 ${Math.round(p.fatigue)}<br>
          🤝 信頼 ${Math.round(p.trust)}<br>
          📈 成長タイプ ${p.growth >= 1.2 ? "大器晩成" : p.growth >= 1 ? "順調" : "早熟"}
        </div>
      </div>
      <div class="panel scrollY" style="flex:1">
        <h3>📊 能力</h3>
        ${ABILITIES.map(a => `<div class="abilityRow" title="${a.desc}">
          <span>${a.icon} ${a.name}</span>${rankBadge(p.ab[a.key])}
          <span class="bar"><i style="width:${clamp(p.ab[a.key], 0, 100)}%"></i></span>
          <b>${Math.floor(p.ab[a.key])}${p.lastGain && p.lastGain[a.key] ? ` <span class="up">↑${p.lastGain[a.key]}</span>` : ""}</b></div>
          <div class="abDesc">${a.desc}</div>`).join("")}
        <div class="abDesc">ランク目安：S=90〜 A=80〜 B=70〜 C=60〜 D=50〜 E=40〜 F=30〜 G=〜29 ／ ↑は直近の練習で伸びた分</div>
        <h3 style="margin-top:10px">🏐 今シーズンの記録</h3>
        <div style="font-size:13px">💥スパイク得点 ${p.stats.spikePts} ／ 🧱ブロック ${p.stats.blockPts}
          ／ 🎯サービスエース ${p.stats.servePts} ／ 🛡️ディグ ${p.stats.digs}</div>
        <h3 style="margin-top:10px">📌 個別練習メニュー（組の設定より優先）</h3>
        <div class="menuBtns">
          <button data-ov="" class="${!p.menuOverride ? "on" : ""}">組に従う</button>
          ${MENUS.map(m => `<button data-ov="${m.key}" class="${p.menuOverride === m.key ? "on" : ""}">${m.icon}${m.name.replace("練習", "")}</button>`).join("")}
        </div>
        <div style="font-size:12px;color:#b9d2f5;margin-top:4px">
          例：リベロに🤲トスを個別指定すれば、リベロ組がレシーブ練習でもこの選手だけトス練習になるよ。</div>
      </div>
      <div class="panel scrollY" style="flex:0 0 270px">
        <h3>✨ スキル（${p.skills.length}個）</h3>
        ${p.skills.length ? p.skills.map(id => { const s = SKILLS[id];
          return `<div class="skillBox" style="margin-bottom:6px"><b>${s.icon} ${s.name}</b> +${s.power}%<br>${s.desc}</div>`; }).join("")
          : "<p style='font-size:13px'>まだスキルがない。✨スキルマスを狙おう。</p>"}
      </div>
    </div>
  </div>`;
  const av = avatarCanvas(p, p.id === S.liberoId ? "#2563eb" : "#f97316");
  av.style.width = "110px"; av.style.height = "158px";
  $("#detailAvatar").prepend(av);
  $("#backBtn").onclick = () => { detailId = null; render(); };
  $("#prevP").onclick = () => { detailId = S.players[(idx - 1 + S.players.length) % S.players.length].id; render(); };
  $("#nextP").onclick = () => { detailId = S.players[(idx + 1) % S.players.length].id; render(); };
  $$("[data-ov]", app).forEach(b => b.onclick = () => {
    p.menuOverride = b.dataset.ov || null; save(); render();
    toast(p.menuOverride ? `📌 ${p.name}は${menuByKey(p.menuOverride).name}に個別指定` : "組の設定に戻した");
  });
}

/* ===== 部活 ===== */
function renderClub(app) {
  if (!S.unlocked.club) {
    app.innerHTML = `<div class="screen"><div class="panel"><h2>🔒 部活は7日目に解禁</h2>
      <p>設備投資やマネージャー支援ができるようになるよ。</p></div></div>`; return;
  }
  const fac = [
    ["court", "🏟️", "体育館・コート", "練習効果UP"],
    ["gym", "🏋️", "トレーニング器具", "フィジカル効果UP"],
    ["video", "📹", "ビデオ分析室", "メンタル・座学効果UP"],
  ];
  app.innerHTML = `<div class="screen"><div class="cols">
    <div class="panel scrollY" style="flex:1">
      <h3>🏫 設備（部費 💰${S.funds}万）</h3>
      ${fac.map(([k, icon, name, desc]) => {
        const lv = S.facilities[k], cost = (lv + 1) * 15;
        return `<div class="facilityRow" style="margin-bottom:8px">
          <div>${icon} <b>${name}</b> Lv${lv}<br><small>${desc}</small></div>
          <button class="smallBtn" data-fac="${k}" ${S.funds < cost || lv >= 5 ? "disabled" : ""}>
            ${lv >= 5 ? "MAX" : `強化 💰${cost}万`}</button></div>`;
      }).join("")}
      <div class="facilityRow">
        <div>🧑‍🤝‍🧑 <b>マネージャー支援</b> Lv${S.manager}<br><small>疲労回復と信頼UP</small></div>
        <button class="smallBtn" id="mgrBtn" ${S.funds < S.manager * 12 || S.manager >= 5 ? "disabled" : ""}>
          ${S.manager >= 5 ? "MAX" : `強化 💰${S.manager * 12}万`}</button>
      </div>
      <button class="ghostBtn" id="restAll" style="margin-top:10px">🍙 マネージャー飯で全員回復（💰5万）</button>
      <div style="font-size:13px;margin-top:10px;line-height:1.8">
        ${reputationRank()}（評判 ${S.reputation}）<br>
        🌟 特待生スカウト：${S.reputation >= 60 ? "評判60以上で翌年の新入生に特待生が来る！" : `評判60で解禁（あと${60 - S.reputation}）`}<br>
        🧑‍🤝‍🧑 マネージャーLv${S.manager}：練習の大成功率UP・回復量UP</div>
    </div>
    <div class="panel scrollY" style="flex:1">
      <h3>📰 部活日誌</h3>
      <div class="resultList">${S.log.map(l => `<div>${l}</div>`).join("")}</div>
      <button class="ghostBtn" id="resetBtn" style="margin-top:12px">🗑️ 最初からやり直す</button>
    </div>
  </div></div>`;
  $$("[data-fac]", app).forEach(b => b.onclick = () => {
    const k = b.dataset.fac, cost = (S.facilities[k] + 1) * 15;
    if (S.funds < cost) return;
    S.funds -= cost; S.facilities[k]++;
    addLog(`🏫 設備を強化した（Lv${S.facilities[k]}）`); save(); render();
  });
  $("#mgrBtn").onclick = () => {
    const cost = S.manager * 12;
    if (S.funds < cost) return;
    S.funds -= cost; S.manager++; save(); render(); toast("🧑‍🤝‍🧑 マネージャー支援が強化された！");
  };
  $("#restAll").onclick = () => {
    if (S.funds < 5) { toast("💰 部費が足りない"); return; }
    S.funds -= 5;
    S.players.forEach(p => { p.fatigue = clamp(p.fatigue - 15 - S.manager * 3, 0, 100);
      p.trust = clamp(p.trust + 2, 0, 100); });
    save(); render(); toast("🍙 全員回復した！");
  };
  $("#resetBtn").onclick = () => {
    showModal(`<h2>🗑️ 最初からやり直す？</h2><p>今のセーブは消えてしまうよ。</p>
      <div class="choiceRow"><button class="primaryBtn" id="resetYes">やり直す</button>
      <button class="ghostBtn" id="resetNo">やめる</button></div>`);
    $("#resetYes").onclick = () => { S = newGame(); save(); hideModal(); switchTab("home"); };
    $("#resetNo").onclick = hideModal;
  };
}
function renderHelp(app) {
  app.innerHTML = `<div class="screen"><div class="panel scrollY">
    <h2>❓ 遊び方</h2>
    <div class="resultList">
      <div>🃏 <b>練習カード</b>を選ぶと日程マスが進む。止まるマスはカレンダーで光るよ。</div>
      <div>👥 練習は<b>セッター組・リベロ組・スパイカー組・ブロッカー組</b>ごとにメニューを選べる。リベロはレシーブ、セッターはトスのように別々に指定できるよ。選手詳細で個別指定もできる。</div>
      <div>✨ <b>スキルマス</b>で40種のスキルを習得。試合で発動するとバッジと効果%が出る。</div>
      <div>🏆 21日ごとに<b>大会</b>。作戦（14日目解禁）と交代で勝ちを目指そう。84日目の決勝に勝てば全国制覇！</div>
      <div>📖 ルール：同じ選手の連続タッチ禁止（ブロックのワンタッチ後はOK）、リベロはアタック・サーブ・ブロック不可、ローテーションでサーブ順が回る。</div>
      <div>⛶ 右上の<b>全画面</b>ボタンで横向き全画面。試合速度はデフォルトゆっくり。</div>
      <div>💾 セーブは自動でこの端末に保存される（スペース版とは別）。</div>
    </div>
    <div class="choiceRow"><button class="primaryBtn" id="helpTut">📖 チュートリアルをもう一度</button></div>
  </div></div>`;
  $("#helpTut").onclick = () => { S.tutorialStep = 0; S.tutorialDone = false; showTutorial(); };
}

/* ===== 試合エンジン（ルール精査済みラリー生成） ===== */
/* コート座標: x -9..9（ネット0）, y -4.5(奥)..4.5(手前) */
const BASE_POS = { // ローテーション位置1..6 の基本位置（自チーム=左）
  1: [-7.6, 3.2], 2: [-2.2, 3.4], 3: [-2.2, 0], 4: [-2.2, -3.4], 5: [-7.6, -3.2], 6: [-7.2, 0],
};
const FRONT = [2, 3, 4], BACK = [1, 5, 6];
function skillBonus(p, phase) {
  let total = 0; const fired = [];
  for (const id of p.skills || []) {
    const s = SKILLS[id];
    if (s.phase === phase || (phase === "mental" && s.phase === "mental")) {
      total += s.power; fired.push(s);
    }
  }
  return { total, fired };
}
function eff(p, key) {
  return p.ab[key] * (0.75 + p.condition / 200) * (1 - p.fatigue / 260);
}
/* court: [{player, rotPos, team}] 12人。戻り値 {touches, winner} */
function generateRally(us, opp, servingTeam, tactic) {
  const touches = [];
  const teamOf = t => t === "us" ? us : opp;
  const other = t => t === "us" ? "opp" : "us";
  let lastToucher = null; // 連続タッチ禁止（ブロックは数えない）
  const touch = (team, player, action, extra) => {
    touches.push(Object.assign({ team, player, action }, extra || {}));
    if (action !== "block") lastToucher = player;
  };
  const canTouch = p => p !== lastToucher;
  const server = teamOf(servingTeam).find(c => c.rotPos === 1).player;
  touch(servingTeam, server, "serve");
  const recvTeam = other(servingTeam);
  const receivers = teamOf(recvTeam).filter(c => BACK.includes(c.rotPos));
  const servePower = eff(server, "serve") + skillBonus(server, "serve").total * .5 +
    (tactic === "serve" && servingTeam === "us" ? 8 : 0);
  const recvSkill = Math.max(...receivers.map(c => eff(c.player, "receive")));
  const roll = Math.random() * 100;
  if (roll < clamp((servePower - recvSkill) * .55 + 6, 2, 34)) {
    touch(servingTeam, server, "ace"); return { touches, winner: servingTeam };
  }
  if (roll > 96 - clamp(60 - eff(server, "mental"), 0, 8)) {
    touch(servingTeam, server, "serveError"); return { touches, winner: recvTeam };
  }
  let attackTeam = recvTeam, firstBall = true;
  for (let exchange = 0; exchange < 6; exchange++) {
    const court = teamOf(attackTeam), defCourt = teamOf(other(attackTeam));
    /* 1本目: レシーブ/ディグ */
    const diggers = court.filter(c => canTouch(c.player) &&
      (firstBall ? BACK.includes(c.rotPos) : true));
    const digger = diggers.sort((a, b) =>
      (eff(b.player, "receive") + (b.player.pos === "L" ? 14 : 0)) -
      (eff(a.player, "receive") + (a.player.pos === "L" ? 14 : 0)))[0].player;
    touch(attackTeam, digger, firstBall ? "receive" : "dig");
    /* 2本目: トス（セッター優先、同じ人は不可） */
    const tossers = court.filter(c => canTouch(c.player));
    const tosser = (tossers.find(c => c.player.pos === "S") ||
      tossers.sort((a, b) => eff(b.player, "toss") - eff(a.player, "toss"))[0]).player;
    const tossQ = eff(tosser, "toss") + skillBonus(tosser, "toss").total * .5;
    /* ツーアタック */
    if (tosser.pos === "S" && Math.random() < .07) {
      touch(attackTeam, tosser, "twoAttack");
      if (Math.random() * 100 < 42 + tossQ * .35) return { touches, winner: attackTeam };
      touch(other(attackTeam), defCourt.find(c => c.rotPos === 3).player, "block");
      attackTeam = other(attackTeam); firstBall = false; continue;
    }
    touch(attackTeam, tosser, "toss");
    /* 3本目: アタック（前衛のみ、リベロ不可、トスした人は不可） */
    const attackers = court.filter(c => canTouch(c.player) && c.player.pos !== "L" &&
      (FRONT.includes(c.rotPos) || eff(c.player, "spike") > 62));
    const attacker = attackers.sort((a, b) =>
      eff(b.player, "spike") - eff(a.player, "spike"))[irnd(0, Math.min(1, attackers.length - 1))].player;
    const spikePower = eff(attacker, "spike") + skillBonus(attacker, "spike").total * .5 +
      (tossQ - 45) * .35 + (tactic === "attack" && attackTeam === "us" ? 7 : 0);
    touch(attackTeam, attacker, "spike");
    /* ブロック */
    const blockers = defCourt.filter(c => FRONT.includes(c.rotPos) && c.player.pos !== "L");
    const blocker = blockers.sort((a, b) => eff(b.player, "block") - eff(a.player, "block"))[0].player;
    const blockPower = eff(blocker, "block") + skillBonus(blocker, "block").total * .5 +
      (tactic === "defense" && other(attackTeam) === "us" ? 7 : 0);
    const r = Math.random() * 100;
    const killP = clamp(30 + (spikePower - blockPower) * .8, 8, 78);
    if (r < killP) { touch(attackTeam, attacker, "kill"); return { touches, winner: attackTeam }; }
    if (r < killP + clamp(16 + (blockPower - spikePower) * .5, 4, 34)) {
      touch(other(attackTeam), blocker, "blockPoint");
      return { touches, winner: other(attackTeam) };
    }
    if (r < killP + 30) { // ワンタッチ→守備側がつなぐ
      touch(other(attackTeam), blocker, "block");
      attackTeam = other(attackTeam); firstBall = false; continue;
    }
    if (r > 96) { touch(attackTeam, attacker, "spikeError"); return { touches, winner: other(attackTeam) }; }
    /* ディグされて切り返し */
    attackTeam = other(attackTeam); firstBall = false;
  }
  return { touches, winner: Math.random() < .5 ? "us" : "opp" };
}
function makeOpponentTeam(level, color) {
  const spec = ["OH","MB","S","OP","MB","OH"];
  const players = spec.map(pos => {
    const p = makePlayer(3, pos, false);
    for (const a of ABILITIES) p.ab[a.key] = clamp(Math.round(level + rnd(-9, 9)), 10, 96);
    p.condition = 70; p.fatigue = 0; p.skills = [];
    return p;
  });
  const lib = makePlayer(3, "L", false);
  for (const a of ABILITIES) lib.ab[a.key] = clamp(Math.round(level + rnd(-8, 10)), 10, 96);
  lib.condition = 70; lib.fatigue = 0; lib.skills = [];
  players.forEach((p, i) => p.number = i + 1); lib.number = 7;
  return { players, libero: lib, color };
}
function courtSix(teamPlayers, libero, rotation) {
  // rotation: 0..5。lineup順の選手がローテーション位置に割り当たる
  const court = [];
  for (let i = 0; i < 6; i++) {
    const rotPos = ((i - rotation) % 6 + 6) % 6 + 1;
    let player = teamPlayers[i];
    if (player.pos === "MB" && (rotPos === 5 || rotPos === 6) && libero) player = libero; // リベロはサーブ位置に入らない
    court.push({ player, rotPos });
  }
  return court;
}

/* ===== 音 ===== */
let audioCtx = null;
function beep(freq, dur, type, gain) {
  if (S.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || .06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) {}
}
const SFX = {
  serve: () => beep(180, .12, "triangle", .09),
  hit: () => beep(140, .1, "triangle", .1),
  toss: () => beep(320, .07, "sine", .04),
  spike: () => beep(95, .16, "square", .07),
  whistle: () => { beep(2200, .18, "square", .035); setTimeout(() => beep(2200, .3, "square", .035), 220); },
  cheer: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, .22, "triangle", .06), i * 110)),
};

/* ===== 試合画面 ===== */
let M = null; // 試合状態
function renderMatch(app) {
  const nm = nextMatchDay();
  if (!M && nm !== S.day) {
    const opp = nm ? OPPONENTS[MATCH_DAYS[nm]] : null;
    app.innerHTML = `<div class="screen"><div class="panel">
      <h2>🏆 大会</h2>
      <p>${opp ? `次の大会は${nm}日目、あと${nm - S.day}日。相手は<b>${opp.name}</b>（強さ目安 ${opp.level}）。` : "今シーズンの大会は終わった。"}</p>
      <p>練習で選手を育て、編成を整えてから臨もう。スタメン総合の平均は
        <b>${Math.round(S.lineup.map(id => overall(playerById(id))).reduce((a, b) => a + b, 0) / 6)}</b>。</p>
      <div class="choiceRow">${!nm && (S.playedMatches || []).includes(SEASON_DAYS)
        ? `<button class="primaryBtn" id="toNextYear">🌸 翌年へ進む</button>`
        : `<button class="primaryBtn" id="toTrain">🃏 練習へ</button>`}</div>
    </div></div>`;
    const tt = $("#toTrain"); if (tt) tt.onclick = () => switchTab("train");
    const tn = $("#toNextYear"); if (tn) tn.onclick = () => nextYear();
    return;
  }
  if (!M) startMatch();
  app.innerHTML = `<div class="screen">
    <div class="matchLayout">
      <div id="courtWrap"><canvas id="courtCanvas"></canvas><div id="caption">試合開始！</div></div>
      <div class="matchSide">
        <div class="scoreBoard">
          <div class="teams">
            <div>🏐 青葉台<div class="score" id="scoreUs">0</div></div>
            <div class="setScore" id="setInfo">第1セット</div>
            <div>${M.oppName}<div class="score" id="scoreOpp">0</div></div>
          </div>
        </div>
        <div class="ctrlRow" id="speedRow">
          ${[["slow","🐢 ゆっくり"],["normal","▶ 普通"],["fast","⏩ 速い"]].map(([k, label]) =>
            `<button data-speed="${k}" class="${S.speed === k ? "on" : ""}">${label}</button>`).join("")}
          <button id="skipRally">⏭ ラリー飛ばす</button>
        </div>
        <div class="ctrlRow" id="tacticRow">
          ${S.unlocked.tactics
            ? [["attack","💥 強気"],["defense","🛡️ 守備重視"],["serve","🎯 サーブ狙い"]].map(([k, label]) =>
              `<button data-tactic="${k}" class="${M.tactic === k ? "on" : ""}">${label}</button>`).join("")
            : `<button disabled>🔒 作戦は14日目解禁</button>`}
          <button id="timeoutBtn">⏸ タイムアウト(${M.timeouts})</button>
        </div>
        <div class="matchAbilities" id="matchAbilities"></div>
        <div class="logBox" id="matchLog"></div>
        <button class="ghostBtn" id="skipMatch">⏩ 試合を最後まで飛ばす</button>
      </div>
    </div>
  </div>`;
  $$("#speedRow [data-speed]").forEach(b => b.onclick = () => {
    S.speed = b.dataset.speed; save();
    $$("#speedRow [data-speed]").forEach(x => x.classList.toggle("on", x === b));
  });
  $$("#tacticRow [data-tactic]").forEach(b => b.onclick = () => {
    M.tactic = b.dataset.tactic;
    $$("#tacticRow [data-tactic]").forEach(x => x.classList.toggle("on", x === b));
  });
  $("#skipRally").onclick = () => { M.skipRally = true; };
  $("#skipMatch").onclick = () => { M.skipAll = true; M.skipRally = true; };
  $("#timeoutBtn").onclick = () => {
    if (M.timeouts <= 0) { toast("タイムアウトはもうない"); return; }
    M.timeouts--;
    S.players.forEach(p => { p.fatigue = clamp(p.fatigue - 8, 0, 100); p.condition = clamp(p.condition + 4, 0, 100); });
    matchLog("⏸ タイムアウトで立て直した！");
    $("#timeoutBtn").textContent = `⏸ タイムアウト(${M.timeouts})`;
  };
  updateScoreboard();
  renderMatchAbilities();
  if (!M.running) runMatch();
}
function renderMatchAbilities() {
  const el = $("#matchAbilities");
  if (!el) return;
  const six = S.lineup.map(playerById).filter(Boolean).concat([playerById(S.liberoId)].filter(Boolean));
  el.innerHTML = `<div class="maTitle">📊 スタメン能力（タップで詳細）</div>` + six.map(p =>
    `<button class="maRow" data-ma="${p.id}"><span>${POS[p.pos].short} ${p.name.split(" ")[0]}</span>
     ${rankBadge(overall(p))}<b>${overall(p)}</b><span>${miniAbilityHTML(p)}</span></button>`).join("");
  $$("[data-ma]", el).forEach(b => b.onclick = () => { detailId = +b.dataset.ma; switchTab("players"); });
}
function matchLog(msg) {
  if (!M) return;
  M.log.unshift(msg);
  const el = $("#matchLog");
  if (el) el.innerHTML = M.log.slice(0, 30).map(l => `<div>${l}</div>`).join("");
}
function updateScoreboard() {
  if (!M) return;
  const su = $("#scoreUs"), so = $("#scoreOpp"), si = $("#setInfo");
  if (su) su.textContent = M.scoreUs;
  if (so) so.textContent = M.scoreOpp;
  if (si) si.innerHTML = `第${M.set}セット<br>セット ${M.setsUs}-${M.setsOpp}`;
}
function startMatch() {
  const oppInfo = OPPONENTS[MATCH_DAYS[S.day]];
  const opp = makeOpponentTeam(oppInfo.level, oppInfo.color);
  M = {
    oppName: oppInfo.name, opp, oppInfo,
    set: 1, setsUs: 0, setsOpp: 0, scoreUs: 0, scoreOpp: 0,
    rotationUs: 0, rotationOpp: 0, serving: Math.random() < .5 ? "us" : "opp",
    tactic: "attack", timeouts: 2, log: [], running: false,
    skipRally: false, skipAll: false, finished: false,
  };
}
function project(x, y, W, H) {
  const depth = (y + 4.5) / 9;                 // 0=奥 1=手前
  const scale = .60 + depth * .58;
  return {
    px: W / 2 + x * W * .047 * (.82 + depth * .30),
    py: H * .34 + depth * H * .56,
    scale,
  };
}
function drawCourt(ctx, W, H) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#12294f"); sky.addColorStop(.34, "#1d3f73"); sky.addColorStop(1, "#0a1c38");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  /* 観客席 */
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = `hsl(${(i * 37 + row * 61) % 360} 45% ${38 + row * 6}%)`;
      ctx.beginPath();
      ctx.arc(W * .04 + i * W * .02 + (row % 2) * 6, H * .06 + row * H * .045, 3.4 - row * .3, 0, 7);
      ctx.fill();
    }
  }
  ctx.fillStyle = "rgba(255,255,255,.9)";
  ctx.font = `800 ${Math.max(13, H * .035)}px sans-serif`; ctx.textAlign = "center";
  ctx.fillText("🏐 青葉台高校 応援席", W / 2, H * .045);
  /* 床 */
  const corners = [[-10.5, -5.6], [10.5, -5.6], [10.5, 5.6], [-10.5, 5.6]]
    .map(([x, y]) => project(x, y, W, H));
  const floor = ctx.createLinearGradient(0, H * .3, 0, H);
  floor.addColorStop(0, "#b96f33"); floor.addColorStop(1, "#e09a52");
  ctx.fillStyle = floor;
  ctx.beginPath();
  corners.forEach((c, i) => i ? ctx.lineTo(c.px, c.py) : ctx.moveTo(c.px, c.py));
  ctx.closePath(); ctx.fill();
  /* 木目 */
  ctx.strokeStyle = "rgba(120,64,20,.35)"; ctx.lineWidth = 1;
  for (let x = -10; x <= 10; x += 1.25) {
    const a = project(x, -5.6, W, H), b = project(x, 5.6, W, H);
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
  }
  /* コートライン */
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
  const line = (x1, y1, x2, y2) => {
    const a = project(x1, y1, W, H), b = project(x2, y2, W, H);
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
  };
  line(-9, -4.5, 9, -4.5); line(-9, 4.5, 9, 4.5); line(-9, -4.5, -9, 4.5); line(9, -4.5, 9, 4.5);
  line(-3, -4.5, -3, 4.5); line(3, -4.5, 3, 4.5);      // アタックライン
  /* ネット */
  const netTopY = H * .34 - H * .30, netBotY = H * .34 + H * .56;
  const nA = project(0, -5.1, W, H), nB = project(0, 5.1, W, H);
  ctx.fillStyle = "rgba(240,248,255,.20)";
  ctx.beginPath();
  ctx.moveTo(nA.px, nA.py - H * .30 * nA.scale); ctx.lineTo(nB.px, nB.py - H * .30 * nB.scale);
  ctx.lineTo(nB.px, nB.py - H * .13 * nB.scale); ctx.lineTo(nA.px, nA.py - H * .13 * nA.scale);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1;
  for (let i = 0; i <= 12; i++) {
    const y = -5.1 + i * .85, a = project(0, y, W, H);
    ctx.beginPath(); ctx.moveTo(a.px, a.py - H * .30 * a.scale);
    ctx.lineTo(a.px, a.py - H * .13 * a.scale); ctx.stroke();
  }
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(nA.px, nA.py - H * .30 * nA.scale); ctx.lineTo(nB.px, nB.py - H * .30 * nB.scale);
  ctx.stroke();
  /* 支柱 */
  ctx.fillStyle = "#334155";
  [nA, nB].forEach(n => ctx.fillRect(n.px - 3, n.py - H * .34 * n.scale, 6, H * .34 * n.scale));
}
/* ポーズはボール接触を境に prep（接触へ向かう u=0..1、u=1 が接触）と
   follow（接触後 u=0..1）に分ける。跳躍は接触で頂点、着地で沈み込む。
   腕角度: 0=下、π/2=前、π=上（左は正、右は負） */
function kf(u, pts) {
  if (u <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (u <= pts[i][0]) {
      const [u0, v0] = pts[i - 1], [u1, v1] = pts[i];
      let t = (u - u0) / Math.max(1e-6, u1 - u0);
      t = t * t * (3 - 2 * t);
      return v0 + (v1 - v0) * t;
    }
  }
  return pts[pts.length - 1][1];
}
const jumpRise = (u, start, peak) => u <= start ? 0 : peak * (1 - Math.pow(1 - (u - start) / (1 - start), 2));
const jumpFall = (u, land, peak) => u >= land ? 0 : peak * (1 - Math.pow(u / land, 2));
function poseFor(action, u, stage) {
  const P = { crouch: .34, jumpH: 0, armL: .55, armR: -.55, elbowL: -.3, elbowR: -.3,
              lean: .2, legSpread: .24, spread: .18, twist: 0, headUp: 0, legTuck: 0 };
  const pre = stage !== "follow";
  switch (action) {
    case "serve":
      if (pre) { /* ボール保持→トス→助走→踏み切り→打点で頂点 */
        P.crouch = kf(u, [[0, .08], [.32, .08], [.55, .28], [.78, .74], [.88, .1], [1, 0]]);
        P.jumpH = jumpRise(u, .82, .62);
        P.armL = kf(u, [[0, .95], [.32, .95], [.45, 2.55], [.6, 2.65], [.82, 1.3], [1, .75]]);
        P.armR = kf(u, [[0, -.95], [.35, -.7], [.6, -1.95], [.82, -2.75], [.93, -2.96], [1, -3.08]]);
        P.elbowR = kf(u, [[0, -.4], [.6, -.9], [.85, -1.18], [.95, -.5], [1, -.05]]);
        P.lean = kf(u, [[0, .05], [.78, .32], [1, -.14]]);
        P.twist = kf(u, [[0, 0], [.7, .38], [1, 0]]);
        P.headUp = kf(u, [[0, 0], [.45, .7], [1, .55]]);
        P.legSpread = kf(u, [[0, .14], [.78, .3], [1, .18]]);
      } else { /* フォロースルー→着地で沈む→構えへ */
        P.jumpH = jumpFall(u, .34, .62);
        P.crouch = kf(u, [[0, 0], [.34, .08], [.48, .58], [.7, .34], [1, .34]]);
        P.armR = kf(u, [[0, -3.08], [.2, -1.7], [.45, -.75], [1, -.55]]);
        P.armL = kf(u, [[0, .75], [.4, .6], [1, .55]]);
        P.lean = kf(u, [[0, -.14], [.3, .48], [1, .2]]);
        P.twist = kf(u, [[0, 0], [.35, -.32], [1, 0]]);
      }
      break;
    case "spike": case "kill":
      if (pre) { /* 助走→最後の2歩で加速→踏み切り→頂点で打つ */
        P.crouch = kf(u, [[0, .26], [.55, .3], [.8, .8], [.9, .08], [1, 0]]);
        P.jumpH = jumpRise(u, .8, .78);
        P.armL = kf(u, [[0, .45], [.55, 1.5], [.82, 2.55], [1, 1.15]]);
        P.armR = kf(u, [[0, -.45], [.45, -.95], [.7, -2.25], [.86, -2.82], [.94, -2.96], [1, -3.1]]);
        P.elbowR = kf(u, [[0, -.3], [.7, -.85], [.88, -1.22], [.96, -.45], [1, -.05]]);
        P.lean = kf(u, [[0, .22], [.8, .38], [1, -.18]]);
        P.twist = kf(u, [[0, 0], [.75, .42], [1, 0]]);
        P.headUp = kf(u, [[0, .25], [1, .6]]);
        P.legSpread = kf(u, [[0, .2], [.8, .32], [1, .2]]);
        P.legTuck = kf(u, [[0, 0], [.85, 0], [1, .55]]);
      } else {
        P.jumpH = jumpFall(u, .36, .78);
        P.crouch = kf(u, [[0, 0], [.36, .1], [.52, .62], [.75, .36], [1, .34]]);
        P.armR = kf(u, [[0, -3.1], [.18, -1.65], [.45, -.7], [1, -.55]]);
        P.armL = kf(u, [[0, 1.15], [.45, .65], [1, .55]]);
        P.lean = kf(u, [[0, -.18], [.32, .52], [1, .2]]);
        P.twist = kf(u, [[0, 0], [.35, -.36], [1, 0]]);
        P.legTuck = kf(u, [[0, .55], [.36, 0], [1, 0]]);
      }
      break;
    case "block": case "blockPoint":
      if (pre) { /* 横移動→沈む→接触で頂点、腕はネット上へ */
        P.crouch = kf(u, [[0, .32], [.68, .38], [.84, .82], [.93, .06], [1, 0]]);
        P.jumpH = jumpRise(u, .84, .68);
        P.armL = kf(u, [[0, .6], [.68, .95], [.88, 2.3], [1, 3.02]]);
        P.armR = -P.armL;
        P.elbowL = P.elbowR = kf(u, [[0, -.3], [.85, -.55], [1, -.08]]);
        P.spread = .1;
        P.lean = kf(u, [[0, .2], [.84, .3], [1, -.06]]);
        P.headUp = .45;
      } else { /* ネットへ押し込む→着地 */
        P.jumpH = jumpFall(u, .34, .68);
        P.crouch = kf(u, [[0, 0], [.34, .1], [.5, .6], [1, .34]]);
        P.armL = kf(u, [[0, 3.02], [.3, 2.2], [.6, .9], [1, .55]]);
        P.armR = -P.armL;
        P.lean = kf(u, [[0, -.06], [.3, .3], [1, .2]]);
        P.spread = .12;
      }
      break;
    case "receive": case "dig": {
      const deep = action === "dig" ? 1 : .82;
      if (pre) { /* 早めに構え、落下に合わせて沈み、接触で伸びる */
        P.crouch = kf(u, [[0, .36], [.55, .58 * deep], [.88, .92 * deep], [1, .74 * deep]]);
        P.armL = kf(u, [[0, .55], [.45, 1.02], [1, 1.1]]);
        P.armR = -P.armL;
        P.elbowL = P.elbowR = -.07;
        P.spread = .02;
        P.lean = kf(u, [[0, .25], [1, .62 * deep]]);
        P.legSpread = .32;
        P.headUp = .2;
      } else { /* 面を保って送り出し、起き上がる */
        P.crouch = kf(u, [[0, .74 * deep], [.3, .52 * deep], [1, .34]]);
        P.armL = kf(u, [[0, 1.1], [.35, 1.18], [.7, .8], [1, .55]]);
        P.armR = -P.armL;
        P.elbowL = P.elbowR = -.1;
        P.spread = .04;
        P.lean = kf(u, [[0, .62 * deep], [1, .2]]);
        P.legSpread = .3;
      }
      break;
    }
    case "toss":
      if (pre) { /* ボールの下へ入り、手を額の上へ、接触で伸び上がる */
        P.crouch = kf(u, [[0, .3], [.75, .48], [.92, .4], [1, .14]]);
        P.jumpH = jumpRise(u, .9, .1);
        P.armL = kf(u, [[0, .6], [.5, 2.15], [.82, 2.72], [1, 2.94]]);
        P.armR = -P.armL;
        P.elbowL = P.elbowR = kf(u, [[0, -.3], [.8, -.58], [1, -.12]]);
        P.spread = .22;
        P.lean = kf(u, [[0, .18], [1, -.1]]);
        P.headUp = kf(u, [[0, .15], [1, .65]]);
      } else { /* 目標へ手を伸ばし切ってから下ろす */
        P.jumpH = jumpFall(u, .22, .1);
        P.crouch = kf(u, [[0, .14], [.4, .3], [1, .34]]);
        P.armL = kf(u, [[0, 2.94], [.35, 2.7], [.75, 1.1], [1, .55]]);
        P.armR = -P.armL;
        P.elbowL = P.elbowR = -.15;
        P.spread = .2;
        P.lean = kf(u, [[0, -.1], [1, .2]]);
      }
      break;
    case "twoAttack":
      if (pre) {
        P.crouch = kf(u, [[0, .3], [.78, .52], [.9, .1], [1, 0]]);
        P.jumpH = jumpRise(u, .82, .34);
        P.armL = kf(u, [[0, .6], [.6, 2.3], [1, 1.6]]);
        P.armR = kf(u, [[0, -.6], [.6, -2.45], [.9, -2.92], [1, -2.6]]);
        P.elbowR = kf(u, [[0, -.3], [.85, -.7], [1, -.2]]);
        P.lean = kf(u, [[0, .18], [1, .12]]);
        P.headUp = .5;
      } else {
        P.jumpH = jumpFall(u, .3, .34);
        P.crouch = kf(u, [[0, 0], [.3, .12], [.48, .55], [1, .34]]);
        P.armR = kf(u, [[0, -2.6], [.4, -1.1], [1, -.55]]);
        P.armL = kf(u, [[0, 1.6], [1, .55]]);
        P.lean = kf(u, [[0, .12], [.35, .42], [1, .2]]);
      }
      break;
    case "celebrate":
      P.armL = 2.95; P.armR = -2.95; P.crouch = .12; P.lean = -.08; P.spread = .3;
      P.jumpH = Math.abs(Math.sin(u * Math.PI * 2)) * .22;
      break;
    default: /* ready */
      P.crouch = .38; P.armL = .58; P.armR = -.58; P.lean = .24; P.legSpread = .26;
  }
  P.jump = P.jumpH * 34; /* 2Dフォールバック用 */
  return P;
}
const ACTION_LABEL = {
  serve: "サーブ！", ace: "サービスエース！🎯", serveError: "サーブミス…",
  receive: "レシーブ", dig: "拾った！", toss: "トス", spike: "スパイク！",
  kill: "決まった！💥", block: "ワンタッチ！", blockPoint: "シャットアウト！🧱",
  spikeError: "スパイクミス…", twoAttack: "ツーアタック！",
};

/* ===== 試合シーン 3D描画（WebGL / Three.js、使えない環境では2Dにフォールバック） ===== */
let VB3 = null;
const vb3MatCache = new Map();
function vb3Mat(color, rough) {
  const key = color + "|" + (rough || .8);
  if (!vb3MatCache.has(key))
    vb3MatCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough || .8, metalness: .05 }));
  return vb3MatCache.get(key);
}
function vb3TextSprite(text, bg, fg, scale) {
  const c = document.createElement("canvas"); c.width = 320; c.height = 84;
  const g = c.getContext("2d");
  g.fillStyle = bg; g.beginPath(); g.roundRect(4, 8, 312, 68, 20); g.fill();
  g.fillStyle = fg; g.font = "800 38px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, 160, 44);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.9 * (scale || 1), .5 * (scale || 1), 1);
  return sp;
}
function vb3CourtTexture() {
  const c = document.createElement("canvas"); c.width = 1400; c.height = 860;
  const g = c.getContext("2d");
  const X = x => (x + 13) / 26 * 1400, Y = y => (y + 8) / 16 * 860;
  g.fillStyle = "#274b73"; g.fillRect(0, 0, 1400, 860);                    // 周囲
  const wood = g.createLinearGradient(0, 0, 1400, 0);
  wood.addColorStop(0, "#d99a55"); wood.addColorStop(.5, "#e8b06a"); wood.addColorStop(1, "#d99a55");
  g.fillStyle = wood; g.fillRect(X(-10.6), Y(-5.9), X(10.6) - X(-10.6), Y(5.9) - Y(-5.9));
  g.strokeStyle = "rgba(140,84,32,.35)"; g.lineWidth = 2;
  for (let x = -10.6; x <= 10.6; x += .8) { g.beginPath(); g.moveTo(X(x), Y(-5.9)); g.lineTo(X(x), Y(5.9)); g.stroke(); }
  g.fillStyle = "rgba(37,99,235,.16)"; g.fillRect(X(-9), Y(-4.5), X(0) - X(-9), Y(4.5) - Y(-4.5));
  g.fillStyle = "rgba(249,115,22,.14)"; g.fillRect(X(0), Y(-4.5), X(9) - X(0), Y(4.5) - Y(-4.5));
  g.strokeStyle = "#fff"; g.lineWidth = 7;
  g.strokeRect(X(-9), Y(-4.5), X(9) - X(-9), Y(4.5) - Y(-4.5));
  g.lineWidth = 5;
  [-3, 3].forEach(x => { g.beginPath(); g.moveTo(X(x), Y(-4.5)); g.lineTo(X(x), Y(4.5)); g.stroke(); });
  g.strokeStyle = "rgba(255,255,255,.65)"; g.setLineDash([16, 12]);
  g.beginPath(); g.moveTo(X(0), Y(-4.5)); g.lineTo(X(0), Y(4.5)); g.stroke(); g.setLineDash([]);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}
function vb3BuildScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10233f);
  scene.fog = new THREE.Fog(0x10233f, 34, 60);
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, .1, 120);
  camera.position.set(0, 12.5, 17.5);
  camera.lookAt(0, .4, -.6);
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x5a4028, .95));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(7, 16, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -10;
  sun.shadow.camera.far = 45; sun.shadow.bias = -.0006;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbfd8ff, .45);
  fill.position.set(-9, 10, -6); scene.add(fill);
  /* 床・コート */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 16),
    new THREE.MeshStandardMaterial({ map: vb3CourtTexture(), roughness: .55, metalness: .04 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(70, 44), vb3Mat("#16283f", 1));
  hall.rotation.x = -Math.PI / 2; hall.position.y = -.03; scene.add(hall);
  /* ネット */
  const netGroup = new THREE.Group();
  const netCanvas = document.createElement("canvas"); netCanvas.width = 512; netCanvas.height = 64;
  const ng = netCanvas.getContext("2d");
  ng.strokeStyle = "rgba(235,245,255,.85)"; ng.lineWidth = 1.4;
  for (let x = 0; x <= 512; x += 16) { ng.beginPath(); ng.moveTo(x, 0); ng.lineTo(x, 64); ng.stroke(); }
  for (let y = 0; y <= 64; y += 16) { ng.beginPath(); ng.moveTo(0, y); ng.lineTo(512, y); ng.stroke(); }
  const netTex = new THREE.CanvasTexture(netCanvas);
  netTex.wrapS = THREE.RepeatWrapping; netTex.repeat.x = 2;
  const net = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 1),
    new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }));
  net.rotation.y = Math.PI / 2; net.position.y = 1.93; netGroup.add(net);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(.06, .09, 10.4), vb3Mat("#ffffff", .6));
  tape.position.y = 2.45; tape.castShadow = true; netGroup.add(tape);
  [-5.25, 5.25].forEach(z => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, 2.6, 10), vb3Mat("#334155", .5));
    post.position.set(0, 1.3, z); post.castShadow = true; netGroup.add(post);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1.5, 10), vb3Mat("#1d4ed8", .8));
    pad.position.set(0, .85, z); netGroup.add(pad);
  });
  [-4.5, 4.5].forEach(z => {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .85, 6), vb3Mat("#ef4444", .5));
    ant.position.set(0, 2.82, z); netGroup.add(ant);
  });
  scene.add(netGroup);
  /* 観客席（奥と左右） */
  const standMat = vb3Mat("#1e3a5f", .95);
  for (let row = 0; row < 5; row++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(26, .55, 1.1), standMat);
    step.position.set(0, .3 + row * .58, -8.6 - row * 1.05); scene.add(step);
  }
  const crowdGeo = new THREE.SphereGeometry(.17, 7, 6);
  const crowd = new THREE.InstancedMesh(crowdGeo,
    new THREE.MeshStandardMaterial({ roughness: .9 }), 320);
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  let ci = 0;
  for (let row = 0; row < 5 && ci < 320; row++)
    for (let i = 0; i < 64 && ci < 320; i++) {
      dummy.position.set(-12.4 + i * .4 + (row % 2) * .18, .95 + row * .58, -8.6 - row * 1.05);
      dummy.scale.set(1, 1.35, 1); dummy.updateMatrix();
      crowd.setMatrixAt(ci, dummy.matrix);
      crowd.setColorAt(ci, col.setHSL((i * 37 + row * 61) % 360 / 360, .5, .45));
      ci++;
    }
  scene.add(crowd);
  const banner = vb3TextSprite("🏐 青葉台高校", "rgba(29,78,216,.95)", "#fff", 2.6);
  banner.position.set(0, 4.6, -9.4); scene.add(banner);
  /* ボール */
  const bc = document.createElement("canvas"); bc.width = 256; bc.height = 128;
  const bg2 = bc.getContext("2d");
  bg2.fillStyle = "#ffffff"; bg2.fillRect(0, 0, 256, 128);
  bg2.fillStyle = "#2563eb"; bg2.beginPath(); bg2.ellipse(58, 64, 44, 66, .5, 0, 7); bg2.fill();
  bg2.fillStyle = "#f97316"; bg2.beginPath(); bg2.ellipse(178, 58, 46, 68, -.5, 0, 7); bg2.fill();
  bg2.fillStyle = "#facc15"; bg2.beginPath(); bg2.ellipse(122, 96, 38, 34, 0, 0, 7); bg2.fill();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.17, 22, 16),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(bc), roughness: .45 }));
  ball.castShadow = true; scene.add(ball);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(26 * 3), 3));
  const trail = new THREE.Line(trailGeo,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 }));
  scene.add(trail);
  return { canvas, renderer, scene, camera, ball, trail, trailPts: [], models: new Map(), badgeSprite: null };
}
function vb3Limb(r1, r2, len, mat) {
  const geo = new THREE.CylinderGeometry(r1, r2, len, 9);
  geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m;
}
function vb3BuildPlayer(p, jersey) {
  const s = (p.height || 178) / 178 * (p.look.build || 1);
  const skin = vb3Mat(p.look.skin, .65), hairM = vb3Mat(p.look.hair, .85),
        jer = vb3Mat(jersey, .7), dark = vb3Mat("#1f2a44", .85), white = vb3Mat("#f5f7fa", .6);
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = .94; root.add(hips);
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(.205, .23, .34, 12), dark);
  shorts.scale.z = .78; shorts.position.y = -.06; shorts.castShadow = true; hips.add(shorts);
  const torsoG = new THREE.Group(); torsoG.position.y = .08; hips.add(torsoG);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(.225, .175, .6, 14), jer);
  torso.scale.z = .74; torso.position.y = .3; torso.castShadow = true; torsoG.add(torso);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(.232, .228, .07, 14), white);
  stripe.scale.z = .74; stripe.position.y = .53; torsoG.add(stripe);
  if (p.number) {
    const nc = document.createElement("canvas"); nc.width = nc.height = 128;
    const ng = nc.getContext("2d");
    ng.fillStyle = "#fff"; ng.font = "900 84px sans-serif";
    ng.textAlign = "center"; ng.textBaseline = "middle"; ng.fillText(p.number, 64, 68);
    const ntex = new THREE.CanvasTexture(nc);
    [1, -1].forEach(side => {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3),
        new THREE.MeshBasicMaterial({ map: ntex, transparent: true }));
      plate.position.set(0, .34, side * .172);
      if (side < 0) plate.rotation.y = Math.PI;
      torsoG.add(plate);
    });
  }
  const headG = new THREE.Group(); headG.position.y = .72; torsoG.add(headG);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.055, .065, .12, 8), skin);
  neck.position.y = -.04; headG.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.148, 18, 14), skin);
  head.scale.set(.92, 1.05, .98); head.position.y = .13; head.castShadow = true; headG.add(head);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(.156, 18, 12, 0, Math.PI * 2, 0, Math.PI * (p.look.hairStyle === 3 ? .42 : .58)), hairM);
  hair.scale.set(.95, 1.02, 1); hair.position.set(0, .155, -.018); hair.castShadow = true; headG.add(hair);
  if (p.look.hairStyle === 1) for (let i = -2; i <= 2; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(.035, .13, 6), hairM);
    spike.position.set(i * .055, .31, -.01); spike.rotation.z = -i * .18; headG.add(spike);
  }
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.016, 6, 6), vb3Mat("#26222a", .4));
    eye.position.set(side * .052, .14, .138); headG.add(eye);
  });
  const mkArm = side => {
    const sh = new THREE.Group(); sh.position.set(side * .27, .54, 0); torsoG.add(sh);
    const sleeve = vb3Limb(.085, .07, .2, jer); sh.add(sleeve);
    sh.add(vb3Limb(.058, .05, .34, skin));
    const el = new THREE.Group(); el.position.y = -.34; sh.add(el);
    const sleeve2 = vb3Limb(.062, .055, .2, jer); el.add(sleeve2);   // アームスリーブ
    el.add(vb3Limb(.048, .042, .3, skin));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.055, 9, 8), skin);
    hand.scale.set(.85, 1.25, .5); hand.position.y = -.33; hand.castShadow = true; el.add(hand);
    return { sh, el };
  };
  const mkLeg = side => {
    const hip = new THREE.Group(); hip.position.set(side * .115, -.14, 0); hips.add(hip);
    hip.add(vb3Limb(.085, .062, .42, skin));
    const knee = new THREE.Group(); knee.position.y = -.42; hip.add(knee);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(.14, .17, .06), dark);  // 膝サポーター
    pad.position.set(0, -.05, .055); knee.add(pad);
    knee.add(vb3Limb(.058, .045, .42, white));                              // ソックス
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(.11, .075, .27), white);
    shoe.position.set(0, -.45, .055); shoe.castShadow = true; knee.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(.115, .03, .275), jer);
    sole.position.set(0, -.495, .055); knee.add(sole);
    return { hip, knee };
  };
  const armL = mkArm(-1), armR = mkArm(1), legL = mkLeg(-1), legR = mkLeg(1);
  const nameSprite = vb3TextSprite(`${p.name.split(" ")[0]} ${POS[p.pos].short}`,
    "rgba(0,0,0,.55)", "#fff", .62);
  nameSprite.position.y = 2.06; root.add(nameSprite);
  root.scale.setScalar(s);
  return { root, hips, torsoG, headG, armL, armR, legL, legR, face: 0 };
}
function vb3ApplyPose(m, a, action, k) {
  const pose = a.pose;
  const jump = pose.jumpH || 0;
  const grounded = jump < .02;
  const bob = a.moving && grounded ? Math.abs(Math.sin(a.runPhase)) * .06
    : grounded ? Math.sin(performance.now() / 480 + a.runPhase) * .01 : 0;
  m.root.position.set(a.x, jump + bob, a.y);
  /* 向き：指定があればそれ、移動中は移動方向、止まっているときはネット方向 */
  let targetFace = a.team === "us" ? Math.PI / 2 : -Math.PI / 2;
  if (a.faceTarget !== undefined && a.faceTarget !== null) targetFace = a.faceTarget;
  else if (a.moving && a.moveDx !== undefined && Math.hypot(a.moveDx, a.moveDy) > .002)
    targetFace = Math.atan2(a.moveDx, a.moveDy);
  let df = targetFace - m.face;
  while (df > Math.PI) df -= Math.PI * 2;
  while (df < -Math.PI) df += Math.PI * 2;
  m.face += df * .3;
  m.root.rotation.y = m.face;
  const crouch = pose.crouch || 0;
  m.hips.position.y = .94 - crouch * .3;
  m.torsoG.rotation.x = (pose.lean || 0) * .75;
  m.torsoG.rotation.y = pose.twist || 0;
  m.headG.rotation.x = -(pose.lean || 0) * .35 - (pose.headUp || 0) * .45;
  /* 腕：ポーズ角度（下=0、前=π/2、上≈π）を肩の前挙へ。走行中は振りを混ぜる */
  const spread = pose.spread !== undefined ? pose.spread : .18;
  const runSwing = a.moving && grounded ? Math.sin(a.runPhase) * .5 * (a.armSwing === undefined ? 1 : a.armSwing) : 0;
  m.armL.sh.rotation.set(-Math.abs(pose.armL) * .94 + runSwing, 0, -spread);
  m.armR.sh.rotation.set(-Math.abs(pose.armR) * .94 - runSwing, 0, spread);
  m.armL.el.rotation.x = pose.elbowL !== undefined ? pose.elbowL : -.3;
  m.armR.el.rotation.x = pose.elbowR !== undefined ? pose.elbowR : -.3;
  /* 脚：走行サイクル＋しゃがみ＋空中での引き上げ */
  const legSwing = a.moving && grounded ? Math.sin(a.runPhase) * .75 : 0;
  const legSwing2 = a.moving && grounded ? Math.sin(a.runPhase + Math.PI) * .75 : 0;
  const airTuck = pose.legTuck || (jump > .12 ? .45 : 0);
  m.legL.hip.rotation.x = -crouch * .85 + legSwing - airTuck * .7;
  m.legR.hip.rotation.x = -crouch * .85 + legSwing2 - airTuck * .35;
  m.legL.hip.rotation.z = -(pose.legSpread || .16) * .55;
  m.legR.hip.rotation.z = (pose.legSpread || .16) * .55;
  m.legL.knee.rotation.x = crouch * 1.15 + (a.moving && grounded ? Math.max(0, -Math.cos(a.runPhase)) * .9 : 0) + airTuck * 1.15;
  m.legR.knee.rotation.x = crouch * 1.15 + (a.moving && grounded ? Math.max(0, Math.cos(a.runPhase)) * .9 : 0) + airTuck * .75;
}
function vb3Render(actors, ball, actor, action, k, badge) {
  const { renderer, scene, camera } = VB3;
  for (const [pl, m] of VB3.models)
    if (!actors.has(pl)) { scene.remove(m.root); VB3.models.delete(pl); }
  for (const a of actors.values()) {
    const jersey = a.team === "us" ? (a.player.id === S.liberoId ? "#2563eb" : "#f97316") : M.opp.color;
    let m = VB3.models.get(a.player);
    if (m && m.jersey !== jersey) { scene.remove(m.root); VB3.models.delete(a.player); m = null; }
    if (!m) {
      m = vb3BuildPlayer(a.player, jersey);
      m.jersey = jersey;
      VB3.models.set(a.player, m);
      scene.add(m.root);
    }
    vb3ApplyPose(m, a, a === actor ? action : "ready", k);
  }
  const ballY = .17 + ball.h; /* ball.h はメートル */
  VB3.ball.position.set(ball.x, ballY, ball.y);
  VB3.ball.rotation.x += .18; VB3.ball.rotation.z += .11;
  VB3.trailPts.unshift(VB3.ball.position.clone());
  if (VB3.trailPts.length > 26) VB3.trailPts.pop();
  const pos = VB3.trail.geometry.attributes.position;
  for (let i = 0; i < 26; i++) {
    const p = VB3.trailPts[Math.min(i, VB3.trailPts.length - 1)] || VB3.ball.position;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  if (badge && k > .05 && k < .75) {
    if (!VB3.badgeSprite || VB3.badgeKey !== badge.name) {
      if (VB3.badgeSprite) scene.remove(VB3.badgeSprite);
      VB3.badgeSprite = vb3TextSprite(`${badge.icon} ${badge.name} +${badge.power}%`,
        "rgba(124,58,237,.94)", "#fff", 1.05);
      VB3.badgeKey = badge.name;
      scene.add(VB3.badgeSprite);
    }
    const m = VB3.models.get(actor.player);
    VB3.badgeSprite.visible = true;
    VB3.badgeSprite.position.set(actor.x, (m ? m.root.position.y : 0) + 2.5, actor.y);
  } else if (VB3.badgeSprite) VB3.badgeSprite.visible = false;
  /* カメラはボール側へわずかに寄る */
  camera.position.x += (clamp(ball.x * .16, -2.2, 2.2) - camera.position.x) * .04;
  camera.lookAt(ball.x * .08, .5, -.4);
  renderer.render(scene, camera);
}
function vb3Init(canvas, wrap) {
  if (typeof THREE === "undefined") return null;
  try {
    if (!VB3 || VB3.canvas !== canvas) {
      if (VB3) { try { VB3.renderer.dispose(); } catch (e) {} }
      VB3 = vb3BuildScene(canvas);
    }
    const w = Math.max(50, wrap.clientWidth), h = Math.max(50, wrap.clientHeight);
    VB3.renderer.setSize(w, h, false);
    VB3.camera.aspect = w / h;
    VB3.camera.updateProjectionMatrix();
    VB3.trailPts = [];
    return VB3;
  } catch (e) { VB3 = null; return null; }
}

/* ===== ラリー振り付け：接触点を先に決め、ボール到着から逆算して動く =====
   座標はメートル。ball.h はボールの高さ（ネット上端 2.45m）。
   各接触は「ボールが手に当たる点」で、飛行は接触→接触、選手は到着時刻に
   合わせて構え・助走・跳躍し、接触で頂点／面が合う。 */
const OUTCOME_ACTIONS = ["ace", "serveError", "kill", "blockPoint", "spikeError"];
function planRally(touches, actorOf) {
  const contacts = [];
  let outcome = null, prev = null;
  for (const t of touches) {
    if (OUTCOME_ACTIONS.includes(t.action)) { outcome = t; continue; }
    const s = t.team === "us" ? -1 : 1;      // 自コート側の符号（us=左）
    const a = actorOf(t.player);
    const baseY = a ? BASE_POS[a.rotPos][1] : 0;
    let c = null;
    switch (t.action) {
      case "serve": {
        const y = clamp(baseY + rnd(-.6, .6), -3.6, 3.6);
        c = { pos: { x: s * 9.75, y }, ball: { x: s * 9.42, y, h: 2.85 } };
        break;
      }
      case "receive": {
        const y = rnd(-3.1, 3.1), ax = s * rnd(6.1, 7.4);
        c = { pos: { x: ax, y }, ball: { x: ax - s * .38, y, h: .88 } };
        break;
      }
      case "dig": {
        const nearNet = prev && prev.t.action === "block";
        const y = clamp((prev ? prev.ball.y : 0) + rnd(-1.6, 1.6), -4.1, 4.1);
        const ax = s * (nearNet ? rnd(2.7, 4.3) : rnd(5.7, 7.8));
        c = { pos: { x: ax, y }, ball: { x: ax - s * .36, y, h: .68 } };
        break;
      }
      case "toss": {
        const y = clamp((prev ? prev.ball.y : 0) + rnd(-.7, .7), -3.4, 3.4);
        c = { pos: { x: s * 2.35, y }, ball: { x: s * 2.18, y, h: 2.18 } };
        break;
      }
      case "twoAttack": {
        const y = clamp(prev ? prev.ball.y : 0, -3.4, 3.4);
        c = { pos: { x: s * 1.55, y }, ball: { x: s * 1.28, y, h: 2.52 } };
        break;
      }
      case "spike": {
        const y = clamp(baseY + rnd(-1.15, 1.15), -4.15, 4.15);
        c = { pos: { x: s * .8, y }, ball: { x: s * .48, y, h: 2.98 } };
        break;
      }
      case "block": {
        const y = clamp(prev ? prev.ball.y : baseY, -4.2, 4.2);
        c = { pos: { x: s * .62, y }, ball: { x: s * .06, y, h: 2.94 } };
        break;
      }
      default:
        c = { pos: { x: s * 4, y: baseY }, ball: { x: s * 3.6, y: baseY, h: 1.6 } };
    }
    c.t = t; c.sign = s;
    contacts.push(c);
    prev = c;
  }
  /* 最後の接触からボールが落ちる先 */
  const last = contacts[contacts.length - 1];
  const s = last.sign, ly = last.ball.y;
  let final;
  if (outcome && outcome.action === "ace")
    final = { x: -s * rnd(6.2, 8.4), y: clamp(ly + rnd(-1.4, 1.4), -4.3, 4.3), dur: 600, apex: 3.4 };
  else if (outcome && outcome.action === "serveError")
    final = { x: s * .5, y: ly, dur: 560, apex: 2.94, net: true };
  else if (outcome && outcome.action === "blockPoint")
    final = { x: -s * rnd(1.3, 2.7), y: clamp(ly + rnd(-.9, .9), -4.3, 4.3), dur: 430, apex: 3.0 };
  else if (outcome && outcome.action === "spikeError")
    final = { x: -s * rnd(9.7, 11.2), y: clamp(ly + rnd(-2.6, 2.6), -5.6, 5.6), dur: 540, apex: 3.05 };
  else /* kill / twoAttack / その他は相手コートへ落ちる */
    final = { x: -s * rnd(4.6, 8.3), y: clamp(ly + rnd(-2.1, 2.1), -4.3, 4.3),
              dur: last.t.action === "twoAttack" ? 560 : 380, apex: 3.02 };
  final.h = .16;
  return { contacts, outcome, final };
}
/* 接触→接触の飛行時間と頂点。速い球は直線的に、パス・トスは高く上げる */
function flightSpec(fromAction, toAction) {
  const key = fromAction + ">" + toAction;
  const table = {
    "serve>receive": [600, 3.42],
    "receive>toss": [800, 3.85], "dig>toss": [780, 3.7],
    "receive>twoAttack": [760, 3.7], "dig>twoAttack": [740, 3.6],
    "toss>spike": [850, 3.5],
    "spike>block": [240, 3.04], "twoAttack>block": [320, 2.98],
    "block>dig": [730, 3.68],
    "spike>dig": [440, 3.12],
  };
  const [dur, apex] = table[key] || [660, 3.45];
  return { dur, apex };
}

async function animateRally(touches, usCourt, oppCourt, winner) {
  const canvas = $("#courtCanvas");
  if (!canvas) return;
  const wrap = $("#courtWrap");
  const vb3 = vb3Init(canvas, wrap);   // 3Dが使えれば3D、ダメなら従来の2D
  let ctx = null, W = 0, H = 0;
  if (!vb3) {
    canvas.width = wrap.clientWidth * devicePixelRatio;
    canvas.height = wrap.clientHeight * devicePixelRatio;
    ctx = canvas.getContext("2d");
    W = canvas.width; H = canvas.height;
  }
  const actors = new Map();
  const setup = (court, team) => court.forEach(c => {
    const [bx, by] = BASE_POS[c.rotPos];
    actors.set(c.player, {
      player: c.player, team, rotPos: c.rotPos,
      x: team === "us" ? bx : -bx, y: by,
      pose: poseFor("ready", 0), runPhase: rnd(0, 6),
      moving: false, moveDx: 0, moveDy: 0, faceTarget: null, armSwing: 1,
    });
  });
  setup(usCourt, "us"); setup(oppCourt, "opp");
  const speedMul = S.speed === "slow" ? 1.7 : S.speed === "fast" ? .45 : 1;
  const caption = $("#caption");
  const plan = planRally(touches, p => actors.get(p));
  const contacts = plan.contacts;
  if (!contacts.length) return;
  const serverC = contacts[0];
  const server = actors.get(serverC.t.player);
  server.x = serverC.sign * 11.5; server.y = serverC.pos.y;
  let ball = { x: server.x - serverC.sign * .38, y: serverC.pos.y, h: 1.15 };
  let badge = null, badgeActor = null;

  const setPos = (a, nx, ny) => {
    const moved = Math.hypot(nx - a.x, ny - a.y);
    a.runPhase += moved * 2.3;
    a.moveDx = nx - a.x; a.moveDy = ny - a.y;
    a.moving = moved > .004 && (a.pose.jumpH || 0) < .03;
    a.x = nx; a.y = ny;
  };
  /* 到着時刻 arriveU から逆算して動き出す（早すぎて待つ／遅れるをなくす） */
  const moveTo = (a, from, to, u, arriveU, segMs) => {
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const travelU = clamp(dist / 4.6 / (segMs / 1000), .12, .95);
    const startU = Math.max(0, arriveU - travelU);
    let t = clamp((u - startU) / Math.max(.01, arriveU - startU), 0, 1);
    t = t * t * (3 - 2 * t);
    setPos(a, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
    a.armSwing = 1;
  };
  const pathTo = (a, pts, u) => { /* [[u,x,y],...] 助走用 */
    let x = pts[pts.length - 1][1], y = pts[pts.length - 1][2];
    for (let i = 1; i < pts.length; i++) {
      if (u <= pts[i][0]) {
        const [u0, x0, y0] = pts[i - 1], [u1, x1, y1] = pts[i];
        let t = clamp((u - u0) / Math.max(1e-6, u1 - u0), 0, 1);
        t = t * t * (3 - 2 * t);
        x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t;
        break;
      }
    }
    setPos(a, x, y);
    a.armSwing = .55;
  };
  const faceBall = a => { a.faceTarget = Math.atan2(ball.x - a.x, ball.y - a.y); };
  const faceNet = a => { a.faceTarget = a.team === "us" ? Math.PI / 2 : -Math.PI / 2; };

  const draw = (actor, action, k) => {
    if (vb3) { vb3Render(actors, ball, badgeActor || actor, action, k, badge); return; }
    drawCourt(ctx, W, H);
    const sorted = [...actors.values()].sort((a, b) => a.y - b.y);
    for (const a of sorted) {
      const pr = project(a.x, a.y, W, H);
      const ph = H * .30 * pr.scale;
      ctx.fillStyle = "rgba(0,0,0,.30)";
      ctx.beginPath(); ctx.ellipse(pr.px, pr.py + 3, ph * .20, ph * .045, 0, 0, 7); ctx.fill();
      const pose = Object.assign({}, a.pose, { run: a.moving ? a.runPhase : 0 });
      drawFigure(ctx, pr.px, pr.py, ph, a.player.look,
        a.team === "us" ? (a.player.id === S.liberoId ? "#2563eb" : "#f97316") : M.opp.color,
        a.player.number, pose);
      ctx.fillStyle = "rgba(0,0,0,.55)";
      const label = `${a.player.name.split(" ")[0]} ${POS[a.player.pos].short}`;
      ctx.font = `700 ${Math.max(10, H * .021 * pr.scale)}px sans-serif`;
      const tw = ctx.measureText(label).width + 10;
      ctx.beginPath(); ctx.roundRect(pr.px - tw / 2, pr.py + 5, tw, H * .032, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText(label, pr.px, pr.py + 5 + H * .024);
      if (badge && a === badgeActor && k > .05 && k < .75) {
        ctx.fillStyle = "rgba(124,58,237,.92)";
        const bt = `${badge.icon} ${badge.name} +${badge.power}%`;
        ctx.font = `800 ${Math.max(12, H * .028)}px sans-serif`;
        const bw = ctx.measureText(bt).width + 18;
        ctx.beginPath(); ctx.roundRect(pr.px - bw / 2, pr.py - ph - H * .075, bw, H * .045, 9); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillText(bt, pr.px, pr.py - ph - H * .043);
      }
    }
    const bp = project(ball.x, ball.y, W, H);
    ctx.fillStyle = "rgba(0,0,0,.3)";
    ctx.beginPath(); ctx.ellipse(bp.px, bp.py + 3, 9 * bp.scale, 3 * bp.scale, 0, 0, 7); ctx.fill();
    const byPx = bp.py - ball.h * 42 * bp.scale * (H / 620);
    const br = 11 * bp.scale * (H / 620) + 4;
    const bg = ctx.createRadialGradient(bp.px - br * .4, byPx - br * .4, br * .2, bp.px, byPx, br);
    bg.addColorStop(0, "#ffffff"); bg.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(bp.px, byPx, br, 0, 7); ctx.fill();
    ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bp.px, byPx, br * .72, .4, 2.4); ctx.stroke();
    ctx.strokeStyle = "#f97316";
    ctx.beginPath(); ctx.arc(bp.px, byPx, br * .72, 3.4, 5.4); ctx.stroke();
  };

  const runSegment = (durMs, frameFn) => new Promise(resolve => {
    const total = durMs * speedMul, t0 = performance.now();
    const frame = now => {
      const u = clamp((now - t0) / total, 0, 1);
      frameFn(u);
      if (u < 1 && !M.skipRally) requestAnimationFrame(frame);
      else { frameFn(1); resolve(); }
    };
    requestAnimationFrame(frame);
  });

  /* 他の選手の移動先：基本位置＋局面ごとの役割 */
  const roleTargets = (segIdx) => {
    const targets = new Map();
    const cur = contacts[segIdx], next = contacts[segIdx + 1];
    for (const a of actors.values()) {
      const [bx, by] = BASE_POS[a.rotPos];
      const s = a.team === "us" ? -1 : 1;
      targets.set(a, { x: s * Math.abs(bx), y: by + clamp(((next ? next.ball.y : cur.ball.y) - by) * .16, -.8, .8), arrive: .84 });
    }
    if (segIdx < 0) { /* サーブ前：レシーブ隊形 */
      const recvTeam = serverC.t.team === "us" ? "opp" : "us";
      const rs = recvTeam === "us" ? -1 : 1;
      let backIdx = 0;
      for (const a of actors.values()) {
        if (a.team !== recvTeam) continue;
        if (BACK.includes(a.rotPos)) targets.set(a, { x: rs * 6.9, y: [-3.1, 0, 3.1][backIdx++ % 3], arrive: .8 });
        else targets.set(a, { x: rs * 2.6, y: BASE_POS[a.rotPos][1] * .8, arrive: .8 });
      }
      return targets;
    }
    if (next && next.t.action === "toss") {
      const after = contacts[segIdx + 2];
      if (after && after.t.action === "spike") {
        const atk = actors.get(after.t.player);
        const off = after.ball.y > 0 ? -.95 : .95;
        targets.set(atk, { x: after.sign * 3.9, y: after.ball.y + off, arrive: .92 }); // 助走開始位置へ
        let fi = 0;
        for (const a of actors.values()) {
          if (a.team === after.t.team || !FRONT.includes(a.rotPos)) continue;
          targets.set(a, { x: -after.sign * .95, y: clamp(after.ball.y + [-1.35, 0, 1.35][fi++ % 3], -4.2, 4.2), arrive: .88 });
        }
      }
    }
    if (next && next.t.action === "spike") {
      let fi = 0;
      for (const a of actors.values()) {
        if (a.team !== next.t.team && FRONT.includes(a.rotPos))
          targets.set(a, { x: -next.sign * .95, y: clamp(next.ball.y + [-1.35, 0, 1.35][fi++ % 3], -4.2, 4.2), arrive: .9 });
        if (a.team !== next.t.team && BACK.includes(a.rotPos))
          targets.set(a, { x: -next.sign * 6.9, y: clamp(BASE_POS[a.rotPos][1] + next.ball.y * .3, -4.2, 4.2), arrive: .86 });
        if (a.team === next.t.team && a !== actors.get(next.t.player))
          targets.set(a, { x: next.sign * 3.3, y: clamp(BASE_POS[a.rotPos][1] * .75, -3.8, 3.8), arrive: .86 }); // カバー
      }
    }
    return targets;
  };

  const contactCaption = (c) => {
    if (caption) caption.textContent =
      `${c.t.team === "us" ? "🏐" : "⚔️"} ${c.t.player.name}（総合${rankOf(overall(c.t.player))}${overall(c.t.player)}） ${ACTION_LABEL[c.t.action] || ""}`;
    const phase = c.t.action === "serve" ? "serve"
      : c.t.action === "block" ? "block"
      : c.t.action === "receive" || c.t.action === "dig" ? "receive"
      : c.t.action === "toss" || c.t.action === "twoAttack" ? "toss" : "spike";
    const fired = c.t.team === "us" ? skillBonus(c.t.player, phase).fired : [];
    badge = fired.length && Math.random() < .75 ? fired[0] : null;
    badgeActor = actors.get(c.t.player);
    if (c.t.action === "serve") SFX.serve();
    else if (c.t.action === "toss") SFX.toss();
    else if (c.t.action === "spike") SFX.spike();
    else SFX.hit();
  };

  /* --- 0. サーブ準備：保持→トス→助走→打点 --- */
  {
    const s = serverC.sign, sy = serverC.pos.y;
    const targets = roleTargets(-1);
    const starts = new Map([...actors.values()].map(a => [a, { x: a.x, y: a.y }]));
    if (caption) caption.textContent = `${serverC.t.team === "us" ? "🏐" : "⚔️"} ${serverC.t.player.name} のサーブ`;
    badge = null; badgeActor = server;
    await runSegment(1080, u => {
      for (const a of actors.values()) {
        if (a === server) continue;
        const tg = targets.get(a);
        moveTo(a, starts.get(a), tg, u, tg.arrive, 1080);
        a.pose = poseFor("ready", u);
        faceBall(a);
      }
      server.pose = poseFor("serve", u, "prep");
      pathTo(server, [[0, s * 11.5, sy], [.32, s * 11.35, sy], [.55, s * 10.75, sy],
                      [.78, s * 10.28, sy], [1, serverC.pos.x, sy]], u);
      faceNet(server);
      if (u < .35) { /* 手の中 */
        ball = { x: server.x - s * .38, y: sy, h: 1.15 + Math.sin(u / .35 * Math.PI * 2) * .04 };
      } else { /* トス：打点へ落ちてくる */
        const v = (u - .35) / .65;
        const hc = 2 * 3.4 - (1.15 + serverC.ball.h) / 2;
        ball = {
          x: (s * 11.35 - s * .38) + (serverC.ball.x - (s * 11.35 - s * .38)) * v,
          y: sy,
          h: (1 - v) * (1 - v) * 1.15 + 2 * v * (1 - v) * hc + v * v * serverC.ball.h,
        };
      }
      draw(server, "serve", u);
    });
    if (M.skipRally) return;
  }

  /* --- 1.. 接触→接触の飛行。接触の瞬間に実況・音・バッジ --- */
  for (let i = 0; i < contacts.length; i++) {
    const cur = contacts[i];
    const next = contacts[i + 1] || null;
    const dest = next ? next.ball : plan.final;
    const spec = next ? flightSpec(cur.t.action, next.t.action)
                      : { dur: plan.final.dur, apex: plan.final.apex };
    const fromActor = actors.get(cur.t.player);
    const toActor = next ? actors.get(next.t.player) : null;
    const targets = roleTargets(i);
    const starts = new Map([...actors.values()].map(a => [a, { x: a.x, y: a.y }]));
    const hc = 2 * spec.apex - (cur.ball.h + dest.h) / 2;
    contactCaption(cur);
    await runSegment(spec.dur, u => {
      /* ボール：水平はほぼ等速、高さは放物線。接触点へ正確に届く */
      const hk = plan.final.net && !next ? 1 - Math.pow(1 - u, 1.6) : u;
      ball = {
        x: cur.ball.x + (dest.x - cur.ball.x) * hk,
        y: cur.ball.y + (dest.y - cur.ball.y) * hk,
        h: (1 - u) * (1 - u) * cur.ball.h + 2 * u * (1 - u) * hc + u * u * dest.h,
      };
      for (const a of actors.values()) {
        if (a === fromActor && a !== toActor) {
          a.pose = poseFor(cur.t.action, u, "follow");
          const tg = targets.get(a);
          if ((a.pose.jumpH || 0) >= .03) setPos(a, a.x, a.y); // 空中では位置を保つ
          else moveTo(a, starts.get(a), tg, clamp((u - .3) / .7, 0, 1), .95, spec.dur * .7);
          faceBall(a);
        } else if (a === toActor) {
          a.pose = poseFor(next.t.action, u, "prep");
          if (next.t.action === "spike") {
            const off = next.ball.y > 0 ? -.95 : .95, st = starts.get(a);
            pathTo(a, [[0, st.x, st.y],
                       [.42, next.sign * 3.15, next.ball.y + off * .55],
                       [.66, next.sign * 2.2, next.ball.y + off * .22],
                       [.8, next.sign * 1.38, next.ball.y],
                       [1, next.pos.x, next.pos.y]], u);
          } else {
            const arrive = next.t.action === "block" ? .82
              : next.t.action === "toss" || next.t.action === "twoAttack" ? .72 : .64;
            moveTo(a, starts.get(a), next.pos, u, arrive, spec.dur);
            a.armSwing = .35;
          }
          if (next.t.action === "receive" || next.t.action === "dig" || next.t.action === "block") faceBall(a);
          else faceNet(a);
        } else {
          const tg = targets.get(a);
          moveTo(a, starts.get(a), tg, u, tg.arrive, spec.dur);
          a.pose = poseFor("ready", u);
          faceBall(a);
        }
      }
      draw(fromActor, cur.t.action, u);
    });
    if (M.skipRally) return;
  }

  /* --- 落球後：バウンドと勝敗の反応 --- */
  {
    const last = contacts[contacts.length - 1];
    const out = plan.outcome;
    if (caption && out) caption.textContent =
      `${out.team === "us" ? "🏐" : "⚔️"} ${out.player.name} ${ACTION_LABEL[out.action] || ""}`;
    badge = null;
    SFX.hit();
    const starts = new Map([...actors.values()].map(a => [a, { x: a.x, y: a.y }]));
    await runSegment(460, u => {
      ball = { x: plan.final.x, y: plan.final.y,
               h: .16 + Math.abs(Math.sin(u * Math.PI * 1.6)) * .34 * (1 - u) };
      for (const a of actors.values()) {
        if (winner && a.team === winner) {
          a.pose = poseFor("celebrate", u);
          faceNet(a);
        } else {
          a.pose = poseFor("ready", u);
          faceBall(a);
        }
        a.moving = false;
      }
      draw(actors.get(last.t.player), last.t.action, 1);
    });
  }
}
async function runMatch() {
  M.running = true;
  SFX.whistle();
  matchLog(`🏆 vs ${M.oppName} 試合開始！`);
  while (!M.finished) {
    const target = M.set === 3 ? 15 : 25;
    while (true) {
      const usCourt = courtSix(S.lineup.map(playerById), playerById(S.liberoId), M.rotationUs);
      const oppCourt = courtSix(M.opp.players, M.opp.libero, M.rotationOpp);
      const { touches, winner } = generateRally(usCourt, oppCourt, M.serving, M.tactic);
      M.skipRally = M.skipAll;
      if (!M.skipAll) await animateRally(touches, usCourt, oppCourt, winner);
      /* 記録 */
      for (const t of touches) {
        if (t.team !== "us") continue;
        if (t.action === "kill" || t.action === "twoAttack") t.player.stats.spikePts++;
        if (t.action === "blockPoint") t.player.stats.blockPts++;
        if (t.action === "ace") t.player.stats.servePts++;
        if (t.action === "dig") t.player.stats.digs++;
      }
      if (winner === "us") {
        M.scoreUs++;
        if (M.serving === "opp") { M.rotationUs = (M.rotationUs + 1) % 6; M.serving = "us"; }
        matchLog(`🏐 青葉台 ${M.scoreUs}-${M.scoreOpp} ${ACTION_LABEL[touches[touches.length - 1].action] || ""}`);
        if (!M.skipAll) SFX.cheer();
      } else {
        M.scoreOpp++;
        if (M.serving === "us") { M.rotationOpp = (M.rotationOpp + 1) % 6; M.serving = "opp"; }
        matchLog(`⚔️ ${M.oppName} ${M.scoreUs}-${M.scoreOpp}`);
      }
      S.players.forEach(p => p.fatigue = clamp(p.fatigue + .35, 0, 100));
      updateScoreboard();
      const lead = Math.abs(M.scoreUs - M.scoreOpp);
      if ((M.scoreUs >= target || M.scoreOpp >= target) && lead >= 2) break;
      if (!M.skipAll) await new Promise(r => setTimeout(r, S.speed === "slow" ? 650 : 260));
      while (M && !$("#courtCanvas")) await new Promise(r => setTimeout(r, 400)); // 画面を離れたら一時停止
    }
    if (M.scoreUs > M.scoreOpp) M.setsUs++; else M.setsOpp++;
    matchLog(`📋 第${M.set}セット終了 ${M.scoreUs}-${M.scoreOpp}（セット ${M.setsUs}-${M.setsOpp}）`);
    SFX.whistle();
    if (M.setsUs === 2 || M.setsOpp === 2) break;
    M.set++; M.scoreUs = 0; M.scoreOpp = 0;
    M.rotationUs = 0; M.rotationOpp = 0; M.timeouts = 2;
    updateScoreboard();
    if (!M.skipAll) await new Promise(r => setTimeout(r, 1200));
  }
  M.finished = true; M.running = false;
  finishMatch();
}
function finishMatch() {
  const won = M.setsUs > M.setsOpp;
  const isFinal = MATCH_DAYS[S.day] === 3;
  if (won) { S.wins++; S.reputation += 6 + MATCH_DAYS[S.day] * 3; S.popularity += 5; S.funds += 12; }
  else { S.losses++; S.reputation += 2; S.popularity += 2; }
  if (isFinal && won) S.champion = true;
  addLog(won ? `🏆 ${M.oppName}に勝った！（セット${M.setsUs}-${M.setsOpp}）`
             : `😢 ${M.oppName}に敗れた（セット${M.setsUs}-${M.setsOpp}）`);
  S.players.forEach(p => {
    p.fatigue = clamp(p.fatigue + 14, 0, 100);
    p.trust = clamp(p.trust + (won ? 5 : 1), 0, 100);
  });
  const oppName = M.oppName, sets = `${M.setsUs}-${M.setsOpp}`;
  const matchDay = S.day;
  if (!S.playedMatches.includes(matchDay)) S.playedMatches.push(matchDay);
  M = null;
  if (!isFinal && S.day < SEASON_DAYS) S.day += 1;  // 大会日の翌日へ（ここで止まっていた）
  drawHand(S); selCard = 0;
  checkUnlocks();
  save();
  showModal(`<h2>${won ? "🏆 勝利！" : "😢 敗北…"}</h2>
    <p>vs ${oppName}　セット ${sets}${isFinal && won ? "<br><b>🎉 全国制覇！青葉台高校、頂点に立った！</b>" : ""}</p>
    <p>${isFinal ? "シーズン終了。3年生が卒業し、新入生が入ってくる。" : `次の大会に向けて、また練習だ。（${S.day}日目から再開）`}</p>
    <div class="choiceRow">
      ${isFinal
        ? `<button class="primaryBtn" id="nextYear">🌸 翌年へ進む</button>`
        : `<button class="primaryBtn" id="afterMatch">🃏 練習に戻る</button>`}
    </div>`, () => { if (isFinal) nextYear(); else switchTab("train"); });
  const am = $("#afterMatch");
  if (am) am.onclick = () => { modalOnClose = null; hideModal(); switchTab("train"); };
  const ny = $("#nextYear");
  if (ny) ny.onclick = () => { modalOnClose = null; hideModal(); nextYear(); };
  renderStatus();
}
function nextYear() {
  const graduates = S.players.filter(p => p.grade >= 3);
  S.players = S.players.filter(p => p.grade < 3);
  S.players.forEach(p => { p.grade++; p.fatigue = 0; p.condition = 65; });
  const need = 12 - S.players.length;
  const scoutLevel = S.reputation >= 60;
  const newPos = ["OH","MB","S","L","OP","OH"];
  for (let i = 0; i < need; i++) {
    const p = makePlayer(1, newPos[i % newPos.length], !scoutLevel);
    p.number = Math.max(...S.players.map(x => x.number), 0) + 1;
    if (scoutLevel && i === 0) { // 特待生スカウト
      for (const a of ABILITIES) p.ab[a.key] = clamp(p.ab[a.key] + 14, 5, 96);
      p.skills.push(pick(SKILLS).id);
      addLog(`🌟 特待生 ${p.name} が入部した！`);
    }
    S.players.push(p);
  }
  const byPos = pos => S.players.filter(p => p.pos === pos).sort((a, b) => overall(b) - overall(a));
  const cand = [byPos("OH")[0], byPos("MB")[0], byPos("S")[0], byPos("OP")[0], byPos("MB")[1], byPos("OH")[1]]
    .filter(Boolean);
  S.lineup = cand.map(p => p.id);
  while (S.lineup.length < 6) {
    const extra = S.players.find(p => !S.lineup.includes(p.id) && p.pos !== "L");
    if (!extra) break;
    S.lineup.push(extra.id);
  }
  S.liberoId = (byPos("L")[0] || S.players[0]).id;
  graduates.forEach(p => addLog(`🎓 ${p.name}は${overall(p) >= 62 ? "強豪大学へ進学！" : overall(p) >= 50 ? "大学バレー部へ進学" : "母校を応援するOBになった"}`));
  S.year++; S.day = 1; S.champion = false; S.playedMatches = [];
  drawHand(S);
  addLog(`🌸 ${S.year}年目スタート。卒業生：${graduates.map(p => p.name).join("、") || "なし"}`);
  save(); switchTab("home");
  toast(`🌸 ${S.year}年目が始まった！`);
}

/* ===== 全画面・回転 ===== */
async function goFullscreen() {
  try {
    const el = document.documentElement;
    if (document.fullscreenElement) { await document.exitFullscreen(); return true; }
    await el.requestFullscreen({ navigationUI: "hide" }).catch(() => el.requestFullscreen());
    if (screen.orientation && screen.orientation.lock)
      await screen.orientation.lock("landscape").catch(() => {});
    return true;
  } catch (e) { return false; }
}
function updateFullscreenBtn() {
  const b = $("#fullscreenBtn");
  if (b) b.textContent = document.fullscreenElement ? "⛶ 解除" : "⛶ 全画面";
}
function checkPortrait() {
  const portrait = innerHeight > innerWidth && !document.body.classList.contains("rotated");
  const hint = $("#portraitHint");
  if (portrait && !sessionStorage.getItem("vb-portrait-ok")) hint.classList.remove("hidden");
  else hint.classList.add("hidden");
}

/* ===== メイン ===== */
function switchTab(tab) {
  if (tab === "lineup" && !S.unlocked.lineup) { toast("🔒 編成は3日目に解禁"); }
  if (tab === "club" && !S.unlocked.club) { toast("🔒 部活は7日目に解禁"); }
  currentTab = tab;
  if (tab !== "players") detailId = null;
  render();
}
function render() {
  renderStatus();
  const app = $("#app");
  ({ home: renderHome, train: renderTrain, lineup: renderLineup,
     players: renderPlayers, club: renderClub, match: renderMatch,
     help: renderHelp }[currentTab] || renderHome)(app);
}
function init() {
  S = load() || newGame();
  save();
  $$("#tabs button").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
  $("#muteBtn").textContent = S.muted ? "🔇" : "🔊";
  $("#muteBtn").onclick = () => {
    S.muted = !S.muted; save();
    $("#muteBtn").textContent = S.muted ? "🔇" : "🔊";
  };
  $("#fullscreenBtn").onclick = async () => {
    const ok = await goFullscreen();
    if (!ok) toast("この端末では全画面にできなかった。🔄横画面ボタンを試してね");
    updateFullscreenBtn();
  };
  const toggleRotate = () => {
    document.body.classList.toggle("rotated");
    checkPortrait(); render();
  };
  $("#rotateBtn").onclick = toggleRotate;
  $("#hintRotate").onclick = () => {
    sessionStorage.setItem("vb-portrait-ok", "1");
    document.body.classList.add("rotated"); checkPortrait(); render();
  };
  $("#hintFullscreen").onclick = async () => {
    sessionStorage.setItem("vb-portrait-ok", "1");
    const ok = await goFullscreen();
    if (!ok) document.body.classList.add("rotated");
    checkPortrait(); render();
  };
  $("#hintPortrait").onclick = () => {
    sessionStorage.setItem("vb-portrait-ok", "1"); checkPortrait();
  };
  document.addEventListener("fullscreenchange", () => { updateFullscreenBtn(); checkPortrait(); render(); });
  addEventListener("resize", checkPortrait);
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") hideModal(); });
  render();
  checkPortrait();
  if (!S.tutorialDone && S.day === 1) showTutorial();
}
if (typeof document !== "undefined" && document.getElementById("app")) init();
if (typeof module !== "undefined" && module.exports) {
  module.exports = { SKILLS, MENUS, newGame, generateRally, courtSix, makeOpponentTeam,
    squareType, overall, rankOf, ABILITIES, POS, nextMatchDay, landingDay, greatChance,
    setState: s => { S = s; }, getState: () => S, poseFor, planRally, flightSpec, kf, animateRally, setMatch: m => { M = m; } };
}
