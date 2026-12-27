'use strict';
const SAVE_KEY='eikan-basket.v1';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const irand=(a,b)=>Math.floor(rand(a,b+1));
const choice=a=>a[Math.floor(Math.random()*a.length)];
const ABILITIES=[['shoot','シュート'],['dribble','ドリブル'],['pass','パス'],['defense','守備'],['rebound','リバウンド'],['speed','スピード'],['stamina','スタミナ'],['mental','メンタル']];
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
let tab='home',selectedCard=null,selectedSlot=null,selectedPlayerId=null,match=null,audioCtx=null,prep={offense:'アウトサイド',defense:'マンツーマン'};
function load(){
 try{const raw=localStorage.getItem(SAVE_KEY);if(raw){const s=JSON.parse(raw);uid=Math.max(...s.players.map(p=>p.id))+1;return s}}catch(e){}
 const s=initialState();drawHand(s);return s;
}
function save(){localStorage.setItem(SAVE_KEY,JSON.stringify(S))}
function player(id){return S.players.find(p=>p.id===id)}
function rank(v){return v>=85?'S':v>=75?'A':v>=65?'B':v>=55?'C':v>=45?'D':v>=35?'E':v>=25?'F':'G'}
function overall(p){return Math.round(ABILITIES.reduce((a,[k])=>a+p.abilities[k],0)/ABILITIES.length)}
function conditionText(v){return ['絶不調','不調','普通','好調','絶好調'][v+2]||'普通'}
function aptText(v){return ['×','△','○','◎'][v]}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function beep(freq=660,dur=.08,type='sine',gain=.04){
 if(S.muted)return;
 try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.value=gain;o.connect(g);g.connect(audioCtx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+dur);o.stop(audioCtx.currentTime+dur)}catch(e){}
}
function avatar(p,size=''){
 const l=p.look,hairPaths=[
  'M18 22 Q26 4 34 22 L32 14 Q26 10 20 14 Z',
  'M17 24 Q18 5 27 6 Q38 7 35 25 L31 15 Q25 11 20 16 Z',
  'M16 22 L22 7 L27 15 L32 6 L36 22 L31 15 Q26 12 20 16 Z',
  'M18 20 Q26 8 34 20 L34 13 Q26 9 18 13 Z'
 ];
 return `<svg class="avatar ${size}" viewBox="0 0 52 58" aria-label="${esc(p.name)}">
  <ellipse cx="26" cy="54" rx="13" ry="3" fill="rgba(0,0,0,.16)"/>
  <path d="M17 34 L11 48 M35 34 L41 48" stroke="${l.skin}" stroke-width="6" stroke-linecap="round"/>
  <path d="M20 40 L18 53 M32 40 L35 53" stroke="#1f2937" stroke-width="6" stroke-linecap="round"/>
  <path d="M17 29 Q26 24 35 29 L37 43 Q26 47 15 43 Z" fill="#1769d6"/>
  <text x="26" y="40" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${l.num}</text>
  <circle cx="26" cy="19" r="11" fill="${l.skin}"/>
  <path d="${hairPaths[l.style]||hairPaths[0]}" fill="${l.hair}"/>
  ${l.acc==='band'?'<rect x="15" y="15" width="22" height="4" rx="2" fill="#f26b1d"/>':''}
  ${l.acc==='glasses'?'<circle cx="21" cy="20" r="4" fill="none" stroke="#111" stroke-width="1.4"/><circle cx="31" cy="20" r="4" fill="none" stroke="#111" stroke-width="1.4"/><path d="M25 20 H27" stroke="#111"/>':'<circle cx="22" cy="20" r="1.3" fill="#111"/><circle cx="30" cy="20" r="1.3" fill="#111"/>'}
  <path d="M22 25 Q26 28 30 25" fill="none" stroke="#8a4b2a" stroke-width="1.5" stroke-linecap="round"/>
 </svg>`;
}
function drawHand(state=S){
 while(state.hand.length<5){
  const t=choice(TRAININGS);
  state.hand.push({name:t.name,icon:t.icon,ability:t.ability,days:choice(t.days),fatigue:t.fatigue,text:t.text});
 }
}
function nextMatchDay(){return [13,27,41,55].find(d=>d>=S.day)}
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
  <div class="stat"><b>${S.year}年目 ${S.day+1}日</b><span>日程</span></div>
  <div class="stat"><b>${S.wins}勝${S.losses}敗</b><span>公式戦</span></div>
  <div class="stat"><b>${md===undefined?'—':md-S.day+'日後'}</b><span>次の試合</span></div>
  <div class="stat"><b>${S.reputation}</b><span>評判</span></div>
  <div class="stat"><b>${S.funds}</b><span>部費</span></div>
  <div class="stat"><b>${Math.round(S.players.reduce((a,p)=>a+p.fatigue,0)/S.players.length)}</b><span>平均疲労</span></div>
 </div>`;
}
function boardHtml(){
 return `<div class="board">${SQUARES.map((t,i)=>`<div class="square sq-${t} ${i===S.day?'now':''} ${i<S.day?'done':''}" title="${SQUARE_INFO[t][0]}">${t==='match'?'試':i===S.day?'●':''}</div>`).join('')}</div>
 <p class="small">青=練習効率　赤=疲労　緑=回復　黄=信頼　紫=特訓　橙=試合</p>`;
}
function viewHome(){
 const focus=player(S.focusId)||S.players[0];
 const md=nextMatchDay(),opp=OPPONENTS[Math.min(S.matchIndex,OPPONENTS.length-1)];
 return `<section class="card"><h2>次にやること</h2>
 ${S.phase==='scout'?`<p class="notice">卒業式が終わった。特待生スカウトで新入生を選ぼう。</p><button class="primary bigBtn" id="goScout">スカウトを見る</button>`
 :S.day===md?`<p class="notice">今日は公式戦。相手は${opp.name}（${opp.style}）。編成と作戦を確認しよう。</p><button class="accent bigBtn" id="goMatchPrep">試合準備へ</button>`
 :`<p class="notice">練習カードを選んで日程を進めよう。止まったマスでイベントが起こる。</p><button class="primary bigBtn" data-go="train">練習カードを選ぶ</button>`}
 <div style="height:10px"></div>${statusCards()}</section>
 <section class="card"><h2>日程すごろく</h2>${boardHtml()}</section>
 <section class="card"><h2>注目選手</h2><div class="row">${avatar(focus,'big')}<div><b>${esc(focus.name)}</b>　${focus.grade}年 ${focus.pos}<br><span class="small">${esc(focus.personality)}／${esc(focus.skill)}</span><br>総合 <span class="rank ${rank(overall(focus))}">${rank(overall(focus))}</span> ${overall(focus)}　調子 ${conditionText(focus.condition)}　疲労 ${focus.fatigue}</div></div></section>
 <section class="card"><h2>部活日誌</h2>${S.log.slice(-6).reverse().map(x=>`<p class="small">・${esc(x)}</p>`).join('')}</section>`;
}
function viewTrain(){
 if(S.phase==='scout')return `<section class="card"><h2>スカウト</h2><p>新入生を選んで翌年へ進もう。</p><button class="primary bigBtn" id="goScout">スカウトを見る</button></section>`;
 const md=nextMatchDay();
 if(S.day===md)return matchPrepHtml();
 return `<section class="card"><h2>練習カードを選ぶ</h2><p class="small">カードの日数だけ進み、止まったマスのイベントが発生する。注目選手は成長しやすい。</p>
 <div class="hand">${S.hand.map((c,i)=>`<button class="practiceCard ${selectedCard===i?'selected':''}" data-card="${i}"><span class="days">${c.days}日</span><b>${c.icon} ${c.name}</b><p>${c.text}</p><p>疲労 ${c.fatigue>0?'+':''}${c.fatigue}</p></button>`).join('')}</div>
 <div style="height:10px"></div><div class="grid2"><button id="swapHand">手札を入れ替える（部費20）</button><button class="primary" id="doTrain" ${selectedCard===null?'disabled':''}>この練習で進む</button></div></section>
 <section class="card"><h2>注目選手</h2><div class="grid2">${S.players.map(p=>`<button data-focus="${p.id}" class="${S.focusId===p.id?'primary':''}">${esc(p.name)}<br><span class="small">${p.pos} 総合${rank(overall(p))} 疲労${p.fatigue}</span></button>`).join('')}</div></section>
 <section class="card"><h2>日程</h2>${boardHtml()}</section>`;
}
function matchPrepHtml(){
 const opp=OPPONENTS[Math.min(S.matchIndex,OPPONENTS.length-1)];
 return `<section class="card"><h2>試合準備</h2><p><b>${opp.name}</b><br><span class="small">${opp.style}／エース ${opp.ace}／戦力 ${opp.power}</span></p>
 <h3>攻撃作戦</h3><div class="grid3">${['インサイド','アウトサイド','速攻'].map((x,i)=>`<button data-offense="${x}" class="${prep.offense===x?'primary':''}">${x}</button>`).join('')}</div>
 <h3>守備作戦</h3><div class="grid3">${['マンツーマン','ゾーン','プレス'].map(x=>`<button data-defense="${x}" class="${prep.defense===x?'primary':''}">${x}</button>`).join('')}</div>
 <div style="height:12px"></div><button class="accent bigBtn" id="startMatch">試合開始</button>
 <p class="small">編成タブでスタメンを変えられる。試合中はタイムアウトで指示・交代・エース対策ができる。</p></section>`;
}
function viewLineup(){
 const posXY={PG:[50,78],SG:[18,58],SF:[82,58],PF:[28,28],C:[62,20]};
 return `<section class="card"><h2>編成</h2><p class="small">コートの選手かベンチを選んで、入れ替えたい選手をタップ。</p>
 <div class="lineupCourt">${S.starters.map((id,i)=>{const p=player(id),pos=POSITIONS[i],[x,y]=posXY[pos];return `<button class="slot ${selectedSlot===i?'selected':''}" style="left:${x}%;top:${y}%" data-slot="${i}">${avatar(p)}<br><b>${pos} ${esc(p.name)}</b><br>適性${aptText(p.aptitude[pos])} 総合${rank(overall(p))} ${conditionText(p.condition)} 疲労${p.fatigue}</button>`}).join('')}</div>
 <h3>ベンチ</h3><div class="bench">${S.players.filter(p=>!S.starters.includes(p.id)).map(p=>`<button data-bench="${p.id}" class="${selectedSlot===p.id?'selected':''}">${avatar(p)}<br>${esc(p.name)}<br>${p.pos} 総合${rank(overall(p))} 疲労${p.fatigue}</button>`).join('')}</div></section>`;
}
function playerDetail(p){
 return `<div class="row">${avatar(p,'big')}<div><h2 style="margin:0">${esc(p.name)}</h2><p class="small">${p.grade}年／${p.pos}／背番号${p.look.num}<br>${esc(p.personality)}<br>調子 ${conditionText(p.condition)}　疲労 ${p.fatigue}　信頼 ${p.trust}</p></div></div>
 <h3>能力</h3>${ABILITIES.map(([k,label])=>`<div class="ability"><span>${label}</span><span class="rank ${rank(p.abilities[k])}">${rank(p.abilities[k])}</span><span class="bar"><i style="width:${p.abilities[k]}%"></i></span><b>${p.abilities[k]}</b></div>`).join('')}
 <h3>ポジション適性</h3><p>${POSITIONS.map(pos=>`<span class="chip">${pos} ${aptText(p.aptitude[pos])}</span>`).join('')}</p>
 <h3>スキル一覧</h3><p><span class="chip good">${esc(p.skill)}</span><br><span class="small">${SKILLS[p.skill]||''}</span></p>
 <h3>今季成績</h3><p class="small">${p.stats.pts}得点／${p.stats.reb}リバウンド／${p.stats.ast}アシスト</p>
 <button class="primary" data-focus="${p.id}">注目選手にする</button>`;
}
function viewPlayers(){
 const p=player(selectedPlayerId)||S.players[0];
 return `<section class="card"><h2>選手一覧</h2>${S.players.map(x=>`<button class="playerRow" data-player="${x.id}">${avatar(x)}<span><b>${esc(x.name)}</b> ${x.grade}年 ${x.pos}<br><span class="small">総合 ${rank(overall(x))} ${overall(x)}／${esc(x.skill)}／疲労${x.fatigue}／${conditionText(x.condition)}</span></span></button>`).join('')}</section>
 <section class="card">${playerDetail(p)}</section>`;
}
function viewClub(){
 const up=(key,label,desc)=>`<div class="between"><div><b>${label} Lv.${S.facilities[key]}</b><br><span class="small">${desc}</span></div><button data-upgrade="${key}" ${S.funds<120?'disabled':''}>部費120で強化</button></div>`;
 return `<section class="card"><h2>部活運営</h2>${statusCards()}
 <h3>設備・支援</h3>${up('gym','体育館','練習効率アップ')}<hr>${up('ball','用具','シュート・パス成長アップ')}<hr>${up('medical','ケア用品','疲労がたまりにくい')}
 <div class="between"><div><b>マネージャー支援 Lv.${S.manager}</b><br><span class="small">イベントと信頼に効く</span></div><button id="upManager" ${S.funds<100?'disabled':''}>部費100で強化</button></div></section>
 <section class="card"><h2>卒業生</h2>${S.graduates.length?S.graduates.map(g=>`<p class="small">${esc(g)}</p>`).join(''):'<p class="small">まだ卒業生はいない。</p>'}</section>
 <section class="card"><h2>データ</h2><button class="danger" id="resetBtn">最初からやり直す</button></section>`;
}
function viewHelp(){
 return `<section class="card"><h2>遊び方</h2>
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
 showModal(`<h2>${card.icon} ${card.name}</h2><p>${S.day-start}日進んで、<b>${SQUARE_INFO[type][0]}</b>に止まった。</p>
 ${growths.map(g=>`<p class="notice">${esc(g.name)}の${label} ${g.before} → <b>${g.after}</b>（${rank(g.after)}）</p>`).join('')}
 ${events.map(x=>`<p>${esc(x)}</p>`).join('')}
 <p class="small">「${esc(focus.name)}：${choice(['いい練習だった！','次も頼むよ、監督。','体が軽くなってきた。','試合で見せます。'])}」</p>
 <button class="primary bigBtn" onclick="hideModal()">OK</button>`);
}
function showScout(){
 if(!S.scouts){
  const names=[['天野 澪','PG','天才肌'],['轟 健','C','怪力自慢'],['星野 奏','SG','シューター'],['桐生 駿','SF','万能型']];
  S.scouts=names.sort(()=>Math.random()-.5).slice(0,3).map(([name,pos,personality],i)=>makePlayer(name,1,pos,52+S.reputation/4+irand(0,10),personality,choice(Object.keys(SKILLS)),{hair:choice(['#111827','#7c2d12','#1e3a8a','#065f46']),style:irand(0,3),skin:'#f2c29b',num:18+i,scale:rand(.92,1.12),acc:choice(['none','band','glasses'])}));
  save();
 }
 showModal(`<h2>特待生スカウト</h2><p class="small">評判 ${S.reputation}。1人選んで入部させよう。</p>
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
 showModal(`<h2>卒業式</h2>${grads.map(p=>`<p>${esc(p.name)}は卒業した。</p>`).join('')}<button class="primary bigBtn" id="toScout">スカウトへ</button>`);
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
 return `<section class="card"><div class="scoreboard"><div>星屑<br><b id="scoreUs">${match.score[0]}</b></div><div><span id="qText">第${match.quarter}Q</span><br><span id="clockText">2:00</span></div><div>${match.opp.name}<br><b id="scoreThem">${match.score[1]}</b></div></div>
 <div class="courtWrap"><canvas id="court" width="520" height="620"></canvas></div>
 <div id="skillFlash"></div>
 <div class="grid3" style="margin:10px 0"><button id="timeoutBtn">タイムアウト</button><button id="speedBtn">速度 ×${match.speed}</button><button id="skipBtn">スキップ</button></div>
 <div class="log" id="matchLog"></div></section>`;
}
function bindMatch(){
 $('#timeoutBtn').onclick=showTimeout;
 $('#speedBtn').onclick=e=>{match.speed=match.speed>=3?1:match.speed+1;e.target.textContent='速度 ×'+match.speed};
 $('#skipBtn').onclick=()=>{match.skip=true};
}
function showTimeout(){
 if(!match||match.finished)return;
 if(match.timeoutLeft<=0){alert('タイムアウトは残っていない');return}
 match.paused=true;
 showModal(`<h2>タイムアウト（残り${match.timeoutLeft}）</h2>
 ${[['エースに託す','得点率アップ。エースの疲労が増える'],['全員で回す','パスが回り、シュートが安定する'],['守備を締める','相手の得点率を下げる'],['相手エース対策','エースへの守備を厚くする'],['選手交代','疲れた選手をベンチと替える']].map(([a,b])=>`<button class="choice" data-order="${a}"><b>${a}</b><span>${b}</span></button>`).join('')}`);
 document.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{
  match.timeoutLeft--;match.order=b.dataset.order;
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
 x.clearRect(0,0,520,620);
 x.fillStyle='#e8b06d';x.fillRect(0,0,520,620);
 x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=3;x.strokeRect(18,18,484,584);
 x.beginPath();x.arc(260,310,62,0,Math.PI*2);x.stroke();
 x.beginPath();x.moveTo(18,310);x.lineTo(502,310);x.stroke();
 x.strokeRect(185,18,150,150);x.strokeRect(185,452,150,150);
 x.beginPath();x.arc(260,70,58,0,Math.PI);x.stroke();
 x.beginPath();x.arc(260,550,58,Math.PI,Math.PI*2);x.stroke();
 x.fillStyle='#fff';x.fillRect(238,42,44,6);x.fillRect(238,572,44,6);
 x.strokeStyle='#d92d20';x.beginPath();x.arc(260,58,17,0,Math.PI*2);x.stroke();
 x.beginPath();x.arc(260,562,17,0,Math.PI*2);x.stroke();
 const drawPlayer=(p,px,py,color,isUs)=>{
  const s=(p.look?.scale||1);
  x.save();x.translate(px,py);x.scale(s,s);
  x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.ellipse(0,24,15,5,0,0,Math.PI*2);x.fill();
  x.strokeStyle=p.look?.skin||'#f2c29b';x.lineWidth=6;x.lineCap='round';
  const run=Math.sin(Date.now()/90+px)*5;
  x.beginPath();x.moveTo(-6,8);x.lineTo(-11,20+run);x.moveTo(6,8);x.lineTo(11,20-run);x.stroke();
  x.fillStyle=color;x.beginPath();x.roundRect(-11,-8,22,22,6);x.fill();
  x.fillStyle='#fff';x.font='bold 11px sans-serif';x.textAlign='center';x.fillText(p.look?.num||'',0,7);
  x.fillStyle=p.look?.skin||'#f2c29b';x.beginPath();x.arc(0,-18,10,0,Math.PI*2);x.fill();
  x.fillStyle=p.look?.hair||'#111';x.beginPath();x.arc(0,-22,10,Math.PI,Math.PI*2);x.fill();
  if(p.look?.acc==='band'){x.fillStyle='#f26b1d';x.fillRect(-10,-24,20,4)}
  x.restore();
  x.fillStyle='#17202a';x.font='bold 11px sans-serif';x.textAlign='center';
  x.fillText(isUs?p.name.split(' ')[0]:p.name,px,py+38);
 };
 state.us.forEach((o,i)=>drawPlayer(player(S.starters[i]),o.x,o.y,'#1769d6',true));
 state.them.forEach((o,i)=>drawPlayer(o.p,o.x,o.y,match.opp.color,false));
 if(state.trail){x.strokeStyle='rgba(242,107,29,.75)';x.lineWidth=3;x.setLineDash([6,5]);x.beginPath();x.moveTo(state.trail[0],state.trail[1]);x.quadraticCurveTo((state.trail[0]+state.ball.x)/2,Math.min(state.trail[1],state.ball.y)-70,state.ball.x,state.ball.y);x.stroke();x.setLineDash([])}
 x.fillStyle='#f26b1d';x.beginPath();x.arc(state.ball.x,state.ball.y,10,0,Math.PI*2);x.fill();
 x.strokeStyle='#7c2d12';x.lineWidth=2;x.stroke();x.beginPath();x.moveTo(state.ball.x-10,state.ball.y);x.lineTo(state.ball.x+10,state.ball.y);x.stroke();
}
function animatePossession(usAttack,shooterIdx,success,points,playName){
 return new Promise(resolve=>{
  if(match.skip)return resolve();
  const baseUs=[{x:260,y:500},{x:120,y:420},{x:400,y:420},{x:180,y:330},{x:340,y:330}];
  const baseThem=[{x:260,y:180},{x:140,y:240},{x:380,y:240},{x:200,y:140},{x:320,y:140}];
  const them=baseThem.map((o,i)=>({...o,p:{name:i===1?match.opp.ace.split(' ')[0]:'相手'+(i+1),look:{num:i+4,hair:'#111',skin:'#f2c29b',scale:1,acc:'none'}}}));
  const start=performance.now(),dur=2100/match.speed;
  const shooter=usAttack?baseUs[shooterIdx]:baseThem[shooterIdx];
  const hoop=usAttack?{x:260,y:58}:{x:260,y:562};
  function frame(now){
   if(match.skip)return resolve();
   if(match.paused){requestAnimationFrame(frame);return}
   const t=clamp((now-start)/dur,0,1);
   const us=baseUs.map((o,i)=>{
    const move=usAttack?Math.sin(t*Math.PI)*(i===shooterIdx?-70:(i%2?35:-35)):Math.sin(t*Math.PI)*(i%2?22:-22);
    return{x:o.x+move,y:o.y+(usAttack?-Math.sin(t*Math.PI)*(i===shooterIdx?120:45):Math.sin(t*Math.PI)*35)};
   });
   const th=them.map((o,i)=>({...o,x:o.x+Math.sin(t*Math.PI)*(i%2?-28:28),y:o.y+(usAttack?Math.sin(t*Math.PI)*28:-Math.sin(t*Math.PI)*(i===shooterIdx?120:40))}));
   let ball;
   if(t<.45){const from=usAttack?us[0]:th[0],to=usAttack?us[shooterIdx]:th[shooterIdx];ball={x:from.x+(to.x-from.x)*(t/.45),y:from.y+(to.y-from.y)*(t/.45)}}
   else{const k=(t-.45)/.55;ball={x:shooter.x+(hoop.x-shooter.x)*k,y:shooter.y+(hoop.y-shooter.y)*k-Math.sin(k*Math.PI)*75}}
   drawCourt({us,them:th,ball,trail:t>.45?[shooter.x,shooter.y]:null});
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
 const playsUs=['スクリーンからカット','ドライブ＆キックアウト','速攻','ポストプレー','パス回しからフリー'];
 const playsThem=['エースのドライブ','外角シュート','ピック＆ロール','速攻','インサイド攻め'];
 const play=choice(usAttack?playsUs:playsThem);
 let chance;
 if(usAttack){
  chance=.46+(teamPower()-match.opp.power)*.008+(shooter.abilities.shoot-55)*.004;
  if(match.offense==='速攻'&&play==='速攻')chance+=.1;
  if(match.offense==='アウトサイド')chance+=.04;
  if(match.offense==='インサイド'&&shooterIdx>=3)chance+=.08;
  if(match.order==='エースに託す')chance+=.08;
  if(match.order==='全員で回す')chance+=.05;
 }else{
  chance=.48+(match.opp.power-teamPower())*.008;
  if(match.defense==='ゾーン')chance-=.04;
  if(match.defense==='プレス')chance+=Math.random()<.3?.08:-.07;
  if(match.order==='守備を締める')chance-=.07;
  if(match.aceDefense&&shooterIdx===1)chance-=.12;
 }
 const skillFire=Math.random()<.22;
 if(skillFire&&usAttack)chance+=.07;
 if(skillFire&&!usAttack&&S.starters.some(id=>player(id).skill==='ロックダウン'))chance-=.05;
 const success=Math.random()<clamp(chance,.12,.82);
 const points=play.includes('外角')||(match.offense==='アウトサイド'&&Math.random()<.35)?3:2;
 if(skillFire){
  const p=usAttack?shooter:S.starters.map(player).find(x=>x.skill==='ロックダウン')||shooter;
  const el=$('#skillFlash');if(el)el.innerHTML=`<div class="skillFlash">スキル発動！ ${esc(p.name)}「${esc(p.skill)}」 効果 ${usAttack?'+7%':'相手成功率-5%'}</div>`;
  beep(1180,.12,'triangle',.05);
 }
 await animatePossession(usAttack,shooterIdx,success,points,play);
 if(success){
  match.score[usAttack?0:1]+=points;
  if(usAttack){shooter.stats.pts+=points;const ast=player(S.starters[0]);if(ast.id!==shooter.id)ast.stats.ast++}
  matchLog(usAttack?`${play}。${shooter.name}が${points}点を決めた！`:`${play}。${match.opp.name}に${points}点を許した。`);
  beep(usAttack?880:330,.12);
 }else{
  const reb=player(choice(S.starters));if(usAttack)reb.stats.reb++;
  matchLog(usAttack?`${play}。${shooter.name}のシュートは外れ、${reb.name}がリバウンド争い。`:`${play}。守り切ってリバウンドを取った。`);
 }
 S.starters.forEach(id=>player(id).fatigue=clamp(player(id).fatigue+1,0,100));
 match.clock-=irand(8,15);match.possession++;
 const su=$('#scoreUs'),st=$('#scoreThem'),ct=$('#clockText'),qt=$('#qText');
 if(su)su.textContent=match.score[0];if(st)st.textContent=match.score[1];
 if(ct)ct.textContent=`${Math.max(0,Math.floor(match.clock/60))}:${String(Math.max(0,match.clock%60)).padStart(2,'0')}`;
 if(match.clock<=0){
  if(match.quarter>=4)return finishMatch();
  match.quarter++;match.clock=120;match.order='通常';
  if(qt)qt.textContent='第'+match.quarter+'Q';
  matchLog(`第${match.quarter}クォーター開始。`);
  if(!match.skip)showTimeoutChoice();
 }
 save();
 setTimeout(runPossession,match.skip?10:350/match.speed);
}
function showTimeoutChoice(){
 match.paused=true;
 showModal(`<h2>クォーター間</h2><p>現在 ${match.score[0]} - ${match.score[1]}</p>
 ${['エースに託す','全員で回す','守備を締める','相手エース対策'].map(x=>`<button class="choice" data-qorder="${x}"><b>${x}</b></button>`).join('')}`);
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
 showModal(`<h2>${win?'勝利！':'敗北'}</h2><div class="resultBig">星屑 ${score[0]} - ${score[1]} ${esc(oppName)}</div>
 <p>${win?'評判+6、部費+110。選手たちが大きく成長した。':'評判+2、部費+60。悔しさを次に活かそう。'}</p>
 <button class="primary bigBtn" id="afterMatch">OK</button>`);
 $('#afterMatch').onclick=()=>{
  hideModal();
  if(S.day>=55||S.matchIndex>=OPPONENTS.length)endSeason();
  else{S.day=Math.min(59,S.day+1);render()}
 };
}
function bind(){
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;render()});
 document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{selectedCard=+b.dataset.card;beep(520,.05);render()});
 const dt=$('#doTrain');if(dt)dt.onclick=doTraining;
 const sw=$('#swapHand');if(sw)sw.onclick=()=>{if(S.funds>=20){S.funds-=20;S.hand=[];selectedCard=null;drawHand();render()}};
 document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{S.focusId=+b.dataset.focus;render()});
 document.querySelectorAll('[data-player]').forEach(b=>b.onclick=()=>{selectedPlayerId=+b.dataset.player;render()});
 document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
  const i=+b.dataset.slot;
  if(typeof selectedSlot==='number'&&selectedSlot>20){const benchId=selectedSlot;S.starters[i]=benchId;selectedSlot=null}
  else selectedSlot=i;
  render();
 });
 document.querySelectorAll('[data-bench]').forEach(b=>b.onclick=()=>{
  const id=+b.dataset.bench;
  if(typeof selectedSlot==='number'&&selectedSlot<5){S.starters[selectedSlot]=id;selectedSlot=null}
  else selectedSlot=id;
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
  showModal(`<h2>最初からやり直す？</h2><p>今のセーブは消えます。</p><button class="choice danger" id="resetYes"><b>やり直す</b></button><button class="choice" onclick="hideModal()"><b>キャンセル</b></button>`);
  $('#resetYes').onclick=()=>{localStorage.removeItem(SAVE_KEY);S=initialState();drawHand();selectedCard=null;hideModal();tab='home';render()};
 };
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{if(match&&!match.finished)return;tab=b.dataset.tab;beep(440,.04);render()});
$('#muteBtn').onclick=()=>{S.muted=!S.muted;render()};
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!(match&&match.paused))hideModal()});
window.hideModal=hideModal;
drawHand();render();
