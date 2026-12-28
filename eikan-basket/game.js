'use strict';
const SAVE_KEY='eikan-basket.v1';
const APP_VERSION='v13';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const irand=(a,b)=>Math.floor(rand(a,b+1));
const choice=a=>a[Math.floor(Math.random()*a.length)];
const ABILITIES=[['shoot','シュート','🎯'],['dribble','ドリブル','🏀'],['pass','パス','🤝'],['defense','守備','🛡️'],['rebound','リバウンド','💪'],['speed','スピード','⚡'],['stamina','スタミナ','🔋'],['mental','メンタル','🧠']];
const ABILITY_ICON=Object.fromEntries(ABILITIES.map(([k,,i])=>[k,i]));
const POSITIONS=['PG','SG','SF','PF','C'];
const SKILLS={
 'クラッチシューター':'終盤のシュート成功率が上がる','高速ドライブ':'ドライブ突破が強くなる','ノールックパス':'味方のシュートが決まりやすくなる',
 'ロックダウン':'相手エースの成功率を下げる','リバウンド王':'オフェンスリバウンドを取りやすい','鉄壁スクリーン':'スクリーン後の得点が増える',
 '速攻の先頭':'速攻の成功率が上がる','冷静沈着':'疲労時の能力低下が小さい','ムードメーカー':'味方の調子を上げやすい','ブロック職人':'相手シュートを止めやすい'
};
const TRAININGS=[
 {name:'シュート練習',icon:'🎯',ability:'shoot',days:[1,2,3],fatigue:8,text:'シュート能力が上がる'},
 {name:'ドリブル練習',icon:'🏀',ability:'dribble',days:[1,2,4],fatigue:9,text:'ドリブル能力が上がる'},
 {name:'パス練習',icon:'🤝',ability:'pass',days:[1,2,3],fatigue:6,text:'パスと連携が上がる'},
 {name:'守備練習',icon:'🛡️',ability:'defense',days:[2,3,4],fatigue:11,text:'守備能力が上がる'},
 {name:'リバウンド練習',icon:'💪',ability:'rebound',days:[2,3],fatigue:10,text:'リバウンド能力が上がる'},
 {name:'走り込み',icon:'🏃',ability:'speed',days:[2,4,5],fatigue:14,text:'スピードとスタミナが上がる'},
 {name:'筋トレ',icon:'🏋️',ability:'stamina',days:[3,4,5],fatigue:13,text:'スタミナとリバウンドが上がる'},
 {name:'メンタル講座',icon:'🧠',ability:'mental',days:[1,2],fatigue:3,text:'メンタルと信頼が上がる'},
 {name:'休養',icon:'🌿',ability:null,days:[1,2,3],fatigue:-24,text:'疲労を回復する'},
 {name:'紅白戦',icon:'🔥',ability:'mental',days:[3,4,5],fatigue:16,text:'全能力が少し上がる。覚醒の可能性'}
];
const SQUARES=[];
for(let i=0;i<60;i++){
 let type='white';
 if([13,27,41,55].includes(i))type='match';
 else if(i%11===5)type='purple';
 else if(i%7===3)type='green';
 else if(i%5===2)type='blue';
 else if(i%9===6)type='red';
 else if(i%6===4)type='yellow';
 SQUARES.push(type);
}
const SQUARE_INFO={white:['白マス','通常の日'],blue:['青マス','練習効率アップ'],red:['赤マス','疲労がたまりやすい'],green:['緑マス','疲労回復'],yellow:['黄マス','信頼アップ'],purple:['特訓マス','覚醒・スキル習得の可能性'],match:['試合マス','公式戦']};
const OPPONENTS=[
 {name:'港南高校',style:'外角シュート中心',power:48,ace:'白瀬 颯',color:'#2563eb'},
 {name:'山吹高校',style:'高さとリバウンド',power:55,ace:'大岩 剛',color:'#b45309'},
 {name:'青葉高校',style:'速攻とプレス',power:62,ace:'風間 迅',color:'#059669'},
 {name:'王者・帝星高校',style:'全方位に強い優勝候補',power:72,ace:'皇 怜央',color:'#7c3aed'}
];
let uid=1;
function makePlayer(name,grade,pos,base,personality,skill,look){
 const p={id:uid++,name,grade,pos,personality,skill,look,fatigue:irand(5,25),condition:irand(-1,2),trust:irand(35,65),abilities:{},aptitude:{},stats:{pts:0,reb:0,ast:0}};
 ABILITIES.forEach(([k])=>p.abilities[k]=clamp(Math.round(base+rand(-12,12)),15,92));
 POSITIONS.forEach(x=>p.aptitude[x]=x===pos?3:Math.abs(POSITIONS.indexOf(x)-POSITIONS.indexOf(pos))===1?2:irand(0,1));
 if(pos==='PG'){p.abilities.pass+=10;p.abilities.dribble+=8}
 if(pos==='SG')p.abilities.shoot+=10;
 if(pos==='C'){p.abilities.rebound+=12;p.abilities.defense+=6}
 if(pos==='PF'){p.abilities.rebound+=7;p.abilities.defense+=5}
 return p;
}
function initialState(){
 uid=1;
 const players=[
  makePlayer('青木 湊',2,'PG',52,'冷静で負けず嫌い','ノールックパス',{hair:'#1f2937',style:0,skin:'#f2c29b',num:4,scale:.94,acc:'band'}),
  makePlayer('高嶺 凛',3,'SG',58,'勝負師','クラッチシューター',{hair:'#7c2d12',style:1,skin:'#f6cfae',num:5,scale:.98,acc:'none'}),
  makePlayer('真壁 翔',3,'SF',60,'熱血キャプテン','高速ドライブ',{hair:'#111827',style:2,skin:'#e8b088',num:7,scale:1.03,acc:'band'}),
  makePlayer('石堂 岳',2,'PF',54,'無口で真面目','鉄壁スクリーン',{hair:'#374151',style:3,skin:'#d99a6c',num:8,scale:1.08,acc:'none'}),
  makePlayer('森下 大樹',3,'C',57,'おっとり巨漢','リバウンド王',{hair:'#111827',style:3,skin:'#f0bd93',num:10,scale:1.16,acc:'none'}),
  makePlayer('小鳥遊 空',1,'PG',46,'明るいムードメーカー','速攻の先頭',{hair:'#b45309',style:1,skin:'#f6cfae',num:11,scale:.9,acc:'none'}),
  makePlayer('黒崎 蓮',2,'SG',50,'クールな努力家','冷静沈着',{hair:'#1e3a8a',style:0,skin:'#f2c29b',num:12,scale:.96,acc:'glasses'}),
  makePlayer('白鳥 悠',1,'SF',48,'天然で大胆','ムードメーカー',{hair:'#d6c7a8',style:2,skin:'#f8d7b8',num:13,scale:1,acc:'none'}),
  makePlayer('熊谷 力',2,'PF',51,'食いしん坊','ブロック職人',{hair:'#111827',style:3,skin:'#c98a5e',num:14,scale:1.1,acc:'band'}),
  makePlayer('藤堂 守',3,'C',53,'守備の職人','ロックダウン',{hair:'#4b5563',style:0,skin:'#e8b088',num:15,scale:1.12,acc:'glasses'}),
  makePlayer('早乙女 光',1,'SG',44,'自信家な新人','クラッチシューター',{hair:'#7c3aed',style:1,skin:'#f6cfae',num:16,scale:.92,acc:'none'}),
  makePlayer('南雲 律',1,'SF',45,'観察眼が鋭い','ノールックパス',{hair:'#065f46',style:0,skin:'#f2c29b',num:17,scale:.97,acc:'glasses'})
 ];
 return {version:1,year:1,day:0,players,starters:[1,2,3,4,5],hand:[],reputation:18,funds:300,facilities:{gym:1,ball:1,medical:1},manager:1,focusId:3,wins:0,losses:0,muted:false,log:['星屑高校に新しい監督が就任した。まずは県大会初勝利を目指そう。'],phase:'board',matchIndex:0,scouts:null,graduates:[]};
}
let S=load();
let tab='home',selectedCard=null,selectedSlot=null,selectedPlayerId=null,detailOpen=false,lineupMsg='',match=null,audioCtx=null,prep={offense:'アウトサイド',defense:'マンツーマン'};
let playerFilter={grade:'all',pos:'all',role:'all',state:'all'},playerSort={key:'overall',dir:-1};
function load(){
 try{const raw=localStorage.getItem(SAVE_KEY);if(raw){const s=JSON.parse(raw);uid=Math.max(...s.players.map(p=>p.id))+1;return s}}catch(e){}
 const s=initialState();drawHand(s);return s;
}
function save(){localStorage.setItem(SAVE_KEY,JSON.stringify(S))}
function player(id){return S.players.find(p=>p.id===id)}
function rank(v){return v>=85?'S':v>=75?'A':v>=65?'B':v>=55?'C':v>=45?'D':v>=35?'E':v>=25?'F':'G'}
function overall(p){return Math.round(ABILITIES.reduce((a,[k])=>a+p.abilities[k],0)/ABILITIES.length)}
function conditionText(v){return ['絶不調','不調','普通','好調','絶好調'][v+2]||'普通'}
function conditionIcon(v){return ['😖','😟','😐','😊','🔥'][v+2]||'😐'}
function fatigueIcon(v){return v>=70?'🪫':v>=45?'🔋':'⚡'}
function fatigueText(v){return v>=70?'かなり疲れている':v>=45?'疲れあり':'元気'}
function trustIcon(v){return v>=70?'💖':v>=45?'🤝':'🌱'}
function statIcon(label){return {'日程':'📅','公式戦':'🏆','次の試合':'🏀','評判':'⭐','部費':'💰','平均疲労':'🪫'}[label]||'•'}
function aptText(v){return ['×','△','○','◎'][v]}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function beep(freq=660,dur=.08,type='sine',gain=.04){
 if(S.muted)return;
 try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=gain;o.connect(g);g.connect(audioCtx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+dur);o.stop(audioCtx.currentTime+dur)}catch(e){}
}

function lookOf(p){
 const l=p.look||{};
 return {hair:l.hair||'#1f2937',style:l.style??(p.id%4),skin:l.skin||'#f2c29b',num:l.num||p.id,scale:l.scale||1,acc:l.acc||'none',
  shoe:l.shoe||['#e11d48','#2563eb','#f59e0b','#059669','#7c3aed','#111827'][p.id%6],
  face:l.face??(p.id%3),eyes:l.eyes??(p.id%3)};
}
function avatar(p,size=''){
 const l=lookOf(p),uidSvg='g'+p.id+'_'+size;
 const bw=10+(l.scale-1)*10; // 肩幅
 const hair=[
  `<path d="M28.5 30 Q26 11 40 10 Q54 11 51.5 30 L48 24 Q49 15 40 14.5 Q31 15 32 24Z" fill="url(#${uidSvg}h)"/>`,
  `<path d="M28 32 Q25.5 10 40 9 Q55 10 52 33 L48.5 25 Q50 15 44 13 L40 21 L35.5 12.5 Q30.5 15 31.5 25Z" fill="url(#${uidSvg}h)"/>`,
  `<path d="M28.5 29 L32 9 L36.5 19 L40.5 7 L44.5 18 L49 10 L51.5 29 L47 23 Q40 19 33 23Z" fill="url(#${uidSvg}h)"/>`,
  `<path d="M29.5 28 Q30.5 12 40 11.5 Q49.5 12 50.5 28 L47.5 24.5 Q47 16.5 40 16 Q33 16.5 32.5 24.5Z" fill="url(#${uidSvg}h)"/>`
 ][l.style%4];
 const mouth=p.condition>=1?`<path d="M36.5 36.5 Q40 38.6 43.5 36.5" stroke="#8a4430" stroke-width="1.5" fill="none" stroke-linecap="round"/>`
  :p.condition<=-1?`<path d="M37 38 Q40 36.4 43 38" stroke="#8a4430" stroke-width="1.4" fill="none" stroke-linecap="round"/>`
  :`<path d="M37.2 37.2 Q40 38.2 42.8 37.2" stroke="#8a4430" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
 return `<svg class="avatar ${size}" viewBox="0 0 80 112" aria-label="${esc(p.name)}" role="img">
  <defs>
   <linearGradient id="${uidSvg}j" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a9bf0"/><stop offset=".45" stop-color="#1769d6"/><stop offset="1" stop-color="#0a3f7d"/></linearGradient>
   <linearGradient id="${uidSvg}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${l.skin}"/><stop offset="1" stop-color="rgba(120,60,20,.35)"/></linearGradient>
   <linearGradient id="${uidSvg}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l.hair}"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
  </defs>
  <ellipse cx="40" cy="109" rx="16" ry="3" fill="rgba(23,32,42,.22)"/>
  <path d="M${40-bw} 47 Q${40-bw-6} 58 ${40-bw-4} 70" stroke="url(#${uidSvg}s)" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M${40+bw} 47 Q${40+bw+6} 58 ${40+bw+4} 70" stroke="url(#${uidSvg}s)" stroke-width="6" fill="none" stroke-linecap="round"/>
  <ellipse cx="${40-bw-4}" cy="72" rx="3" ry="4" fill="${l.skin}"/><ellipse cx="${40+bw+4}" cy="72" rx="3" ry="4" fill="${l.skin}"/>
  <path d="M35.5 86 L34.5 103 M44.5 86 L45.5 103" stroke="url(#${uidSvg}s)" stroke-width="6.4" stroke-linecap="round"/>
  <path d="M34.8 97 L34.6 103 M45.2 97 L45.4 103" stroke="#fff" stroke-width="6.6" stroke-linecap="round"/>
  <path d="M27 106 Q34 102.5 39 105 L39 108.5 L27.5 108.5 Q25.8 107.2 27 106Z" fill="${l.shoe}"/>
  <path d="M41.5 105 Q47 102.5 53.5 106 Q54.6 108.5 52.5 108.5 L41.5 108.5Z" fill="${l.shoe}"/>
  <path d="M27 107.8 L39 107.8 M41.5 107.8 L53.5 107.8" stroke="#fff" stroke-width="1.5"/>
  <path d="M${40-bw+1} 72 L${40+bw-1} 72 L${40+bw} 88 L42.6 88 L40 79 L37.4 88 L${40-bw} 88Z" fill="#123a6d"/>
  <path d="M${40-bw+1} 72 L${40+bw-1} 72 L${40+bw-1.4} 76 L${40-bw+1.4} 76Z" fill="rgba(0,0,0,.22)"/>
  <path d="M${40-bw} 86.6 L37.6 86.6 M42.4 86.6 L${40+bw} 86.6" stroke="#f26b1d" stroke-width="1.8"/>
  <path d="M${40-bw-1} 45 Q40 41 ${40+bw+1} 45 L${40+bw-1.5} 74 Q40 76.5 ${40-bw+1.5} 74Z" fill="url(#${uidSvg}j)"/>
  <path d="M34.5 43.5 L40 50 L45.5 43.5 L43.8 41.8 L40 46.6 L36.2 41.8Z" fill="#fff"/>
  <path d="M${40-bw+.6} 47 L${40-bw+2} 73 M${40+bw-.6} 47 L${40+bw-2} 73" stroke="#f26b1d" stroke-width="1.9" fill="none"/>
  <path d="M35 52 Q36.5 62 35.4 72 M45 52 Q43.5 62 44.6 72" stroke="rgba(0,0,0,.16)" stroke-width="1.2" fill="none"/>
  <path d="M${40-bw+3} 47 Q${40-bw+5} 60 ${40-bw+4} 73" stroke="rgba(255,255,255,.28)" stroke-width="2.4" fill="none"/>
  <text x="40" y="65" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">${l.num}</text>
  <path d="M37 38 L37 45 Q40 47 43 45 L43 38Z" fill="${l.skin}"/>
  <path d="M37 38 L43 38 L43 41.5 Q40 43 37 41.5Z" fill="rgba(120,60,20,.30)"/>
  <ellipse cx="29.2" cy="27" rx="2.2" ry="3.4" fill="${l.skin}"/><ellipse cx="50.8" cy="27" rx="2.2" ry="3.4" fill="${l.skin}"/>
  <path d="M29.5 22 Q29.5 11 40 10.5 Q50.5 11 50.5 22 Q50.5 33 45 38 Q40 41.5 35 38 Q29.5 33 29.5 22Z" fill="url(#${uidSvg}s)"/>
  <path d="M46 16 Q50 24 47.5 33 Q46 37 43.5 39 Q47.5 30 46 16Z" fill="rgba(120,60,20,.16)"/>
  ${hair}
  <path d="M32 15 Q37 11.8 44 12.6 M31 19 Q35 15.5 40 15" stroke="rgba(255,255,255,.32)" stroke-width="1.7" fill="none" stroke-linecap="round"/>
  ${l.acc==='band'?`<path d="M29.3 21.5 Q40 17.8 50.7 21.5 L50.7 25 Q40 21.6 29.3 25Z" fill="#f26b1d"/>`:''}
  <path d="M32.6 26.4 Q35 25.2 37.4 26.2 M42.6 26.2 Q45 25.2 47.4 26.4" stroke="${l.hair}" stroke-width="1.7" fill="none" stroke-linecap="round"/>
  <path d="M33 29.4 Q35 28.2 37 29.4 Q35 30.6 33 29.4Z" fill="#fff"/><path d="M43 29.4 Q45 28.2 47 29.4 Q45 30.6 43 29.4Z" fill="#fff"/>
  <circle cx="35" cy="29.4" r="1.25" fill="#2a1a12"/><circle cx="45" cy="29.4" r="1.25" fill="#2a1a12"/>
  <path d="M40 30.5 Q41 33 39.8 34" stroke="rgba(138,68,48,.55)" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  ${mouth}
  ${l.acc==='glasses'?`<g fill="rgba(255,255,255,.08)" stroke="#17202a" stroke-width="1.6"><rect x="31.4" y="26.4" width="7.6" height="6" rx="2"/><rect x="41" y="26.4" width="7.6" height="6" rx="2"/><path d="M39 28.6 H41 M31.4 28 L29.4 26.6 M48.6 28 L50.6 26.6"/></g>`:''}
 </svg>`;
}

function drawHand(state=S){
 while(state.hand.length<5){
  const t=choice(TRAININGS);
  state.hand.push({name:t.name,icon:t.icon,ability:t.ability,days:choice(t.days),fatigue:t.fatigue,text:t.text});
 }
}
function nextMatchDay(){return [13,27,41,55].find(d=>d>=S.day)}
function landingDay(card){const md=nextMatchDay();return Math.min(59,md===undefined?S.day+card.days:Math.min(md,S.day+card.days))}
function stepBar(active){
 const steps=[['🃏','練習を選ぶ'],['📈','結果を見る'],['🏀','試合']];
 return `<div class="stepBar">${steps.map(([ic,label],i)=>`<span class="step ${i===active?'now':i<active?'done':''}">${ic} ${label}</span>${i<2?'<span class="stepArrow">→</span>':''}`).join('')}</div>`;
}
function render(){
 $('#muteBtn').textContent=S.muted?'🔇':'🔊';
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 const views={home:viewHome,train:viewTrain,lineup:viewLineup,players:viewPlayers,club:viewClub,help:viewHelp};
 $('#app').innerHTML=views[tab]();
 bind();
 save();
}
function statusCards(){
 const md=nextMatchDay();
 return `<div class="grid3">
  <div class="stat"><span class="statIcon">📅</span><b>${S.year}年目 ${S.day+1}日</b><span>日程</span></div>
  <div class="stat"><span class="statIcon">🏆</span><b>${S.wins}勝${S.losses}敗</b><span>公式戦</span></div>
  <div class="stat"><span class="statIcon">🏀</span><b>${md===undefined?'—':md-S.day+'日後'}</b><span>次の試合</span></div>
  <div class="stat"><span class="statIcon">⭐</span><b>${S.reputation}</b><span>評判</span></div>
  <div class="stat"><span class="statIcon">💰</span><b>${S.funds}</b><span>部費</span></div>
  <div class="stat"><span class="statIcon">🪫</span><b>${Math.round(S.players.reduce((a,p)=>a+p.fatigue,0)/S.players.length)}</b><span>平均疲労</span></div>
 </div>`;
}
function boardHtml(landing=null){
 const sqIcon={white:'·',blue:'📈',red:'🪫',green:'🌿',yellow:'🤝',purple:'✨',match:'🏀'};
 return `<div class="board">${SQUARES.map((t,i)=>`<div class="square sq-${t} ${i===S.day?'now':''} ${i<S.day?'done':''} ${landing!==null&&i>S.day&&i<landing?'path':''} ${i===landing?'landing':''}" title="${i+1}日目 ${SQUARE_INFO[t][0]}：${SQUARE_INFO[t][1]}">${i===landing?'🎯':i===S.day?'📍':sqIcon[t]}<span class="sqDay">${i+1}</span></div>`).join('')}</div>
 <p class="legend"><span>📍今</span>${landing!==null?'<span>🎯止まるマス</span>':''}<span>📈効率</span><span>🪫疲労</span><span>🌿回復</span><span>🤝信頼</span><span>✨特訓</span><span>🏀試合</span></p>`;
}
function viewHome(){
 const focus=player(S.focusId)||S.players[0];
 const md=nextMatchDay(),opp=OPPONENTS[Math.min(S.matchIndex,OPPONENTS.length-1)];
 return `<section class="card"><h2>🧭 次にやること</h2>${stepBar(S.day===md?2:0)}
 ${S.phase==='scout'?`<p class="notice">卒業式が終わった。特待生スカウトで新入生を選ぼう。</p><button class="primary bigBtn" id="goScout">🔭 スカウトを見る</button>`
 :S.day===md?`<p class="notice">今日は公式戦。相手は${opp.name}（${opp.style}）。編成と作戦を確認しよう。</p><button class="accent bigBtn" id="goMatchPrep">🏀 試合準備へ</button>`
 :`<p class="notice">練習カードを選んで日程を進めよう。止まったマスでイベントが起こる。</p><button class="primary bigBtn" data-go="train">🃏 練習カードを選ぶ</button>`}
 <div style="height:10px"></div>${statusCards()}</section>
 <section class="card"><h2>🗓️ 日程すごろく</h2>${boardHtml()}</section>
 <section class="card"><h2>⭐ 注目選手</h2><div class="row">${avatar(focus,'big')}<div><b>${esc(focus.name)}</b>　${focus.grade}年 ${focus.pos}<br><span class="small">${esc(focus.personality)}／${esc(focus.skill)}</span><br>総合 <span class="rank ${rank(overall(focus))}">${rank(overall(focus))}</span> ${overall(focus)}　${conditionIcon(focus.condition)} ${conditionText(focus.condition)}　${fatigueIcon(focus.fatigue)} 疲労 ${focus.fatigue}</div></div></section>
 <section class="card"><h2>📔 部活日誌</h2>${S.log.slice(-6).reverse().map(x=>`<p class="small">・${esc(x)}</p>`).join('')}</section>`;
}
function viewTrain(){
 if(S.phase==='scout')return `<section class="card"><h2>🔭 スカウト</h2><p>新入生を選んで翌年へ進もう。</p><button class="primary bigBtn" id="goScout">🔭 スカウトを見る</button></section>`;
 const md=nextMatchDay();
 if(S.day===md)return matchPrepHtml();
 const focus=player(S.focusId);
 const cardHtml=S.hand.map((c,i)=>{
  const land=landingDay(c),sq=SQUARES[land],info=SQUARE_INFO[sq];
  const sqIcon={white:'⬜',blue:'📈',red:'🪫',green:'🌿',yellow:'🤝',purple:'✨',match:'🏀'}[sq];
  return `<button class="practiceCard ${selectedCard===i?'selected':''}" data-card="${i}">
   <span class="days">📅 ${c.days}日進む</span><b>${c.icon} ${c.name}</b><p>${c.text}</p>
   <p class="landInfo">➡️ ${land+1}日目 ${sqIcon} <b>${info[0]}</b><br><span class="small">${info[1]}</span></p>
   <p>${c.fatigue<0?'🌿 疲労回復':'🪫 疲労'} ${c.fatigue>0?'+':''}${c.fatigue}${c.ability?`　${ABILITY_ICON[c.ability]} ${ABILITIES.find(([k])=>k===c.ability)[1]}↑`:''}</p>
   <p class="small">⭐ ${esc(focus.name)}が特に成長</p></button>`;
 }).join('');
 const sel=selectedCard!==null?S.hand[selectedCard]:null;
 const selSummary=sel?(()=>{const land=landingDay(sel),info=SQUARE_INFO[SQUARES[land]];
  return `<div class="selSummary"><b>${sel.icon} ${sel.name}</b> で <b>${land-S.day}日</b>進み、<b>${info[0]}</b>に止まる。${sel.fatigue<0?'🌿疲労が回復する。':'🪫疲労+'+sel.fatigue+'。'}次の試合まであと<b>${md===undefined?'—':md-land}日</b>。</div>`})()
  :`<div class="selSummary muted">👆 カードをタップすると、進む日数と止まるマスがここに出るよ。</div>`;
 const landDay=sel?landingDay(sel):null;
 return `<section class="card trainCard"><h2>🃏 練習カードを選ぶ</h2>${stepBar(0)}
 <div class="stickyBoard"><div class="stickyBoardHead"><b>🗓️ 日程カレンダー</b><span>${sel?`🎯 ${landDay+1}日目「${SQUARE_INFO[SQUARES[landDay]][0]}」に止まる`:'カードを選ぶと止まるマスが光る'}</span></div>${boardHtml(landDay)}</div>
 <p class="small">① カードを選ぶ → ② 下のボタンで進む。試合マスは飛び越えず、必ず止まる。</p>
 <div class="hand">${cardHtml}</div>
 <div class="trainActionBar">${selSummary}
 <div class="grid2"><button id="swapHand">🔄 手札入替（部費20）</button><button class="primary" id="doTrain" ${selectedCard===null?'disabled':''}>▶️ この練習で進む</button></div></div></section>
 <section class="card"><h2>⭐ 注目選手（特に成長する）</h2><div class="grid2">${S.players.map(p=>`<button data-focus="${p.id}" class="${S.focusId===p.id?'primary':''}">${esc(p.name)}<br><span class="small">${p.pos} 総合${rank(overall(p))} ${fatigueIcon(p.fatigue)}${p.fatigue}</span></button>`).join('')}</div></section>
`;
}
function matchPrepHtml(){
 const opp=OPPONENTS[Math.min(S.matchIndex,OPPONENTS.length-1)];
 return `<section class="card"><h2>🏀 試合準備</h2><p><b>${opp.name}</b><br><span class="small">${opp.style}／エース ${opp.ace}／⚔️ 戦力 ${opp.power}</span></p>
 <h3>⚔️ 攻撃作戦</h3><div class="grid3">${[['インサイド','💪'],['アウトサイド','🎯'],['速攻','⚡']].map(([x,ic])=>`<button data-offense="${x}" class="${prep.offense===x?'primary':''}">${ic}<br>${x}</button>`).join('')}</div>
 <h3>🛡️ 守備作戦</h3><div class="grid3">${[['マンツーマン','👤'],['ゾーン','🧱'],['プレス','🔥']].map(([x,ic])=>`<button data-defense="${x}" class="${prep.defense===x?'primary':''}">${ic}<br>${x}</button>`).join('')}</div>
 <div style="height:12px"></div><button class="accent bigBtn" id="startMatch">🏀 試合開始</button>
 <p class="small">編成タブでスタメンを変えられる。試合中はタイムアウトで指示・交代・エース対策ができる。</p></section>`;
}
function fatigueBar(v){return `<span class="fatigueBar"><i style="width:${v}%" class="${v>=70?'high':v>=45?'mid':''}"></i></span>`}
function viewLineup(){
 const posXY={PG:[50,80],SG:[16,58],SF:[84,58],PF:[27,27],C:[64,18]};
 const selPos=(typeof selectedSlot==='number'&&selectedSlot<5)?POSITIONS[selectedSlot]:null;
 const selBench=(typeof selectedSlot==='number'&&selectedSlot>20)?player(selectedSlot):null;
 const guide=selPos?`① <b>${selPos} ${esc(player(S.starters[selectedSlot]).name)}</b> を選択中。② 入れ替えたいベンチ選手をタップしてください。`
  :selBench?`① <b>${esc(selBench.name)}</b> を選択中。② 入れたいポジションをコートでタップしてください。`
  :'入れ替えたい選手をタップしてください。コートからでもベンチからでも選べます。';
 return `<section class="card"><h2>🧩 編成</h2>
 <p class="lineupGuide ${selectedSlot!==null?'active':''}">${guide}${selectedSlot!==null?' <button class="miniBtn" id="cancelSwap">やめる</button>':''}</p>
 ${lineupMsg?`<p class="notice">${esc(lineupMsg)}</p>`:''}
 <div class="lineupCourt">${S.starters.map((id,i)=>{const p=player(id),pos=POSITIONS[i],[x,y]=posXY[pos];return `<button class="slot ${selectedSlot===i?'selected':''} ${selBench?'targetable':''}" style="left:${x}%;top:${y}%" data-slot="${i}">${avatar(p)}<br><b>${pos} ${esc(p.name)}</b><br><span class="slotMeta">🎯適性${aptText(p.aptitude[pos])} 総合<span class="rank sm ${rank(overall(p))}">${rank(overall(p))}</span>${overall(p)}</span><br><span class="slotMeta">${conditionIcon(p.condition)}${conditionText(p.condition)} ${fatigueIcon(p.fatigue)}${p.fatigue}</span>${fatigueBar(p.fatigue)}</button>`}).join('')}</div>
 <h3>🪑 ベンチ${selPos?`（${selPos}適性つき）`:''}</h3>
 <div class="bench">${S.players.filter(p=>!S.starters.includes(p.id)).map(p=>`<div class="benchCard ${selectedSlot===p.id?'selected':''} ${selPos?'targetable':''}">
  <button class="benchMain" data-bench="${p.id}">${avatar(p)}<b>${esc(p.name)}</b><span class="small">${p.grade}年 ${p.pos}${selPos?` ／ ${selPos}適性${aptText(p.aptitude[selPos])}`:''}</span>
  <span class="small">総合<span class="rank sm ${rank(overall(p))}">${rank(overall(p))}</span>${overall(p)} ${conditionText(p.condition)}</span>
  <span class="small">${fatigueIcon(p.fatigue)} 疲労 ${p.fatigue}（${fatigueText(p.fatigue)}）</span>${fatigueBar(p.fatigue)}</button>
  <button class="miniBtn" data-detail="${p.id}">👀 詳細</button></div>`).join('')}</div>
 <h3>⭐ スタメン詳細</h3>
 ${S.starters.map((id,i)=>{const p=player(id);return `<div class="starterRow"><span><b>${POSITIONS[i]}</b> ${esc(p.name)}</span><span class="small">🎯適性${aptText(p.aptitude[POSITIONS[i]])} 総合${rank(overall(p))}${overall(p)} ${conditionIcon(p.condition)}${conditionText(p.condition)} ${fatigueIcon(p.fatigue)}${p.fatigue}</span><button class="miniBtn" data-detail="${p.id}">👀 詳細</button></div>`}).join('')}
 </section>`;
}
function growthText(p){
 const top=[...ABILITIES].sort((a,b)=>p.abilities[b[0]]-p.abilities[a[0]]).slice(0,2).map(x=>x[1]).join('・');
 const age=p.grade===1?'まだ伸びしろが大きい':p.grade===2?'これからが伸び盛り':'即戦力として頼れる';
 return `${age}。得意なのは${top}。${p.grade<3?'練習カードで得意分野を伸ばすと一気に化ける。':'試合で結果を残して後輩に背中を見せたい。'}`;
}
function playerDetail(p){
 const navList=filteredPlayers().length?filteredPlayers():S.players;
 const idx=Math.max(0,navList.findIndex(x=>x.id===p.id));
 const prev=navList[(idx-1+navList.length)%navList.length],next=navList[(idx+1)%navList.length];
 const starterIdx=S.starters.indexOf(p.id);
 return `<section class="card detailCard">
 <div class="detailTop"><button class="backBtn" id="backToList">← 選手一覧へ戻る</button>
 <span class="small">${idx+1} / ${navList.length}人</span></div>
 <div class="detailHead">${avatar(p,'big')}
  <div class="detailName"><h2>${esc(p.name)}</h2>
  <p class="small">${p.grade}年 ／ ${p.pos} ／ 背番号${lookOf(p).num}${starterIdx>=0?` ／ スタメン${POSITIONS[starterIdx]}`:' ／ ベンチ'}</p>
  <p class="small">${esc(p.personality)}</p>
  <div class="overallBox"><span>総合</span><span class="rank lg ${rank(overall(p))}">${rank(overall(p))}</span><b>${overall(p)}</b></div>
  </div></div>
 <div class="statusGrid">
  <div><span>${conditionIcon(p.condition)} 調子</span><b>${conditionText(p.condition)}</b></div>
  <div><span>${fatigueIcon(p.fatigue)} 疲労</span><b>${p.fatigue}</b><span class="small">${fatigueText(p.fatigue)}</span>${fatigueBar(p.fatigue)}</div>
  <div><span>${trustIcon(p.trust)} 信頼</span><b>${p.trust}</b>${fatigueBar(p.trust)}</div>
  <div><span>⭐ 注目選手</span><b>${S.focusId===p.id?'★ 設定中':'—'}</b></div>
 </div>
 <h3>📊 能力</h3>
 ${ABILITIES.map(([k,label,ic])=>`<div class="ability"><span>${ic} ${label}</span><span class="rank ${rank(p.abilities[k])}">${rank(p.abilities[k])}</span><span class="bar"><i style="width:${p.abilities[k]}%"></i></span><b>${p.abilities[k]}</b></div>`).join('')}
 <h3>🎯 ポジション適性</h3>
 <div class="aptGrid">${POSITIONS.map(pos=>`<div class="${p.aptitude[pos]===3?'best':''}"><span>${pos}</span><b>${aptText(p.aptitude[pos])}</b></div>`).join('')}</div>
 <h3>✨ スキル</h3>
 <div class="skillBox"><b>✨ ${esc(p.skill)}</b><p class="small">${SKILLS[p.skill]||''}</p></div>
 <h3>📈 成長傾向</h3><p class="small">${growthText(p)}</p>
 <h3>🏆 今季成績</h3>
 <div class="statusGrid"><div><span>🏀 得点</span><b>${p.stats.pts}</b></div><div><span>💪 リバウンド</span><b>${p.stats.reb}</b></div><div><span>🤝 アシスト</span><b>${p.stats.ast}</b></div></div>
 <button class="primary bigBtn" data-focus="${p.id}">${S.focusId===p.id?'⭐ 注目選手に設定中':'⭐ この選手を注目選手にする'}</button>
 <div class="detailNav"><button data-player="${prev.id}">← ${esc(prev.name)}</button><button data-player="${next.id}">${esc(next.name)} →</button></div>
 </section>`;
}

const SORT_KEYS=[['overall','⭐ 総合'],...ABILITIES.map(([k,label,ic])=>[k,ic+' '+label]),['grade','🎓 学年'],['pos','📍 ポジション'],['fatigue','🪫 疲労'],['condition','😊 調子'],['trust','🤝 信頼']];
function sortValue(p,key){
 if(key==='overall')return overall(p);
 if(key==='grade')return p.grade;
 if(key==='pos')return POSITIONS.indexOf(p.pos);
 if(key==='fatigue')return p.fatigue;
 if(key==='condition')return p.condition;
 if(key==='trust')return p.trust;
 return p.abilities[key];
}
function filteredPlayers(){
 const f=playerFilter;
 return S.players.filter(p=>
  (f.grade==='all'||p.grade===+f.grade)&&
  (f.pos==='all'||p.pos===f.pos)&&
  (f.role==='all'||(f.role==='starter')===S.starters.includes(p.id))&&
  (f.state==='all'||(f.state==='good'&&p.condition>=1)||(f.state==='bad'&&p.condition<=-1)||(f.state==='tired'&&p.fatigue>=45)||(f.state==='fresh'&&p.fatigue<45))
 ).sort((a,b)=>(sortValue(a,playerSort.key)-sortValue(b,playerSort.key))*playerSort.dir||overall(b)-overall(a));
}
function chipRow(label,icon,group,options){
 return `<div class="filterRow"><span class="filterLabel">${icon} ${label}</span><div class="chips">${options.map(([v,t])=>`<button class="chip ${playerFilter[group]===v?'active':''}" data-filter="${group}:${v}">${t}</button>`).join('')}</div></div>`;
}
function viewPlayers(){
 if(detailOpen){const p=player(selectedPlayerId)||S.players[0];return playerDetail(p)}
 const list=filteredPlayers();
 const sortLabel=(SORT_KEYS.find(([k])=>k===playerSort.key)||[])[1]||'総合';
 return `<section class="card"><h2>👥 選手一覧</h2>
 <div class="filterBox">
  ${chipRow('学年','🎓','grade',[['all','すべて'],['1','1年'],['2','2年'],['3','3年']])}
  ${chipRow('ポジション','📍','pos',[['all','すべて'],...POSITIONS.map(x=>[x,x])])}
  ${chipRow('役割','⭐','role',[['all','すべて'],['starter','スタメン'],['bench','ベンチ']])}
  ${chipRow('状態','😊','state',[['all','すべて'],['good','好調'],['bad','不調'],['tired','疲れあり'],['fresh','元気']])}
  <div class="filterRow"><span class="filterLabel">🔃 並び替え</span>
   <select id="sortKey" class="sortSelect">${SORT_KEYS.map(([k,t])=>`<option value="${k}" ${playerSort.key===k?'selected':''}>${t}</option>`).join('')}</select>
   <button class="chip active" id="sortDir">${playerSort.dir<0?'⬇️ 高い順':'⬆️ 低い順'}</button>
  </div>
  <p class="small">${list.length}人表示中（${sortLabel}・${playerSort.dir<0?'高い順':'低い順'}）　選手をタップすると詳細が開きます。</p>
 </div>
 ${list.length?list.map(x=>{const si=S.starters.indexOf(x.id);return `<button class="playerRow" data-player="${x.id}">${avatar(x)}
 <span class="playerRowMain"><b>${esc(x.name)}</b> <span class="small">${x.grade}年 ${x.pos}${si>=0?' ／ スタメン'+POSITIONS[si]:' ／ ベンチ'}</span><br>
 <span class="small">✨${esc(x.skill)} ／ ${conditionIcon(x.condition)}${conditionText(x.condition)} ／ ${fatigueIcon(x.fatigue)}疲労${x.fatigue} ／ ${trustIcon(x.trust)}信頼${x.trust}</span></span>
 <span class="playerRowRank"><span class="rank ${rank(overall(x))}">${rank(overall(x))}</span><b>${overall(x)}</b><span class="chev">›</span></span></button>`}).join('')
 :'<p class="notice">条件に合う選手がいません。絞り込みを変えてみてください。</p>'}
 </section>`;
}
function viewClub(){
 const up=(key,label,desc)=>`<div class="between"><div><b>${label} Lv.${S.facilities[key]}</b><br><span class="small">${desc}</span></div><button data-upgrade="${key}" ${S.funds<120?'disabled':''}>💰 部費120で強化</button></div>`;
 return `<section class="card"><h2>🏫 部活運営</h2>${statusCards()}
 <h3>🏋️ 設備・支援</h3>${up('gym','🏟️ 体育館','練習効率アップ')}<hr>${up('ball','🏀 用具','シュート・パス成長アップ')}<hr>${up('medical','🩹 ケア用品','疲労がたまりにくい')}
 <div class="between"><div><b>📋 マネージャー支援 Lv.${S.manager}</b><br><span class="small">イベントと信頼に効く</span></div><button id="upManager" ${S.funds<100?'disabled':''}>💰 部費100で強化</button></div></section>
 <section class="card"><h2>🎓 卒業生</h2>${S.graduates.length?S.graduates.map(g=>`<p class="small">${esc(g)}</p>`).join(''):'<p class="small">まだ卒業生はいない。</p>'}</section>
 <section class="card"><h2>💾 データ</h2><button class="danger" id="resetBtn">🗑️ 最初からやり直す</button></section>`;
}
function viewHelp(){
 return `<section class="card"><h2>❓ 遊び方</h2>
 <p>練習カードを選ぶと、その日数だけ日程マスを進みます。止まったマスでイベントが起こり、試合マスでは公式戦です。</p>
 <p>能力はS〜G表示です。疲労が高い選手は試合で力を出しにくいので、休養カードや緑マスも使いましょう。</p>
 <p>編成ではコート上の選手とベンチを入れ替えられます。試合中はタイムアウトで指示・交代・相手エース対策ができます。</p>
 <p>勝つと評判と部費が増えます。シーズン終了後は3年生が卒業し、特待生スカウトで新入生を選んで翌年へ進みます。</p>
 <p class="small">セーブはこの端末のブラウザに自動保存されます。</p></section>`;
}
function showModal(html){$('#modalCard').innerHTML=html;$('#modal').classList.remove('hidden')}
function hideModal(){$('#modal').classList.add('hidden')}
function addLog(text){S.log.push(text);if(S.log.length>80)S.log=S.log.slice(-80)}
function applySquareEvent(type,card){
 const focus=player(S.focusId);
 let msgs=[];
 if(type==='blue'){grow(focus,card.ability||'mental',2);msgs.push(`青マス！ ${focus.name}の練習効率が上がった。`)}
 if(type==='red'){S.players.forEach(p=>p.fatigue=clamp(p.fatigue+6,0,100));msgs.push('赤マス。部員全体に疲れがたまった。')}
 if(type==='green'){S.players.forEach(p=>p.fatigue=clamp(p.fatigue-16,0,100));msgs.push('緑マス。しっかり休んで疲労が回復した。')}
 if(type==='yellow'){S.players.forEach(p=>p.trust=clamp(p.trust+4,0,100));msgs.push('黄マス。チームの信頼が上がった。')}
 if(type==='purple'){
  const p=choice(S.players);
  if(Math.random()<.55){const old=p.skill;p.skill=choice(Object.keys(SKILLS));msgs.push(`特訓マス！ ${p.name}が「${p.skill}」を覚えた。`)}
  else{grow(p,choice(ABILITIES)[0],5);msgs.push(`特訓マス！ ${p.name}が覚醒して大きく成長した。`)}
 }
 if(type==='white'&&Math.random()<.35){
  const p=choice(S.players);p.condition=clamp(p.condition+choice([-1,1]),-2,2);msgs.push(`${p.name}の調子が${conditionText(p.condition)}になった。`);
 }
 return msgs;
}
function grow(p,ability,amount){
 if(!p||!ability)return null;
 const before=p.abilities[ability];
 p.abilities[ability]=clamp(Math.round(p.abilities[ability]+amount),1,99);
 return {name:p.name,ability,before,after:p.abilities[ability]};
}
function doTraining(){
 if(selectedCard===null)return;
 const card=S.hand[selectedCard];
 const start=S.day;
 const md=nextMatchDay();S.day=Math.min(59,md===undefined?S.day+card.days:Math.min(md,S.day+card.days));
 const type=SQUARES[S.day];
 const focus=player(S.focusId);
 const growths=[];
 const eff=1+(S.facilities.gym-1)*.12+(type==='blue'?.35:0);
 S.players.forEach(p=>{
  p.fatigue=clamp(p.fatigue+card.fatigue-(S.facilities.medical-1)*2,0,100);
  if(card.ability){
   let amt=rand(.4,1.5)*eff*(p.id===focus.id?2.2:1);
   if(card.name==='紅白戦')amt=rand(.2,.8)*eff;
   const g=grow(p,card.ability,amt);
   if(p.id===focus.id&&g)growths.push(g);
   if(card.name==='走り込み')grow(p,'stamina',amt*.6);
   if(card.name==='筋トレ')grow(p,'rebound',amt*.6);
   if(card.name==='パス練習')p.trust=clamp(p.trust+1,0,100);
  }
 });
 if(card.name==='休養')S.players.forEach(p=>p.condition=clamp(p.condition+(Math.random()<.4?1:0),-2,2));
 S.hand.splice(selectedCard,1);selectedCard=null;drawHand();
 const events=applySquareEvent(type,card);
 const label=ABILITIES.find(([k])=>k===card.ability)?.[1]||'回復';
 addLog(`${card.name}で${S.day-start}日進んだ。${SQUARE_INFO[type][0]}に止まった。`);
 beep(740,.09);setTimeout(()=>beep(980,.1),90);
 save();render();
 showModal(`<div>${stepBar(1)}<h2>${card.icon} ${card.name}の結果</h2><p>${S.day-start}日進んで、<b>${SQUARE_INFO[type][0]}</b>に止まった。</p>
 ${growths.map(g=>`<p class="notice">${esc(g.name)}の${label} ${g.before} → <b>${g.after}</b>（${rank(g.after)}）</p>`).join('')}
 ${events.map(x=>`<p>${esc(x)}</p>`).join('')}
 <p class="small">「${esc(focus.name)}：${choice(['いい練習だった！','次も頼むよ、監督。','体が軽くなってきた。','試合で見せます。'])}」</p>
 ${S.day===nextMatchDay()?'<button class="accent bigBtn" id="resultNext">🏀 試合準備へ</button>':'<button class="primary bigBtn" id="resultNext">🃏 次の練習を選ぶ</button>'}</div>`);
 const rn=$('#resultNext');if(rn)rn.onclick=()=>{hideModal();tab='train';render();window.scrollTo(0,0)};
}
function showScout(){
 if(!S.scouts){
  const names=[['天野 澪','PG','天才肌'],['轟 健','C','怪力自慢'],['星野 奏','SG','シューター'],['桐生 駿','SF','万能型']];
  S.scouts=names.sort(()=>Math.random()-.5).slice(0,3).map(([name,pos,personality],i)=>makePlayer(name,1,pos,52+S.reputation/4+irand(0,10),personality,choice(Object.keys(SKILLS)),{hair:choice(['#111827','#7c2d12','#1e3a8a','#065f46']),style:irand(0,3),skin:'#f2c29b',num:18+i,scale:rand(.92,1.12),acc:choice(['none','band','glasses'])}));
  save();
 }
 showModal(`<h2>🔭 特待生スカウト</h2><p class="small">⭐ 評判 ${S.reputation}。1人選んで入部させよう。</p>
 ${S.scouts.map(p=>`<button class="choice" data-scout="${p.id}"><b>${esc(p.name)} ${p.pos} 総合${rank(overall(p))} ${overall(p)}</b><span>${esc(p.personality)}／${esc(p.skill)}／${SKILLS[p.skill]}</span></button>`).join('')}`);
 document.querySelectorAll('[data-scout]').forEach(b=>b.onclick=()=>{
  const p=S.scouts.find(x=>x.id==b.dataset.scout);
  S.players.push(p);for(let i=0;i<2;i++)S.players.push(makePlayer(choice(['相沢 悠真','井上 駿','上田 陸','江口 颯太','大野 樹','加藤 陽向']),1,choice(POSITIONS),44+S.reputation/6,choice(['努力家','明るい','負けず嫌い','冷静']),choice(Object.keys(SKILLS)),{hair:choice(['#111827','#7c2d12','#374151']),style:irand(0,3),skin:'#f2c29b',num:irand(20,30),scale:rand(.92,1.1),acc:'none'}));S.scouts=null;S.phase='board';S.day=0;S.matchIndex=0;S.wins=0;S.losses=0;S.year++;
  S.players.forEach(x=>x.fatigue=clamp(x.fatigue-40,0,100));
  while(S.starters.some(id=>!player(id)))S.starters[S.starters.findIndex(id=>!player(id))]=S.players.find(x=>!S.starters.includes(x.id)).id;
  addLog(`${p.name}が入部した。${S.year}年目が始まる。`);
  hideModal();tab='home';render();
 });
}
function endSeason(){
 const grads=S.players.filter(p=>p.grade>=3);
 grads.forEach(p=>{
  const path=overall(p)>=68?'大学バスケへ進学':overall(p)>=58?'専門学校で競技継続':'就職';
  S.graduates.push(`${S.year}年目 ${p.name}：${path}`);
 });
 S.players=S.players.filter(p=>p.grade<3);
 S.players.forEach(p=>p.grade++);
 S.phase='scout';S.scouts=null;
 addLog('シーズン終了。3年生が卒業した。');
 showModal(`<h2>🎓 卒業式</h2>${grads.map(p=>`<p>${esc(p.name)}は卒業した。</p>`).join('')}<button class="primary bigBtn" id="toScout">🔭 スカウトへ</button>`);
 $('#toScout').onclick=()=>{hideModal();showScout()};
}
/* Match */
function startMatch(){
 const opp=OPPONENTS[S.matchIndex];
 match={opp,offense:prep.offense,defense:prep.defense,score:[0,0],quarter:1,clock:120,possession:0,speed:1,paused:false,timeoutLeft:3,aceDefense:false,order:'通常',log:[],flash:'',anim:null,finished:false};
 tab='home';
 $('#app').innerHTML=matchHtml();
 bindMatch();runPossession();
}
function matchHtml(){
 return `<section class="card"><div class="scoreboard"><div>🏀 星屑<br><b id="scoreUs">${match.score[0]}</b></div><div><span id="qText">第${match.quarter}Q</span><br><span id="clockText">2:00</span></div><div>${match.opp.name}<br><b id="scoreThem">${match.score[1]}</b></div></div>
 <div class="courtWrap"><canvas id="court" width="520" height="620"></canvas></div>
 <div id="playCaption" class="playCaption">🏀 試合開始！</div>
 <div id="skillFlash"></div>
 <div id="resultCard"></div>
 <div class="grid3" style="margin:10px 0"><button id="timeoutBtn">⏸️ タイムアウト</button><button id="speedBtn">⏩ 速度 ×${match.speed}</button><button id="skipBtn">⏭️ スキップ</button></div>
 <div class="log" id="matchLog"></div></section>`;
}
function bindMatch(){
 $('#timeoutBtn').onclick=showTimeout;
 $('#speedBtn').onclick=e=>{match.speed=match.speed>=3?1:match.speed+1;e.target.textContent='⏩ 速度 ×'+match.speed};
 $('#skipBtn').onclick=()=>{match.skip=true};
}
function showTimeout(){
 if(!match||match.finished)return;
 if(match.timeoutLeft<=0){alert('タイムアウトは残っていない');return}
 match.paused=true;
 showModal(`<h2>⏸️ タイムアウト（残り${match.timeoutLeft}）</h2>
 ${[['⭐ エースに託す','得点率アップ。エースの疲労が増える'],['🤝 全員で回す','パスが回り、シュートが安定する'],['🛡️ 守備を締める','相手の得点率を下げる'],['🎯 相手エース対策','エースへの守備を厚くする'],['🔄 選手交代','疲れた選手をベンチと替える']].map(([a,b])=>`<button class="choice" data-order="${a}"><b>${a}</b><span>${b}</span></button>`).join('')}`);
 document.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{
  match.timeoutLeft--;match.order=b.dataset.order.replace(/^\S+\s/,'');
  if(match.order==='相手エース対策')match.aceDefense=true;
  if(match.order==='選手交代'){
   const tired=[...S.starters].sort((a,b)=>player(b).fatigue-player(a).fatigue)[0];
   const bench=S.players.filter(p=>!S.starters.includes(p.id)).sort((a,b)=>a.fatigue-b.fatigue)[0];
   if(bench){S.starters[S.starters.indexOf(tired)]=bench.id;matchLog(`${player(tired).name}に替えて${bench.name}を投入。`)}
  }
  matchLog(`監督指示：${match.order}`);
  hideModal();match.paused=false;save();
 });
}
function matchLog(text){
 match.log.push(text);
 const el=$('#matchLog');if(el){el.innerHTML=match.log.slice(-30).map(x=>`<div>${esc(x)}</div>`).join('');el.scrollTop=el.scrollHeight}
}
function teamPower(){
 return S.starters.reduce((sum,id,i)=>{
  const p=player(id);
  return sum+overall(p)+(p.aptitude[POSITIONS[i]]-2)*3+p.condition*2-p.fatigue*.12;
 },0)/5;
}

function drawCourt(state){
 const c=$('#court');if(!c)return;const x=c.getContext('2d');
 const W=520,H=620;
 x.clearRect(0,0,W,H);
 // ---- 疑似3D投影：論理コート座標(18..502, 18..602) → 斜め上から見た画面座標 ----
 // t=0 が奥（上）、t=1 が手前（下）。手前ほど横に広く、選手も大きくなる
 const proj=(lx,ly)=>{
  const t=clamp((ly-18)/584,0,1);
  const sy=88+478*Math.pow(t,1.22);
  const hw=132+118*Math.pow(t,.9);
  return{x:260+(lx-260)/242*hw,y:sy,t,s:.58+.62*t};
 };
 const path=pts=>{x.beginPath();pts.forEach((p,i)=>{const q=proj(p[0],p[1]);i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y)})};
 const poly=pts=>{path(pts);x.closePath()};
 const arcPts=(cx,cy,r,a0,a1,n=36)=>{const pts=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}return pts};
 const seg=(x1,y1,x2,y2)=>{path([[x1,y1],[x2,y2]]);x.stroke()};

 // 静的な背景（アリーナ・コート・観客）は1枚にキャッシュして毎フレーム描き直さない
 const cacheKey=match.opp.color;
 if(drawCourt._cache&&drawCourt._cacheKey===cacheKey){x.drawImage(drawCourt._cache,0,0)}
 else{
 // ---- アリーナ背景と奥の観客席（段々＋観客の頭） ----
 const arena=x.createLinearGradient(0,0,0,H);
 arena.addColorStop(0,'#0d2142');arena.addColorStop(.22,'#173f73');arena.addColorStop(.3,'#5b3a1a');arena.addColorStop(1,'#3a2410');
 x.fillStyle=arena;x.fillRect(0,0,W,H);
 for(let row=0;row<4;row++){
  const y0=6+row*17,y1=y0+16,inset=64-row*13;
  x.fillStyle=['#1c4a86','#1a437a','#173f73','#14365f'][row];
  x.beginPath();x.moveTo(inset,y1);x.lineTo(W-inset,y1);x.lineTo(W-inset+13,y0);x.lineTo(inset-13,y0);x.closePath();x.fill();
  for(let i=0;i<40;i++){
   const cx=inset+8+i*((W-2*inset-16)/39)+((row%2)*5);
   x.fillStyle=['#f2c29b','#e8b088','#f6cfae','#d99a6c'][(i+row)%4];
   x.beginPath();x.arc(cx,y0+8,3.1,0,Math.PI*2);x.fill();
   x.fillStyle=['#1769d6','#f26b1d','#149a52','#7c3aed','#d92d20','#eab308'][(i*2+row)%6];
   x.fillRect(cx-3.2,y0+11,6.4,4.4);
  }
 }
 // 横断幕（奥）
 x.fillStyle='#f26b1d';x.fillRect(96,72,328,15);
 x.fillStyle='#fff';x.font='900 11px sans-serif';x.textAlign='center';x.textBaseline='middle';
 x.fillText('⭐ 星屑高校',168,80);x.fillText('応援席 ⭐',352,80);
 // 天井照明の光だまりとLEDボード
 [[150,40],[260,26],[370,40]].forEach(([lx2,ly2])=>{
  const gl=x.createRadialGradient(lx2,ly2,2,lx2,ly2,86);
  gl.addColorStop(0,'rgba(255,244,200,.34)');gl.addColorStop(1,'rgba(255,244,200,0)');
  x.fillStyle=gl;x.beginPath();x.ellipse(lx2,ly2+22,86,40,0,0,Math.PI*2);x.fill();
  x.fillStyle='rgba(255,252,230,.95)';x.beginPath();x.ellipse(lx2,ly2,17,4.6,0,0,Math.PI*2);x.fill();
 });
 x.fillStyle='#0b2a52';x.fillRect(30,86,86,13);x.fillRect(404,86,86,13);
 x.fillStyle='#7dd3fc';x.font='900 9.5px sans-serif';
 x.fillText('HOSHIKUZU',73,93);x.fillText('BASKETBALL',447,93);

 // ---- コート外周のエプロン（立体の土台） ----
 const apron=x.createLinearGradient(0,80,0,H);
 apron.addColorStop(0,'#8a5a2b');apron.addColorStop(1,'#5d3a17');
 x.fillStyle=apron;
 x.beginPath();x.moveTo(98,88);x.lineTo(422,88);x.lineTo(518,568);
 x.lineTo(518,618);x.lineTo(2,618);x.lineTo(2,568);x.closePath();x.fill();
 poly([[18,18],[502,18],[502,602],[18,602]]);
 x.save();x.clip();
 x.fillStyle=apron;x.fillRect(0,80,W,H-80);
 // 木目フロア（板は奥で細く、手前で太く見える）
 const floor=x.createLinearGradient(0,90,0,565);
 floor.addColorStop(0,'#eebd7f');floor.addColorStop(.5,'#e3aa68');floor.addColorStop(1,'#d99a55');
 x.fillStyle=floor;x.fillRect(0,90,W,475);
 for(let i=0;i<14;i++){
  x.fillStyle=i%2?'rgba(255,255,255,.055)':'rgba(122,72,20,.045)';
  poly([[18+i*(484/14),18],[18+(i+1)*(484/14),18],[18+(i+1)*(484/14),602],[18+i*(484/14),602]]);x.fill();
 }
 x.strokeStyle='rgba(146,90,35,.20)';x.lineWidth=1;
 for(let i=1;i<14;i++){const lx=18+i*(484/14);path([[lx,18],[lx,200],[lx,400],[lx,602]]);x.stroke()}
 for(let ly=60;ly<602;ly+=76)seg(18,ly,502,ly);
 // ペイントエリアとセンターサークルの塗り
 x.fillStyle='rgba(23,105,214,.34)';
 poly([[185,18],[335,18],[335,168],[185,168]]);x.fill();
 poly([[185,452],[335,452],[335,602],[185,602]]);x.fill();
 x.fillStyle='rgba(242,107,29,.20)';path(arcPts(260,310,62,0,Math.PI*2));x.closePath();x.fill();
 // フロアの擦り傷・光の反射
 x.strokeStyle='rgba(90,50,10,.10)';x.lineWidth=1.4;
 for(let i=0;i<26;i++){const q=proj(40+((i*173)%440),50+((i*211)%520));
  x.beginPath();x.ellipse(q.x,q.y,(7+(i%5)*3)*q.s,(7+(i%5)*3)*q.s*.42,0,i,i+1.1);x.stroke()}
 const shine=x.createLinearGradient(0,90,520,565);
 shine.addColorStop(0,'rgba(255,255,255,.10)');shine.addColorStop(.45,'rgba(255,255,255,0)');
 shine.addColorStop(.75,'rgba(255,255,255,.07)');shine.addColorStop(1,'rgba(255,255,255,0)');
 x.fillStyle=shine;x.fillRect(0,90,W,475);
 // 板の木目（長手方向の筋）と照明の反射 streak
 x.lineWidth=1;
 for(let i=0;i<90;i++){
  const lx2=26+((i*167)%468),ly2=30+((i*239)%540),len=34+((i*53)%70);
  const a=proj(lx2,ly2),b=proj(lx2+((i%5)-2)*2,Math.min(600,ly2+len));
  x.strokeStyle=i%3?'rgba(146,90,35,.13)':'rgba(255,236,200,.16)';
  x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();
 }
 [150,260,370].forEach(lx2=>{
  const g2=x.createLinearGradient(0,100,0,560);
  g2.addColorStop(0,'rgba(255,250,220,.16)');g2.addColorStop(1,'rgba(255,250,220,0)');
  x.fillStyle=g2;poly([[lx2-58,18],[lx2+58,18],[lx2+118,602],[lx2-118,602]]);x.fill();
 });
 x.restore();

 // ---- ライン類（すべて投影して描くので円は楕円に見える） ----
 x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=3; x.lineJoin='round';
 poly([[18,18],[502,18],[502,602],[18,602]]);x.stroke();
 seg(18,310,502,310);
 path(arcPts(260,310,62,0,Math.PI*2));x.closePath();x.stroke();
 poly([[185,18],[335,18],[335,168],[185,168]]);x.stroke();
 poly([[185,452],[335,452],[335,602],[185,602]]);x.stroke();
 path(arcPts(260,168,58,0,Math.PI));x.stroke();
 path(arcPts(260,452,58,Math.PI,Math.PI*2));x.stroke();
 // 3ポイントライン
 path([[52,18],[52,118],...arcPts(260,58,218,Math.PI*.82,Math.PI*.18),[468,118],[468,18]]);x.stroke();
 path([[52,602],[52,502],...arcPts(260,562,218,Math.PI*1.18,Math.PI*1.82),[468,502],[468,602]]);x.stroke();
 // レーンのハッシュマーク・制限区域アーク
 [52,88,124].forEach(dy=>{seg(176,18+dy,185,18+dy);seg(335,18+dy,344,18+dy);
  seg(176,602-dy,185,602-dy);seg(335,602-dy,344,602-dy)});
 path(arcPts(260,58,42,0,Math.PI));x.stroke();
 path(arcPts(260,562,42,Math.PI,Math.PI*2));x.stroke();
 // センターロゴ（床に寝た文字として潰して描く）
 const cen=proj(260,310);
 x.save();x.translate(cen.x,cen.y);x.scale(1,.46);
 x.fillStyle='rgba(255,255,255,.55)';x.font='900 21px sans-serif';x.textAlign='center';
 x.fillText('HOSHIKUZU',0,7);x.restore();

 // ---- 左右の観客席・ベンチ（斜めの縁に沿って立体配置） ----
 const sideCrowd=(side)=>{
  for(let row=0;row<3;row++){
   for(let i=0;i<13;i++){
    const ly=60+i*34+row*9;
    const q=proj(side<0?18:502,ly);
    const cx=q.x+side*(8+row*9)*q.s,cy=q.y-4-row*3;
    x.fillStyle=['#f2c29b','#e8b088','#f6cfae','#d99a6c'][(i+row)%4];
    x.beginPath();x.arc(cx,cy,3.4*q.s,0,Math.PI*2);x.fill();
    x.fillStyle=['#1769d6','#f26b1d','#149a52','#7c3aed','#d92d20'][(i+row*2)%5];
    x.fillRect(cx-3.4*q.s,cy+3*q.s,6.8*q.s,4.6*q.s);
   }
  }
 };
 sideCrowd(-1);sideCrowd(1);
 const bench=(lx,ly0,color)=>{
  const a=proj(lx,ly0),b=proj(lx,ly0+96);
  x.fillStyle='rgba(18,41,77,.85)';
  x.beginPath();x.moveTo(a.x-8*a.s,a.y);x.lineTo(a.x+8*a.s,a.y);x.lineTo(b.x+9*b.s,b.y);x.lineTo(b.x-9*b.s,b.y);x.closePath();x.fill();
  for(let i=0;i<5;i++){
   const q=proj(lx,ly0+14+i*19);
   x.fillStyle='#f2c29b';x.beginPath();x.arc(q.x,q.y-7*q.s,4.6*q.s,0,Math.PI*2);x.fill();
   x.fillStyle=i%2?color:'#f26b1d';x.fillRect(q.x-4.5*q.s,q.y-3*q.s,9*q.s,7*q.s);
  }
 };
 bench(6,392,'#1769d6');bench(514,132,match.opp.color);
 // 審判（奥行きで大きさが変わる）
 const ref=(lx,ly)=>{
  const q=proj(lx,ly),s=q.s;
  x.fillStyle='rgba(70,40,8,.25)';x.beginPath();x.ellipse(q.x,q.y,11*s,3.6*s,0,0,Math.PI*2);x.fill();
  x.fillStyle='#17202a';x.fillRect(q.x-5*s,q.y-18*s,4.4*s,17*s);x.fillRect(q.x+1*s,q.y-18*s,4.4*s,17*s);
  x.fillStyle='#f8fafc';x.beginPath();x.roundRect(q.x-7*s,q.y-31*s,14*s,15*s,4*s);x.fill();
  x.fillStyle='#17202a';for(let i=-1;i<=1;i++)x.fillRect(q.x+i*4.4*s-1*s,q.y-31*s,2*s,15*s);
  x.fillStyle='#f2c29b';x.beginPath();x.arc(q.x,q.y-37*s,6.4*s,0,Math.PI*2);x.fill();
  x.fillStyle='#374151';x.beginPath();x.arc(q.x,q.y-39.5*s,6.4*s,Math.PI,Math.PI*2);x.fill();
 };
 ref(34,332);ref(486,202);

  try{const cc=document.createElement('canvas');cc.width=W;cc.height=H;
   cc.getContext('2d').drawImage(c,0,0);drawCourt._cache=cc;drawCourt._cacheKey=cacheKey}catch(e){}
 }
 // ---- ゴール（ボード・支柱・リム・ネットに奥行き） ----
 const hoop3d=(ly,dir,alpha)=>{
  // dir=+1: 奥のゴール（リムは手前側へ張り出す） / dir=-1: 手前のゴール
  const rimF=proj(260,ly),s=rimF.s;
  const rimY=rimF.y-46*s;
  const boardLy=ly-dir*30,boardF=proj(260,boardLy);
  const bw=76*s,bh=34*s,bcx=260,bcy=rimY-13*s;
  const sway=(state.net&&((dir>0)===(state.netSide==='top')))?Math.sin(state.net*Math.PI*3)*(1-state.net)*7*s:0;
  x.save();x.globalAlpha=alpha;
  // 支柱とアーム（ボードの後ろから床／天井へ）
  x.strokeStyle='#334155';x.lineWidth=5*s;x.lineCap='round';
  x.beginPath();x.moveTo(bcx,bcy-bh/2);x.lineTo(bcx,boardF.y);x.stroke();
  x.lineWidth=3.4*s;
  x.beginPath();x.moveTo(bcx-bw/2+4*s,bcy-bh/2);x.lineTo(bcx,boardF.y-6*s);
  x.moveTo(bcx+bw/2-4*s,bcy-bh/2);x.lineTo(bcx,boardF.y-6*s);x.stroke();
  x.fillStyle='rgba(70,40,8,.30)';
  x.beginPath();x.ellipse(bcx,boardF.y,16*s,4.5*s,0,0,Math.PI*2);x.fill();
  x.fillStyle='#1e293b';x.beginPath();x.roundRect(bcx-13*s,boardF.y-7*s,26*s,8*s,3*s);x.fill();
  // ボード側面（厚み）
  x.fillStyle='rgba(100,116,139,.9)';
  x.beginPath();
  x.moveTo(bcx+bw/2,bcy-bh/2);x.lineTo(bcx+bw/2+6*s,bcy-bh/2-5*s);
  x.lineTo(bcx+bw/2+6*s,bcy+bh/2-5*s);x.lineTo(bcx+bw/2,bcy+bh/2);x.closePath();x.fill();
  x.beginPath();
  x.moveTo(bcx-bw/2,bcy-bh/2);x.lineTo(bcx-bw/2+6*s,bcy-bh/2-5*s);
  x.lineTo(bcx+bw/2+6*s,bcy-bh/2-5*s);x.lineTo(bcx+bw/2,bcy-bh/2);x.closePath();x.fill();
  // ボード正面
  const bg2=x.createLinearGradient(bcx-bw/2,bcy-bh/2,bcx+bw/2,bcy+bh/2);
  bg2.addColorStop(0,'rgba(240,249,255,.88)');bg2.addColorStop(.5,'rgba(190,220,245,.72)');bg2.addColorStop(1,'rgba(140,180,220,.82)');
  x.fillStyle=bg2;x.strokeStyle='#7c8aa0';x.lineWidth=2.5*s;
  x.beginPath();x.roundRect(bcx-bw/2,bcy-bh/2,bw,bh,3*s);x.fill();x.stroke();
  x.strokeStyle='#d92d20';x.lineWidth=2.4*s;
  x.strokeRect(bcx-15*s,bcy-6*s,30*s,17*s);
  x.save();x.beginPath();x.roundRect(bcx-bw/2,bcy-bh/2,bw,bh,3*s);x.clip();
  x.fillStyle='rgba(255,255,255,.34)';
  x.beginPath();x.moveTo(bcx-bw/2+8*s,bcy+bh/2);x.lineTo(bcx-bw/6,bcy-bh/2);
  x.lineTo(bcx+bw/8,bcy-bh/2);x.lineTo(bcx-bw/4,bcy+bh/2);x.closePath();x.fill();
  x.fillStyle='rgba(255,255,255,.16)';
  x.beginPath();x.moveTo(bcx+bw/6,bcy+bh/2);x.lineTo(bcx+bw/2-6*s,bcy-bh/2);
  x.lineTo(bcx+bw/2,bcy-bh/2);x.lineTo(bcx+bw/3,bcy+bh/2);x.closePath();x.fill();
  x.restore();
  x.fillStyle='#123a6d';x.beginPath();x.roundRect(bcx-7*s,boardF.y-30*s,14*s,24*s,4*s);x.fill();
  x.fillStyle='rgba(255,255,255,.20)';x.fillRect(bcx-7*s,boardF.y-30*s,4*s,24*s);
  // リムへのアーム
  x.strokeStyle='#b91c1c';x.lineWidth=4*s;
  x.beginPath();x.moveTo(bcx,bcy+bh/2-4*s);x.lineTo(260,rimY);x.stroke();
  // ネット
  x.strokeStyle='rgba(255,255,255,.92)';x.lineWidth=1.4*s;
  for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(260+i*7*s,rimY+3*s);
   x.quadraticCurveTo(260+i*5*s+sway*.6,rimY+10*s,260+i*3.4*s+sway,rimY+17*s);x.stroke()}
  x.beginPath();x.ellipse(260+sway,rimY+17*s,8*s,3*s,0,0,Math.PI*2);x.stroke();
  // リム
  x.strokeStyle='#d92d20';x.lineWidth=3.5*s;
  x.beginPath();x.ellipse(260,rimY,17*s,6*s,0,0,Math.PI*2);x.stroke();
  x.restore();
  return{rimY,s};
 };
 const farHoop=hoop3d(58,1,1);
 // ショットクロック（奥のボード上）
 x.fillStyle='#17202a';x.beginPath();x.roundRect(238,farHoop.rimY-52*farHoop.s,44,17,4);x.fill();
 x.fillStyle='#f04438';x.font='900 13px monospace';x.textAlign='center';x.textBaseline='middle';
 x.fillText(String(Math.max(0,24-(match.possession*7)%24)).padStart(2,'0'),260,farHoop.rimY-52*farHoop.s+9);

 // ---- 選手（奥行きスケール＋足元の影。跳ぶと影と離れる） ----
 const drawPlayer=(p,o,color,isUs)=>{
  const pose=o.pose||'run',mot=o;
  const feet=proj(o.x,o.y+34),ds=feet.s;
  const l=lookOf(p),sc=(l.scale||1)*.94*ds;
  const jumpPx=(mot.jump||0)*ds;
  const dir=mot.face||1,turn=mot.turn||0;
  const phase=mot.phase||0,run=Math.sin(phase),runC=Math.cos(phase);
  const moving=pose==='run'||pose==='dribble'||pose==='cut'||pose==='steal';
  const speedK=clamp((mot.speed||0)*38,0,1);
  const squash=mot.squash||0;
  const crouch=(pose==='defense'?4.5:pose==='screen'||pose==='boxout'?3.6:pose==='post'?4.6:pose==='dribble'?2.6:pose==='catch'?2:0)+(mot.crouchExtra||0);
  const bob=moving?Math.abs(runC)*(1+speedK*2.4):pose==='defense'?Math.abs(Math.sin(phase*2))*.9:0;
  const sh=(hex,a)=>{const n=parseInt(hex.slice(1),16);let r=n>>16&255,g=n>>8&255,b=n&255;
   if(a>0){r+=(255-r)*a;g+=(255-g)*a;b+=(255-b)*a}else{r*=1+a;g*=1+a;b*=1+a}
   return `rgb(${r|0},${g|0},${b|0})`};
  const skinD=sh(l.skin,-.22),skinL=sh(l.skin,.18);
  x.save();x.translate(feet.x,feet.y);
  // 影：跳躍するほど小さく薄くなり、光源の反対側へずれる
  const shK=clamp(1-(mot.jump||0)/46,.42,1);
  x.fillStyle=`rgba(60,32,6,${.34*shK})`;
  x.beginPath();x.ellipse(5*ds+(mot.jump||0)*.16*ds,1.5,17*sc*shK,4.8*sc*shK,0,0,Math.PI*2);x.fill();
  x.fillStyle=`rgba(60,32,6,${.20*shK})`;
  x.beginPath();x.ellipse(4*ds,1,11*sc*shK,3.2*sc*shK,0,0,Math.PI*2);x.fill();
  x.translate(0,-jumpPx+crouch*ds-bob*ds);
  x.rotate(mot.lean||0);
  x.scale(sc*(1-squash*.55),sc*(1+squash));
  x.lineCap='round';x.lineJoin='round';
  const build=.9+((l.scale||1)-1)*.55,tw=build*(1-Math.abs(turn)*.22);
  // テーパー付きの手足（筋肉の太さと陰影）
  const limb=(x1,y1,x2,y2,w1,w2,fill,dark)=>{
   const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
   x.fillStyle=fill;x.beginPath();
   x.moveTo(x1+nx*w1/2,y1+ny*w1/2);x.lineTo(x2+nx*w2/2,y2+ny*w2/2);
   x.lineTo(x2-nx*w2/2,y2-ny*w2/2);x.lineTo(x1-nx*w1/2,y1-ny*w1/2);x.closePath();x.fill();
   x.fillStyle=dark;x.beginPath();
   x.moveTo(x1+nx*w1*.06,y1+ny*w1*.06);x.lineTo(x2+nx*w2*.06,y2+ny*w2*.06);
   x.lineTo(x2-nx*w2/2,y2-ny*w2/2);x.lineTo(x1-nx*w1/2,y1-ny*w1/2);x.closePath();x.fill();
   x.beginPath();x.arc(x1,y1,w1/2,0,Math.PI*2);x.fillStyle=fill;x.fill();
   x.beginPath();x.arc(x2,y2,w2/2,0,Math.PI*2);x.fill();
  };
  // ---- 脚（ポーズ別の足位置。走りはストライドと膝上げ） ----
  const stride=10+10*speedK,lift=5+8*speedK;
  let fA,fB;
  if(moving){fA=[dir*run*stride,-Math.max(0,runC)*lift];fB=[-dir*run*stride,-Math.max(0,-runC)*lift]}
  else if(pose==='defense'){const shf=Math.sin(phase*2)*1.6;fA=[-13*build+shf,0];fB=[13*build+shf,-.6]}
  else if(pose==='screen'||pose==='boxout'){fA=[-12.5*build,0];fB=[12.5*build,0]}
  else if(pose==='post'){fA=[dir*9,0];fB=[-dir*8,-1]}
  else if(pose==='shoot'){fA=[dir*5.5,(mot.jump||0)>2?-2.4:0];fB=[-dir*7,(mot.jump||0)>2?-3.4:0]}
  else if(pose==='rebound'||pose==='block'){fA=[-9*build,-1];fB=[9*build,-1]}
  else{fA=[-8*build,0];fB=[8.5*build,-.5]}
  const leg=(hipX,f,far)=>{
   const kneeX=(hipX+f[0])/2+dir*(moving?4.5:3.2),kneeY=(-46+f[1])/2+3;
   const fill=far?skinD:l.skin,dark=far?'rgba(90,45,15,.30)':'rgba(90,45,15,.20)';
   limb(hipX,-46,kneeX,kneeY,9*build,6.2,fill,dark);           // 太もも
   limb(kneeX,kneeY,f[0],f[1]-6,6,3.6,fill,dark);              // ふくらはぎ〜足首
   x.fillStyle=fill;x.beginPath();                              // ふくらはぎの膨らみ
   x.ellipse((kneeX+f[0])/2-dir*1.6,(kneeY+f[1]-6)/2-2,3.4,5.4,.3*dir,0,Math.PI*2);x.fill();
   limb(f[0],f[1]-8,f[0],f[1]-2.5,4.6,4.2,far?'#dbe4ee':'#fff','rgba(0,0,0,.10)'); // ソックス
   x.strokeStyle=isUs?'#f26b1d':'#94a3b8';x.lineWidth=1.3;
   x.beginPath();x.moveTo(f[0]-2.1,f[1]-6.6);x.lineTo(f[0]+2.1,f[1]-6.6);x.stroke();
   // シューズ（つま先・ヒール・ソール・光沢）
   const tx=f[0]+dir*8.5,hx=f[0]-dir*5;
   const sg=x.createLinearGradient(hx,f[1]-7,tx,f[1]);
   sg.addColorStop(0,sh(l.shoe,.22));sg.addColorStop(1,sh(l.shoe,-.28));
   x.fillStyle=sg;x.beginPath();
   x.moveTo(hx,f[1]-1);x.lineTo(hx,f[1]-6.4);x.quadraticCurveTo(f[0],f[1]-7.6,f[0]+dir*3.4,f[1]-5.2);
   x.quadraticCurveTo(tx,f[1]-4,tx,f[1]-1);x.closePath();x.fill();
   x.fillStyle='rgba(255,255,255,.88)';x.beginPath();
   x.moveTo(f[0]+dir*3.4,f[1]-5.2);x.quadraticCurveTo(tx,f[1]-4,tx,f[1]-1);
   x.lineTo(f[0]+dir*2.4,f[1]-1);x.closePath();x.fill();
   x.fillStyle='#f8fafc';x.beginPath();x.roundRect(Math.min(hx,tx),f[1]-1.7,Math.abs(tx-hx),2.1,1);x.fill();
   x.strokeStyle='rgba(255,255,255,.92)';x.lineWidth=1;
   for(let i=0;i<3;i++){x.beginPath();
    x.moveTo(f[0]-dir*1+i*dir*2.2,f[1]-6+i*.7);x.lineTo(f[0]+dir*1.4+i*dir*2.2,f[1]-4.6+i*.7);x.stroke()}
  };
  leg(-5.5*build,fA,true);leg(5.5*build,fB,false);
  // ---- ショーツ（膝上、サイドラインと皺） ----
  const shortG=x.createLinearGradient(-13,0,13,0);
  const shortC=isUs?'#123a6d':sh(color,-.18);
  shortG.addColorStop(0,sh(shortC,.16));shortG.addColorStop(.55,shortC);shortG.addColorStop(1,sh(shortC,-.3));
  x.fillStyle=shortG;x.beginPath();
  x.moveTo(-11*tw,-45);x.lineTo(11*tw,-45);x.lineTo(12*tw,-27);x.lineTo(3.4,-27);
  x.lineTo(0,-36);x.lineTo(-3.4,-27);x.lineTo(-12*tw,-27);x.closePath();x.fill();
  x.fillStyle='rgba(0,0,0,.24)';x.fillRect(-11*tw,-45,22*tw,3.4);
  x.strokeStyle=isUs?'#f26b1d':'rgba(255,255,255,.9)';x.lineWidth=1.9;
  x.beginPath();x.moveTo(-11.4*tw,-44);x.lineTo(-11.8*tw,-28);x.moveTo(11.4*tw,-44);x.lineTo(11.8*tw,-28);
  x.moveTo(-12*tw,-28.4);x.lineTo(-3.4,-28.4);x.moveTo(3.4,-28.4);x.lineTo(12*tw,-28.4);x.stroke();
  x.strokeStyle='rgba(0,0,0,.20)';x.lineWidth=1.1;
  x.beginPath();x.moveTo(-6,-42);x.quadraticCurveTo(-7,-34,-6,-28);
  x.moveTo(6,-42);x.quadraticCurveTo(7,-34,6,-28);x.stroke();
  // ---- 腕（肩→肘→手。ポーズ別の実写寄りフォーム） ----
  const shY=-75;
  const arm=(side,hx,hy,far)=>{
   const sx=side*11.5*tw;
   const ex=(sx+hx)/2+side*2.6,ey=(shY+hy)/2+4.5;
   const fill=far?skinD:l.skin,dark='rgba(90,45,15,.20)';
   limb(sx,shY,ex,ey,6.4*build,4.8,fill,dark);
   limb(ex,ey,hx,hy,4.8,3.5,fill,dark);
   x.fillStyle=fill;x.beginPath();x.ellipse(hx,hy,2.5,3.3,side*.3,0,Math.PI*2);x.fill();
   x.strokeStyle=fill;x.lineWidth=1.25;
   for(let f=-1;f<=1;f++){x.beginPath();x.moveTo(hx+f*1.7,hy+2.2);
    x.lineTo(hx+f*2.3,hy+5.4);x.stroke()}
   if(l.acc==='band'&&side>0){x.strokeStyle='#f26b1d';x.lineWidth=3.6;
    x.beginPath();x.moveTo(ex+(hx-ex)*.72,ey+(hy-ey)*.72);
    x.lineTo(ex+(hx-ex)*.86,ey+(hy-ey)*.86);x.stroke()}
  };
  const armPose=()=>{
   if(pose==='shoot')return[[-dir*8.5,-91],[dir*6.5,-103]];                 // ガイド手＋シュート手
   if(pose==='defense')return[[-21*build,-61],[21*build,-63]];
   if(pose==='rebound')return[[-11,-101],[11,-102]];
   if(pose==='block')return[[-14,-66],[dir*7,-106]];
   if(pose==='dribble')return[[-dir*14,-57],[dir*15.5,-39+run*2.6]];        // 低いドリブル手
   if(pose==='pass')return[[dir*13,-69],[dir*17,-63]];                       // チェストパス
   if(pose==='catch')return[[dir*12,-71],[-dir*3,-64]];                      // ターゲットハンド
   if(pose==='screen')return[[6,-57],[-6,-57]];                              // 腕を組んで壁に
   if(pose==='boxout')return[[-20*build,-55],[20*build,-55]];
   if(pose==='post')return[[dir*13,-95],[-dir*12.5,-59]];                    // 要求手＋守る手
   if(pose==='steal')return[[-dir*15,-58],[dir*24,-51]];                     // 低く伸ばす
   if(pose==='celebrate')return[[-16,-101],[16,-103]];
   if(moving)return[[-dir*run*9-11,-51+runC*2],[dir*run*9+11,-51-runC*2]];   // 腕振りは脚と逆
   return[[-13*build,-49],[13*build,-49]];
  };
  const[hL,hR]=armPose();
  arm(-1,hL[0],hL[1],true);
  // ---- ユニフォーム（肩・胸・腰の立体、光沢と皺、メッシュ） ----
  const jg=x.createLinearGradient(-13,0,13,0);
  jg.addColorStop(0,sh(color,.34));jg.addColorStop(.38,color);
  jg.addColorStop(.72,sh(color,-.14));jg.addColorStop(1,sh(color,-.38));
  x.fillStyle=jg;x.beginPath();
  x.moveTo(-12.5*tw,-77);x.quadraticCurveTo(0,-80.5,12.5*tw,-77);
  x.quadraticCurveTo(10.5*tw,-60,9.6*tw,-43);x.quadraticCurveTo(0,-40.6,-9.6*tw,-43);
  x.quadraticCurveTo(-10.5*tw,-60,-12.5*tw,-77);x.closePath();x.fill();
  x.fillStyle='rgba(255,255,255,.20)';x.beginPath();                        // 胸のハイライト
  x.moveTo(-11*tw,-76);x.quadraticCurveTo(-5,-78,-2.5,-77);
  x.quadraticCurveTo(-4,-58,-5,-43);x.quadraticCurveTo(-8.5,-43.4,-9.4*tw,-44);
  x.quadraticCurveTo(-10.4*tw,-60,-11*tw,-76);x.closePath();x.fill();
  x.fillStyle='rgba(0,0,0,.05)';
  for(let ry=-72;ry<-45;ry+=5.6)for(let rx=-8;rx<=8;rx+=5.6){
   x.beginPath();x.arc(rx*tw+((ry/5.6|0)%2)*2.8,ry,.62,0,Math.PI*2);x.fill()}
  x.strokeStyle='rgba(0,0,0,.17)';x.lineWidth=1.15;                          // 布の皺
  x.beginPath();
  x.moveTo(-7*tw,-70);x.quadraticCurveTo(-5.4,-58,-7*tw,-45);
  x.moveTo(7*tw,-70);x.quadraticCurveTo(5.4,-58,7*tw,-45);
  x.moveTo(-4,-48);x.quadraticCurveTo(0,-46.4,4.6,-48.4);x.stroke();
  x.strokeStyle=isUs?'#f26b1d':'rgba(255,255,255,.92)';x.lineWidth=2;        // サイドライン
  x.beginPath();x.moveTo(-11.6*tw,-75);x.quadraticCurveTo(-9.8*tw,-59,-9*tw,-44);
  x.moveTo(11.6*tw,-75);x.quadraticCurveTo(9.8*tw,-59,9*tw,-44);x.stroke();
  x.fillStyle=l.skin;x.beginPath();                                          // Vネックの肌
  x.moveTo(-5.4,-78.6);x.lineTo(0,-71.5);x.lineTo(5.4,-78.6);
  x.quadraticCurveTo(0,-80.6,-5.4,-78.6);x.closePath();x.fill();
  x.strokeStyle='#fff';x.lineWidth=2.1;x.beginPath();
  x.moveTo(-5.8,-78.8);x.lineTo(0,-71.2);x.lineTo(5.8,-78.8);x.stroke();
  x.fillStyle='rgba(0,0,0,.28)';x.font='900 15px sans-serif';
  x.textAlign='center';x.textBaseline='middle';x.fillText(l.num,.7,-57.4);
  x.fillStyle='#fff';x.fillText(l.num,0,-58.2);
  arm(1,hR[0],hR[1],false);
  // 肩の筋肉
  [-1,1].forEach(sd=>{const g2=x.createRadialGradient(sd*10.5*tw-2,shY-2.4,1,sd*11.5*tw,shY,6.4);
   g2.addColorStop(0,skinL);g2.addColorStop(1,l.skin);x.fillStyle=g2;
   x.beginPath();x.ellipse(sd*11.5*tw,shY,5.4*build,6,sd*.24,0,Math.PI*2);x.fill()});
  if((p.fatigue||0)>=55){x.fillStyle='rgba(125,211,252,.92)';
   x.beginPath();x.ellipse(12.6,-94,1.4,2.3,.4,0,Math.PI*2);x.fill();
   x.beginPath();x.ellipse(-12.8,-90,1.2,1.9,-.4,0,Math.PI*2);x.fill()}
  // ---- 首・顔（顎のライン、鼻、目元を等身寄りに） ----
  x.fillStyle=l.skin;x.beginPath();
  x.moveTo(-3.6,-84);x.lineTo(3.6,-84);x.lineTo(4.6,-76);x.lineTo(-4.6,-76);x.closePath();x.fill();
  x.fillStyle='rgba(90,45,15,.30)';x.beginPath();
  x.moveTo(-3.6,-84);x.lineTo(3.6,-84);x.lineTo(3.2,-80.4);x.quadraticCurveTo(0,-78.8,-3.2,-80.4);x.closePath();x.fill();
  const hx=dir*1.4;
  x.fillStyle=l.skin;
  x.beginPath();x.ellipse(hx-10.2,-91,2.1,3.2,0,0,Math.PI*2);
  x.ellipse(hx+10.2,-91,2.1,3.2,0,0,Math.PI*2);x.fill();
  const faceG=x.createRadialGradient(hx-4,-97,2.4,hx,-91,14.5);
  faceG.addColorStop(0,skinL);faceG.addColorStop(.62,l.skin);faceG.addColorStop(1,skinD);
  x.fillStyle=faceG;x.beginPath();
  x.moveTo(hx-10,-95);x.quadraticCurveTo(hx-10.6,-86,hx-6.4,-82.2);
  x.quadraticCurveTo(hx,-79.6,hx+6.4,-82.2);x.quadraticCurveTo(hx+10.6,-86,hx+10,-95);
  x.quadraticCurveTo(hx+9.6,-103.4,hx,-103.8);x.quadraticCurveTo(hx-9.6,-103.4,hx-10,-95);
  x.closePath();x.fill();
  x.fillStyle='rgba(90,45,15,.14)';x.beginPath();                            // 頬〜顎の陰
  x.moveTo(hx+5.4,-99);x.quadraticCurveTo(hx+10.2,-92,hx+6.4,-82.4);
  x.quadraticCurveTo(hx+3.4,-80.6,hx+2.2,-81.4);x.quadraticCurveTo(hx+6.8,-90,hx+5.4,-99);x.fill();
  // 髪（毛束と光沢）
  const hairG=x.createLinearGradient(0,-106,0,-88);
  hairG.addColorStop(0,sh(l.hair,.30));hairG.addColorStop(.55,l.hair);hairG.addColorStop(1,sh(l.hair,-.32));
  x.fillStyle=hairG;x.beginPath();
  if(l.style===1){
   x.moveTo(hx-10.8,-90);x.quadraticCurveTo(hx-12,-105,hx,-105.6);
   x.quadraticCurveTo(hx+12,-105,hx+10.8,-89);x.lineTo(hx+6.6,-96.4);
   x.lineTo(hx+2.6,-90.6);x.lineTo(hx-2,-97.4);x.lineTo(hx-6.8,-91.4);x.closePath();
  }else if(l.style===2){
   x.moveTo(hx-10.8,-90.6);x.lineTo(hx-7,-106);x.lineTo(hx-2.6,-97);
   x.lineTo(hx+1.6,-107.6);x.lineTo(hx+5.6,-97.6);x.lineTo(hx+10,-104);
   x.lineTo(hx+10.8,-90.6);x.quadraticCurveTo(hx,-97.6,hx-10.8,-90.6);x.closePath();
  }else if(l.style===3){
   x.arc(hx,-93.4,10.6,Math.PI,Math.PI*2);x.lineTo(hx+10.6,-91.6);
   x.quadraticCurveTo(hx,-97.8,hx-10.6,-91.6);x.closePath();
  }else{
   x.arc(hx,-93.8,10.9,Math.PI*.94,Math.PI*2.06);
   x.quadraticCurveTo(hx+5,-98.6,hx,-98.2);x.quadraticCurveTo(hx-6.4,-98.6,hx-10.4,-91.4);x.closePath();
  }
  x.fill();
  x.strokeStyle='rgba(255,255,255,.34)';x.lineWidth=1.7;
  x.beginPath();x.moveTo(hx-7,-101.4);x.quadraticCurveTo(hx-1,-104.6,hx+5.4,-103.2);x.stroke();
  x.strokeStyle='rgba(0,0,0,.26)';x.lineWidth=1;
  x.beginPath();
  x.moveTo(hx-8.6,-97.6);x.quadraticCurveTo(hx-4,-101.6,hx+.6,-102);
  x.moveTo(hx+2,-102);x.quadraticCurveTo(hx+6.4,-101.6,hx+9,-97.4);
  x.moveTo(hx-9.4,-93.6);x.quadraticCurveTo(hx-6,-97,hx-2,-97.6);x.stroke();
  if(l.acc==='band'){x.fillStyle='#f26b1d';x.beginPath();
   x.roundRect(hx-10.6,-97.6,21.2,4.6,2.3);x.fill();
   x.fillStyle='rgba(255,255,255,.5)';x.fillRect(hx-10.6,-97,21.2,1.2);
   x.fillStyle='rgba(0,0,0,.18)';x.fillRect(hx-10.6,-94.2,21.2,1.2)}
  // 眉・目・鼻・口
  const fierce=pose==='defense'||pose==='shoot'||pose==='block'||pose==='steal'||pose==='post';
  x.strokeStyle=sh(l.hair,-.1);x.lineWidth=1.55;
  x.beginPath();
  if(fierce){x.moveTo(hx-7.4,-93.4);x.lineTo(hx-2.2,-91.8);x.moveTo(hx+7.4,-93.4);x.lineTo(hx+2.2,-91.8)}
  else{x.moveTo(hx-7.4,-92.8);x.quadraticCurveTo(hx-4.8,-94,hx-2.2,-92.9);
  x.moveTo(hx+2.2,-92.9);x.quadraticCurveTo(hx+4.8,-94,hx+7.4,-92.8)}
  x.stroke();
  [-1,1].forEach(sd=>{
   const ex=hx+sd*4.7+dir*.7;
   x.fillStyle='#fff';x.beginPath();
   x.moveTo(ex-2.3,-90.2);x.quadraticCurveTo(ex,-91.9,ex+2.3,-90.2);
   x.quadraticCurveTo(ex,-88.8,ex-2.3,-90.2);x.fill();
   x.fillStyle='#33200f';x.beginPath();x.arc(ex+dir*.5,-90.2,1.18,0,Math.PI*2);x.fill();
   x.fillStyle='#fff';x.beginPath();x.arc(ex+dir*.5+.42,-90.62,.36,0,Math.PI*2);x.fill();
   x.strokeStyle='rgba(40,22,12,.75)';x.lineWidth=1.05;x.beginPath();
   x.moveTo(ex-2.3,-90.2);x.quadraticCurveTo(ex,-92,ex+2.3,-90.2);x.stroke();
  });
  x.strokeStyle='rgba(138,68,48,.6)';x.lineWidth=1.1;x.beginPath();
  x.moveTo(hx+dir*.6,-89.4);x.quadraticCurveTo(hx+dir*1.9,-86.8,hx+dir*.7,-85.9);x.stroke();
  x.strokeStyle='#8a4430';x.lineWidth=1.35;x.beginPath();
  if(pose==='celebrate'){x.arc(hx,-84.6,3.2,Math.PI*.08,Math.PI*.92)}
  else if(pose==='shoot'||pose==='rebound'||pose==='block'){x.ellipse(hx,-84.2,1.9,2.4,0,0,Math.PI*2)}
  else{x.moveTo(hx-2.8,-84.4);x.quadraticCurveTo(hx,-83.2,hx+2.8,-84.4)}
  x.stroke();
  if(l.acc==='glasses'){
   x.strokeStyle='#17202a';x.lineWidth=1.25;
   x.beginPath();x.roundRect(hx-8.2,-93.2,7,5.6,1.8);x.stroke();
   x.beginPath();x.roundRect(hx+1.2,-93.2,7,5.6,1.8);x.stroke();
   x.beginPath();x.moveTo(hx-1.2,-91);x.lineTo(hx+1.2,-91);
   x.moveTo(hx-8.2,-91.6);x.lineTo(hx-10.2,-92.4);x.moveTo(hx+8.2,-91.6);x.lineTo(hx+10.2,-92.4);x.stroke();
  }
  x.restore();
  // 名前プレート（足元、奥行きで大きさが変わる）
  const label=isUs?p.name.split(' ')[0]:p.name;
  const fs=Math.max(9,11.5*ds);
  x.font=`800 ${fs}px sans-serif`;x.textAlign='center';x.textBaseline='middle';
  const twd=x.measureText(label).width+14*ds,th=17*ds;
  x.fillStyle=isUs?'rgba(18,41,77,.88)':'rgba(255,255,255,.90)';
  x.beginPath();x.roundRect(feet.x-twd/2,feet.y+3*ds,twd,th,th/2);x.fill();
  x.fillStyle=isUs?'#fff':'#3a2a18';x.fillText(label,feet.x,feet.y+3*ds+th/2+.5);
  return feet;
 };

 // ---- ボール（床の影と高さの距離で高さが分かる） ----
 const drawBall=()=>{
  const b=state.ball;
  const gx=b.gx!==undefined?b.gx:b.x,gy=b.gy!==undefined?b.gy:b.y+15;
  const hgt=clamp(b.hgt!==undefined?b.hgt:(b.h||0),0,235);
  const q=proj(gx,gy),s=q.s;
  const by=q.y-hgt*s;
  const bs=s*(1+hgt/520);
  const shK=clamp(1-hgt/260,.35,1);
  x.fillStyle=`rgba(70,40,8,${.34*shK})`;
  x.beginPath();x.ellipse(q.x+3*s,q.y+1,(11*shK+2)*s,3.8*s*shK,0,0,Math.PI*2);x.fill();
  if(state.trail){
   const tq=proj(state.trail[0],state.trail[1]);
   const ty=tq.y-(state.trail[2]||40)*tq.s;
   x.strokeStyle='rgba(242,107,29,.75)';x.lineWidth=3*s;x.setLineDash([7,6]);
   x.beginPath();x.moveTo(tq.x,ty);
   x.quadraticCurveTo((tq.x+q.x)/2,Math.min(ty,by)-54*s,q.x,by);
   x.stroke();x.setLineDash([]);
  }
  const bg=x.createRadialGradient(q.x-4*bs,by-5*bs,2,q.x,by,12*bs);
  bg.addColorStop(0,'#ffb27a');bg.addColorStop(.55,'#f26b1d');bg.addColorStop(1,'#c24e0c');
  x.fillStyle=bg;x.beginPath();x.arc(q.x,by,11*bs,0,Math.PI*2);x.fill();
  x.strokeStyle='#7c2d12';x.lineWidth=1.8*bs;x.stroke();
  x.fillStyle='rgba(255,255,255,.5)';x.beginPath();
  x.ellipse(q.x-4.2*bs,by-5.2*bs,3.4*bs,2.1*bs,-.6,0,Math.PI*2);x.fill();
  x.save();x.translate(q.x,by);x.rotate(b.spin||0);x.scale(bs,bs);
  x.lineWidth=1.8;
  x.beginPath();x.moveTo(-11,0);x.lineTo(11,0);x.stroke();
  x.beginPath();x.moveTo(0,-11);x.quadraticCurveTo(6,0,0,11);x.stroke();
  x.beginPath();x.moveTo(0,-11);x.quadraticCurveTo(-6,0,0,11);x.stroke();
  x.restore();
 };

 // ---- 選手とボールを奥→手前の順に描く（重なり順が正しくなる） ----
 const ballGy=state.ball.gy!==undefined?state.ball.gy:state.ball.y;
 const renderList=[
  ...state.us.map((o,i)=>({kind:'p',o,p:player(S.starters[i]),color:'#1769d6',isUs:true,ly:o.y+34})),
  ...state.them.map(o=>({kind:'p',o,p:o.p,color:match.opp.color,isUs:false,ly:o.y+34})),
  {kind:'ball',ly:ballGy}
 ].sort((a,b)=>a.ly-b.ly);
 renderList.forEach(item=>{
  if(item.kind==='ball'){drawBall();return}
  const{o,p,color,isUs}=item;
  if(state.skill&&state.skill.isUs===isUs&&state.skill.idx===o.idx){
   const feet=proj(o.x,o.y+34),ds=feet.s;
   x.strokeStyle='rgba(242,107,29,.95)';x.lineWidth=3.5*ds;
   x.beginPath();x.ellipse(feet.x,feet.y+1,(26+Math.sin(Date.now()/90)*3)*ds,8*ds,0,0,Math.PI*2);x.stroke();
   const headY=feet.y-106*ds-(o.jump||0)*ds;
   x.fillStyle='#f26b1d';x.font=`900 ${15*ds}px sans-serif`;x.textAlign='center';
   x.fillText('✨',feet.x,headY);
   if(state.skill.text){x.font=`900 ${Math.max(10,12.5*ds)}px sans-serif`;
    const sw=x.measureText(state.skill.text).width+18;
    x.fillStyle='rgba(255,244,229,.96)';x.strokeStyle='#f26b1d';x.lineWidth=2;
    x.beginPath();x.roundRect(feet.x-sw/2,headY-30*ds,sw,21,10.5);x.fill();x.stroke();
    x.fillStyle='#93370d';x.textBaseline='middle';x.fillText(state.skill.text,feet.x,headY-30*ds+11)}
  }
  drawPlayer(p,o,color,isUs);
 });
 // 手前のゴールは選手より手前に来る（少し透かして見通しを確保）
 hoop3d(562,-1,.88);
 if(state.eventLabel){const e=state.eventLabel;
  const q=proj(e.x,e.y),ey=q.y-(e.lift||110)*q.s;
  x.font=`900 ${Math.max(17,24*q.s)}px sans-serif`;x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=5;x.strokeStyle='rgba(255,255,255,.92)';
  x.strokeText(e.text,q.x,ey);x.fillStyle=e.color;x.fillText(e.text,q.x,ey)}
 if(state.caption){x.fillStyle='rgba(13,33,66,.88)';
  x.beginPath();x.roundRect(46,580,428,34,17);x.fill();
  x.fillStyle='#fff';x.font='800 15.5px sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.fillText(state.caption,260,597.5)}
}
function animatePossession(usAttack,shooterIdx,success,points,playName,skillInfo,event,info){
 return new Promise(resolve=>{
  if(match.skip)return resolve();
  event=event||(success?'score':'miss');
  info=info||{};
  const hoop={x:260,y:usAttack?58:562};
  const Y=v=>usAttack?v:620-v;
  const variant=playName==='速攻'?'fast':/ドライブ|エース/.test(playName)?'drive':/ピック/.test(playName)?'pickroll':/ポスト|インサイド/.test(playName)?'post':/パス回し|外角/.test(playName)?'swing':'screen';
  const dur=((variant==='fast'?2700:3700)/match.speed);
  const smooth=k=>{k=clamp(k,0,1);return k*k*k*(k*(k*6-15)+10)};
  const easeOut=k=>1-Math.pow(1-clamp(k,0,1),3);
  const lerp=(a,b,k)=>a+(b-a)*k;
  const spots=[[260,452],[92,322],[428,322],[168,222],[352,222]];
  const SPT=spots[shooterIdx];
  const side=SPT[0]<260?-1:1;
  const screenIdx=shooterIdx===4?3:4;
  const wingIdx=shooterIdx===1?2:1;
  const rebIdx=shooterIdx===4?3:4;
  // ---- 攻撃側パス [時刻,x,y(上攻め基準),ポーズ] ----
  const base=i=>[[0,spots[i][0]+(i-2)*16,spots[i][1]+118,'run'],[.16,spots[i][0],spots[i][1]+26,'run']];
  const atkPaths=spots.map((sp,i)=>{
   if(variant==='fast'){
    const laneX=[260,74,446,150,370][i];
    if(i===0)return[[0,238,548,'catch'],[.12,252,452,'dribble'],[.3,246,330,'dribble'],[.46,258,228,'dribble'],[.56,262,176,'pass'],[.72,250,150,'run'],[.86,238,168,'boxout'],[1,232,190,'run']];
    if(i===shooterIdx)return[[0,laneX,560,'run'],[.3,laneX,360,'run'],[.5,laneX+(260-laneX)*.35,215,'cut'],[.6,SPT[0],Math.min(SPT[1],196),'catch'],[.68,SPT[0],Math.min(SPT[1],186),'shoot'],[.84,SPT[0],Math.min(SPT[1],196),'shoot'],[1,SPT[0]+side*24,168,'celebrate']];
    return[[0,laneX,566,'run'],[.34,laneX,372,'run'],[.58,laneX+(260-laneX)*.22,232,'cut'],[.8,laneX+(260-laneX)*.3,196,'run'],[1,laneX+(260-laneX)*.34,182,'boxout']];
   }
   if(i===0){
    if(variant==='drive')return[...base(i),[.3,254,398,'dribble'],[.42,238,356,'dribble'],[.52,252,300,'cut'],[.6,266,252,'cut'],[.68,shooterIdx===0?258:238,shooterIdx===0?196:238,shooterIdx===0?'shoot':'pass'],[.84,244,214,'run'],[1,236,196,'boxout']];
    if(variant==='pickroll')return[...base(i),[.32,258,392,'dribble'],[.44,236,344,'dribble'],[.54,214,300,'cut'],[.64,222,262,'pass'],[.8,196,238,'run'],[1,188,214,'boxout']];
    if(variant==='post')return[...base(i),[.3,238,404,'dribble'],[.42,196,352,'pass'],[.58,168,318,'cut'],[.76,150,282,'run'],[1,158,244,'boxout']];
    if(variant==='swing')return[...base(i),[.28,256,406,'dribble'],[.38,250,386,'pass'],[.56,236,356,'cut'],[.74,222,322,'run'],[1,214,292,'run']];
    return[...base(i),[.3,256,402,'dribble'],[.44,246,372,'dribble'],[.56,238,352,'pass'],[.74,214,322,'cut'],[1,204,288,'run']];
   }
   if(i===shooterIdx){
    if(variant==='drive')return[...base(i),[.4,sp[0],sp[1]+10,'run'],[.58,sp[0]-side*8,sp[1]-6,'cut'],[.68,sp[0],sp[1]-12,'catch'],[.76,sp[0],sp[1]-18,'shoot'],[.88,sp[0],sp[1]-10,'shoot'],[1,sp[0]+side*20,190,'boxout']];
    if(variant==='pickroll')return[...base(i),[.34,sp[0],sp[1]+8,'run'],[.46,292,318,'screen'],[.56,272,238,'cut'],[.66,262,182,'catch'],[.74,260,158,'shoot'],[.88,258,168,'shoot'],[1,246,186,'boxout']];
    if(variant==='post')return[...base(i),[.36,sp[0],sp[1]+6,'run'],[.48,sp[0]-side*10,sp[1]-16,'post'],[.58,sp[0]-side*16,sp[1]-34,'post'],[.68,sp[0]-side*20,sp[1]-52,'shoot'],[.86,sp[0]-side*18,sp[1]-40,'shoot'],[1,sp[0]-side*30,168,'boxout']];
    if(variant==='swing')return[...base(i),[.42,sp[0],sp[1]+12,'run'],[.6,sp[0]-side*14,sp[1]-2,'cut'],[.7,sp[0],sp[1]-10,'catch'],[.78,sp[0],sp[1]-16,'shoot'],[.9,sp[0],sp[1]-8,'shoot'],[1,sp[0]+side*18,196,'boxout']];
    return[...base(i),[.34,sp[0]+side*26,sp[1]+34,'run'],[.48,sp[0]-side*34,sp[1]-8,'cut'],[.6,sp[0],sp[1]-14,'catch'],[.68,sp[0],sp[1]-20,'shoot'],[.86,sp[0],sp[1]-12,'shoot'],[1,sp[0]+side*22,188,'boxout']];
   }
   if(i===screenIdx&&(variant==='screen'||variant==='pickroll')){
    return[...base(i),[.36,SPT[0]+side*34,SPT[1]+22,'run'],[.5,SPT[0]+side*30,SPT[1]+14,'screen'],[.62,SPT[0]+side*6,SPT[1]-38,'cut'],[.8,262,176,'run'],[1,250,160,'boxout']];
   }
   // その他：スペーシング、カット、リバウンド位置取り
   const drift=(i%2?1:-1)*18;
   return[...base(i),[.36,sp[0]+drift,sp[1]-8,'cut'],[.56,sp[0]-drift,sp[1]+8,'run'],[.74,sp[0]+(260-sp[0])*.28,Math.max(178,sp[1]-34),'run'],[.9,sp[0]+(260-sp[0])*.42,172,'boxout'],[1,sp[0]+(260-sp[0])*.46,180,'boxout']];
  });
  const posAt=(path,t)=>{
   let a=path[0],b=path[path.length-1];
   for(let i=0;i<path.length-1;i++)if(t>=path[i][0]&&t<=path[i+1][0]){a=path[i];b=path[i+1];break}
   const raw=b[0]===a[0]?0:clamp((t-a[0])/(b[0]-a[0]),0,1);
   const stopPoses=['screen','boxout','catch','shoot','post','idle'];
   const fromStop=stopPoses.includes(a[3]),toStop=stopPoses.includes(b[3]);
   let k;
   if(toStop&&!fromStop)k=.42*raw+.58*raw*(2-raw);            // 止まる手前で減速（プラント／キャッチ）
   else if(fromStop&&!toStop)k=1.7*raw*raw-.7*raw*raw*raw;    // 静止から加速（ファーストステップ）
   else if(fromStop&&toStop)k=raw*raw*raw*(raw*(raw*6-15)+10);
   else k=raw-.075*Math.sin(raw*Math.PI*2);                    // 流れの中では止まらず速度だけうねる
   const dx=b[1]-a[1],dy=b[2]-a[2],len=Math.hypot(dx,dy)||1;
   // カットやドライブは直線でなく弧を描く（スクリーンを擦る、肩を入れる）
   const curve=(a[3]==='cut'||b[3]==='cut'||a[3]==='dribble')
    ?clamp(len*.09,0,12)*(dx>=0?1:-1):clamp(len*.035,0,5)*(dx>=0?1:-1);
   const bend=Math.sin(raw*Math.PI)*curve;
   return{x:lerp(a[1],b[1],k)+(-dy/len)*bend*.5,
    y:Y(lerp(a[2],b[2],k)+(dx/len)*bend*.5),
    pose:raw<.72?a[3]:b[3],segK:raw};
  };

  // ---- ボールの受け渡し ----
  const shotT=variant==='fast'?.66:variant==='swing'?.76:variant==='drive'?.74:variant==='pickroll'?.72:variant==='post'?.66:.66;
  const rimT=shotT+.17;
  let ballSegs=[];
  const P=i=>({p:i}),PT=(x,y)=>({x,y});
  if(event==='steal'){
   ballSegs=[{t0:0,t1:.4,from:P(0),kind:'dribble'},{t0:.4,t1:.5,from:P(0),to:PT(310,330),kind:'loose'},{t0:.5,t1:1,from:{d:1},kind:'dribbleDef'}];
  }else if(variant==='fast'){
   ballSegs=[{t0:0,t1:.1,from:P(0),kind:'hold'},{t0:.1,t1:.54,from:P(0),kind:'dribble'},{t0:.54,t1:.62,from:P(0),to:P(shooterIdx),kind:'pass'},{t0:.62,t1:shotT,from:P(shooterIdx),kind:'hold'},{t0:shotT,t1:rimT,from:P(shooterIdx),to:PT(260,58),kind:'shot'}];
  }else if(variant==='drive'&&shooterIdx!==0){
   ballSegs=[{t0:0,t1:.62,from:P(0),kind:'dribble'},{t0:.62,t1:.7,from:P(0),to:P(shooterIdx),kind:'pass'},{t0:.7,t1:shotT,from:P(shooterIdx),kind:'hold'},{t0:shotT,t1:rimT,from:P(shooterIdx),to:PT(260,58),kind:'shot'}];
  }else if(variant==='pickroll'){
   ballSegs=[{t0:0,t1:.6,from:P(0),kind:'dribble'},{t0:.6,t1:.68,from:P(0),to:P(shooterIdx),kind:'pass'},{t0:.68,t1:shotT,from:P(shooterIdx),kind:'hold'},{t0:shotT,t1:rimT,from:P(shooterIdx),to:PT(260,58),kind:'shot'}];
  }else if(variant==='post'){
   ballSegs=[{t0:0,t1:.4,from:P(0),kind:'dribble'},{t0:.4,t1:.48,from:P(0),to:P(shooterIdx),kind:'pass'},{t0:.48,t1:shotT,from:P(shooterIdx),kind:'postDribble'},{t0:shotT,t1:rimT,from:P(shooterIdx),to:PT(260,58),kind:'shot'}];
  }else if(variant==='swing'){
   ballSegs=[{t0:0,t1:.36,from:P(0),kind:'dribble'},{t0:.36,t1:.44,from:P(0),to:P(wingIdx),kind:'pass'},{t0:.44,t1:.52,from:P(wingIdx),kind:'hold'},{t0:.52,t1:.6,from:P(wingIdx),to:P(3),kind:'pass'},{t0:.6,t1:.66,from:P(3),kind:'hold'},{t0:.66,t1:.72,from:P(3),to:P(shooterIdx),kind:'pass'},{t0:.72,t1:shotT,from:P(shooterIdx),kind:'hold'},{t0:shotT,t1:rimT,from:P(shooterIdx),to:PT(260,58),kind:'shot'}];
  }else{
   ballSegs=[{t0:0,t1:.54,from:P(0),kind:'dribble'},{t0:.54,t1:.62,from:P(0),to:P(shooterIdx),kind:'pass'},{t0:.62,t1:shotT,from:P(shooterIdx),kind:'hold'},{t0:shotT,t1:rimT,from:P(shooterIdx),to:PT(260,58),kind:'shot'}];
  }
  if(event==='block'){
   ballSegs=ballSegs.filter(s=>s.kind!=='shot');
   ballSegs.push({t0:shotT,t1:shotT+.09,from:P(shooterIdx),to:PT(260+side*26,86),kind:'shot'});
   ballSegs.push({t0:shotT+.09,t1:1,from:PT(260+side*26,86),to:PT(260+side*150,230),kind:'loose'});
  }else if(event==='score'){
   ballSegs.push({t0:rimT,t1:1,from:PT(260,58),to:PT(260,128),kind:'through'});
  }else if(event==='miss'){
   const rx=260-side*54,ry=196;
   ballSegs.push({t0:rimT,t1:.95,from:PT(260,58),to:PT(rx,ry),kind:'rebound'});
   ballSegs.push({t0:.95,t1:1,from:P(rebIdx),kind:'hold'});
  }
  // ---- 実況キャプションと音 ----
  const atkName=usAttack?'星屑':match.opp.name;
  const captions=[
   [0,variant==='fast'?`🏃 ${atkName}、速攻！ レーンを走る`:`🏀 ${atkName}の攻撃。${info.handlerName||''}が運ぶ`],
   [.3,variant==='pickroll'?'🧱 スクリーン！ ピック＆ロール':variant==='post'?'💪 ポストに預けた。背中で押す':variant==='swing'?'🤝 パスが回る。守備がずれる':variant==='drive'?'⚡ ドライブ！ ヘルプが寄る':'🧱 スクリーンを使ってカット！'],
   [.55,event==='steal'?'🖐️ 読まれた！ スティール！':variant==='drive'&&shooterIdx!==0?'🎯 キックアウト！ フリーだ':`${info.shooterName||''}にボールが渡る`],
   [shotT,event==='block'?'✋ ブロック！ 叩き落とした！':`🎯 ${info.shooterName||''}、シュート！`],
   [rimT,event==='score'?`🔥 決まった！ ${points}点！`:event==='miss'?'💪 リバウンド争い！':''],
  ].filter(c=>c[1]);
  const sounds=[[.3,'squeak'],[.55,'pass'],[shotT,'shoot'],[rimT,event==='score'?'swish':event==='miss'?'rim':'block']];
  if(event==='steal')sounds.push([.42,'steal']);
  const playSound=k=>{
   if(k==='squeak')beep(2100,.05,'square',.012);
   else if(k==='pass')beep(520,.06,'triangle',.02);
   else if(k==='shoot')beep(760,.07,'sine',.025);
   else if(k==='swish'){beep(1180,.1,'triangle',.035);setTimeout(()=>beep(1560,.14,'triangle',.03),70)}
   else if(k==='rim')beep(190,.16,'square',.03);
   else if(k==='block')beep(240,.12,'square',.04);
   else if(k==='steal')beep(980,.09,'triangle',.035);
   else if(k==='dribble')beep(120,.045,'sine',.018);
  };
  // ---- 相手チームの見た目 ----
  const them=spots.map((sp,i)=>({p:{id:900+i,name:i===1?match.opp.ace.split(' ')[0]:'相手'+(i+1),condition:0,fatigue:30,look:{num:[4,7,9,11,15][i],hair:['#111827','#374151','#7c2d12','#1e3a8a','#4b5563'][i],style:i%4,skin:['#f2c29b','#e8b088','#f6cfae','#d99a6c','#f0bd93'][i],scale:[.95,1.02,1,1.08,1.14][i],acc:i===1?'band':i===3?'glasses':'none',shoe:['#111827','#e11d48','#2563eb','#f59e0b','#059669'][i],face:i%3,eyes:(i+1)%3}}}));
  const prev={},defState=spots.map((sp,i)=>({x:lerp(sp[0],260,.2),y:Y(lerp(sp[1],58,.28)),vx:0,vy:0}));
  const motion=(key,pos,dt)=>{
   const pr=prev[key]||{...pos,phase:Math.random()*6,face:1,vx:0,vy:0,lean:0};
   const dx=pos.x-pr.x,dy=pos.y-pr.y,dist=Math.hypot(dx,dy);
   const dtS=Math.max(dt,1)/1000;
   const vx=pr.vx*.5+(dx/dtS)*.5,vy=pr.vy*.5+(dy/dtS)*.5;
   const ax=(vx-pr.vx)/dtS;
   const phase=pr.phase+dist*.155;                       // 歩幅に連動した脚の回転
   const leanT=clamp(vx*.00042+ax*.000011,-.25,.25);     // 加速で前傾、減速で起きる
   const lean=pr.lean*.62+leanT*.38;
   const face=vx<-26?-1:vx>26?1:pr.face;
   prev[key]={...pos,phase,face,vx,vy,lean};
   return{phase,lean,face,speed:dt?dist/dt:0,turn:clamp(vx/330,-1,1),accel:ax};
  };

  let startT=performance.now(),lastT=startT,pauseAcc=0,pauseStart=null,capIdx=-1,sndIdx=0,lastDribble=0;
  const capEl=$('#playCaption');
  function frame(now){
   if(match.skip)return resolve();
   if(match.paused){if(!pauseStart)pauseStart=now;requestAnimationFrame(frame);return}
   if(pauseStart){pauseAcc+=now-pauseStart;pauseStart=null;lastT=now}
   const t=clamp((now-startT-pauseAcc)/dur,0,1);
   const dt=Math.max(1,Math.min(50,now-lastT));lastT=now;
   // キャプション・音の同期
   let ci=-1;captions.forEach((c,i)=>{if(t>=c[0])ci=i});
   if(ci!==capIdx&&ci>=0){capIdx=ci;if(capEl)capEl.textContent=captions[ci][1]}
   while(sndIdx<sounds.length&&t>=sounds[sndIdx][0]){playSound(sounds[sndIdx][1]);sndIdx++}
   const atk=atkPaths.map((path,i)=>{
    const pos=posAt(path,t),mot=motion('a'+i,pos,dt);
    let jump=0,pose=pos.pose,squash=0,crouchExtra=0,leanExtra=0;
    const seg=(t0,t1)=>clamp((t-t0)/(t1-t0),0,1);
    if(event==='score'&&i===shooterIdx&&t>rimT+.04){
     pose='celebrate';
     jump=Math.abs(Math.sin((t-rimT)*20))*5.5;                 // 小さく跳ねる歓喜
     squash=-.05*Math.abs(Math.cos((t-rimT)*20));
    }
    if(i===shooterIdx){
     if(t>=shotT-.10&&t<shotT){const k=seg(shotT-.10,shotT);    // ギャザー：膝を曲げて溜める
      squash=-.085*Math.sin(k*Math.PI*.72);crouchExtra=3.4*Math.sin(k*Math.PI*.8);pose='catch'}
     if(t>=shotT&&t<shotT+.17){const k=seg(shotT,shotT+.17);   // 跳躍（頂点で滞空）
      jump=Math.sin(k*Math.PI)*(variant==='fast'||variant==='pickroll'?24:19);pose='shoot'}
     if(t>=shotT+.17&&t<shotT+.26){const k=seg(shotT+.17,shotT+.26);
      squash=-.095*Math.sin(k*Math.PI);crouchExtra=3.8*Math.sin(k*Math.PI)} // 着地の沈み込み
     if(variant==='drive'&&t>.40&&t<.64)leanExtra=.15*(mot.face||1); // 肩を入れて抜く
     if(variant==='post'&&t>.46&&t<shotT){                      // 背中で押し込む（小さな段差）
      crouchExtra+=2.6+Math.sin(t*46)*1.1;leanExtra=-.07*(mot.face||1)}
    }
    if(variant==='drive'&&i===0&&t>.40&&t<.62)leanExtra=.16*(mot.face||1);
    if((variant==='screen'||variant==='pickroll')&&i===screenIdx&&t>.44&&t<.58){
     squash=-.06*Math.sin(seg(.44,.58)*Math.PI);crouchExtra=2.6} // スクリーンを当てて止まる
    if(event==='miss'){
     if(t>=rimT-.11&&t<rimT){const k=seg(rimT-.11,rimT);        // ボックスアウトして溜める
      squash=-.055*Math.sin(k*Math.PI);crouchExtra=2.8*Math.sin(k*Math.PI);
      if(i===rebIdx||i>=3)pose='boxout'}
     if(t>=rimT&&t<rimT+.15){const k=seg(rimT,rimT+.15);        // ボールがリムに当たる頃に跳ぶ
      jump=Math.sin(k*Math.PI)*(i===rebIdx?17:11.5);pose='rebound'}
     if(t>=rimT+.15&&t<rimT+.24){const k=seg(rimT+.15,rimT+.24);
      squash=-.09*Math.sin(k*Math.PI);crouchExtra=3.4*Math.sin(k*Math.PI)}
    }
    if(mot.speed<.012&&pose==='run')pose='idle';
    return{...pos,...mot,jump,pose,idx:i,squash,crouchExtra,lean:mot.lean+leanExtra};
   });

   // 守備：マークとゴールの間＋ヘルプ＋クローズアウト。反応に遅れを持たせる
   const def=atk.map((a,i)=>{
    let help=.17;
    if(variant==='drive'&&t>.44&&t<.66&&(i===3||i===4))help=.42;
    if(variant==='post'&&t>.5&&t<.68&&i!==shooterIdx)help=.34;
    if(t>=shotT-.12&&i===shooterIdx)help=.06;
    if(event==='miss'&&t>=rimT-.04)help=.3;
    let tx=lerp(a.x,hoop.x,help),ty=lerp(a.y,hoop.y,help+.07);
    if(event==='steal'&&i===1&&t>=.36&&t<.52){tx=lerp(tx,atk[0].x,.85);ty=lerp(ty,atk[0].y,.85)}
    if(event==='steal'&&t>=.52){tx=lerp(tx,260,.3);ty=lerp(ty,Y(430),.55)}
    const st=defState[i];
    let maxSpeed=(t<.2?305:258)*(match.speed*.55+.45);
    let crouchExtra=0;
    const closeout=i===shooterIdx&&t>=shotT-.20&&t<shotT+.04;
    if(closeout){maxSpeed*=.52;crouchExtra=3.2}                  // 詰めてからは小刻みに寄せる
    const screened=(variant==='screen'||variant==='pickroll')&&i===shooterIdx&&t>.43&&t<.60;
    if(screened){maxSpeed*=.42;tx+=side*26;crouchExtra=2}        // スクリーンに引っかかる
    if(event==='steal'&&i===1&&t>=.36&&t<.5)maxSpeed*=1.55;      // 飛び出し
    const dx=tx-st.x,dy=ty-st.y,d=Math.hypot(dx,dy),dtS=Math.max(dt,1)/1000;
    const want=d>0?Math.min(maxSpeed,d*4.6):0;                   // 近づくほど減速して止まる
    const dvx=d>0?dx/d*want:0,dvy=d>0?dy/d*want:0;
    const acc=1550*dtS;                                          // 加速度の上限（瞬間移動しない）
    st.vx+=clamp(dvx-st.vx,-acc,acc);st.vy+=clamp(dvy-st.vy,-acc,acc);
    st.x+=st.vx*dtS;st.y+=st.vy*dtS;
    const pos={x:st.x,y:st.y};
    const mot=motion('d'+i,pos,dt);
    let jump=0,pose='defense',squash=0;
    const seg=(t0,t1)=>clamp((t-t0)/(t1-t0),0,1);
    if(d<58&&pose==='defense')squash=Math.sin(now/95+i)*.016;    // スライドの小刻みな上下
    if(event==='steal'&&i===1&&t>=.38&&t<.55)pose='steal';
    if(i===shooterIdx&&t>=shotT-.07&&t<shotT+.01){const k=seg(shotT-.07,shotT+.01);
     squash=-.07*Math.sin(k*Math.PI);crouchExtra+=2.8*Math.sin(k*Math.PI)}
    if(i===shooterIdx&&t>=shotT+.01&&t<shotT+.18){const k=seg(shotT+.01,shotT+.18);
     jump=Math.sin(k*Math.PI)*16;pose=event==='block'?'block':'defense'}
    if(i===shooterIdx&&t>=shotT+.18&&t<shotT+.27){const k=seg(shotT+.18,shotT+.27);
     squash=-.09*Math.sin(k*Math.PI);crouchExtra+=3.4*Math.sin(k*Math.PI)}
    if(event==='miss'){
     if(t>=rimT-.11&&t<rimT){const k=seg(rimT-.11,rimT);pose='boxout';
      squash=-.055*Math.sin(k*Math.PI);crouchExtra+=2.8*Math.sin(k*Math.PI)}
     if(t>=rimT&&t<rimT+.15){const k=seg(rimT,rimT+.15);
      jump=Math.sin(k*Math.PI)*13.5;pose='rebound'}
     if(t>=rimT+.15&&t<rimT+.24){const k=seg(rimT+.15,rimT+.24);
      squash=-.09*Math.sin(k*Math.PI);crouchExtra+=3.4*Math.sin(k*Math.PI)}
    }
    if(event==='score'&&t>rimT)pose='idle';
    return{...pos,...mot,jump,pose,idx:i,squash,crouchExtra};
   });

   const us=usAttack?atk:def, th=usAttack?def.map((d,i)=>({...them[i],...d})):atk.map((a,i)=>({...them[i],...a}));
   // ボール位置
   const resolvePt=ref=>{
    if(ref.p!==undefined){const a=atk[ref.p];return{x:a.x,y:a.y-18}}
    if(ref.d!==undefined){const d=def[ref.d];return{x:d.x,y:d.y-18}}
    return{x:ref.x,y:Y(ref.y)};
   };
   let ball={x:260,y:310,h:0},trail=null;
   const seg=ballSegs.find(s=>t>=s.t0&&t<=s.t1)||ballSegs[ballSegs.length-1];
   const k=seg.t1===seg.t0?1:clamp((t-seg.t0)/(seg.t1-seg.t0),0,1);
   if(seg.kind==='dribble'||seg.kind==='postDribble'||seg.kind==='dribbleDef'){
    const holder=seg.kind==='dribbleDef'?def[1]:atk[seg.from.p];
    const rate=seg.kind==='postDribble'?175:variant==='drive'?118:132;
    const bounce=Math.abs(Math.sin(now/rate*Math.PI));
    // ドライブの切り返し：ボールが体の前を低く横切って反対の手へ
    let cross=1;
    if(variant==='drive'&&seg.from.p===0){
     const ck=clamp((t-.42)/.09,0,1);cross=1-2*(ck*ck*(3-2*ck));
    }
    const low=seg.kind==='postDribble'?.62:Math.abs(cross)<.6?.55:1;
    const bh=bounce*36*low;
    const bx=holder.x+16*(holder.face||1)*cross;
    ball={x:bx,y:holder.y+30-bh,h:bh,gx:bx,gy:holder.y+32,hgt:5+bh};
    if(bounce<.12&&now-lastDribble>180){lastDribble=now;playSound('dribble')}
   }else if(seg.kind==='hold'){
    const holder=atk[seg.from.p];
    const dip=(seg.from.p===shooterIdx&&t>shotT-.10)?Math.sin(clamp((t-(shotT-.10))/.10,0,1)*Math.PI)*13:0;
    ball={x:holder.x+11.5*(holder.face||1),y:holder.y-14+dip*.5,h:30,gx:holder.x+11.5*(holder.face||1),gy:holder.y+34,hgt:56-dip};
   }else{
    const a=resolvePt(seg.from),b=resolvePt(seg.to);
    const kk=seg.kind==='shot'?k:seg.kind==='pass'?1-Math.pow(1-k,1.6):smooth(k);
    const arc=seg.kind==='shot'?Math.hypot(b.x-a.x,b.y-a.y)*.5+46:seg.kind==='pass'?15:seg.kind==='through'?0:38;
    const h=Math.sin(kk*Math.PI)*arc+(seg.kind==='shot'?34*(1-kk):0);
    // 疑似3D用：ボールの床位置(gx,gy)と高さ(hgt)を分けて持つ
    const floorPt=ref=>{
     if(ref.p!==undefined){const p0=atk[ref.p];return{x:p0.x,y:p0.y+34,h:52}}
     if(ref.d!==undefined){const d0=def[ref.d];return{x:d0.x,y:d0.y+34,h:52}}
     const hoopPt=Math.abs(ref.y-58)<2;
     return{x:ref.x,y:Y(ref.y),h:hoopPt?46:14};
    };
    const fa=floorPt(seg.from),fb=floorPt(seg.to);
    if(seg.kind==='shot'){fa.h=86;fb.h=50}
    if(seg.kind==='pass'){fa.h=58;fb.h=56}
    const hgt=seg.kind==='through'?46*(1-easeOut(k))
     :lerp(fa.h,fb.h,kk)+Math.sin(kk*Math.PI)*arc*.92;
    ball={x:lerp(a.x,b.x,kk),y:lerp(a.y,b.y,kk)-h,h,
     gx:lerp(fa.x,fb.x,kk)+(seg.kind==='through'?Math.sin(k*10)*3:0),
     gy:lerp(fa.y,fb.y,seg.kind==='rebound'?k*k:kk),hgt};
    if(seg.kind==='shot'||seg.kind==='pass')trail=[fa.x,fa.y,fa.h+arc*.35];
    if(seg.kind==='through')ball.y=lerp(a.y,b.y,easeOut(k));
    if(seg.kind==='rebound')ball.y=lerp(a.y,b.y,k*k)-Math.sin(k*Math.PI)*30;
   }
   ball.spin=seg.kind==='shot'?-t*34:t*19;
   const net=event==='score'&&t>=rimT?clamp((t-rimT)/.16,0,1):0;
   let eventLabel=null;
   if(event==='steal'&&t>=.42&&t<.8)eventLabel={x:def[1].x,y:def[1].y+34,lift:118,text:'STEAL!',color:'#d92d20'};
   if(event==='block'&&t>=shotT+.06&&t<.95)eventLabel={x:def[shooterIdx].x,y:def[shooterIdx].y+34,lift:124,text:'BLOCK!',color:'#7c3aed'};
   if(event==='miss'&&t>=.92)eventLabel={x:atk[rebIdx].x,y:atk[rebIdx].y+34,lift:118,text:'REBOUND',color:'#1769d6'};
   if(event==='score'&&t>=rimT)eventLabel={x:hoop.x,y:hoop.y,lift:hoop.y<310?6:112,text:'+'+points,color:'#f26b1d'};
   drawCourt({us,them:th,ball,trail,net,netSide:hoop.y<310?'top':'bottom',
    skill:skillInfo&&t>.26&&t<.92?skillInfo:null,eventLabel,
    caption:capIdx>=0?captions[capIdx][1]:''});
   if(t<1)requestAnimationFrame(frame);else resolve();
  }
  requestAnimationFrame(frame);
 });
}
async function runPossession(){
 if(!match||match.finished)return;
 while(match.paused)await new Promise(r=>setTimeout(r,150));
 const usAttack=match.possession%2===0;
 const shooterIdx=irand(0,4);
 const shooter=player(S.starters[shooterIdx]);
 const handler=player(S.starters[0]);
 const playsUs=['スクリーンからカット','ドライブ＆キックアウト','速攻','ポストプレー','パス回しからフリー','ピック＆ロール'];
 const playsThem=['エースのドライブ','外角シュート','ピック＆ロール','速攻','インサイド攻め'];
 const play=choice(usAttack?playsUs:playsThem);
 const contribs=[];
 let chance;
 if(usAttack){
  chance=.46+(teamPower()-match.opp.power)*.008+(shooter.abilities.shoot-55)*.004;
  contribs.push([`🎯 ${shooter.name.split(' ')[0]}のシュート ${shooter.abilities.shoot}`,Math.round((shooter.abilities.shoot-55)*.4)]);
  if(match.offense==='速攻'&&play==='速攻'){chance+=.1;contribs.push(['🏃 速攻作戦',10])}
  if(match.offense==='アウトサイド'){chance+=.04;contribs.push(['🎯 アウトサイド作戦',4])}
  if(match.offense==='インサイド'&&shooterIdx>=3){chance+=.08;contribs.push(['💪 インサイド作戦',8])}
  if(match.order==='エースに託す'){chance+=.08;contribs.push(['⭐ 監督指示',8])}
  if(match.order==='全員で回す'){chance+=.05;contribs.push(['🤝 監督指示',5])}
 }else{
  chance=.48+(match.opp.power-teamPower())*.008;
  contribs.push([`🛡️ チーム守備`,Math.round((teamPower()-match.opp.power)*.8)]);
  if(match.defense==='ゾーン'){chance-=.04;contribs.push(['🧱 ゾーン守備',4])}
  if(match.defense==='プレス'){const v=Math.random()<.3?.08:-.07;chance+=v;contribs.push(['🔥 プレス',Math.round(-v*100)])}
  if(match.order==='守備を締める'){chance-=.07;contribs.push(['🛡️ 監督指示',7])}
  if(match.aceDefense&&shooterIdx===1){chance-=.12;contribs.push(['🎯 エース対策',12])}
 }
 const skillFire=Math.random()<.22;
 let skillPlayer=null,skillEffect='';
 if(skillFire){
  if(usAttack){chance+=.07;skillPlayer=shooter;skillEffect='+7%';contribs.push([`✨ ${shooter.skill}`,7])}
  else{
   skillPlayer=S.starters.map(player).find(x=>x.skill==='ロックダウン')||player(S.starters[shooterIdx]);
   if(skillPlayer.skill==='ロックダウン'){chance-=.05;skillEffect='相手-5%';contribs.push([`✨ ${skillPlayer.skill}`,5])}
   else skillPlayer=null;
  }
 }
 const success=Math.random()<clamp(chance,.12,.82);
 const points=play.includes('外角')||(match.offense==='アウトサイド'&&usAttack&&Math.random()<.35)?3:2;
 const event=success?'score':(Math.random()<.16?'steal':Math.random()<.2?'block':'miss');
 const skillInfo=skillPlayer?{isUs:usAttack||skillPlayer.id!==undefined&&S.starters.includes(skillPlayer.id),idx:usAttack?shooterIdx:S.starters.indexOf(skillPlayer.id),text:`✨${skillPlayer.skill} ${skillEffect}`}:null;
 if(skillInfo&&skillInfo.idx<0)skillInfo.idx=shooterIdx;
 const flash=$('#skillFlash');
 if(flash)flash.innerHTML=skillPlayer?`<div class="skillFlash">✨ スキル発動！ ${esc(skillPlayer.name)}「${esc(skillPlayer.skill)}」 効果 ${skillEffect}</div>`:'';
 const rc=$('#resultCard');if(rc)rc.innerHTML='';
 matchLog(usAttack?`🏀 ${play}。${handler.name.split(' ')[0]}が運ぶ。`:`🏀 ${match.opp.name}の${play}。`);
 await animatePossession(usAttack,shooterIdx,success,points,play,skillInfo,event,{
  shooterName:usAttack?shooter.name.split(' ')[0]:match.opp.ace.split(' ')[0],
  handlerName:usAttack?handler.name.split(' ')[0]:match.opp.name});
 let outcomeText;
 if(event==='score'){
  match.score[usAttack?0:1]+=points;
  if(usAttack){shooter.stats.pts+=points;if(handler.id!==shooter.id)handler.stats.ast++}
  outcomeText=`${points}点！`;
  matchLog(usAttack?`🔥 ${shooter.name}が${points}点を決めた！`:`${match.opp.name}に${points}点を許した。`);
 }else if(event==='steal'){
  outcomeText='スティール！';
  matchLog(usAttack?`🖐️ パスを読まれてスティールされた。`:`🖐️ ${player(S.starters[1]).name}がスティール！`);
 }else if(event==='block'){
  outcomeText='ブロック！';
  matchLog(usAttack?`✋ ${shooter.name}のシュートをブロックされた。`:`✋ ${player(S.starters[shooterIdx]).name}がブロック！`);
 }else{
  const reb=player(S.starters[shooterIdx===4?3:4]);
  if(usAttack)reb.stats.reb++;
  outcomeText='リバウンド争い';
  matchLog(usAttack?`${shooter.name}のシュートは外れ、${reb.name}がリバウンド争い。`:`守り切ってリバウンドを取った。`);
 }
 if(rc){
  const chips=contribs.filter(c=>c[1]!==0).map(c=>`<span class="chip ${c[1]>0?'good':'warn'}">${esc(c[0])} ${c[1]>0?'+':''}${c[1]}%</span>`).join('');
  rc.innerHTML=`<div class="resultCard"><b>${esc(play)}</b><span class="resultOutcome">${esc(outcomeText)}</span><div class="resultChips">${chips||'<span class="chip">互角の勝負</span>'}</div></div>`;
 }
 S.starters.forEach(id=>player(id).fatigue=clamp(player(id).fatigue+1,0,100));
 match.clock-=irand(8,15);match.possession++;
 const su=$('#scoreUs'),st=$('#scoreThem'),ct=$('#clockText'),qt=$('#qText');
 if(su){su.textContent=match.score[0];su.classList.remove('scorePop');void su.offsetWidth;if(event==='score'&&usAttack)su.classList.add('scorePop')}
 if(st){st.textContent=match.score[1];st.classList.remove('scorePop');void st.offsetWidth;if(event==='score'&&!usAttack)st.classList.add('scorePop')}
 if(ct)ct.textContent=`${Math.max(0,Math.floor(match.clock/60))}:${String(Math.max(0,match.clock%60)).padStart(2,'0')}`;
 if(match.clock<=0){
  if(match.quarter>=4)return finishMatch();
  match.quarter++;match.clock=120;match.order='通常';
  if(qt)qt.textContent='第'+match.quarter+'Q';
  matchLog(`第${match.quarter}クォーター開始。`);
  beep(1320,.25,'square',.04);
  if(!match.skip)showTimeoutChoice();
 }
 save();
 setTimeout(runPossession,match.skip?10:420/match.speed);
}
function showTimeoutChoice(){
 match.paused=true;
 showModal(`<h2>⏸️ クォーター間</h2><p>現在 ${match.score[0]} - ${match.score[1]}</p>
 ${['⭐ エースに託す','全員で回す','守備を締める','相手エース対策'].map(x=>`<button class="choice" data-qorder="${x}"><b>${x}</b></button>`).join('')}`);
 document.querySelectorAll('[data-qorder]').forEach(b=>b.onclick=()=>{match.order=b.dataset.qorder;if(match.order==='相手エース対策')match.aceDefense=true;matchLog('監督指示：'+match.order);hideModal();match.paused=false});
}
function finishMatch(){
 match.finished=true;
 const win=match.score[0]>match.score[1];
 if(win){S.wins++;S.reputation=clamp(S.reputation+6,0,100);S.funds+=110}
 else{S.losses++;S.reputation=clamp(S.reputation+2,0,100);S.funds+=60}
 S.players.forEach(p=>{p.trust=clamp(p.trust+(win?3:1),0,100);if(S.starters.includes(p.id))grow(p,choice(ABILITIES)[0],win?1.4:.8)});
 addLog(`${match.opp.name}戦 ${match.score[0]}-${match.score[1]} ${win?'勝利':'敗北'}。評判${win?'+6':'+2'}、部費+${win?110:60}。`);
 const oppName=match.opp.name,score=[...match.score];
 match=null;S.matchIndex++;
 save();tab='home';render();
 showModal(`<h2>${win?'🏆 勝利！':'😢 敗北'}</h2><div class="resultBig">星屑 ${score[0]} - ${score[1]} ${esc(oppName)}</div>
 <p>${win?'⭐評判+6、💰部費+110。選手たちが大きく成長した。':'⭐評判+2、💰部費+60。悔しさを次に活かそう。'}</p>
 <button class="primary bigBtn" id="afterMatch">OK</button>`);
 $('#afterMatch').onclick=()=>{
  hideModal();
  if(S.day>=55||S.matchIndex>=OPPONENTS.length)endSeason();
  else{S.day=Math.min(59,S.day+1);render()}
 };
}
function bind(){
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;render()});
 document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{selectedCard=+b.dataset.card;beep(520,.05);const y=window.scrollY;render();window.scrollTo(0,y)});
 const dt=$('#doTrain');if(dt)dt.onclick=doTraining;
 const sw=$('#swapHand');if(sw)sw.onclick=()=>{if(S.funds>=20){S.funds-=20;S.hand=[];selectedCard=null;drawHand();render()}};
 document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{S.focusId=+b.dataset.focus;render()});
 document.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>{selectedPlayerId=+b.dataset.player;detailOpen=true;tab='players';render();window.scrollTo(0,0)});
 document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>{selectedPlayerId=+b.dataset.detail;detailOpen=true;tab='players';render();window.scrollTo(0,0)});
 document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{const [g,v]=b.dataset.filter.split(':');playerFilter[g]=v;beep(520,.04);render()});
 const sk=$('#sortKey');if(sk)sk.onchange=()=>{playerSort.key=sk.value;render()};
 const sd=$('#sortDir');if(sd)sd.onclick=()=>{playerSort.dir*=-1;render()};
 const bl=$('#backToList');if(bl)bl.onclick=()=>{detailOpen=false;render();window.scrollTo(0,0)};
 const cs=$('#cancelSwap');if(cs)cs.onclick=()=>{selectedSlot=null;lineupMsg='';render()};
 document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.slot;
  if(typeof selectedSlot==='number'&&selectedSlot>20){const benchId=selectedSlot,out=player(S.starters[i]);S.starters[i]=benchId;lineupMsg=`${POSITIONS[i]}を${out.name}から${player(benchId).name}に入れ替えました。`;selectedSlot=null;beep(880,.08)}
  else{selectedSlot=(selectedSlot===i?null:i);lineupMsg=''}
  render();
 });
 document.querySelectorAll('[data-bench]').forEach(b=>b.onclick=()=>{
  const id=+b.dataset.bench;
  if(typeof selectedSlot==='number'&&selectedSlot<5){const out=player(S.starters[selectedSlot]);S.starters[selectedSlot]=id;lineupMsg=`${POSITIONS[selectedSlot]}を${out.name}から${player(id).name}に入れ替えました。`;selectedSlot=null;beep(880,.08)}
  else{selectedSlot=(selectedSlot===id?null:id);lineupMsg=''}
  render();
 });
 document.querySelectorAll('[data-offense]').forEach(b=>b.onclick=()=>{prep.offense=b.dataset.offense;render()});
 document.querySelectorAll('[data-defense]').forEach(b=>b.onclick=()=>{prep.defense=b.dataset.defense;render()});
 const sm=$('#startMatch');if(sm)sm.onclick=startMatch;
 const gm=$('#goMatchPrep');if(gm)gm.onclick=()=>{tab='train';render()};
 const gs=$('#goScout');if(gs)gs.onclick=showScout;
 document.querySelectorAll('[data-upgrade]').forEach(b=>b.onclick=()=>{if(S.funds>=120){S.funds-=120;S.facilities[b.dataset.upgrade]++;beep(880,.1);render()}});
 const um=$('#upManager');if(um)um.onclick=()=>{if(S.funds>=100){S.funds-=100;S.manager++;render()}};
 const rb=$('#resetBtn');if(rb)rb.onclick=()=>{
  showModal(`<h2>🗑️ 最初からやり直す？</h2><p>今のセーブは消えます。</p><button class="choice danger" id="resetYes"><b>やり直す</b></button><button class="choice" onclick="hideModal()"><b>キャンセル</b></button>`);
  $('#resetYes').onclick=()=>{localStorage.removeItem(SAVE_KEY);S=initialState();drawHand();selectedCard=null;hideModal();tab='home';render()};
 };
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{if(match&&!match.finished)return;tab=b.dataset.tab;if(tab!=='players')detailOpen=false;beep(440,.04);render();window.scrollTo(0,0)});
$('#muteBtn').onclick=()=>{S.muted=!S.muted;render()};
function isFullscreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function updateFullscreenBtn(){const b=$('#fullscreenBtn');if(b)b.textContent=isFullscreen()?'⛶ 解除':'⛶ 全画面'}
async function toggleFullscreen(){
 try{
  if(isFullscreen()){await (document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen())}
  else{
   const el=document.documentElement;
   if(el.requestFullscreen)await el.requestFullscreen();
   else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();
   else throw new Error('unsupported');
  }
 }catch(e){
  showModal('<h2>⛶ 全画面にできませんでした</h2><p>このブラウザでは全画面表示が使えないようです。</p><p class="small">ブラウザのメニューから「ホーム画面に追加」すると、アプリのように全画面で遊べます。</p><button class="choice" onclick="hideModal()"><b>閉じる</b></button>');
 }
 updateFullscreenBtn();
}
const fsBtn=$('#fullscreenBtn');if(fsBtn)fsBtn.onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',updateFullscreenBtn);
document.addEventListener('webkitfullscreenchange',updateFullscreenBtn);
updateFullscreenBtn();
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!(match&&match.paused))hideModal()});
window.hideModal=hideModal;
drawHand();render();
