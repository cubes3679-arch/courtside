'use strict';
const POS=['PG','SG','SF','PF','C'], ATTR=['3ポイント','ミドル','レイアップ','パス','ハンドリング','対人守備','リバウンド','スタミナ','フリースロー','スピード','ジャンプ','判断力','ブロック'], ROLE=['バランス','攻撃の起点','得点役','守備役'], POLICY=['バランス','主力中心','控えも積極起用'];
const CARDS=[['シュート','◎','#b35331',[0,1]],['速攻','↗','#2f8293',[2,3,9]],['守備','◇','#5668a0',[5,6,12]],['走り込み','≋','#377e5d',[7,9]],['休養','☾','#92723f',[]],['スカウト','⌖','#795586',[]],['コーチに一任','✦','#557b85',[]],['集中準備','×2','#a14363',[]],['連係練習','⇄','#206d74',[3,11]]];
const KEY='courtside.hokuryo.v1',pick=a=>a[Math.floor(Math.random()*a.length)],rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),grade=n=>n>=90?'S':n>=80?'A':n>=70?'B':n>=60?'C':n>=50?'D':n>=40?'E':n>=30?'F':'G',fmt=n=>Math.floor(n),avg=a=>a.reduce((a,b)=>a+b,0)/a.length;
const $=s=>document.querySelector(s), btn=(label,fn,cls='')=>'<button class="'+cls+'" onclick="'+fn+'">'+label+'</button>',options=(a,v)=>a.map((x,i)=>'<option value="'+i+'" '+(i===v?'selected':'')+'>'+x+'</option>').join(''),fullname=p=>p.last+' '+p.first;
const date=d=>new Date(Date.UTC(2025,3,d+1)),md=d=>(date(d).getUTCMonth()+1)+'/'+date(d).getUTCDate(), dayName=d=>'日月火水木金土'[date(d).getUTCDay()],absolute=()=>365*(s.year-1)+s.day;
let s,tab='練習',selectedPlayerId=0,card=-1,rosterGroup=0,archiveFilter='全大会',gradeFilter='全学年',selectedRecord=-1,hitboxes=[],elapsed=0,lastFrame=0,toastId,skillNotices=[];
function toast(t){$('#toast').textContent=t;$('#toast').className='show';clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').className='',2400)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s))}catch{toast('端末に保存できません。設定からバックアップしてください')}}
function player(g,slot,base,register=true){let n=namePlayer(s.used,s.roster.slice(-15));if(register)s.used.push(n.last+n.first);let p={...n,id:s.seq++,g,no:4+slot,pos:slot%5,sub:(slot%5+pick([1,1,4,4,2]))%5,subSkill:rnd(45,90),h:[169,174,179,184,189][slot%5]+rnd(-5,6),a:ATTR.map(()=>clamp(base+rnd(-12,12),22,92)),pot:rnd(47,94),tal:rnd(0,ATTR.length-1),fat:0,task:-1,convert:-1,convXP:0,role:0,badges:Array(18).fill(0),bx:Array(18).fill(0),hbase:0,days:0};p.hbase=p.h;p.a[[3,0,2,5,6][p.pos]]+=5;p.a=p.a.map(v=>Math.min(v,99));if(Math.random()<.25)p.badges[rnd(0,11)]=1;return p}
// Legacy players had the same match adjustment as 80% proficiency.
function positionSkill(p,slot) {
  if (slot===p.pos) return 100;
  if (slot!==p.sub) return 0;
  return Number.isFinite(p.subSkill) ? clamp(p.subSkill,0,100) : 80;
}
function developPosition(p,slot,amount) {
  if (slot===p.sub && slot!==p.pos) {
    const old=positionSkill(p,slot);
    p.subSkill=Math.min(100,old+amount);
    if (old<100 && p.subSkill===100) log(fullname(p)+' が '+POS[slot]+' の練度100％に到達');
  } else if (slot>=0 && slot===p.convert && slot!==p.pos) {
    p.convXP+=amount;
    if (p.convXP>=40) {
      p.sub=slot;
      p.subSkill=50;
      p.convert=-1;
      p.convXP=0;
      log(fullname(p)+' が '+POS[slot]+' を練度50％で習得');
    }
  }
}
function gradeBadge(value) {
  const rank=grade(value);
  return '<b class="grade rank-'+rank+'">'+rank+'</b>';
}
function addClassPlayers(year,base,rare=false) {
  const count=rnd(3,7);
  for(let i=0;i<count;i++) s.roster.push(player(year,rnd(0,4),rare && i===0?65:base));
}
function overall(p){return Math.round((avg(p.a)*2+p.a[[3,0,2,5,6][p.pos]])/3)}
function drawCard(type){
  if(type===undefined){
    type=pick([0,0,0,1,1,1,2,2,2,3,3,4,4,5,6,6,7,7,8,8]);
    if(type===5&&s.hand.some(c=>c.type===5))type=8;
    if(type===7&&(s.boost||s.hand.some(c=>c.type===7)))type=pick([0,1,2,3,8]);
  }
  return {type,n:type===5||type===7?1:rnd(1,4)};
}
const practiceCard=type=>type<4||type===6||type===8;
function chemistry(a,b){
  if(!a||!b||a.id===b.id)return 0;
  return a.links?.[b.id]||0;
}
function bond(a,b,n){
  if(!a||!b||a.id===b.id)return;
  const value=Math.min(100,chemistry(a,b)+n);
  (a.links??={})[b.id]=value;
  (b.links??={})[a.id]=value;
}
function practicePairs(multiplier){
  const starters=s.line.map(id=>s.roster.find(p=>p.id===id));
  starters.forEach((p,i)=>starters.slice(i+1).forEach(q=>bond(p,q,2*multiplier)));
}

function schedule(){return [{d:5,t:'練習試合',round:0},{d:50,t:'夏の県予選',round:1},{d:153,t:'練習試合',round:0},{d:200,t:'冬の県予選',round:1},{d:305,t:'新人大会',round:1}]}
function newGame(){s={v:1,year:1,day:0,seq:1,used:[],roster:[],alumni:[],hand:[0,1,8,7,4].map(drawCard),calendar:schedule(),records:[],rep:0,log:['4月1日　北陵高校バスケ部に着任。'],pool:[],signed:[],line:[],policy:0,match:null,due:null,meet:[],scout:false};for(let g=3;g>=1;g--)addClassPlayers(g,34+g*4);numbers();autoLine();pool();save()}
function numbers(){portraits27();let n=4;for(const p of s.roster){while(club().retired.includes(n))n++;p.no=n++}}
function autoLine(){let ids=[];for(let i=0;i<5;i++){let eligible=s.roster.filter(p=>!ids.includes(p.id));if(eligible.length)ids.push(eligible.sort((a,b)=>fit(b,i)-fit(a,i))[0].id)}s.line=ids}
function fit(p,i){return overall(p)+(-5+14*positionSkill(p,i)/100)-p.fat*.2}
function pool(){s.pool=Array.from({length:6},(_,i)=>{let p=player(1,rnd(0,4),37+rnd(0,10)+Math.min(s.rep,16));return {...p,local:i<4,preference:i%3,seen:false,answered:''}})}
function log(t){s.log.unshift(md(s.day)+'　'+t);s.log=s.log.slice(0,24)}
function nextEvent(){return s.calendar.filter(e=>e.d>s.day).sort((a,b)=>a.d-b.d)[0]}
const clinics={36:'映像研究会',105:'シュートクリニック',188:'リバウンド講習',278:'速攻連係練習'};
function eventIcon(ev){if(!ev)return '';if(chapters.some(c=>c[1]===ev))return '📖';if(typeof ev==='object')return ev.round===3?'🏆':'🏀';return ({合同練習:'🤝',OB指導:'📋',映像研究会:'🎬',シュートクリニック:'🎯',リバウンド講習:'👐',速攻連係練習:'⚡'})[ev]||''}
function matchName(e){return (rivalGame(e)?'蒼陵戦・':'')+e.t+(['',' 1回戦',' 準決勝',' 決勝'][e.round]||'')}
function stopDay(n){
  const game=nextEvent();
  const dates=[365,s.day+n,...Array.from({length:n},(_,j)=>s.day+j+1).filter(d=>bonus(d)),...chapters.map(c=>c[0]).filter(d=>d>s.day),...Object.keys(clinics).map(Number).filter(d=>d>s.day)];
  if(game){dates.push(game.d);if(game.d-7>s.day)dates.push(game.d-7)}
  return Math.min(...dates);
}
function matchNotice(){
  const e=s.due||nextEvent();if(!e)return '';
  const days=e.d-s.day;
  return days>=0&&days<=7?eventIcon(e)+' '+matchName(e)+(days?'まであと'+days+'日':'　試合当日'):'';
}
function bonus(d){if(clinics[d])return clinics[d];return d>0&&(d%17===7||d%23===13)?(d%17===7?'OB指導':'合同練習'):''}
const skillCaps=[2,3,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],skillCosts=[8,6,11,10,14,9,8,9,7,8,10,9,1,1,1,1,1,1];
const skillTips=['コーナーからの3Pを決める','第4Q以降の残り2分で得点する','パス練習や味方の得点につながるパス','ブロックを決める','リバウンドを取る','速攻で得点する','スティール成功で奪取率アップ','アイソで得点して突破の精度アップ','スクリーンで味方の得点を助けて成功率アップ','カットで得点して裏への抜け出しを強化','守備練習で対面の成功率を下げる','連係練習でキックアウトの精度アップ'];
function skillBook(id,page=0){
  const p=s.roster.find(x=>x.id===id);
  const pairs=s.roster.filter(x=>x!==p).sort((a,b)=>chemistry(p,b)-chemistry(p,a));
  const entries=badgeNames(p).map((name,i)=>{
    if(i>=12||Math.floor(i/6)!==page)return "";
    const cost=skillCosts[i]*(1+p.badges[i]);
    const progress=p.badges[i]>=skillCaps[i]?'習得完了':Math.floor(100*p.bx[i]/cost)+'%';
    return '<div class="skill-note"><b>'+name+'　'+progress+'</b><small>'+skillTips[i]+'</small></div>';
  }).join('');
  const tabs=['スキル 1/2','スキル 2/2','コンビ練度','試合目標'].map((title,i)=>btn(title,'skillBook('+id+','+i+')',page===i?'primary':'')).join(' ');
  const partners='<p>先発で連係練習、またはパスからの得点で上昇。受け手のシュートに最大＋5pt。</p><div class="partners">'+pairs.map(x=>'<span>'+fullname(x)+' '+Math.floor(chemistry(p,x))+'%</span>').join('')+'</div>';
  dialog(fullname(p)+' のスキル',tabs+(page===3?goalPicker(p):page===2?partners:'<p>次の段階までの進捗</p><div class="skill-book">'+entries+'</div>'));
}
function threshold(p,i,points){if(p.badges[i]>=skillCaps[i])return;p.bx[i]+=points;let cap=skillCaps[i],threshold=skillCosts[i]*(1+p.badges[i]);if(p.bx[i]>=threshold&&p.badges[i]<cap){p.bx[i]=0;p.badges[i]++;const name=badgeNames(p)[i];log(fullname(p)+' が「'+name+'」を習得');if(s.match)skillNotices.push(fullname(p)+'「'+name+'」習得！')}}
function badgeNames(p){return ['コーナーシューター'+(['','○','◎'][p.badges[0]]),'勝負強さ '+(['','C','B','A'][p.badges[1]]),'ワンタッチパス',...['リムプロテクター','ボックスアウト','速攻フィニッシャー','パスカット','ドライブ巧者','スクリーン職人','カットイン','密着守備','キックアウト',...challenges.map(c=>c[0])].map((name,i)=>name+(['','○','◎'][p.badges[i+3]||0]))]}
function growth(p,i,n){let before=Math.floor(p.a[i]);p.a[i]=Math.min(99,p.a[i]+n*.55*(p.form==="成長の壁"?.4:1)*(1+(i<3?club().lv[0]:[7,9,10].includes(i)?club().lv[1]:0)*.05)*(seedOf(p)%6===5?1.06:1)*Math.pow(clamp((100-p.a[i])/60,.035,1),1.65)*(.5+p.pot/100)*(p.tal===i?1.5:1)*(1-p.fat/160));if(before!==Math.floor(p.a[i])&&grade(before)!==grade(p.a[i]))log(fullname(p)+'　'+ATTR[i]+' '+grade(before)+' → '+grade(p.a[i]))}
const skillGroups=[
  {name:'得点',indices:[0,1,2,8]},
  {name:'展開',indices:[3,4,11]},
  {name:'守備',indices:[5,6,12]},
  {name:'身体',indices:[7,9,10]}
];
function migrateAbilities(data) {
  for(const group of [data.roster,data.alumni,data.signed,data.pool,data.match?.away,data.story?.rival?[data.story.rival]:[]]){
    for(const p of group||[]){
      if(p.a.length===12)p.a.push(Math.round((p.a[5]+p.a[10])/2));
      for(const key of ['badges','bx'])while(p[key].length<18)p[key].push(0);
    }
  }
}
function personalGrowth(p,amount) {
  if(p.task>=0){growth(p,p.task,amount);return p.task}
  const available=ATTR.map((_,i)=>i).filter(i=>p.a[i]<99);
  if(!available.length)return -1;
  if(p.task===-2){
    for(const i of available)growth(p,i,amount/available.length);
    return -2;
  }
  const selected=weighted(available,i=>(100-p.a[i])*(i===p.tal?3:1));
  growth(p,selected,amount);
  return selected;
}
function train(type,multiplier=1){if(type===7)return;if(type===8)practicePairs(multiplier);for(const p of s.roster){p.days++;if(type===4){p.fat=Math.max(0,p.fat-14-club().lv[2]*2);continue}p.fat=clamp(p.fat+(type===3?3:-1),0,85);let actual=type===6?rnd(0,3):type;if(actual<4||actual===8)for(const i of CARDS[actual][3])growth(p,i,.22*multiplier);
if(actual===2)threshold(p,10,.12*multiplier);
if(actual===8)threshold(p,11,.16*multiplier);
const i=personalGrowth(p,.18*multiplier);if(i===0)threshold(p,0,.17*multiplier);if(i===3)threshold(p,2,.14*multiplier);if(p.convert>=0)developPosition(p,p.convert,multiplier);if(p.days===24)log('コーチ「'+p.last+'は'+ATTR[p.tal]+'の伸びがいい」')}}
function advanceCard(limit=365){lineUndo=null;if(seasonStory().pending!=null)return storyView();if(card<0||s.match||s.due||s.meet.length||s.scout||s.lesson)return;let c=s.hand[card],end=Math.min(limit,stopDay(c.n));const boost=s.boost&&practiceCard(c.type);
for(;s.day<end;){s.day++;s.result26=null;day26(c.type);clubDay();train(c.type,boost?2:1)}
if(boost)s.boost=false;
if(c.type===7)s.boost=true;
log(CARDS[c.type][0]+'を実施'+(boost?'　練習効率2倍':c.type===7?'　次の練習が2倍':''));
let b=bonus(s.day);if(b){s.lesson=b;log(b+'の日。指導を受ける部員を選択')}s.hand[card]=drawCard();card=-1;if(c.type===5)s.scout=true;if(s.day===365)newYear();else{s.due=s.calendar.find(e=>e.d===s.day)||null}const chapter=chapters.findIndex(x=>x[0]===s.day);
if(chapter>=0)seasonStory().pending=chapter;
save();render();if(chapter>=0)storyView();else if(s.scout)scoutDialog();else if(matchNotice())toast(matchNotice())}
function newYear(){nationalTeams();s.prep26=null;schools();s.roster.filter(p=>p.g===3).forEach(graduate);club().trust=0;club().cap=null;for(const p of s.roster)p.met=false;s.alumni.push(...s.roster.filter(p=>p.g===3));s.roster=s.roster.filter(p=>p.g<3);s.roster.forEach(p=>{p.g++;p.h+=rnd(0,4);p.fat=0});s.year++;s.day=0;let rare=Math.random()<.03;addClassPlayers(1,36+Math.min(s.rep,15),rare);s.roster.push(...s.signed);s.signed=[];s.calendar=schedule();s.due=null;s.scout=false;numbers();autoLine();pool();log('新年度。新入部員が合流した')}
function retirement(winter){let seniors=s.roster.filter(p=>p.g===3);if(winter){seniors.forEach(graduate);s.alumni.push(...seniors);s.roster=s.roster.filter(p=>p.g<3);autoLine();log('3年生が引退');return}s.meet=seniors.filter(()=>Math.random()<.58).map(p=>p.id);log('夏の大会終了。3年生が進路を決める')}
function interview(ask){let id=s.meet.shift(),p=s.roster.find(p=>p.id===id);if(!p)return;if(ask&&Math.random()<.55)log(fullname(p)+' は冬まで続けると決意');else{graduate(p);s.roster=s.roster.filter(x=>x.id!==id);s.alumni.push(p);log(fullname(p)+' が引退')}autoLine();save();render()}
function dialog(title,body){$('#sheet').innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('閉じる','closeDialog()')+'</div>'+body;if(!$('#dialog').open)openSheet();arrangeDialog(title)}
function openSheet(){
  const sheet=$('#dialog');
  $('header').inert=true;
  $('#app').inert=true;
  sheet.show();
}
$('#dialog').addEventListener('close',()=>{if($('#dialog').open)return;$('header').inert=false;$('#app').inert=false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#dialog').open)closeDialog()});
function closeDialog(){$('#dialog').close()}
const prefs=['地元志向','強豪志望','出場機会重視'];
function scoutDialog(){if(s.scout!==true)return inspect(s.scout);let can=s.pool.filter(p=>!p.answered&&(p.local||s.rep>=4));dialog('スカウト先を選ぶ',can.map(p=>'<div class="line row"><span><b>'+fullname(p)+'</b>　'+POS[p.pos]+'　'+(p.local?'県内':'県外')+'<br><small>'+prefs[p.preference]+' ／ '+ATTR[p.a.indexOf(Math.max(...p.a))]+'が評判</small></span>'+btn('視察','inspect('+p.id+')')+'</div>').join('')+btn('今回は見送る','endScout()'))}
function inspect(id){if(!s.scout)return;let p=s.pool.find(p=>p.id===id);if(s.scout!==true&&s.scout!==id)return inspect(s.scout);s.scout=id;p.seen=true;save();dialog('視察報告',detail(p,false)+btn('入部を誘う','invite('+id+')','primary')+' '+btn('見送る','endScout()'))}
function invite(id){if(s.scout!==id)return;let p=s.pool.find(x=>x.id===id);let chance=[.78,.22+s.rep*.035,.63][p.preference];p.answered=Math.random()<chance?'入部内定':'辞退';if(p.answered==='入部内定')s.signed.push(p);log(fullname(p)+'　'+p.answered);endScout();toast(p.last+'：'+p.answered)}
function endScout(){s.scout=false;save();closeDialog();render()}
const rivals=['南岡商業','白森工業','東峰高校','青葉学院','城西高校','明成学園','海陵高校','桜台高校'];
function opponent(e){const idx=eliteIndex(rivalName(e));if(idx>=0)return elite[idx][5]+4;let base=e.t.includes('全国')?65:e.t==='練習試合'?43:40;return base+Math.max(0,e.round-1)*4+((s.year*3+e.d)%9)-4}
function canSkip(){if(!s.due)return false;let starters=s.line.map((id,i)=>fit(s.roster.find(p=>p.id===id),i)-6);let bench=s.roster.filter(p=>!s.line.includes(p.id)).map(p=>overall(p)-p.fat*.2).sort((a,b)=>b-a).slice(0,4);let strength=avg(starters)*.82+(bench.length?avg(bench):avg(starters))*.18;return strength>=opponent(s.due)+16}
function weighted(a,weight){let weights=a.map(x=>Math.max(.01,weight(x))),r=Math.random()*weights.reduce((a,b)=>a+b,0);return a.find((x,i)=>(r-=weights[i])<=0)??a.at(-1)}
function stat(){return {sec:0,pts:0,reb:0,orb:0,blk:0,stl:0,ast:0,fg:0,fga:0,three:0,ta:0}}
function startMatch(skip=false){lineUndo=null;if(seasonStory().pending!=null)return storyView();if(!s.due||s.match||s.lesson||s.scout||s.meet.length||skip&&!canSkip())return;let e=s.due,away=versus(e);rivalLineup(e,away);let all=[...s.roster,...away],stats={},energy={};for(let p of all){stats[p.id]=stat();energy[p.id]=100-p.fat*.55}let m=s.match={e,away,name:rivalName(e),on:[...s.line],off:away.slice(0,5).map(p=>p.id),stats,energy,score:[0,0],q:1,clock:600,homeBall:true,turn:0,speed:1,paused:true,msg:'試合開始。作戦を決めてティップオフ。',attack:0,def:0,mark:null,targetId:null,selected:null,queued:null,timeouts:3,toReq:false,slow:false,lastStop:-99,subReq:null,goalAnnounced:[],effectEvents:[],shotPreview:null};
  m.ready26=[...preparation().points];
  const study=preparation().study;if(study!=null&&study===eliteIndex(m.name)&&m.ready26[counter27[study]]>=2)m.counter27=study;
  m.plan26=preparation().pick;
  if(m.ready26[m.plan26]){m.scheme=[1,5,0][m.plan26];m.attack=[0,1,0][m.plan26];m.def=m.plan26===2?2:0}
  m.starters=[...m.on,...m.off];m.zoneEnd=0;
  const last=s.records.find(r=>r.opp===m.name);
  m.rematch=last?'前回 '+last.score.join(' 対 ')+(last.score[0]<last.score[1]?'　雪辱戦':''):'';
  m.friend=m.away.find(x=>s.roster.some(y=>seedOf(y)%127===seedOf(x)%127&&y.g===x.g))?.id||null;
  m.storyBonus=seasonStory().bonus;seasonStory().bonus=null;
  m.duel=rivalGame(e);
  if(m.storyBonus)m.msg='次戦の効果　'+m.storyBonus.label;
  plan();elapsed=0;tab='試合';save();if(skip){while(s.match){m.paused=false;finishPossession(true)}tab='記録'}render();if(!skip){if(m.duel)duelIntro(m);else road27()}}
function five(home){let m=s.match,team=home?s.roster:m.away;return (home?m.on:m.off).map(id=>team.find(p=>p.id===id))}
function opponentRead(m){
  const shots=m.recentShots||[];
  if(shots.length<5)return '標準守備';
  const outside=shots.filter(Boolean).length;
  return outside>=5?'外を警戒':outside<=1?'中を固める':'標準守備';
}
function endgame(m){
  const side=m.homeBall?0:1;
  const gap=m.score[side]-m.score[1-side];
  if(m.q<4||m.clock>60)return '';
  if(gap<0)return '早攻め';
  return gap>0?'時間を使う':'同点';
}
function plan(){let m=s.match,team=five(m.homeBall);let handler=weighted(team,p=>p.a[3]+p.a[4]+p.a[11]*.5+(p.role===1?100:0));let target=team.find(p=>m.homeBall&&p.id===m.targetId)||weighted(team,p=>p.a[2]+p.a[0]+(p.role===2?90:0)+(m.homeBall&&p.id===m.primary?380:0));m.holder=team.indexOf(handler);m.target=team.indexOf(target);m.long=Math.random()<(m.homeBall?[.34,.75,.13][m.attack]:.36);m.play=m.long?'shoot':'drive';m.putback=false;
  const rebounder=team.find(x=>x.id===m.boardCarrier);
  if(rebounder){
    m.holder=team.indexOf(rebounder);
    const called=team.find(x=>m.homeBall&&x.id===m.targetId);
    m.putback=called ? called===rebounder : Math.random()<.58;
    if(m.putback){m.target=m.holder;m.long=false}
    else {m.target=team.indexOf(called||weighted(team.filter(x=>x!==rebounder),x=>x.a[0]+(x.id===m.primary?90:0)));m.long=true}
  }
  if(!rebounder)m.boardCarrier=null;
  const defense=five(!m.homeBall);
  const choice=m.homeBall?m.scheme||0:0;
  m.system=rebounder?'second':m.fastBreak?'break':choice?['','swing','iso','screen','cut','kick'][choice]:pick(['swing','iso','screen','cut','kick']);
  if(!m.homeBall&&!rebounder&&!m.fastBreak)opposition(m,team);
  if(m.system==='iso')m.holder=m.target;
  if(m.fastBreak){
    const outlet=team.findIndex(p=>p.id===m.breakOrigin);
    if(outlet>=0)m.holder=outlet;
    if(!m.targetId)m.target=team.indexOf(weighted(team,p=>p.a[9]**2*(p.id===m.primary?2:1)));
    m.long=Math.random()<.15;
  }
  if(m.system==='cut'||m.system==='kick'){
    m.long=m.system==='kick';
    if(m.holder===m.target)m.holder=team.indexOf(weighted(team.filter(x=>x!==team[m.target]),x=>x.a[3]+x.a[4]));
  }
  m.tempo=endgame(m);
  if(!rebounder&&!m.homeBall&&m.tempo==='早攻め'&&m.clock<=24&&m.score[0]-m.score[1]>=3){
    m.long=true;m.system='swing';
    m.target=team.indexOf(weighted(team,p=>p.a[0]**3));
  }
  if(!rebounder&&m.homeBall&&!choice&&m.attack===0&&!m.fastBreak){
    if(opponentRead(m)==='外を警戒'){m.long=false;m.system='cut'}
    if(opponentRead(m)==='中を固める'){m.long=true;m.system='kick'}
    if(m.holder===m.target&&['cut','kick'].includes(m.system))m.holder=(m.target+1)%5;
  }
  const scorer=team[m.target],guard=defense[m.target];
  const attackRim=.50+(scorer.a[2]-scorer.a[1])*.009+(scorer.a[9]-guard.a[9])*.004;
  m.atRim=!m.long&&(m.putback||m.system==='cut'||m.fastBreak||Math.random()<clamp(attackRim,.16,.86));
  m.finishType=m.long?'3P':m.putback?'押し込み':!m.atRim?'ミドル':
    scorer.h+scorer.a[10]*.55>213&&Math.random()<.38?'ダンク':
    guard.h>scorer.h+5&&Math.random()<.55?'フローター':'レイアップ';
  const support=team.map((_,i)=>i).filter(i=>i!==m.holder&&i!==m.target);
  m.relay=m.system==='swing'?weighted(support,i=>team[i].a[3]+team[i].a[11]):null;
  m.screener=m.system==='screen'?weighted(support,i=>team[i].h-145+team[i].a[11]*.4):null;
  const carrier=team[m.relay??m.holder],marker=defense[m.relay??m.holder];
  const pressure=(m.homeBall&&m.counter27===3?-.055:0)+(m.homeBall&&defense.some(d=>d.star27===3)?.035:0)+(m.homeBall&&school(m)===3?.04:0)+(!m.homeBall&&m.storyBonus?.k===4&&!m.storyBonus.i?.04:0)+.057+.014*marker.badges[6]+(marker.a[5]-carrier.a[4])*.0018+(marker.a[9]-carrier.a[9])*.001+
    (m.system==='swing'?(65-carrier.a[3])*.001:0)+(!m.homeBall&&m.def===3?.055:0);
  m.thief=!rebounder&&Math.random()<clamp(pressure,.015,.20)?defense.indexOf(marker):null;
  m.seconds=Math.min(m.clock,rebounder?rnd(3,13):m.fastBreak?rnd(4,8):rnd(10,23));
  if(!rebounder&&!m.fastBreak){
    if(m.tempo==='早攻め')m.seconds=Math.min(m.seconds,rnd(4,9));
    if(m.tempo==='時間を使う')m.seconds=Math.min(m.clock,rnd(20,23));
  }
  if(m.thief!=null)m.seconds=Math.min(m.seconds,rnd(2,8));
  m.charge=!m.long&&m.atRim&&m.thief==null&&Math.random()<clamp(.018+(guard.a[5]-scorer.a[4])*.0006,.004,.06);
  if(m.charge)m.thief=m.target;
  m.move=moveFor(m,scorer,team[m.holder]);m.replaying=false;m.impact='';m.outcome=null;m.shotPreview=null;m.effectEvents=[];m.cutinShown='';m.shotReleased=false;}
function rotateTeam(home){let m=s.match,team=home?s.roster:m.away,ids=home?m.on:m.off;let mode=home?s.policy:0;for(let i=0;i<5;i++){let cur=team.find(p=>p.id===ids[i]);let rank=p=>fit(p,i)+m.energy[p.id]*(mode===1?.38:mode===2?1.05:.7)+(home&&s.line[i]===p.id?3:0);let opt=team.filter(p=>!ids.includes(p.id)).sort((a,b)=>rank(b)-rank(a))[0];if(opt&&rank(opt)>rank(cur)+6)ids[i]=opt.id}}
function shotPreview(m,att,def){
  if(m.shotPreview)return m.shotPreview;
  const p=att[m.target],h=att[m.relay??m.holder],defender=def[m.target];
  const long=m.long,corner=long&&(m.target===1||m.target===2);
  const suitability=(x,slot)=>-4+positionSkill(x,slot)/20;
  const skill=p.a[long?0:(m.atRim?2:1)]+suitability(p,m.target)-suitability(defender,m.target);
  const clutch=m.q>=4&&m.clock<=120?p.badges[1]*.02:0;
  let chance=(long?.31:.46)+(skill-defender.a[5])*.005+(m.energy[p.id]-60)*.001+clutch+(corner?p.badges[0]*.045:0)+(h.id!==p.id?h.badges[2]*.02:0)+(p.h-defender.h)*.0015;
  const impacts=[],events=[];
  const own=(player,at='shoot',kind='判定')=>({playerId:player.id,playerName:player.last,team:m.homeBall?'home':'away',kind,at});
  const guard=(at='shoot',kind='守備')=>({playerId:defender.id,playerName:defender.last,team:m.homeBall?'away':'home',kind,at});
  function note(name,value,meta={}){
    if(Math.abs(value)<.0005)return;
    const delta=Math.round(value*1000)/10;
    impacts.push(name+(delta>0?'＋':'−')+Math.abs(delta));
    events.push({name,value,delta,playerId:meta.playerId??p.id,playerName:meta.playerName??p.last,team:meta.team??(m.homeBall?'home':'away'),kind:meta.kind||'判定',at:meta.at||'shoot',major:!!meta.major});
  }
  function effect(name,value,meta={}){chance+=value;note(name,value,meta)}
  if(m.finishType==='ダンク')effect('跳躍',clamp(.045+(p.a[10]-defender.a[10])*.002,-.05,.12),{...own(p,'drive','技'),major:true});
  if(m.finishType==='フローター')effect('浮かせる技術',clamp((p.a[1]-50)*.002,-.06,.08),own(p,'drive','技'));
  if(m.homeBall){
    const read=opponentRead(m);
    if(read==='外を警戒')effect('外を警戒',long?-.07:.04,{playerName:m.name,team:'away',kind:'守備',at:'shoot'});
    if(read==='中を固める')effect('中を固める',long?.05:-.055,{playerName:m.name,team:'away',kind:'守備',at:'shoot'});
  }
  signature27(m,p,h,defender,effect);prepEffect(m,effect);flavor(m,p,h,effect);storyImpact(m,p,effect);
  signatureSkills(m,p,h,defender,effect);
  callEffect(m,effect);
  if(h!==p)effect('コンビ',chemistry(h,p)*.0005,own(h,'pass','連係'));
  effect('密着守備',-.016*defender.badges[10],guard('shoot','スキル'));
  if(m.system==='iso')effect('ドライブ巧者',.025*p.badges[7],own(p,'drive','スキル'));
  if(m.system==='screen')effect('スクリーン職人',.025*att[m.screener].badges[8],own(att[m.screener],'screen','スキル'));
  if(m.system==='cut')effect('カットイン',.025*p.badges[9],own(p,'drive','スキル'));
  if(m.system==='kick')effect('キックアウト',.025*h.badges[11],own(h,'pass','スキル'));
  if(clutch)note('勝負強さ',clutch,own(p,'shoot','スキル'));
  if(corner&&p.badges[0])note('コーナーシューター',p.badges[0]*.045,own(p,'shoot','スキル'));
  if(h.id!==p.id&&h.badges[2])note('ワンタッチパス',.02,own(h,'pass','スキル'));
  if(m.system==='iso')effect('突破力',clamp((p.a[4]-defender.a[5])*.003+(p.a[9]-defender.a[9])*.002,-.13,.13),own(p,'drive','対人'));
  if(m.system==='screen')effect('スクリーン',clamp(.02+(att[m.screener].h-defender.h)*.001+(att[m.screener].a[11]-defender.a[11])*.002,-.08,.12),own(att[m.screener],'screen','戦術'));
  if(m.system==='swing')effect('パス連係',clamp((h.a[3]+h.a[11]-2*defender.a[5])*.0015,-.09,.12),own(h,'pass','戦術'));
  if(m.system==='cut')effect('裏へのカット',clamp(.02+(p.a[9]-defender.a[9])*.003+(h.a[3]-defender.a[11])*.002,-.13,.14),own(p,'drive','戦術'));
  if(m.system==='kick')effect('守備の引き付け',clamp((h.a[4]+h.a[3]-def[m.holder].a[5]-defender.a[9])*.002,-.12,.12),own(h,'pass','戦術'));
  if(m.fastBreak){
    effect('速攻',.07+(p.a[9]-defender.a[9])*.002,own(p,'drive','戦術'));
    effect('速攻フィニッシャー',.025*(p.badges[5]||0),own(p,'drive','スキル'));
  }
  if(!m.homeBall){
    const homeGuard={playerName:'北陵',team:'home',kind:'守備',at:'shoot'};
    if(m.mark===p.id)effect('重点マーク',-.08,homeGuard);
    else if(m.mark&&m.off.includes(m.mark))effect('マークの裏',.02,own(p));
    if(m.def===1)effect('3P警戒',long?-.065:.035,homeGuard);
    if(m.def===2)effect('ゴール下警戒',long?.035:-.07,homeGuard);
    if(m.def===3)effect('プレス',-.03,{...homeGuard,at:'pass'});
  }
  m.impact=impacts.join('　');
  m.effectEvents=events;
  m.shotPreview={chance,impacts,events,long,corner};
  return m.shotPreview;
}
function shotOutcome(m,att,def) {
  if(m.thief!=null)return {steal:m.thief,points:0};
  const p=att[m.target],defender=def[m.target],preview=shotPreview(m,att,def),long=preview.long;
  const blocker=long||Math.random()<.65?defender:weighted(def,x=>x.a[12]+x.a[10]*.4);
  const blockChance=clamp((long?.018:.068)+(blocker.a[12]-p.a[long?0:2])*.001+(blocker.h-p.h)*.001+(blocker.a[10]-p.a[10])*.0004+.018*(blocker.badges[3]||0),.005,long?.09:.22);
  const makeChance=clamp(preview.chance,.12,.85);
  const fgChance=(1-blockChance)*makeChance;
  const block=Math.random()<blockChance?def.indexOf(blocker):-1;
  if(block<0 && Math.random()<makeChance){
    const extra=m.atRim&&Math.random()<.09?Number(Math.random()<.35+p.a[8]*.006):null;
    return {fgChance,points:(long?3:2)+(extra??0),extra,block:-1};
  }
  if(block<0 && !long && Math.random()<.12)return {fgChance,free:true,points:Number(Math.random()<.35+p.a[8]*.006)+Number(Math.random()<.35+p.a[8]*.006),block:-1};
  const strength=x=>Math.max(1,x.a[6]+8*(x.badges[4]||0)+x.a[10]*.35+(x.h-160)*.6)*(.75+m.energy[x.id]/400);
  const weights=team=>team.reduce((total,x)=>total+strength(x),0);
  const boardFactor=!m.homeBall&&m.counter27===4?.2:att.some(x=>x.star27===4)?.49:m.homeBall?([.34,.53,.19][m.boardPlan||0]):.34;
  const attackWeight=weights(att)*boardFactor;
  const offensive=Math.random()<attackWeight/(attackWeight+weights(def));
  const reboundTeam=offensive?att:def,rebound=reboundTeam.indexOf(weighted(reboundTeam,strength));
  return {fgChance,points:0,block,blockSkill:block>=0&&blocker.badges[3]?'リムプロテクター':null,offensive,rebound,reboundSkill:reboundTeam[rebound].badges[4]?'ボックスアウト':null};
}
function finishPossession(skip=false){
  const m=s.match;if(!m)return;
  const side=m.homeBall?0:1,att=five(m.homeBall),def=five(!m.homeBall);
  const p=att[m.target],h=att[m.relay??m.holder],st=m.stats[p.id],o=m.outcome||shotOutcome(m,att,def);
  m.boardCarrier=null;
  if(m.homeBall&&m.fastBreak&&o.points&&!o.free)threshold(p,5,1);
  m.fastBreak=false;
  if(o.steal!=null){
    const thief=def[o.steal],stats=m.stats[thief.id];
    if(!m.charge){stats.stl=(stats.stl||0)+1;if(!m.homeBall)threshold(thief,6,1)}m.fastBreak=!m.charge;m.breakOrigin=thief.id;
    m.msg=m.charge?p.last+' のチャージング':thief.last+' がスティール！　速攻へ';
  }else{
  if(m.homeBall&&!o.free){
    m.recentShots=[...(m.recentShots||[]),m.long].slice(-6);
  }
  if(!o.free){st.fga++;if(m.long)st.ta++}
  st.pts+=o.points;m.score[side]+=o.points;
  if(o.free)m.msg=p.last+' フリースロー '+o.points+'/2';
  else if(o.points){
    st.fg++;if(m.long)st.three++;
    if(h!==p&&Math.random()<.45+h.a[3]/250)m.stats[h.id].ast++;
    if(!side){
      if(m.long&&[1,2].includes(m.target))threshold(p,0,1);
      if(m.q>=4&&m.clock<=120)threshold(p,1,1);
      if(h!==p){threshold(h,2,.15);bond(h,p,1)}
      if(m.system==='iso')threshold(p,7,1);
      if(m.system==='screen')threshold(att[m.screener],8,1);
      if(m.system==='cut')threshold(p,9,1);
    }
    m.msg=p.last+' '+(m.finishType||'シュート')+'成功！'+(o.extra!=null?' 追加FT '+o.extra+'/1':'');
  } else {
    m.msg=p.last+' シュート失敗';
    if(o.block>=0){
      const blocker=def[o.block],bs=m.stats[blocker.id];
      bs.blk=(bs.blk||0)+1;if(!m.homeBall)threshold(blocker,3,1);
      m.msg=blocker.last+' が '+p.last+' をブロック！';
    }
    const winner=(o.offensive?att:def)[o.rebound],rs=m.stats[winner.id];rs.reb++;if(m.homeBall===!!o.offensive)threshold(winner,4,.5);
    if(!o.offensive){
      const pace=avg(def.map(x=>x.a[9]))-avg(att.map(x=>x.a[9]));
      m.fastBreak=Math.random()<clamp((m.homeBall?[.32,.52,.12][m.boardPlan||0]:school(m)===2?.56:.32)+pace*.007,.07,.78);
      m.breakOrigin=winner.id;
    }
    if(o.offensive){rs.orb=(rs.orb||0)+1;m.boardCarrier=winner.id}
    m.msg+='　'+winner.last+(o.offensive?' が攻撃リバウンド':' が守備リバウンド');
  }
  }
  if(!o.free&&o.steal==null){
   m.streak??={};m.streak[p.id]=o.points?(m.streak[p.id]||0)+1:0;
   if(m.streak[p.id]===3&&Math.random()<.25){m.zone=p.id;m.zoneEnd=m.turn+9;m.msg+='　ゾーン突入！'}
   if(o.points&&m.clock===m.seconds)m.msg='ブザービーター！ '+m.msg;
  }
  trackPlay(m,o,side);
  chargeCall(m,p);
  if(!skip){
    const notices=[...skillNotices];skillNotices=[];
    m.goalAnnounced??=[];
    for(const player of s.roster){
      if(m.stats[player.id]?.sec>0&&goalDone(m,player)&&!m.goalAnnounced.includes(player.id)){
        m.goalAnnounced.push(player.id);
        notices.push('試合目標達成：'+fullname(player)+'「'+challenges[goalFor(player)][0]+'」');
      }
    }
    if(notices.length)toast(notices.join('　'));
  } else skillNotices=[];
  m.lastPlay=m.msg;
  let dt=m.seconds;for(const [slot,id] of m.on.entries()){const p=s.roster.find(x=>x.id===id);developPosition(p,slot,dt/720)}for(let x of [...s.roster,...m.away]){let playing=m.on.includes(x.id)||m.off.includes(x.id);if(playing){m.stats[x.id].sec+=dt;m.energy[x.id]=Math.max(0,m.energy[x.id]-dt*(.051-.00028*x.a[7])*(x.role===3?1.08:1)*(m.on.includes(x.id)&&m.def===3?1.45:1))}else m.energy[x.id]=Math.min(100-x.fat*.35,m.energy[x.id]+dt*.056)}
if(m.homeBall)m.targetId=null;m.clock-=dt;m.turn++;if(!o.offensive)m.homeBall=!m.homeBall;m.slow=false;let quarter=false;if(m.clock<=0){captureQuarter(m);if(m.q>=4&&m.score[0]!==m.score[1]){endMatch();if(!skip){if(m.e.round===3&&m.e.t.includes("全国")&&m.score[0]>m.score[1])coronation27();else quarterReport()}return}m.q++;m.clock=m.q>4?300:600;quarter=true;m.boardCarrier=null;m.fastBreak=false}
if(!m.boardCarrier||quarter){if(m.turn%4===0||quarter){if(!s.manualSubs&&!m.nextLine&&!m.subReq)rotateTeam(true);rotateTeam(false)}if(m.nextLine){m.on=m.nextLine;m.nextLine=null}else if(m.subReq){let [out,sub]=m.subReq,i=m.on.indexOf(out);if(i>=0&&!m.on.includes(sub))m.on[i]=sub;m.subReq=null}}
const rally=m.alertRun&&!quarter&&!m.toReq;m.alertRun=false;if(!skip&&(rally||m.toReq||quarter||(m.q>=4&&m.clock<=120&&Math.abs(m.score[0]-m.score[1])<=7&&m.turn-m.lastStop>=4))){m.paused=true;m.lastStop=m.turn;m.msg=rally?'相手が連続 '+m.scoutData.runs[1]+' 得点。分析から守備を調整できます。':m.toReq?'タイムアウト。作戦を指示してください。':quarter?'クォーター開始。作戦を確認。':'勝負どころ。選手と作戦を選択。';if(m.toReq){m.timeouts--;m.toReq=false}}plan();if(!skip){save();if(quarter)quarterReport()}}
function captureQuarter(m){
  m.quarters??=[];
  m.quarters.push({q:m.q,score:[...m.score],rows:m.away.map(p=>({
    name:fullname(p),pos:POS[p.pos],id:p.id,...m.stats[p.id]
  }))});
}
function quarterReport(index,totals=false){
  const m=s.match,record=s.records[Math.max(0,selectedRecord)];
  const periods=m?m.quarters:record?.quarters;
  if(!periods?.length)return;
  index??=periods.length-1;
  const snap=periods[index],prev=periods[index-1],known=snap.q===1||prev?.q===snap.q-1;
  if(!known)totals=true;
  const periodName=q=>q<=4?'第'+q+'Q':'延長'+(q-4);
  const score=snap.score.map((v,i)=>v-(totals?0:prev?.score[i]||0));
  const rows=snap.rows.map(p=>{
    const base=!totals&&prev?.rows.find(x=>x.id===p.id);
    const result={...p};
    for(const k of Object.keys(stat()))result[k]=(p[k]||0)-(base?.[k]||0);
    return result;
  }).sort((a,b)=>b.pts-a.pts||b.sec-a.sec);
  const controls='<select aria-label="終了クォーター" onchange="quarterReport(+this.value,'+totals+')">'+options(periods.map(x=>periodName(x.q)),index)+'</select> '+
    (known?btn('このQ','quarterReport('+index+',false)',totals?'':'selected'):'')+
    btn('ここまでの累計','quarterReport('+index+',true)',totals?'selected':'');
  const table='<table><thead><tr>'+['相手選手','分','得点','REB','AST','BLK','STL','FG','3P'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(p=>'<tr><th>'+p.name+' <small>'+p.pos+'</small></th><td>'+Math.round(p.sec/60)+'</td><td><b>'+p.pts+'</b></td><td>'+p.reb+'</td><td>'+p.ast+'</td><td>'+p.blk+'</td><td>'+p.stl+'</td><td>'+p.fg+'/'+p.fga+'</td><td>'+p.three+'/'+p.ta+'</td></tr>').join('')+'</tbody></table>';
  const report=m?'<div class="coach-read">相手の守備　'+opponentRead(m)+'　｜　'+(opponentRead(m)==='中を固める'?'外に展開するチャンス':opponentRead(m)==='外を警戒'?'裏へのカットが有効':'内外を使い分けよう')+'</div>':'';
  const result=!m&&record.duel&&index===periods.length-1?'<div class="duel-result">'+(record.score[0]>record.score[1]?'蒼陵に勝利！':'蒼陵に敗戦')+'　北陵 '+record.score.join(' – ')+' 蒼陵</div>':'';
  dialog(!m&&record.round===3&&record.t.includes('全国')&&record.score[0]>record.score[1]?'全国制覇！　'+record.t:periodName(snap.q)+'終了・相手成績',report+result+(!m?btn('試合の振り返り','filmRoom()','primary'):'')+(!m&&record.goals?.length?btn('目標達成 '+record.goals.length+'人','goalResults()','primary'):'')+'<div class="quarter-tools">'+controls+' <b>北陵 '+score.join(' – ')+' '+(m?m.name:record.opp)+'</b></div><div class="quarter-table">'+table+'</div>'+
    (m?btn('選手交代','substitution()'):''));
}
function endMatch(){let m=s.match,e=m.e,win=m.score[0]>m.score[1];if(m.duel)seasonStory().matchups.push(m.score.join(' 対 '));
const promiseResult=settle26(m),winner25=tournament(m,win);s.records.unshift({promisedId:m.promisedId,promiseResult,scoutData:m.scoutData,goals:settleGoals(m),duel:m.duel,year:s.year,d:s.day,t:e.t,round:e.round,opp:m.name,score:m.score,quarters:m.quarters,rows:s.roster.map(p=>({id:p.id,name:fullname(p),g:p.g,...m.stats[p.id]}))});for(let p of s.roster){let minutes=m.stats[p.id].sec/60;p.fat=clamp(p.fat+minutes*.62,0,90);if(minutes>0){personalGrowth(p,minutes*.025)}}s.match=null;s.due=null;log(e.t+'　'+m.score.join(' 対 ')+'　'+(win?'勝利':'敗戦'));if(win&&e.round){s.rep++;if(e.round<3){const next={...e,school:winner25,d:s.day+2,round:e.round+1};s.calendar.push(next);const notice=md(next.d)+'　'+matchName(next)+'進出！';log(notice);toast(notice)}else if(e.t.includes('県予選'))s.calendar.push({d:s.day+14,t:e.t.slice(0,1)+'の全国大会',round:1});else {log(e.t+' 優勝！');if(e.t.includes('全国')){club().money+=10;s.result26='全国制覇！　'+s.year+'年目 '+e.t+'　部費＋10';log(s.result26)}}}
let finished=!win||e.round===3&&!e.t.includes('県予選');if(finished&&e.t.startsWith('夏'))retirement(false);if(finished&&e.t.startsWith('冬'))retirement(true);selectedRecord=0;tab='記録';save()}
function resume(){let m=s.match;if(!m||!m.paused)return;m.paused=false;m.slow=true;if(m.homeBall)plan();elapsed=0;save();render()}
function timeout(){let m=s.match;if(m&&!m.paused&&!m.toReq&&m.timeouts>0){m.toReq=true;save();render()}}
function matchTap(id){let m=s.match;if(!m)return;m.selected=id;if(m.paused){m.shotPreview=null;if(m.on.includes(id)){m.targetId=id;m.msg='攻撃で '+s.roster.find(p=>p.id===id).last+' を優先'}else{m.mark=m.mark===id?null:id;m.msg=m.mark?'重点マーク：'+m.away.find(p=>p.id===id).last:'重点マーク解除'}}save();render()}
function rotationControl() {
  return '<label>交代操作<select aria-label="交代操作" onchange="s.manualSubs=this.value===\'1\';save()">'+
    options(['自動＋手動','完全手動'],s.manualSubs?1:0)+'</select></label>';
}
function strategySheet() {
  const m=s.match;
  const choices=(ids,team,current)=>'<option value="">指定なし</option>'+ids.map(id=>{
    const p=team.find(x=>x.id===id);
    return '<option value="'+id+'" '+(id===current?'selected':'')+'>#'+p.no+' '+fullname(p)+'　'+POS[ids.indexOf(id)]+'</option>';
  }).join('');
  dialog('作戦','<p class="subline">攻守の方針と、選手への指示をまとめて決める。</p>'+
    '<label>攻撃方針<select id="attack-choice">'+options(['バランス攻撃','外を狙う','インサイド'],m.attack)+'</select></label>'+
    '<label>守備方針<select id="def-choice">'+options(['標準守備','3P警戒','ゴール下警戒','プレス守備'],m.def)+'</select></label>'+
    '<label>攻撃の主軸<select id="primary-choice">'+choices(m.on,s.roster,m.primary)+'</select></label>'+
    '<label>重点マーク<select id="mark-choice">'+choices(m.off,m.away,m.mark)+'</select></label>'+
    '<label>ハーフコート攻撃<select id="scheme-choice">'+options(['自動','パス回し','アイソレーション','スクリーン','裏へのカット','ドライブ＆キック'],m.scheme||0)+'</select></label>'+
    '<label>リバウンド方針<select id="board-plan">'+options(['バランス','攻撃リバウンド重視','守備への戻り重視'],m.boardPlan||0)+'</select></label>'+
    '<p class="muted">攻撃リバウンドを狙うほど、取り逃したときに相手の速攻を受けやすい。</p>'+
    '<div class="actions">'+btn('両校の分析','readGame()')+(m.quarters?.length?btn('相手成績','quarterReport()'):'')+(!m.turn&&m.paused&&m.ready26?btn('試合前方針','tactics26()'):'')+btn('指示を決定','applyStrategy()','primary')+'</div>');
  for(const [sel,id,team,ids] of [['#primary-choice',m.primary,s.roster,m.on],['#mark-choice',m.mark,m.away,m.off]]){
    if(id&&!ids.includes(id)){const p=team.find(x=>x.id===id);if(p)$(sel).add(new Option(fullname(p)+'（ベンチ）',String(id),true,true))}
  }
}
function applyStrategy() {
  const m=s.match;
  m.attack=Number($('#attack-choice').value);
  m.def=Number($('#def-choice').value);
  m.scheme=Number($('#scheme-choice').value);
  m.boardPlan=Number($('#board-plan').value);
  m.primary=Number($('#primary-choice').value)||null;
  m.mark=Number($('#mark-choice').value)||null;
  if(!m.shotReleased)m.shotPreview=null;
  closeDialog();save();render();toast('作戦を更新しました');
}
let subDraft;
function substitution() {
  const m=s.match;
  subDraft={line:[...(m.nextLine||m.on)],slot:0,candidate:null};
  if(!m.nextLine && m.subReq) {
    const [out,inId]=m.subReq, i=subDraft.line.indexOf(out);
    if(i>=0&&!subDraft.line.includes(inId))subDraft.line[i]=inId;
  }
  const picked=subDraft.line.indexOf(m.selected);
  subDraft.slot=picked>=0?picked:subDraft.line.reduce((low,id,i,line)=>m.energy[id]<m.energy[line[low]]?i:low,0);
  quickSubSheet();
}
function quickSubSheet(){
  const m=s.match,d=subDraft;
  const out=s.roster.find(p=>p.id===d.line[d.slot]);
  const bench=s.roster.filter(p=>!d.line.includes(p.id)).sort((a,b)=>positionSkill(b,d.slot)-positionSkill(a,d.slot)||m.energy[b.id]-m.energy[a.id]);
  const rankSub=p=>positionSkill(p,d.slot)*.38+overall(p)*.42+m.energy[p.id]*.35;
  bench.sort((a,b)=>rankSub(b)-rankSub(a));
  const incoming=bench.find(p=>p.id===d.candidate)||bench[0];
  if(!incoming)return dialog('選手交代','控え選手がいません');
  d.candidate=incoming.id;
  const summary=p=>POS[p.pos]+'・'+p.h+'cm　体力 '+Math.round(m.energy[p.id])+'%　適性 '+Math.floor(positionSkill(p,d.slot))+'%';
  const tags=p=>badgeNames(p).filter((_,i)=>p.badges[i]).join('・')||'特殊能力なし';
  const list=(players,on)=>players.map((p,i)=>{
    const active=on?i===d.slot:p===incoming;
    const select=on?'subDraft.slot='+i+';subDraft.candidate=null':'subDraft.candidate='+p.id;
    return btn((on?POS[i]:POS[p.pos])+' '+fullname(p)+'<small class="'+(m.energy[p.id]<35?'low-energy':'')+'">'+Math.round(m.energy[p.id])+'%</small>',select+';quickSubSheet()',active?'selected':'');
  }).join('');
  const groups=skillGroups.map(g=>'<section><b>'+g.name+'</b>'+g.indices.map(i=>{
    const a=Math.floor(out.a[i]),b=Math.floor(incoming.a[i]),diff=b-a;
    return '<div><span>'+ATTR[i]+'</span><strong>'+a+'</strong><strong>'+b+'</strong><em class="'+(diff>0?'gain':'loss')+'">'+(diff>0?'+':'')+diff+'</em></div>';
  }).join('')+'</section>').join('');
  const player=(p,label)=>'<div><b>'+label+'　'+fullname(p)+'</b><br>'+summary(p)+'<br><small>'+tags(p)+'</small></div>';
  const body='<div class="exchange"><aside>下げる選手'+list(d.line.map(id=>s.roster.find(p=>p.id===id)),true)+'</aside><article><div class="duo">'+player(out,'OUT')+player(incoming,'IN')+'</div><div class="diff-grid">'+groups+'</div><footer>能力　OUT ／ IN ／ 差 '+btn(out.last+' と '+incoming.last+' を交代','confirmPair()','primary')+'</footer></article><aside>控え・おすすめ順'+list(bench,false)+'</aside></div>';
  dialog('選手交代 ・ '+POS[d.slot],body+rotationControl());
  const right=$('.exchange aside:last-child');
  if(right)right.scrollTop=0;
  const selected=$('.exchange aside:last-child .selected');
  if(selected)selected.scrollIntoView({block:'nearest'});
}
function confirmPair(){
  if(!subDraft||subDraft.line.includes(subDraft.candidate))return;
  subDraft.line[subDraft.slot]=subDraft.candidate;
  commitSubs();
}
let detailGroup=0;
function abilityTabs(active,action){
  return '<div class="ability-tabs">'+skillGroups.map((group,i)=>btn(group.name,action+'('+i+')',i===active?'selected':'')).join('')+'</div>';
}

function switchDetailGroup(i){detailGroup=i;render()}
const abilityNotes=[
  '3ポイントラインの外から決める力。高いほど3Pの成功率が上がる。',
  '中距離からジャンプシュートを決める力。ミドルシュートの成功率に影響する。',
  'ゴールに切り込んで決める力。レイアップや、攻撃リバウンド直後の押し込みに使う。',
  '味方に得点の機会を作る力。攻撃の起点に選ばれやすく、パスのあとに味方が決めるとアシストが付きやすい。',
  'ドリブルでボールを扱う技術。高いほど、攻撃の開始時にボールを任されやすい。',
  'マークした相手のシュートを難しくする力。相手のシュート成功率に影響する。',
  '外れたシュートのボールを確保する力。攻撃側でも守備側でもリバウンド争いに使う。',
  '出場中に動き続ける持久力。高いほど体力の減りが遅く、終盤までシュートの精度を保ちやすい。',
  'フリースローを決める力。ファウルでもらった各投の成功率に影響する。',
  'コートを走る速さを表す身体能力。速攻の出やすさや走り込み、1対1での突破やスティールの判定に影響する。',
  '高く跳んでボールに届く力。リバウンド争いと、シュートをブロックする判定に使う。',
  '状況を読んで攻撃を組み立てる力。パスやハンドリングとともに、攻撃の起点を選ぶときに使う。',
  '相手のシュートを手で止める力。高いほどブロックが成功しやすい。'
];
function abilityGuide(group=0){
  const g=skillGroups[group];
  dialog('能力の見方','<div class="ability-guide"><div class="ability-tabs">'+skillGroups.map((v,i)=>btn(v.name,'abilityGuide('+i+')',group===i?'selected':'')).join('')+'</div><dl>'+
    g.indices.map(i=>'<dt>'+ATTR[i]+'</dt><dd>'+abilityNotes[i]+'</dd>').join('')+'</dl></div>');
}
function detailAbilities(p,edit){
  if(edit)return '<div class="grouped-profile" aria-label="全能力">'+skillGroups.map((g,k)=>
    '<section><h3>'+g.name+'</h3>'+g.indices.map(i=>btn('<span>'+ATTR[i]+'</span><strong>'+Math.floor(p.a[i])+'</strong>'+gradeBadge(p.a[i]),'abilityGuide('+k+')','ability-entry')).join('')+'</section>').join('')+'</div>'+btn('能力の見方','abilityGuide()','guide-link')+btn('スキル・連係','skillBook('+p.id+')','guide-link');
  const indices=tab==='部員'&&!s.scout?skillGroups[detailGroup].indices:ATTR.map((_,i)=>i);
  const tabs=indices.length<ATTR.length?abilityTabs(detailGroup,'switchDetailGroup'):'';
  return '<div>'+tabs+'<div class="skill-cards">'+indices.map(i=>'<div><span>'+ATTR[i]+'</span><strong>'+Math.floor(p.a[i])+' '+gradeBadge(p.a[i])+'</strong><progress max="99" value="'+p.a[i]+'"></progress></div>').join('')+'</div></div>';
}
function commitSubs(){
  const m=s.match,line=subDraft.line;
  if(line.length!==5||new Set(line).size!==5||!line.every(id=>s.roster.some(p=>p.id===id)))return;
  m.subReq=null;
  if(m.paused){m.on=[...line];if(!m.turn)m.starters=[...m.on,...m.off];m.nextLine=null;plan();}
  else m.nextLine=line.some((id,i)=>id!==m.on[i])?[...line]:null;
  subDraft=null;closeDialog();save();render();toast(m.nextLine?'次の攻守交代で入れ替えます':'編成を反映しました');
}
function navigate(t){if(s.match&&t!=='試合'){toast('試合中です。終了後に移動できます');return}tab=t;render()}
function render(){let previousCourt=$('#court');let nav=['練習','部員','編成','記録'];if(s.match)nav=['試合'];$('#nav').innerHTML=nav.map(t=>btn(t==='練習'?'ホーム':t==='部員'?'選手':t,"navigate('"+t+"')",tab===t?'on':'')).join('');if(s.match)$('#nav').innerHTML+='<span class="live-status">'+(s.match.paused?'作戦タイム':s.match.homeBall?'北陵の攻撃':'北陵の守備')+'</span>'+liveGoal26(s.match);
$('#app').innerHTML=tab==='練習'?dashboard():tab==='部員'?rosterView():tab==='編成'?lineView():tab==='記録'?recordsView():matchView();arrangeScreen();insertScreenHint();soundtrack.scene(!!s.match);if(tab==='試合'&&s.match){if(previousCourt)$('#court').replaceWith(previousCourt);$('#court').onclick=ev=>{const canvas=ev.currentTarget,r=canvas.getBoundingClientRect(),rotated=matchMedia('(orientation:portrait)').matches;
const x=(rotated?ev.clientY-r.top:ev.clientX-r.left)*canvas.clientWidth/(rotated?r.height:r.width),y=(rotated?r.right-ev.clientX:ev.clientY-r.top)*canvas.clientHeight/(rotated?r.width:r.height);
const hits=hitboxes.map(h=>({...h,d:Math.hypot(x-h.x*canvas.clientWidth,y-h.y*canvas.clientHeight)})).sort((a,b)=>a.d-b.d);
if(hits[0]?.d<Math.max(17,hits[0].r*canvas.clientWidth*1.5))matchTap(hits[0].id)}}}
function dashboard(){return home26()}
function notesView(){dialog('監督ノート',btn('北陵の物語','storyView()')+s.log.map(entry=>'<div class="line">'+entry+'</div>').join(''))}
function chooseCard(i){if(seasonStory().pending!=null)return storyView();if(s.due||s.scout||s.lesson||s.meet.length)return toast('本日の予定を先に進めてください');card=card===i?-1:i;render()}
function lessonView(){dialog(s.lesson+'・指導選手を選択',s.roster.map(p=>btn(fullname(p)+'　'+(p.task===-2?'バランス':p.task===-1?'コーチに一任':ATTR[p.task]),'takeLesson('+p.id+')','item')).join(''))}
function takeLesson(id){if(!s.lesson)return;let p=s.roster.find(p=>p.id===id),i=({映像研究会:11,シュートクリニック:0,リバウンド講習:6,速攻連係練習:3})[s.lesson];if(i===undefined)i=personalGrowth(p,2);else{growth(p,i,1.8);if(i===0)threshold(p,0,.8);if(i===6)threshold(p,4,.8);if(i===3)threshold(p,5,.8)}log(s.lesson+'で'+p.last+'の'+(i>=0?ATTR[i]:'総合力')+'が成長');s.lesson=null;closeDialog();save();render()}
function calendarView(){let events=s.calendar.map(e=>[e.d,eventIcon(e)+' '+matchName(e)]);for(const [d,name] of chapters)if(d>=s.day)events.push([d,'📖 '+name]);for(let i=s.day;i<365;i++)if(bonus(i))events.push([i,eventIcon(bonus(i))+' '+bonus(i)]);dialog('年間予定',events.sort((a,b)=>a[0]-b[0]).filter(e=>e[0]>=s.day).map(e=>'<div class="line">'+md(e[0])+'　'+e[1]+'</div>').join('')||'今年度の日程は終了')}
function meetView(){let p=s.roster.find(p=>p.id===s.meet[0]);dialog('3年生の進路面談','<h3>'+fullname(p)+'</h3><p class="subline">「夏を区切りに、引退しようと思っています」</p>'+btn('冬も一緒にやろう','closeDialog();interview(true)','primary')+' '+btn('送り出す','closeDialog();interview(false)'))}
function detail(p,edit){let badges=badgeNames(p).filter((_,i)=>p.badges[i]);return '<div class="row">'+btn(pic(p,40)+'<span><strong>'+fullname(p)+'</strong><small>'+traits[seedOf(p)%6]+'・'+styles[weapon(p)]+' ›</small></span>','notebook('+p.id+')','portrait')+'<b class="points">'+overall(p)+' '+gradeBadge(overall(p))+'</b></div><div class="subline">'+p.g+'年 '+POS[p.pos]+' ／ '+POS[p.sub]+' '+Math.floor(positionSkill(p,p.sub))+'％　'+p.h+'cm　潜在能力 '+gradeBadge(p.pot)+'　疲労 '+Math.round(p.fat)+'</div>'+detailAbilities(p,edit)+'<p>特殊能力　'+(badges.map(x=>'<b class="tag">'+x+'</b>').join(' ')||'未習得')+'</p>'+(edit?'<div class="profile-instructions"><label>個人課題<select onchange="setP('+p.id+',\'task\',this.value-2)">'+options(['バランス','コーチに一任',...ATTR],p.task+2)+'</select></label><label>役割<select onchange="setP('+p.id+',\'role\',+this.value)">'+options(ROLE,p.role)+'</select></label><label>ポジション練習<select onchange="setP('+p.id+',\'convert\',this.value-1)">'+options(['なし',...POS],p.convert+1)+'</select></label></div>':'')+(p.days>=24?'<p class="muted">コーチ所見　'+ATTR[p.tal]+'の伸びが良い。</p>':'')}
function setP(id,k,v){let p=s.roster.find(p=>p.id===id);if(k==='convert'){if(v===p.pos){toast('すでに適性があります');render();return}p.convXP=0}if(k==='task'&&p.task!==v&&p.form==='成長の壁')p.form='平常';p[k]=v;save();render()}
const rosterSortOptions = ['背番号','学年','総合評価','身長','潜在能力',...ATTR];
let rosterSort = 0, rosterAscending = true;
try {
  const sort = JSON.parse(localStorage.getItem('courtside.roster-order'));
  if (sort && rosterSortOptions[sort.key] && typeof sort.ascending === 'boolean') {
    rosterSort = sort.key; rosterAscending = sort.ascending;
  }
} catch {}
function changeRosterSort(key, ascending) {
  rosterSort = key;
  rosterAscending = ascending;
  try { localStorage.setItem('courtside.roster-order', JSON.stringify({key, ascending})); } catch {}
  selectedPlayerId = 0;
  pageNumbers['roster'+rosterGroup] = 0;
  render();
}
function sortValue(p) {
  return [p.no,p.g,overall(p),p.h,p.pot,...p.a.map(Math.floor)][rosterSort];
}
function choosePlayer(id) {
  selectedPlayerId = id;
  if(!id)playerSection=0;
  render();
}
let rosterPosition = -1;
let compareMode = false;
let comparisonFirst = null;
function setPosition(value) {
  rosterPosition = value;
  pageNumbers['roster'+rosterGroup] = 0;
  choosePlayer(0);
}
function toggleComparison(id) {
  compareMode = !compareMode;
  comparisonFirst = compareMode?[...s.roster,...s.alumni].find(x=>x.id===id):null;
  render();
}
function rosterPick(id) {
  if (!compareMode) return choosePlayer(id);
  if (!comparisonFirst || comparisonFirst.id === id) {
    comparisonFirst = comparisonFirst ? null : [...s.roster,...s.alumni].find(p=>p.id===id);
    choosePlayer(id);
    return;
  }
  const second = [...s.roster,...s.alumni].find(p=>p.id===id);
  const first = comparisonFirst;
  compareMode = false;
  comparisonFirst = null;
  choosePlayer(id);
  comparePlayers(first,second);
}
function comparePlayers(first,second) {
  function summary(p) {
    const badges = badgeNames(p).filter((_,i)=>p.badges[i]>0);
    return '<article><strong>'+fullname(p)+'</strong>　'+p.g+'年 '+POS[p.pos]+'／'+POS[p.sub]+' '+Math.floor(positionSkill(p,p.sub))+'％'+
      '<div>総合 '+overall(p)+' '+gradeBadge(overall(p))+'　'+p.h+'cm　潜在 '+gradeBadge(p.pot)+'</div>'+
      '<small>特殊能力　'+(badges.join('・')||'未習得')+'</small></article>';
  }
  function table(start) {
    const rows = ATTR.slice(start,start===0?6:ATTR.length).map((name,j)=>{
      const a=Math.floor(first.a[start+j]), b=Math.floor(second.a[start+j]);
      const value=(v,other)=>'<td class="'+(v>other?'advantage':'')+'">'+v+' '+gradeBadge(v)+'</td>';
      return '<tr>'+value(a,b)+'<th scope="row">'+name+'</th>'+value(b,a)+'</tr>';
    }).join('');
    return '<table><thead><tr><th>'+first.last+' #'+first.no+'</th><th>能力</th><th>'+second.last+' #'+second.no+'</th></tr></thead><tbody>'+rows+'</tbody></table>';
  }
  dialog('選手比較','<div class="comparison-head">'+summary(first)+summary(second)+'</div><div class="comparison-tables">'+table(0)+table(6)+'</div>');
}
function openStarterDetail(id) {
  rosterPosition = -1; compareMode = false; comparisonFirst = null;
  rosterGroup = 0;
  tab = '部員';
  const ordered = sortRoster(s.roster);
  pageNumbers.roster0 = Math.floor(ordered.findIndex(p=>p.id===id)/5);
  choosePlayer(id);
}
function sortRoster(players) {
  return [...players].sort((a,b)=>
    (sortValue(a)-sortValue(b))*(rosterAscending?1:-1) || a.no-b.no || a.id-b.id);
}
function rosterView() {
  const group = rosterGroup ? s.alumni : s.roster;
  const arr = sortRoster(group.filter(x=>rosterPosition<0 || x.pos===rosterPosition));
  const p = arr.find(x=>x.id===selectedPlayerId) || arr[0];
  const sortControls = '<label>並び順<select aria-label="選手の並び順" onchange="changeRosterSort(+this.value,+this.value===0)">'+options(rosterSortOptions,rosterSort)+'</select></label>'+
    btn(rosterAscending?'昇順 ↑':'降順 ↓','changeRosterSort(rosterSort,!rosterAscending)');
  const positionSelect = '<select aria-label="本職ポジション" onchange="setPosition(this.value-1)">'+options(['全ポジション',...POS],rosterPosition+1)+'</select>';
  const compareButton = btn(compareMode?'比較中止':'この選手と比較','toggleComparison('+(p?.id||0)+')',compareMode?'selected':'');
  const hint = compareMode ? '<div class="compare-hint">'+(comparisonFirst?comparisonFirst.last+' と比較':'1人目を選択')+'</div>' : '';
  const header = '<div class="row roster-bar">'+(hint||'<h1>選手名鑑</h1>')+'<div class="actions">'+compareButton+positionSelect+sortControls+'</div><div class="tabs">'+
    ['現役','引退・卒業'].map((name,i)=>btn(name,'rosterGroup='+i+';choosePlayer(0)',i===rosterGroup?'on':'')).join('')+'</div></div>';
  if (!p) return header+'<div class="box">'+(group.length?'このポジションの選手はいません。':'まだ引退した選手はいません。')+'</div>';
  const list = arr.map(x=>{
    const score = rosterSort===0?'#'+x.no:rosterSort===1?'総合 '+overall(x):String(sortValue(x))+(rosterSort===3?'cm':'');
    return btn('<b>'+pic(x,22)+' '+fullname(x)+'</b><span>'+x.g+'年 '+POS[x.pos]+'　'+score+'</span>',
      'rosterPick('+x.id+')','item '+(x===p?'selected':''));
  }).join('');
  return header+'<div class="split"><div class="list">'+list+'</div><section class="panel" aria-label="選手詳細">'+detail(p,!rosterGroup)+career(p)+'</section></div>';
}
function career(p){let rows=s.records.flatMap(r=>r.rows.filter(x=>x.id===p.id&&(gradeFilter==='全学年'||x.g+'年'===gradeFilter)&&(archiveFilter==='全大会'||r.t===archiveFilter)));let sum=k=>rows.reduce((a,x)=>a+(x[k]||0),0);let chooser=(id,values,current)=>'<select onchange="'+id+'=this.options[this.selectedIndex].text;render()">'+options(values,values.indexOf(current))+'</select>';return '<h3 class="section">個人成績</h3>'+chooser('gradeFilter',['全学年','1年','2年','3年'],gradeFilter)+chooser('archiveFilter',['全大会',...new Set(s.records.map(r=>r.t))],archiveFilter)+'<div class="subline">'+rows.filter(x=>x.sec).length+'試合出場　'+Math.round(sum('sec')/60)+'分　'+sum('pts')+'得点　'+sum('reb')+'REB（攻撃 '+sum('orb')+'）　'+sum('blk')+' BLK　'+sum('ast')+'AST　FG '+sum('fg')+'/'+sum('fga')+'　3P '+sum('three')+'/'+sum('ta')+'</div>'}
function lineView(){return starters26()}
let boardSlot=-1,boardPage=0,boardSort=-1,boardPlayer=0;
const shortStats=['3P','ミドル','レイ','パス','操作','対人','REB','体力','FT','速さ','跳躍','判断','BLK'];
function openBoard(slot=-1){
  boardSlot=slot;boardSort=-1;boardPage=0;
  boardPlayer=slot<0?0:s.line[slot];
  drawBoard();
}
function boardCells(p){
  return p.a.map((v,i)=>'<td title="'+ATTR[i]+' '+Math.floor(v)+'">'+gradeBadge(v)+'<small>'+Math.floor(v)+'</small></td>').join('');
}
function boardRow(p,pinned=false){
  const slot=s.line.indexOf(p.id);
  const meta=p.g+'年 '+POS[p.pos]+(boardSlot>=0?'・適性'+Math.floor(positionSkill(p,boardSlot))+'%':slot>=0?'・先発'+POS[slot]:'・控え');
  return '<tr '+(pinned?'':'onclick="if(!event.target.closest(\'button\')){boardPlayer='+p.id+';drawBoard()}" ')+'class="'+(pinned?'board-current':p.id===boardPlayer?'board-picked':'')+'"><th>'+
    (pinned?'<strong>先発 '+fullname(p)+'</strong>':btn(fullname(p),'boardPlayer='+p.id+';drawBoard()'))+
    '<small>'+meta+'</small></th><td>'+overall(p)+'</td>'+boardCells(p)+'</tr>';
}
function drawBoard(){
  const lineup=boardSlot>=0,starter=lineup?s.roster.find(p=>p.id===s.line[boardSlot]):null;
  let p=s.roster.find(x=>x.id===boardPlayer);
  const score=x=>boardSort>=0?x.a[boardSort]:lineup?fit(x,boardSlot):overall(x);
  const rows=s.roster.filter(x=>x!==starter).sort((a,b)=>score(b)-score(a)||a.id-b.id);
  const size=3,pages=Math.max(1,Math.ceil(rows.length/size));
  boardPage=clamp(boardPage,0,pages-1);
  const visible=rows.slice(boardPage*size,(boardPage+1)*size);
  if(!visible.includes(p)&&p!==starter){p=starter||visible[0];boardPlayer=p.id}
  const sort='<label>並び順 <select onchange="boardSort=this.value-1;boardPage=0;drawBoard()">'+options([lineup?'配置評価':'総合',...ATTR],boardSort+1)+'</select></label>';
  const slots=lineup?'<label>先発枠 <select onchange="openBoard(+this.value)">'+options(POS,boardSlot)+'</select></label>':'';
  const table='<table class="board-table"><thead><tr><th>選手</th><th>総合</th>'+shortStats.map((v,i)=>'<th><button class="stat-order '+(boardSort===i?'sorted':'')+'" aria-label="'+ATTR[i]+'の高い順" onclick="boardSort='+i+';boardPage=0;drawBoard()">'+v+'</button></th>').join('')+'</tr></thead><tbody>'+
    (starter?boardRow(starter,true):'')+visible.map(x=>boardRow(x)).join('')+'</tbody></table>';
  const other=s.line.indexOf(p.id);
  const action=lineup?(starter===p?'候補の行をタップ':btn(other>=0?POS[other]+'の先発と入替':POS[boardSlot]+'に起用','applyBoardStarter()','primary')):
    '<label>個人課題 <select onchange="setP('+p.id+',\'task\',this.value-2)">'+options(['バランス','コーチに一任',...ATTR],p.task+2)+'</select></label>'+
    '<label>ポジション練習 <select onchange="setP('+p.id+',\'convert\',this.value-1);drawBoard()">'+options(['なし',...POS],p.convert+1)+'</select></label>';
  const badges=badgeNames(p).filter((_,i)=>p.badges[i]).join('・')||'特殊能力なし';
  dialog(lineup?'スタメン候補を比較':'能力一覧・育成','<div class="board"><div class="board-tools">'+slots+sort+
    '<div class="board-pager"><button '+(boardPage===0?'disabled':'')+' onclick="boardPage--;drawBoard()">前へ</button> '+(boardPage+1)+' / '+pages+' <button '+(boardPage+1>=pages?'disabled':'')+' onclick="boardPage++;drawBoard()">次へ</button></div></div>'+table+
    '<div class="board-actions"><b>'+fullname(p)+'</b>'+action+'</div><small>'+POS[p.pos]+' ／ サブ '+POS[p.sub]+' '+Math.floor(positionSkill(p,p.sub))+'%　疲労 '+Math.round(p.fat)+'　'+badges+'</small></div>');
}
function applyBoardStarter(){
  if(boardSlot<0||!s.roster.some(p=>p.id===boardPlayer))return;
  lineChange(boardSlot,boardPlayer);drawBoard();toast(POS[boardSlot]+'の先発を変更しました');
}
let lineUndo=null;
function rememberLine(){lineUndo={team:s,ids:[...s.line]}}
function undoLine(){
 if(lineUndo?.team!==s||!lineUndo.ids.every(id=>s.roster.some(x=>x.id===id)))return toast('年度が変わったため戻せません');
 s.line=lineUndo.ids;lineUndo=null;save();render();toast('変更前の5人に戻しました')
}
function lineChange(i,id){if(id===s.line[i])return;rememberLine();let j=s.line.indexOf(id);if(j>=0)s.line[j]=s.line[i];s.line[i]=id;save();render()}
function shotRecord(made,tried){return made+'/'+tried+(tried?' ('+Math.round(made/tried*100)+'%)':'')}
function matchLeader(record){
  const impact=x=>x.pts+1.5*x.ast+x.reb+2*((x.blk||0)+(x.stl||0))-.7*(x.fga-x.fg);
  return [...record.rows].sort((a,b)=>impact(b)-impact(a))[0];
}
function filmRoom(){
  const r=s.records[Math.max(0,selectedRecord)],star=matchLeader(r);
  const canLearn=r===s.records[0]&&r.year===s.year&&!r.review&&!s.match;
  const available=r.rows.filter(x=>x.sec>0&&s.roster.some(p=>p.id===x.id));
  const select=canLearn&&available.length?'<label>振り返る選手 <select id="film-player">'+available.map(x=>'<option value="'+x.id+'" '+(x.id===star.id?'selected':'')+'>'+x.name+'　'+x.pts+'点</option>').join('')+'</select></label><div class="film-options">'+
    ['得点パターン','パス判断','守備の読み'].map((v,i)=>btn(v+'<small>'+['シュート3種','パス・判断力','対人守備・ブロック'][i]+'</small>','reviewFilm('+i+')')).join('')+'</div><small>次戦までに出場選手1人を選択。押したメニューで追加練習を行う。</small>':'';
  dialog('試合の振り返り',(r.promiseResult?'<b>'+r.promiseResult+'</b> ':'')+(r.scoutData?btn('得点推移・エリア分析','readGame()'):'')+'<div class="film-star"><small>北陵　注目選手</small><h2>'+star.name+'</h2>'+star.pts+' 得点　'+star.reb+' REB　'+star.ast+' AST　'+(star.blk||0)+' BLK　'+(star.stl||0)+' STL</div>'+
    '<p>'+r.quarters.map((q,i)=>periodLabel(q.q)+'　'+(i===0&&q.q>1?'累計 ':'')+q.score.map((v,j)=>v-(r.quarters[i-1]?.score[j]||0)).join('–')).join('　／　')+'</p>'+(select?filmAdvice(r.scoutData):'')+select+(r.review?'<p>'+r.review+'</p>':''));
}
function periodLabel(q){return q<=4?'Q'+q:'OT'+(q-4)}
function reviewFilm(index){
  const r=s.records[0],id=Number($('#film-player')?.value);
  const p=s.roster.find(x=>x.id===id);
  if(!p||selectedRecord>0||s.match||r.year!==s.year||r.review||!r.rows.some(x=>x.id===id&&x.sec>0))return;
  const stats=[[0,1,2],[3,11],[5,12]][index];
  if(!stats)return;
  const gains=stats.map(i=>{
    const before=p.a[i];growth(p,i,2.4/stats.length);
    return ATTR[i]+' ＋'+(p.a[i]-before).toFixed(2);
  });
  r.review=fullname(p)+'　'+gains.join('　');log(r.review);save();filmRoom();
}
function recordsView(){let r=s.records[Math.max(0,selectedRecord)];return '<div class="row"><h1>試合記録</h1><b>'+s.records.filter(r=>r.score[0]>r.score[1]).length+'勝 '+s.records.filter(r=>r.score[0]<r.score[1]).length+'敗</b></div>'+(r?'<div class="split"><div class="list">'+s.records.map((x,i)=>btn(x.year+'年目 '+md(x.d)+'　'+x.t+'<br>'+x.score.join(' – ')+'　'+x.opp,'selectedRecord='+i+';render()','item '+(x===r?'selected':''))).join('')+'</div><div class="panel scroll"><h2>北陵 '+r.score.join(' – ')+' '+r.opp+'</h2><small>'+r.t+'　'+md(r.d)+'</small>'+(r.quarters?.length?btn('振り返り','filmRoom()'):'')+(r.goals?.length?btn('目標達成 '+r.goals.length+'人','goalResults()'):'')+(r.quarters?.length?btn('相手成績','quarterReport()'):'')+'<table><tr>'+['選手','分','得点','REB','ORB','BLK','STL','AST','FG','3P'].map(x=>'<th>'+x+'</th>').join('')+'</tr>'+r.rows.map(x=>'<tr><td>'+x.name+'</td><td>'+Math.round(x.sec/60)+'</td><td>'+x.pts+'</td><td>'+x.reb+'</td><td>'+(x.orb??'—')+'</td><td>'+(x.blk??'—')+'</td><td>'+(x.stl??'—')+'</td><td>'+x.ast+'</td><td>'+shotRecord(x.fg,x.fga)+'</td><td>'+shotRecord(x.three,x.ta)+'</td></tr>').join('')+'</table></div></div>':'<div class="box section">最初の練習試合は4月6日。試合後にスコアと個人成績がここに残る。</div>')}
function pauseView(){
 const m=s.match;if(!m)return;
 dialog('作戦ボード','<div class="pause-panel"><strong>北陵　'+m.score.join(' − ')+'　'+m.name+'</strong><p>'+periodLabel(m.q)+'　'+Math.floor(m.clock/60)+'分'+m.clock%60+'秒　'+(m.homeBall?'北陵の攻撃':'北陵の守備')+'</p><div class="actions">'+btn('両校の分析','readGame()')+btn('戦術指示','strategySheet()')+btn('選手交代','substitution()')+btn('観戦に戻る','closeDialog()','primary')+'</div></div>')
}
function matchView(){
  const m=s.match;if(!m)return recordsView();
  const clock=Math.floor(m.clock/60)+':'+String(m.clock%60).padStart(2,'0');
  const main=m.paused?btn(m.turn?'再開':'開始','resume()','primary'):btn('一時停止','pauseView()','analysis-btn');
  const timeoutBtn=m.paused?'':'<button '+(m.toReq||m.timeouts===0?'disabled':'')+' onclick="timeout()">'+(m.toReq?'タイムアウト予約済み':'タイムアウト '+m.timeouts)+'</button>';
  return '<div class="scoreline"><span>'+matchName(m.e)+'　<b>北陵高校</b></span><div class="game-read"><b id="shot-timer"></b> '+(m.tempo||'')+'　相手 '+opponentRead(m)+'</div><strong class="points">'+m.score.join('　–　')+'</strong><span><b>'+m.name+'</b>　'+(m.q<=4?'Q'+m.q:'OT'+(m.q-4))+'　<span id="game-clock">'+clock+'</span></span></div>'+
  '<div class="courtwrap"><canvas id="court" aria-label="試合コート。選手をタップして指定"></canvas><div id="effect-feed" aria-live="polite"></div><div id="cutin" hidden></div><div id="shot-card" role="status" aria-atomic="true" hidden></div></div>'+
  '<div class="play-caption"><strong id="live-call"></strong><span id="last-call"></span></div>'+
  '<div class="matchbar">'+main+btn('作戦','strategySheet()')+btn('交代','substitution()')+btn(m.clutch?calls[m.clutch.kind][0]+' '+m.clutch.left:'勝負手 '+(m.callsLeft??2),'callMenu()',m.clutch?'call-active':'')+timeoutBtn+
  '<label class="speed-control">速度<select aria-label="試合速度" onchange="s.match.speed=[1,2,4,8][this.value];save()">'+options(['標準','2倍','4倍','要所'],[1,2,4,8].indexOf(m.speed))+'</select></label></div>';
}
function possessionStage(m,f) {
  const drive=m.atRim??(m.putback||(!m.long&&m.target%2===0));
  const relay=m.relay!=null;
  const parts=[['advance',relay?.22:.34]];
  if(relay)parts.push(['relay',.40]);
  if(m.thief!=null)parts.push(['steal',1]);
  else{
  if(relay||m.holder!==m.target)parts.push(['pass',.55]);
  parts.push([drive?'drive':'set',.76],['shoot',m.outcome?.rebound!=null?.87:1]);
  if(m.outcome?.rebound!=null)parts.push(['recover',1]);
  }
  let start=0;
  for(const [play,end] of parts){
    if(f<=end)return {play,phase:(f-start)/(end-start),drive};
    start=end;
  }
}
function systemLabel(m){
  return {swing:'パス回し',iso:'アイソレーション',screen:'スクリーン',cut:'裏へのカット',kick:'ドライブ＆キック',break:'速攻',second:'セカンドチャンス'}[m.system]||'攻撃';
}
function showShot(m,p,stage,f){
  const card=$('#shot-card'),o=m.outcome;
  if(stage.play==='steal'&&stage.phase>.52){
    card.hidden=false;card.dataset.kind='block';
    if(m.charge){card.textContent=p.last+' チャージング';return}
    const thief=five(!m.homeBall)[m.thief];
    card.textContent=thief.last+' スティール！'+(thief.badges[6]?'　パスカット発揮':'')+(!m.homeBall&&m.def===3?'　プレス守備':'');
    return;
  }
  card.hidden=!o||!['shoot','recover'].includes(stage.play);
  if(card.hidden)return;
  const revealed=stage.play==='recover'||f>=1;
  const kind=!revealed?'attempt':o.free?'foul':o.block>=0?'block':o.points?'made':'miss';
  const result={attempt:'シュート',made:o.extra!=null?'バスケットカウント ＋2　FT '+o.extra+'/1':'○ 成功 ＋'+o.points,miss:'× ミス',block:'ブロック！',foul:'ファウル　FT '+o.points+'/2'};
  const shot=(m.move?m.move+'・':'')+(m.finishType||(m.long?'3P':'2P'));
  const chance=Number.isFinite(o.fgChance)?'　成功確率 '+Math.round(o.fgChance*100)+'%':'';
  const top=[...(m.effectEvents||[])].sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)).slice(0,3)
    .map(e=>e.playerName+'「'+e.name+'」'+(e.delta>0?'＋':'−')+Math.abs(e.delta)).join('　／　');
  const message=result[kind]+'\n'+systemLabel(m)+'　'+(m.homeBall?'北陵':m.name)+'・'+p.last+'　'+shot+chance+(top?'\n効いた補正　'+top:'');
  if(card.textContent!==message){card.dataset.kind=kind;card.textContent=message}
}
const escHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function visibleEffects(m,stage,f){
  if(m.paused||m.replaying)return [];
  const windows={pass:[.34,.68],screen:[.50,.84],drive:[.50,.88],shoot:[.68,1.02],steal:[.34,1],recover:[.84,1.05]};
  const events=(m.effectEvents||[]).filter(e=>{
    const w=windows[e.at]||windows.shoot;
    return f>=w[0]&&f<=w[1];
  });
  const defTeam=five(!m.homeBall),attTeam=five(m.homeBall),o=m.outcome;
  if(stage.play==='steal'&&stage.phase>.45){
    const thief=defTeam[m.thief];
    if(thief)events.push({name:m.charge?'チャージング':'スティール',playerId:m.charge?attTeam[m.target].id:thief.id,playerName:m.charge?attTeam[m.target].last:thief.last,team:m.charge?(m.homeBall?'home':'away'):(m.homeBall?'away':'home'),kind:'守備',at:'steal',major:true,delta:null});
    if(thief&&!m.charge&&thief.badges[6])events.push({name:'パスカット',playerId:thief.id,playerName:thief.last,team:m.homeBall?'away':'home',kind:'スキル',at:'steal',major:false,delta:null});
  }
  if(stage.play==='recover'&&o){
    if(o.block>=0){
      const blocker=defTeam[o.block];
      events.push({name:o.blockSkill||'ブロック',playerId:blocker.id,playerName:blocker.last,team:m.homeBall?'away':'home',kind:o.blockSkill?'スキル':'守備',at:'recover',major:true,delta:null});
    }
    if(o.rebound!=null&&stage.phase>.35){
      const winner=(o.offensive?attTeam:defTeam)[o.rebound];
      events.push({name:o.reboundSkill||(o.offensive?'攻撃リバウンド':'守備リバウンド'),playerId:winner.id,playerName:winner.last,team:(m.homeBall===!!o.offensive)?'home':'away',kind:o.reboundSkill?'スキル':'リバウンド',at:'recover',major:!!o.reboundSkill,delta:null});
    }
  }
  const order={pass:0,screen:1,drive:2,shoot:3,steal:3,recover:4};
  return events.sort((a,b)=>(order[a.at]-order[b.at])||Math.abs(b.value||0)-Math.abs(a.value||0)).slice(0,5);
}
function updateEffectFeed(m,stage,f,now){
  const feed=$('#effect-feed'),cutin=$('#cutin');
  if(!feed||!cutin)return [];
  const events=visibleEffects(m,stage,f);
  const key=events.map(e=>e.playerId+':'+e.name+':'+e.delta).join('|');
  if(feed.dataset.key!==key){
    feed.dataset.key=key;
    feed.innerHTML=events.map(e=>'<span class="effect-chip '+e.team+(e.major?' major':'')+'"><small>'+escHtml(e.kind)+'</small><b>'+escHtml(e.playerName)+'</b>'+escHtml(e.name)+(e.delta==null?'':' <em>'+(e.delta>0?'＋':'−')+Math.abs(e.delta)+'</em>')+'</span>').join('');
  }
  const major=events.find(e=>e.major);
  const dunkCutin=!major&&stage.play==='shoot'&&(m.finishType==='ダンク'||m.move==='アリウープ');
  if((major||dunkCutin)&&!m.paused){
    const e=major||{name:m.move||m.finishType,playerId:five(m.homeBall)[m.target].id,playerName:five(m.homeBall)[m.target].last,kind:'ハイライト',delta:null,team:m.homeBall?'home':'away'};
    const cutKey=m.turn+':'+e.playerId+':'+e.name;
    if(m.cutinShown!==cutKey){
      m.cutinShown=cutKey;m.cutinUntil=now+1250;
      const player=[...s.roster,...m.away].find(x=>x.id===e.playerId);
      cutin.className='show '+e.team;
      cutin.innerHTML=(player?pic(player,54):'')+'<div><small>'+escHtml(e.kind)+'</small><strong>'+escHtml(e.name)+'</strong><span>'+escHtml(e.playerName)+(e.delta==null?'':'　'+(e.delta>0?'＋':'−')+Math.abs(e.delta))+'</span></div>';
      cutin.hidden=false;
    }
  }
  if(!cutin.hidden&&now>(m.cutinUntil||0)){cutin.hidden=true;cutin.className=''}
  return events;
}
function animate(now){
  const delta=lastFrame?Math.min(180,now-lastFrame):0;
  lastFrame=now;
  const m=s.match,c=$('#court');
  if(m&&c&&!document.hidden){
    const frozen=m.paused||$('#dialog').open;
    if(!frozen&&m.speed===8&&!elapsed&&!isHighlight(m)){
      for(let i=0;i<7&&s.match&&!m.paused&&!isHighlight(m);i++)finishPossession();
      render();requestAnimationFrame(animate);return;
    }
    const duration=m.thief!=null?3000:m.boardCarrier?4200:m.fastBreak?4000:6200;
    if(!frozen)elapsed+=delta*(m.replaying?.6:elapsed>=duration?1:m.slow?1:m.speed===8?2:m.speed);
    const f=Math.min(1,elapsed/duration);
    if(m.thief==null&&!m.outcome)shotPreview(m,five(m.homeBall),five(!m.homeBall));
    if(f>.76){m.shotReleased=true;if(!m.outcome)m.outcome=shotOutcome(m,five(m.homeBall),five(!m.homeBall))}
    const stage=possessionStage(m,f);
    const team=five(m.homeBall),h=team[m.holder],p=team[m.target];
    showShot(m,p,stage,f);
    const activeEffects=updateEffectFeed(m,stage,f,now);
    const holder=stage.play==='advance'||stage.play==='relay'?m.holder:stage.play==='pass'||stage.play==='steal'?m.relay??m.holder:m.target;
    const players=home=>five(home).map(x=>({...x,energy:m.energy[x.id]/100}));
    hitboxes=drawCourt(c,{home:players(true),away:players(false),homeBall:m.homeBall,originHolder:m.holder,finisher:m.target,
      arena:m.e.t.includes('全国')?2:m.e.round?1:0,move:m.move,charge:m.charge,finishType:m.finishType,holder,passFrom:holder,passTo:stage.play==='relay'?m.relay:m.target,system:m.system,screener:m.screener,thief:m.thief,target:m.target,possessionPhase:f,phase:stage.phase,play:stage.play,long:m.long,drive:stage.drive,
      made:!!m.outcome?.points&&!m.outcome?.free,secondChance:!!m.boardCarrier,blocker:m.outcome?.block??-1,rebounder:m.outcome?.rebound??-1,offensiveBoard:!!m.outcome?.offensive,paused:frozen,selected:m.selected,mark:m.mark,effects:activeEffects},now);
    const action={advance:h.last+(m.boardCarrier?' がゴール下で拾う':m.fastBreak?' が速攻で駆け上がる':' がボールを運ぶ'),relay:h.last+' から '+(team[m.relay]?.last||'')+' へ展開',steal:m.charge?p.last+' がチャージング':(five(!m.homeBall)[m.thief]?.last||'')+' がボールを奪う！',pass:team[holder].last+(m.boardCarrier?' が外へ戻す　':' から ')+p.last+' へパス',drive:p.last+' がゴールへ切り込む',
      recover:m.outcome?.block>=0?five(!m.homeBall)[m.outcome.block].last+' がブロック！':'リバウンド争い',set:p.last+' がシュートの体勢へ',shoot:p.last+' の'+(m.finishType||'シュート')};
    const call=m.replaying?'▶ スローリプレイ　'+p.last+'　'+(m.move||m.finishType):m.paused?(!m.turn?(m.rematch||'')+(m.friend?'　元チームメイト '+m.away.find(x=>x.id===m.friend).last+'　':'')+scouting[school(m)][0]+'　'+scouting[school(m)][1]:m.msg):(m.homeBall?'北陵':'相手')+'　'+({cut:'裏へのカット ／ ',kick:'ドライブ＆キック ／ ',iso:'アイソ ／ ',screen:'スクリーン ／ ',swing:'パス回し ／ ',break:'速攻 ／ '}[m.system]||'')+action[stage.play];
    const label=$('#live-call');if(label.textContent!==call)label.textContent=call;
    const previous=m.lastPlay||'';if($('#last-call').textContent!==previous)$('#last-call').textContent=previous;
    const sec=Math.max(0,m.clock-Math.floor(f*m.seconds));
    const timer=$('#shot-timer');
    const remaining=Math.max(0,Math.min(m.clock,m.boardCarrier?14:24)-Math.floor(f*m.seconds));
    timer.textContent=stage.play==='shoot'||stage.play==='recover'?'—':remaining;
    timer.className=remaining<=5?'urgent':'';
    const clock=$('#game-clock');if(clock)clock.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    if(elapsed>=duration+(m.thief!=null?370:m.outcome?.rebound!=null?460:1050)&&!frozen){
      if(!m.replaying&&m.speed===1&&m.outcome?.points&&!m.outcome.free&&(m.clock===m.seconds||m.finishType==='ダンク'||m.move==='アリウープ')){m.replaying=true;elapsed=duration*.69}
      else{elapsed=0;finishPossession();render()}}
  }
  requestAnimationFrame(animate);
}
function settings(){dialog('監督メニュー','<p class="subline">北陵高校　'+s.year+'年目 '+md(s.day)+'　進行状況はこのブラウザに自動保存されます。</p><div class="actions">'+btn(document.fullscreenElement?'全画面を終了':'全画面表示','fullscreen()')+btn('はじめ方・用語','guideView()')+btn('アプリをインストール','installCourtside()')+btn('セーブを書き出す','backup()')+'</div>'+soundtrack.settings()+'<p class="subline"><label>セーブを復元 <input type="file" accept=".json,application/json" onchange="restore(this.files[0])"></label></p>'+btn('最初から始める','confirmNewSeason()','reset-link'))}
function confirmNewSeason(){
  dialog('最初から始めますか？','<p>現在の部員・育成状況・試合記録を消去し、新しい部員で1年目の4月1日から始めます。</p><p>今のチームを残したい場合は、先にセーブを書き出してください。</p><div class="actions">'+btn('キャンセル','settings()')+btn('セーブを書き出す','backup()')+btn('初期化して始める','resetProgress()','reset-confirm')+'</div>');
}
function resetProgress(){
  try{localStorage.removeItem(KEY)}catch{toast('セーブを初期化できませんでした');return}
  location.reload();
}
function backup(){let url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='courtside-year'+s.year+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function restore(file){if(!file)return;try{let raw=await file.text();let data=JSON.parse(raw,(key,v)=>{if(key==='__proto__'||key==='constructor'||key==='prototype')throw Error();if(typeof v==='string'&&/[<>&\x22\x27\x60\x5c;()=]/.test(v))throw Error();if(['id','no','target','holder','seq','focus','scout','grade','q','day','year','speed','pos','sub','role','type','n'].includes(key)&&!(Number.isFinite(v)||typeof v==='boolean'||v===null))throw Error();return v});if(data.v!==1||!Array.isArray(data.roster)||data.roster.length<5||!Array.isArray(data.records)||data.line.length!==5||!data.line.every(id=>data.roster.some(p=>p.id===id))||!Number.isInteger(data.day)||data.day<0||data.day>=365)throw Error();if(!confirm('現在の進行状況を、選んだセーブで置き換えますか？'))return;let old=s;s=data;try{migrateAbilities(s);tab=s.match?'試合':'練習';card=-1;render()}catch(e){s=old;tab=s.match?'試合':'練習';render();throw e}save();closeDialog();toast('セーブを復元しました')}catch{toast('このセーブは読み込めません')}}
$('#menu').onclick=settings;function boot(){let raw;try{raw=localStorage.getItem(KEY)}catch{}const isNew=!raw;if(raw){s=JSON.parse(raw);if(s.v!==1)throw Error('セーブ形式が異なります')}else newGame();migrateAbilities(s);if(s.match)tab='試合';render();requestAnimationFrame(animate);if(isNew&&!guideState().done)tutorial(0)}boot();
function schoolRank(){return s.rep>=14?'強豪校':s.rep>=5?'中堅校':'無名校'}
