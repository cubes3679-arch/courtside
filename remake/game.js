'use strict';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const KEY='courtside.remake.v1';
const ATTRS=['シュート','ドライブ','パス','守備','リバウンド','メンタル'];
const POS=['PG','SG','SF','PF','C'];
const PLANS=[
 {id:'shoot',name:'外角シュート',desc:'シュートとメンタル',attrs:[0,5],fatigue:8},
 {id:'drive',name:'突破と連携',desc:'ドライブとパス',attrs:[1,2],fatigue:10},
 {id:'defense',name:'守備とリバウンド',desc:'守備とリバウンド',attrs:[3,4],fatigue:10},
 {id:'tactics',name:'戦術練習',desc:'パスとメンタル、試合の連携',attrs:[2,5],fatigue:6,synergy:1},
 {id:'condition',name:'コンディション',desc:'疲労回復と士気',attrs:[5],fatigue:-24}
];
const EVENTS=[
 [{title:'OBが指導に来た',desc:'先輩の助言でチームの士気が上がる',apply:s=>s.players.forEach(p=>p.morale=clamp(p.morale+6,0,100))},
  {title:'映像で相手を研究',desc:'次戦の戦術補正が上がる',apply:s=>s.scoutBonus=4}],
 [{title:'朝練を増やす',desc:'全員の得意能力が少し伸びるが疲れる',apply:s=>s.players.forEach(p=>{p.attrs[p.best]=clamp(p.attrs[p.best]+.7,0,99);p.fatigue=clamp(p.fatigue+7,0,100)})},
  {title:'休養日を作る',desc:'疲労が回復し、士気が整う',apply:s=>s.players.forEach(p=>{p.fatigue=clamp(p.fatigue-14,0,100);p.morale=clamp(p.morale+3,0,100)})}],
 [{title:'合同練習',desc:'パスと連携が伸びる',apply:s=>{s.synergy=clamp(s.synergy+6,0,100);s.players.forEach(p=>p.attrs[2]=clamp(p.attrs[2]+.5,0,99))}},
  {title:'個人面談',desc:'注目選手の士気とメンタルが上がる',apply:s=>s.focusIds.forEach(id=>{const p=player(id);p.morale=clamp(p.morale+10,0,100);p.attrs[5]=clamp(p.attrs[5]+.8,0,99)})}],
 [{title:'新しい戦術を試す',desc:'連携が上がるが、完成度は試合で試される',apply:s=>s.synergy=clamp(s.synergy+9,0,100)},
  {title:'基礎を徹底する',desc:'守備とリバウンドが少し伸びる',apply:s=>s.players.forEach(p=>{p.attrs[3]=clamp(p.attrs[3]+.5,0,99);p.attrs[4]=clamp(p.attrs[4]+.5,0,99)})}]
];
const PLAYER_TEMPLATES=[
 ['青井 奏','PG',3,4,'冷静な主将','司令塔',1,[58,62,78,64,42,76]],
 ['黒崎 蓮','SG',3,7,'鋭いエース','勝負強さ',0,[80,74,58,55,45,72]],
 ['森下 大地','C',3,10,'優しい大黒柱','ボックスアウト',4,[55,48,52,70,82,68]],
 ['日向 翔','PG',2,5,'明るい切り込み隊長','速攻フィニッシャー',1,[62,76,68,58,40,66]],
 ['白石 澪','SG',2,8,'静かなシューター','コーナーシューター',0,[78,55,60,52,38,70]],
 ['赤城 颯','SF',2,9,'元気な万能型','カットイン',1,[66,70,58,63,58,64]],
 ['岩田 剛','PF',3,11,'寡黙な守備職人','密着守備',3,[50,52,48,80,72,74]],
 ['藤原 悠','SF',1,12,'笑顔のムードメーカー','ワンタッチパス',2,[60,63,70,55,50,62]],
 ['高嶺 陸','PF',2,13,'負けず嫌いの柱','リムプロテクター',3,[58,60,50,74,76,70]],
 ['月島 凛','SG',1,14,'控えめな努力家','タフショット',0,[68,58,55,50,42,78]]
];
const OPPONENTS=[
 ['東雲高校','バランス型',52,'守備の寄りが遅い',null],
 ['港南高校','速攻型',55,'外角守備が甘い',2],
 ['蒼陵高校','外角型',60,'ゴール下が薄い',0],
 ['北星高校','高さ重視',62,'速い展開に弱い',1],
 ['緑丘高校','守備型',64,'得点源が限られる',null],
 ['翔陽高校','エース中心',67,'エース以外は不安定',3],
 ['東雲高校','バランス型',66,'守備の寄りが遅い',null],
 ['港南高校','速攻型',68,'外角守備が甘い',2],
 ['蒼陵高校','外角型',72,'ゴール下が薄い',0],
 ['北星高校','高さ重視',74,'速い展開に弱い',1],
 ['翔陽高校','エース中心',77,'エース以外は不安定',3],
 ['全国王者・帝陵','完成型',82,'弱点らしい弱点がない',3]
];
let tab='home',state=load()||newState(),match=null,raf=0,lastFrame=0,audioOn=false,audioCtx=null,bgmTimer=null;
function newState(){
 const players=PLAYER_TEMPLATES.map((t,i)=>({id:i,name:t[0],pos:t[1],grade:t[2],no:t[3],trait:t[4],skill:t[5],best:t[6],attrs:[...t[7]],pot:72+((i*7)%24),fatigue:12+(i%4)*4,morale:62+(i%5)*4,skillLv:1,skillXp:0,stats:{pts:0,reb:0,ast:0,stl:0,blk:0,games:0}}));
 return {version:1,season:1,week:1,phase:'prep',plan:'drive',intensity:2,focusIds:[0,1,2],eventChoice:null,trainedWeek:0,players,starters:[0,1,2,3,4],synergy:52,scoutBonus:0,records:[],log:['新シーズンが始まった。まずは今週の練習方針を決めよう。'],tutorialSeen:false};
}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));return s&&s.version===1&&Array.isArray(s.players)?s:null}catch{return null}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function player(id){return state.players.find(p=>p.id===id)}
function overall(p){return Math.round(p.attrs.reduce((a,b)=>a+b,0)/6)}
function opponent(){const o=OPPONENTS[Math.min(11,state.week-1)];return {name:o[0],style:o[1],power:o[2]+(state.season-1)*3,weak:o[3],ace:o[4]}}
function portrait(p,size=''){const col=p.id%5,row=Math.floor(p.id/5);return `<span class="portrait" style="background-image:url(${ASSETS.players});background-position:${col*25}% ${row*100}%;${size}"></span>`}
function rivalPortrait(index,size=''){if(index==null)return `<span class="portrait rival" style="background:linear-gradient(145deg,#284b52,#102c33);${size}"></span>`;const col=index%2,row=Math.floor(index/2);return `<span class="portrait rival" style="background-image:url(${ASSETS.rivals});background-position:${col*100}% ${row*100}%;${size}"></span>`}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._id);t._id=setTimeout(()=>t.classList.remove('show'),2600)}
function dialog(title,html){$('#sheet').innerHTML=`<h2>${title}</h2>${html}`;const d=$('#dialog');if(!d.open)d.showModal()}
function closeDialog(){$('#dialog').close()}
function render(){
 const nav=[['home','ホーム'],['players','選手'],['match','試合'],['records','記録']];
 $('#nav').innerHTML=nav.map(([id,label])=>`<button class="${tab===id?'on':''}" onclick="go('${id}')">${label}</button>`).join('');
 $('#main').innerHTML=tab==='home'?homeView():tab==='players'?playersView():tab==='match'?matchView():recordsView();
 if(tab==='match'&&match){if(match.current)updateFeed(match.current.events);drawMatch(performance.now())}
 save();
}
function go(next){if(match&&!match.finished&&next!=='match'){toast('試合中です。終了後に移動できます');return}tab=next;render()}
function checks(){
 const tired=state.players.filter(p=>p.fatigue>=55).length;
 const plan=PLANS.find(p=>p.id===state.plan);
 return [`第${state.week}週 / 全12週`,`次戦 ${opponent().name}`,`方針 ${plan.name}`,`連携 ${Math.round(state.synergy)}`,tired?`疲労気味 ${tired}人`:'疲労は問題なし'];
}
function homeView(){
 const opp=opponent(),events=EVENTS[(state.week-1)%EVENTS.length];
 const trained=state.trainedWeek===state.week;
 return `<section class="hero"><img src="${ASSETS.key}" alt=""><div class="hero-copy">
 <small>SEASON ${state.season} ・ WEEK ${state.week}</small>
 <h1>今週の判断が、<br>試合を変える。</h1>
 <p>練習方針、注目選手、週イベントを選んでから試合へ。やることは3つだけ。深さは、その選択の組み合わせにある。</p>
 <div class="checks">${checks().map(x=>`<span>${x}</span>`).join('')}</div>
 </div></section>
 <div class="grid">
 <section class="card"><h2>1. 練習方針</h2><p class="muted">相手は${opp.style}。弱点は「${opp.weak}」。</p>
 <div class="choices">${PLANS.map(p=>`<button class="choice ${state.plan===p.id?'selected':''}" onclick="setPlan('${p.id}')"><strong>${p.name}</strong><small>${p.desc}</small></button>`).join('')}</div>
 <h3>強度</h3><div class="choices">${[['1','軽め','疲労を抑える'],['2','標準','バランス'],['3','強め','伸びるが疲れる']].map(([v,n,d])=>`<button class="choice ${state.intensity==v?'selected':''}" onclick="setIntensity(${v})"><strong>${n}</strong><small>${d}</small></button>`).join('')}</div>
 <h3>2. 注目選手（3人まで）</h3><div class="focus-list">${state.players.map(p=>`<button class="${state.focusIds.includes(p.id)?'selected':''}" onclick="toggleFocus(${p.id})">${p.name.split(' ')[0]} ${p.pos}</button>`).join('')}</div>
 <h3>3. 今週の出来事</h3><div class="choices" style="grid-template-columns:1fr 1fr">${events.map((e,i)=>`<button class="choice ${state.eventChoice===i?'selected':''}" onclick="setEvent(${i})"><strong>${e.title}</strong><small>${e.desc}</small></button>`).join('')}</div>
 <button class="primary-action" onclick="startWeekMatch()"><small>今日やること</small><strong>${trained?'試合へ進む':'練習して試合へ'} →</strong></button>
 </section>
 <aside class="card"><h2>次戦スカウティング</h2>
 <div class="scout">${rivalPortrait(opp.ace)}<div><strong style="font-size:20px">${opp.name}</strong><div><span class="tag">${opp.style}</span><span class="tag">戦力 ${opp.power}</span></div><p class="muted">弱点：${opp.weak}<br>${state.week%4===0?'大会の試合。勝てばチームの士気が大きく上がる。':'練習試合でも、戦術の相性ははっきり出る。'}</p></div></div>
 <h3>先発5人</h3>${state.starters.map(id=>{const p=player(id);return `<div class="row"><span>${p.pos} ${p.name}</span><b>総合 ${overall(p)}</b></div>`}).join('')}
 <button style="width:100%;margin-top:10px" onclick="go('players')">選手と先発を調整</button>
 <h3>最近の記録</h3><div class="log">${state.log.slice(0,6).map(x=>`<div>${x}</div>`).join('')}</div>
 </aside></div>`;
}
function setPlan(id){state.plan=id;render()}
function setIntensity(v){state.intensity=v;render()}
function setEvent(i){state.eventChoice=i;render()}
function toggleFocus(id){
 if(state.focusIds.includes(id))state.focusIds=state.focusIds.filter(x=>x!==id);
 else if(state.focusIds.length<3)state.focusIds.push(id);
 else toast('注目選手は3人まで');
 render();
}
function applyTraining(){
 if(state.trainedWeek===state.week)return;
 const plan=PLANS.find(p=>p.id===state.plan),mult=[0,.75,1,1.35][state.intensity];
 const gains=[];
 for(const p of state.players){
   const focus=state.focusIds.includes(p.id)?1.8:1;
   for(const ai of plan.attrs){
     const room=clamp((p.pot-p.attrs[ai])/35,.25,1.4);
     const gain=1.15*mult*focus*room*(p.morale/75);
     p.attrs[ai]=clamp(p.attrs[ai]+gain,0,99);
     if(focus>1)gains.push(`${p.name.split(' ')[0]} ${ATTRS[ai]} +${gain.toFixed(1)}`);
   }
   p.fatigue=clamp(p.fatigue+plan.fatigue*mult-(plan.id==='condition'?0:4),0,100);
   p.morale=clamp(p.morale+(plan.id==='condition'?5:state.intensity===3?-2:1),0,100);
 }
 if(plan.synergy)state.synergy=clamp(state.synergy+4*mult,0,100);
 if(state.eventChoice!=null)EVENTS[(state.week-1)%EVENTS.length][state.eventChoice].apply(state);
 state.trainedWeek=state.week;
 state.log.unshift(`${plan.name}を実施。${gains.slice(0,4).join('、')}`);
}
function playersView(){
 return `<div class="row"><h1>選手</h1><span class="tag">先発 ${state.starters.length} / 5人</span></div>
 <p class="muted">能力は6つだけ。先発は5人ちょうどにすると試合へ進める。注目選手はホームで選ぶ。</p>
 <div class="players">${state.players.map(p=>`<section class="card player">${portrait(p)}<div>
 <div class="row"><h3>${p.name}</h3><b>総合 ${overall(p)}</b></div>
 <div><span class="tag">${p.pos}</span><span class="tag">${p.grade}年</span><span class="tag">#${p.no}</span><span class="tag">${p.skill} Lv${p.skillLv}</span></div>
 <p class="muted" style="margin:6px 0">${p.trait}／潜在 ${p.pot}／疲労 ${Math.round(p.fatigue)}／士気 ${Math.round(p.morale)}</p>
 <div class="attrs">${p.attrs.map((v,i)=>`<div class="attr">${ATTRS[i]}<b>${Math.round(v)}</b><div class="bar"><i style="width:${v}%"></i></div></div>`).join('')}</div>
 <button class="${state.starters.includes(p.id)?'selected':''}" onclick="toggleStarter(${p.id})">${state.starters.includes(p.id)?'先発中':'先発にする'}</button>
 </div></section>`).join('')}</div>`;
}
function toggleStarter(id){
 if(state.starters.includes(id))state.starters=state.starters.filter(x=>x!==id);
 else if(state.starters.length<5)state.starters.push(id);
 else toast('先発は5人まで。先に誰かを外して');
 render();
}
function recordsView(){
 const wins=state.records.filter(r=>r.score[0]>r.score[1]).length;
 return `<div class="row"><h1>記録</h1><b>${wins}勝 ${state.records.length-wins}敗</b></div>
 <div class="grid"><section class="card"><h2>試合結果</h2>${state.records.length?`<table><tr><th>週</th><th>相手</th><th>結果</th><th>スコア</th></tr>${state.records.map(r=>`<tr><td>${r.week}</td><td>${r.opp}</td><td>${r.score[0]>r.score[1]?'勝ち':'負け'}</td><td>${r.score.join(' - ')}</td></tr>`).join('')}</table>`:'<p class="muted">まだ試合記録はない。</p>'}</section>
 <section class="card"><h2>個人成績</h2><table><tr><th>選手</th><th>得点</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th></tr>${[...state.players].sort((a,b)=>b.stats.pts-a.stats.pts).map(p=>`<tr><td>${p.name}</td><td>${p.stats.pts}</td><td>${p.stats.reb}</td><td>${p.stats.ast}</td><td>${p.stats.stl}</td><td>${p.stats.blk}</td></tr>`).join('')}</table></section></div>`;
}

function startWeekMatch(){
 if(state.starters.length!==5){toast('先発を5人ちょうどにして');tab='players';render();return}
 applyTraining();
 const opp=opponent();
 match={opp,score:[0,0],poss:0,total:56,homeBall:true,onCourt:[...state.starters],energy:{},stats:{},log:[],tactic:{attack:'balance',defense:'man'},call:null,callLeft:0,clutch:2,timeout:2,speed:1,paused:false,finished:false,awaitingCall:false,current:null,startedAt:0,lastPlay:'試合開始'};
 for(const p of state.players){match.energy[p.id]=clamp(100-p.fatigue*.55,35,100);match.stats[p.id]={pts:0,reb:0,ast:0,stl:0,blk:0,min:0}}
 tab='match';preparePossession();render();sound('whistle');
}
function matchView(){
 if(!match)return `<section class="card"><h2>試合</h2><p class="muted">ホームで練習方針を決めてから試合へ進もう。</p><button class="primary" onclick="go('home')">ホームへ</button></section>`;
 const q=Math.min(4,Math.floor(match.poss/14)+1);
 return `<div class="scoreline"><span>北陵高校</span><span class="score">${match.score[0]} - ${match.score[1]}</span><span>${match.opp.name}　Q${q}</span></div>
 <div class="court-wrap"><canvas id="court" width="960" height="540"></canvas><div id="effectFeed"></div><div id="cutin" hidden></div></div>
 <div class="caption"><strong id="liveCall"></strong><span>${match.lastPlay}</span></div>
 ${match.awaitingCall?callPanel():''}
 <div class="controls">
  <button class="primary" onclick="togglePause()">${match.paused?'再開':'一時停止'}</button>
  <select aria-label="攻撃戦術" onchange="setTactic('attack',this.value)">${[['balance','攻撃：バランス'],['outside','攻撃：外を狙う'],['inside','攻撃：インサイド'],['ace','攻撃：エース中心']].map(([v,n])=>`<option value="${v}" ${match.tactic.attack===v?'selected':''}>${n}</option>`).join('')}</select>
  <select aria-label="守備戦術" onchange="setTactic('defense',this.value)">${[['man','守備：マンツーマン'],['press','守備：プレス'],['zone','守備：ゾーン'],['rebound','守備：リバウンド重視']].map(([v,n])=>`<option value="${v}" ${match.tactic.defense===v?'selected':''}>${n}</option>`).join('')}</select>
  <button onclick="useTimeout()" ${match.timeout<=0?'disabled':''}>タイムアウト ${match.timeout}</button>
  <button onclick="useClutch()" ${match.clutch<=0?'disabled':''}>勝負手 ${match.clutch}</button>
  <button onclick="autoSub()">交代</button>
  <select aria-label="速度" onchange="match.speed=+this.value">${[1,2,4].map(v=>`<option value="${v}" ${match.speed===v?'selected':''}>${v}倍</option>`).join('')}</select>
 </div>
 <section class="card" style="margin-top:12px"><h2>試合ログ</h2><div class="log">${match.log.slice(0,10).map(x=>`<div>${x}</div>`).join('')||'<div>まもなく開始</div>'}</div></section>`;
}
function callPanel(){
 const home=match.homeBall;
 const options=home?[['ace','エースに任せる','黒崎の得点力を上げる'],['outside','外を狙う','3Pの確率と得点が上がる'],['inside','インサイド勝負','ゴール下とリバウンドを強める']]
 :[['press','プレスで奪う','スティールを狙うが体力を消耗'],['zone','ゾーンで守る','相手の外角を抑える'],['rebound','リバウンド重視','相手のセカンドチャンスを消す']];
 return `<section class="card call-panel"><h2>要所の指示</h2><p class="muted">次の4ポゼッションに効く。</p><div class="choices">${options.map(([v,n,d])=>`<button class="choice" onclick="chooseCall('${v}')"><strong>${n}</strong><small>${d}</small></button>`).join('')}</div></section>`;
}
function chooseCall(v){match.call=v;match.callLeft=4;match.awaitingCall=false;match.paused=false;match.log.unshift(`指示：${v==='ace'?'エースに任せる':v==='outside'?'外を狙う':v==='inside'?'インサイド勝負':v==='press'?'プレスで奪う':v==='zone'?'ゾーンで守る':'リバウンド重視'}`);render()}
function setTactic(kind,v){match.tactic[kind]=v;toast('戦術を変更した')}
function togglePause(){match.paused=!match.paused;render()}
function useTimeout(){if(match.timeout<=0)return;match.timeout--;for(const id of match.onCourt)match.energy[id]=clamp(match.energy[id]+9,0,100);state.players.forEach(p=>p.morale=clamp(p.morale+2,0,100));match.log.unshift('タイムアウト。呼吸を整えた');sound('whistle');render()}
function useClutch(){if(match.clutch<=0)return;match.clutch--;match.call='clutch';match.callLeft=3;match.log.unshift('勝負手！次の攻防に集中する');sound('cheer');render()}
function autoSub(){
 const tired=[...match.onCourt].sort((a,b)=>match.energy[a]-match.energy[b])[0];
 const bench=state.players.filter(p=>!match.onCourt.includes(p.id)).sort((a,b)=>(overall(b)+match.energy[b]*.25)-(overall(a)+match.energy[a]*.25))[0];
 if(!bench)return;
 match.onCourt=match.onCourt.map(id=>id===tired?bench.id:id);
 match.log.unshift(`交代：${player(tired).name} → ${bench.name}`);
 render();
}
function teamPlayers(){return match.onCourt.map(player)}
function weightedPlayer(list,weight){let total=list.reduce((s,p)=>s+weight(p),0),r=Math.random()*total;for(const p of list){r-=weight(p);if(r<=0)return p}return list[list.length-1]}
function preparePossession(){
 if(!match||match.finished)return;
 if(match.poss>=match.total){finishMatch();return}
 if(match.poss>0&&match.poss%8===0&&!match.awaitingCall&&match.callLeft<=0){match.awaitingCall=true;match.paused=true}
 const home=match.homeBall,team=teamPlayers();
 const handler=weightedPlayer(team,p=>p.attrs[2]+p.attrs[1]*.6);
 let shooter=weightedPlayer(team,p=>p.attrs[0]*.7+p.attrs[1]*.7+p.morale*.15);
 if(match.tactic.attack==='ace'||match.call==='ace')shooter=player(1);
 const oppPower=match.opp.power;
 const events=[];
 let chance=home?.46:.44;
 const add=(name,value,p,kind='スキル')=>{chance+=value;if(Math.abs(value)>=.004)events.push({name,delta:Math.round(value*1000)/10,player:p,kind,home})};
 if(home){
   const skillAttr=(shooter.attrs[0]+shooter.attrs[1])/2;
   add('能力差',(skillAttr-oppPower)*.004,shooter,'判定');
   add('連携',(state.synergy-55)*.0016,handler,'戦術');
   add(shooter.skill,.018*shooter.skillLv,shooter);
   if(handler!==shooter)add(handler.skill,.012*handler.skillLv,handler);
   if(match.tactic.attack==='outside')add('外角戦術',shooter.attrs[0]>=68?.045:-.02,shooter,'戦術');
   if(match.tactic.attack==='inside')add('インサイド',team.reduce((s,p)=>s+p.attrs[4],0)/5>=58?.04:-.015,shooter,'戦術');
   if(match.tactic.attack==='ace')add('エース中心',.035,shooter,'戦術');
   if(match.call==='outside')add('指示：外を狙う',.05,shooter,'指示');
   if(match.call==='inside')add('指示：インサイド',.05,shooter,'指示');
   if(match.call==='clutch')add('勝負手',.075,shooter,'勝負手');
   add('疲労',-(100-match.energy[shooter.id])*.0007,shooter,'状態');
   if(state.scoutBonus)add('相手研究',state.scoutBonus*.008,handler,'準備');
 }else{
   const defender=weightedPlayer(team,p=>p.attrs[3]);
   add('相手の攻め',(oppPower-58)*.004,null,'相手');
   add(defender.skill,-.016*defender.skillLv,defender);
   if(match.tactic.defense==='press')add('プレス',-.035,defender,'戦術');
   if(match.tactic.defense==='zone')add('ゾーン',match.opp.style==='外角型'?-.05:-.02,defender,'戦術');
   if(match.tactic.defense==='rebound')add('リバウンド重視',-.025,defender,'戦術');
   if(match.call==='press')add('指示：プレス',-.055,defender,'指示');
   if(match.call==='zone')add('指示：ゾーン',-.05,defender,'指示');
   if(match.call==='clutch')add('勝負手',-.07,defender,'勝負手');
   match.currentDefender=defender;
 }
 chance=clamp(chance,.16,.82);
 const long=home?(match.tactic.attack==='outside'||match.call==='outside'?Math.random()<.72:Math.random()<.36):Math.random()<(match.opp.style==='外角型'?.52:.34);
 const stealChance=home?.055:(match.tactic.defense==='press'||match.call==='press'?.14:.07);
 const steal=Math.random()<stealChance;
 const made=!steal&&Math.random()<chance;
 const block=!steal&&!made&&Math.random()<(home?.07:.09);
 const reboundHome=!steal&&!made&&Math.random()<(home?.34:(match.tactic.defense==='rebound'||match.call==='rebound'?.24:.32));
 match.current={handler,shooter,chance,long,steal,made,block,reboundHome,events,points:made?(long?3:2):0,started:performance.now(),duration:2600};
 updateFeed(events);
}
function updateFeed(events){
 const feed=$('#effectFeed');if(!feed)return;
 feed.innerHTML=events.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,4).map(e=>`<span class="chip ${e.home?'':'away'}"><small>${e.kind}</small>${e.player?e.player.name.split(' ')[0]:match.opp.name}「${e.name}」<em>${e.delta>0?'＋':'−'}${Math.abs(e.delta)}</em></span>`).join('');
 const major=events.find(e=>e.kind==='勝負手'||Math.abs(e.delta)>=5);
 const cut=$('#cutin');
 if(cut&&major&&major.player){cut.hidden=false;cut.innerHTML=`${portrait(major.player)}<div><small>${major.kind}</small><strong>${major.name}</strong><span>${major.player.name}　${major.delta>0?'＋':'−'}${Math.abs(major.delta)}</span></div>`;setTimeout(()=>cut.hidden=true,1250)}
}
function resolvePossession(){
 const c=match.current,home=match.homeBall;
 for(const id of match.onCourt){match.energy[id]=clamp(match.energy[id]-rnd(1.2,2.4),0,100);match.stats[id].min+=1}
 if(c.steal){
   const thief=home?null:weightedPlayer(teamPlayers(),p=>p.attrs[3]);
   if(thief)match.stats[thief.id].stl++;
   match.lastPlay=home?`${match.opp.name}にボールを奪われた`:`${thief.name}がスティール！`;
   sound('steal');
 }else if(c.made){
   match.score[home?0:1]+=c.points;
   if(home){match.stats[c.shooter.id].pts+=c.points;if(c.handler!==c.shooter)match.stats[c.handler.id].ast++;c.shooter.skillXp+=2}
   match.lastPlay=`${home?c.shooter.name:match.opp.name} ${c.long?'3ポイント':'シュート'}成功 +${c.points}（成功確率 ${Math.round(c.chance*100)}%）`;
   sound('score');
 }else{
   if(c.block&&!home){const b=match.currentDefender;match.stats[b.id].blk++;match.lastPlay=`${b.name}がブロック！`}
   else match.lastPlay=`${home?c.shooter.name:match.opp.name}のシュートは外れた`;
   if(c.reboundHome){const r=weightedPlayer(teamPlayers(),p=>p.attrs[4]);match.stats[r.id].reb++;match.lastPlay+=`／${r.name}がリバウンド`}
   sound('miss');
 }
 match.log.unshift(match.lastPlay);
 if(match.callLeft>0&&--match.callLeft===0)match.call=null;
 match.poss++;
 match.homeBall=c.reboundHome?true:!home;
 if(match.poss>=match.total){finishMatch();return}
 preparePossession();render();
}
function finishMatch(){
 match.finished=true;match.paused=true;
 if(match.score[0]===match.score[1])match.score[Math.random()<.5?0:1]+=2;
 const win=match.score[0]>match.score[1];
 for(const p of state.players){
   const st=match.stats[p.id];
   p.stats.pts+=st.pts;p.stats.reb+=st.reb;p.stats.ast+=st.ast;p.stats.stl+=st.stl;p.stats.blk+=st.blk;p.stats.games++;
   p.fatigue=clamp(p.fatigue+match.onCourt.includes(p.id)?16:6,0,100);
   p.morale=clamp(p.morale+(win?7:-4),0,100);
   if(p.skillXp>=8){p.skillXp-=8;p.skillLv=Math.min(3,p.skillLv+1);state.log.unshift(`${p.name}「${p.skill}」がLv${p.skillLv}になった`)}
 }
 state.records.push({week:state.week,opp:match.opp.name,score:[...match.score]});
 state.log.unshift(`第${state.week}週 ${match.opp.name}戦 ${match.score.join('-')} ${win?'勝利':'敗北'}`);
 state.scoutBonus=0;state.eventChoice=null;
 const finishedWeek=state.week;
 if(state.week>=12){state.phase='seasonEnd'}
 else state.week++;
 save();
 dialog(win?'勝利！':'敗北',`<p style="font-size:28px"><strong>北陵 ${match.score[0]} - ${match.score[1]} ${match.opp.name}</strong></p>
 <p>${win?'戦術と育成が噛み合った。選手たちの士気が上がった。':'課題が見えた試合だった。次の練習方針で取り返そう。'}</p>
 <table><tr><th>選手</th><th>得点</th><th>REB</th><th>AST</th></tr>${teamPlayers().map(p=>`<tr><td>${p.name}</td><td>${match.stats[p.id].pts}</td><td>${match.stats[p.id].reb}</td><td>${match.stats[p.id].ast}</td></tr>`).join('')}</table>
 <div class="actions" style="margin-top:14px"><button class="primary" onclick="afterMatch()">${finishedWeek>=12?'シーズン結果へ':'次の週へ'}</button></div>`);
 sound(win?'cheer':'whistle');render();
}
function afterMatch(){
 closeDialog();
 if(state.phase==='seasonEnd'){
   const wins=state.records.filter(r=>r.score[0]>r.score[1]).length;
   dialog('シーズン終了',`<p style="font-size:24px"><strong>${wins}勝 ${state.records.length-wins}敗</strong></p><p>${wins>=10?'全国制覇！チームの歴史に残るシーズンになった。':wins>=7?'強豪の仲間入り。あと一歩で全国が見える。':wins>=4?'土台はできた。育成と戦術を磨いて次へ。':'悔しいシーズン。選手たちはまだ伸びる。'}</p><button class="primary" onclick="nextSeason()">次のシーズンへ</button>`);
 }else{tab='home';match=null;render()}
}
function nextSeason(){state.season++;state.week=1;state.phase='prep';state.trainedWeek=0;state.records=[];state.players.forEach(p=>{p.grade=Math.min(3,p.grade+1);p.fatigue=15;p.morale=clamp(p.morale+5,0,100)});match=null;closeDialog();tab='home';render()}

function drawMatch(now){
 const canvas=$('#court');if(!canvas||!match||!match.current)return;
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const c=match.current,elapsed=match.paused||match.awaitingCall?900:(now-c.started)*match.speed;
 const f=clamp(elapsed/c.duration,0,1);
 // court
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#c98d4e');grad.addColorStop(1,'#a96f35');
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=3;
 ctx.strokeRect(35,35,W-70,H-70);
 ctx.beginPath();ctx.moveTo(W/2,35);ctx.lineTo(W/2,H-35);ctx.stroke();
 ctx.beginPath();ctx.arc(W/2,H/2,72,0,Math.PI*2);ctx.stroke();
 for(const side of [0,1]){
   const x=side?W-35:35,dir=side?-1:1;
   ctx.strokeRect(side?W-215:35,H/2-92,180,184);
   ctx.beginPath();ctx.arc(x+dir*55,H/2,150,side?Math.PI/2:-Math.PI/2,side?Math.PI*1.5:Math.PI/2,side);ctx.stroke();
   ctx.fillStyle='#f4f4f4';ctx.fillRect(x+dir*28-4,H/2-42,8,84);
   ctx.strokeStyle='#d3542e';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x+dir*58,H/2,17,7,0,0,Math.PI*2);ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=3;
 }
 const home=match.homeBall,attackRight=home;
 const base=[[0.18,0.5],[0.34,0.22],[0.34,0.78],[0.52,0.34],[0.52,0.66]];
 const team=teamPlayers();
 const shooterIndex=Math.max(0,team.indexOf(c.shooter)),handlerIndex=Math.max(0,team.indexOf(c.handler));
 const pos=(i,offense)=>{
   let [x,y]=base[i];
   if(!offense){x=1-x;y=1-y}
   if(!attackRight)x=1-x;
   // spacing, cuts, help and rebound convergence
   const sway=Math.sin(now/420+i*1.7)*.012;
   y+=sway;
   if(offense&&i===shooterIndex){x+= (attackRight?1:-1)*.22*smooth(clamp((f-.35)/.4,0,1));y+=(.5-y)*.35*smooth(clamp((f-.35)/.4,0,1))}
   if(offense&&i!==shooterIndex&&i!==handlerIndex){x+=(attackRight?1:-1)*.05*Math.sin(f*Math.PI+i);y+=(y<.5?-1:1)*.035*Math.sin(f*Math.PI)}
   if(!offense){const target=base[shooterIndex];let tx=attackRight?target[0]+.2:1-(target[0]+.2);x+=(tx-x)*.22*smooth(clamp((f-.45)/.35,0,1));y+=(.5-y)*.12*smooth(clamp((f-.45)/.35,0,1))}
   if(f>.82){x+=(attackRight?.88:.12-x)*.28;y+=(.5-y)*.3}
   return {x:x*W,y:y*H};
 };
 function smooth(v){return v*v*(3-2*v)}
 const offensePos=base.map((_,i)=>pos(i,true)),defensePos=base.map((_,i)=>pos(i,false));
 // pass / drive traces
 ctx.save();ctx.setLineDash([8,7]);ctx.lineWidth=3;ctx.strokeStyle='rgba(255,244,190,.85)';
 ctx.beginPath();ctx.moveTo(offensePos[handlerIndex].x,offensePos[handlerIndex].y-28);
 ctx.quadraticCurveTo((offensePos[handlerIndex].x+offensePos[shooterIndex].x)/2,Math.min(offensePos[handlerIndex].y,offensePos[shooterIndex].y)-70,offensePos[shooterIndex].x,offensePos[shooterIndex].y-28);ctx.stroke();
 ctx.restore();
 const drawPlayer=(p,pt,isHome,i)=>{
   const run=Math.sin(now/95+i*2.1)*5,jump=f>.68&&f<.9&&((isHome&&i===shooterIndex)||(!isHome&&c.block&&i===shooterIndex))?Math.sin((f-.68)/.22*Math.PI)*26:0;
   const y=pt.y-jump;
   ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(pt.x,pt.y+8,24,7,0,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#263238';ctx.lineWidth=7;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(pt.x,y-28);ctx.lineTo(pt.x-13,y+4+run);ctx.moveTo(pt.x,y-28);ctx.lineTo(pt.x+14,y+4-run);ctx.stroke();
   ctx.fillStyle=isHome?'#0b4f57':'#f2eee4';ctx.strokeStyle=isHome?'#dcf46f':'#a83c2a';ctx.lineWidth=3;
   ctx.beginPath();ctx.roundRect(pt.x-17,y-62,34,40,9);ctx.fill();ctx.stroke();
   ctx.fillStyle=isHome?'#fff':'#7a2d20';ctx.font='bold 17px Arial';ctx.textAlign='center';ctx.fillText(p?p.no:i+4,pt.x,y-36);
   ctx.strokeStyle='#8a5a3b';ctx.lineWidth=6;
   const arm=f>.6&&isHome&&i===shooterIndex?-34:10;
   ctx.beginPath();ctx.moveTo(pt.x-14,y-54);ctx.lineTo(pt.x-28,y-34+arm*.4);ctx.moveTo(pt.x+14,y-54);ctx.lineTo(pt.x+28,y-34+arm);ctx.stroke();
   ctx.fillStyle='#f0bd93';ctx.beginPath();ctx.arc(pt.x,y-76,14,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=['#1d1d1d','#4a2d1d','#5b3a24','#222','#222','#222','#333','#3a2a20','#222','#2b211d'][p?p.id:i];
   ctx.beginPath();ctx.arc(pt.x,y-82,14,Math.PI,Math.PI*2);ctx.fill();
   if(isHome&&p&&(i===shooterIndex||i===handlerIndex)){
     ctx.font='bold 13px sans-serif';const label=p.name.split(' ')[0],w=ctx.measureText(label).width+14;
     ctx.fillStyle='rgba(8,45,43,.92)';ctx.beginPath();ctx.roundRect(pt.x-w/2,y-112,w,21,6);ctx.fill();
     ctx.fillStyle='#fffbe9';ctx.fillText(label,pt.x,y-97);
   }
 };
 const all=[...defensePos.map((pt,i)=>({pt,i,home:!home,p:home?null:team[i]})),...offensePos.map((pt,i)=>({pt,i,home, p:home?team[i]:null}))].sort((a,b)=>a.pt.y-b.pt.y);
 for(const o of all)drawPlayer(o.p,o.pt,o.home,o.i);
 // ball
 let ball;
 const rim={x:attackRight?W-93:93,y:H/2-8};
 if(f<.38){const p=offensePos[handlerIndex];ball={x:p.x+(attackRight?24:-24),y:p.y-24+Math.abs(Math.sin(now/110))*18}}
 else if(f<.62){const a=offensePos[handlerIndex],b=offensePos[shooterIndex],u=smooth((f-.38)/.24);ball={x:a.x+(b.x-a.x)*u,y:a.y-42+(b.y-a.y)*u-Math.sin(u*Math.PI)*46}}
 else if(f<.9){const a=offensePos[shooterIndex],u=smooth((f-.62)/.28);ball={x:a.x+(rim.x-a.x)*u,y:a.y-92+(rim.y-a.y+92)*u-Math.sin(u*Math.PI)*(c.long?95:58)}}
 else ball={x:rim.x+(c.made?0:(attackRight?-34:34)),y:rim.y+(c.made?44:26)};
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(ball.x,H*.82,15,5,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#e07a35';ctx.strokeStyle='#7a3b1d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ball.x,ball.y,14,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(ball.x-14,ball.y);ctx.lineTo(ball.x+14,ball.y);ctx.moveTo(ball.x,ball.y-14);ctx.lineTo(ball.x,ball.y+14);ctx.stroke();
 const live=$('#liveCall');
 if(live)live.textContent=match.awaitingCall?'要所の指示を選んでください':f<.38?`${home?c.handler.name:match.opp.name}がボールを運ぶ`:f<.62?`${home?c.handler.name+'から'+c.shooter.name+'へ':match.opp.name+'が展開'}`:f<.9?`${home?c.shooter.name:match.opp.name}のシュート`:match.lastPlay;
 if(!match.paused&&!match.awaitingCall&&f>=1)resolvePossession();
}
function loop(now){
 if(tab==='match'&&match&&!match.finished)drawMatch(now);
 raf=requestAnimationFrame(loop);
}
function ensureAudio(){
 if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
 if(audioCtx.state==='suspended')audioCtx.resume();
}
function tone(freq,dur=.12,type='sine',gain=.05,delay=0){
 if(!audioOn)return;ensureAudio();
 const t=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain();
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+dur);
}
function sound(kind){
 if(!audioOn)return;
 if(kind==='whistle'){tone(2100,.16,'square',.025);tone(2100,.12,'square',.02,.18)}
 else if(kind==='score'){tone(660,.1,'triangle',.05);tone(880,.14,'triangle',.05,.09)}
 else if(kind==='cheer'){[523,659,784,1046].forEach((f,i)=>tone(f,.18,'triangle',.045,i*.09))}
 else if(kind==='steal')tone(980,.09,'square',.03);
 else tone(240,.08,'sine',.025);
}
function toggleAudio(){
 audioOn=!audioOn;$('#soundBtn').textContent=audioOn?'♫ 音ON':'♪ 音';
 if(audioOn){ensureAudio();let step=0;const notes=[262,330,392,330,294,370,440,370];
   bgmTimer=setInterval(()=>{if(tab!=='match')tone(notes[step++%notes.length],.32,'triangle',.018)},420);
 }else clearInterval(bgmTimer);
}
function settings(){
 dialog('保存と設定',`<p class="muted">新版のセーブはこのブラウザに自動保存されます。旧コートサイドのセーブとは別です。</p>
 <div class="controls"><button onclick="tutorial()">はじめ方</button><button onclick="exportSave()">セーブを書き出す</button><label class="button-like"><button onclick="document.querySelector('#importFile').click()">セーブを復元</button></label></div>
 <input id="importFile" type="file" accept=".json,application/json" hidden onchange="importSave(this.files[0])">
 <p><button onclick="resetGame()" style="color:var(--red)">最初から始める</button></p>`);
}
function exportSave(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='new-courtside-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function importSave(file){
 if(!file)return;
 try{const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.players)||data.players.length!==10)throw Error();
 if(!confirm('現在の進行状況を置き換えますか？'))return;
 state=data;match=null;tab='home';closeDialog();render();toast('セーブを復元した');
 }catch{toast('このセーブは読み込めない')}
}
function resetGame(){if(!confirm('新版の進行状況を消して最初から始めますか？'))return;localStorage.removeItem(KEY);state=newState();match=null;tab='home';closeDialog();render();tutorial()}
function tutorial(){
 dialog('はじめ方',`<ol style="line-height:1.9">
 <li>ホームで練習方針、注目選手、今週の出来事を選ぶ</li>
 <li>選手画面で先発5人を決める</li>
 <li>試合では戦術、交代、タイムアウト、勝負手を使う</li>
 <li>要所ではプレイ指示を選ぶ。スキル補正はコート上に表示される</li>
 <li>記録で結果と個人成績を振り返る</li></ol>
 <button class="primary" onclick="state.tutorialSeen=true;save();closeDialog()">はじめる</button>`);
}
$('#soundBtn').onclick=toggleAudio;
$('#menuBtn').onclick=settings;
render();
requestAnimationFrame(loop);
if(!state.tutorialSeen)tutorial();
