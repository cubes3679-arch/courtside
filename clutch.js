'use strict';
const challenges=[
  ['遠距離砲','three',2,'3P成功','3P判定 ＋3pt'],
  ['司令塔','ast',3,'アシスト','パスを受けた味方の判定 ＋3pt'],
  ['ゴール下の番人','blk',1,'ブロック','相手の2P判定 −3pt'],
  ['セカンドチャンス','reb',4,'リバウンド','攻撃リバウンド後の判定 ＋5pt'],
  ['タフショット','pts',10,'得点','体力40%以下の判定 ＋4pt'],
  ['切り札','pts',4,'ベンチスタートで得点','途中出場時の判定 ＋3pt']
];
function goalFor(p){return p.goal??[1,0,4,3,2][p.pos]}
function goalPicker(p){
  const goals=challenges.map(([name,key,count,label,bonus],i)=>{
    const level=p.badges[12+i];
    const title=name+['','○','◎'][level];
    return '<button class="'+(goalFor(p)===i?'goal-picked':'')+'" onclick="pickGoal('+p.id+','+i+')"><b>'+title+'</b>　'+(level===2?'習得完了':p.bx[12+i]+' / '+(level+1)+'試合')+'<small>'+label+' '+count+'　｜　'+bonus+' / 段階</small></button>';
  });
  return '<p>試合ごとに1つ挑戦。達成1回で○、さらに2回で◎。選択中の目標は緑で表示。</p><div class="goals">'+goals.join('')+'</div>';
}
function pickGoal(id,i){
  const p=s.roster.find(p=>p.id===id);
  if(!p||s.match)return;
  p.goal=i;save();skillBook(id,3);
}
function goalDone(m,p){
  const i=goalFor(p),[,key,count]=challenges[i];
  return (i!==5||(m.starters&&!m.starters.includes(p.id)))&&m.stats[p.id][key]>=count;
}
function settleGoals(m){
  const results=[];
  for(const p of s.roster){
    const i=goalFor(p)+12;
    if(p.badges[i]>=2||!goalDone(m,p))continue;
    const level=p.badges[i];
    threshold(p,i,1);
    results.push(fullname(p)+'　'+badgeNames(p)[i]+(level===p.badges[i]?'　次の段階まであと1試合':' 習得！'));
  }
  return results;
}
function goalResults(){
  const record=s.records[Math.max(0,selectedRecord)];
  dialog('目標達成',record.goals.map(x=>'<p class="goal-win">'+x+'</p>').join(''));
}
function signatureSkills(m,p,h,defender,effect){
  const skill=(player,at='shoot')=>({playerId:player.id,playerName:player.last,kind:'スキル',at});
  if(m.long)effect('遠距離砲',.03*p.badges[12],skill(p));
  if(h!==p)effect('司令塔',.03*h.badges[13],skill(h,'pass'));
  if(!m.long)effect('ゴール下の番人',-.03*defender.badges[14],{...skill(defender),team:m.homeBall?'away':'home'});
  if(m.boardCarrier)effect('セカンドチャンス',.05*p.badges[15],skill(p));
  if(m.energy[p.id]<=40)effect('タフショット',.04*p.badges[16],skill(p));
  if(m.starters&&!m.starters.includes(p.id))effect('切り札',.03*p.badges[17],skill(p));
}
const calls=[
  ['一点突破','自校のシュート3本に＋12pt。打った選手は体力を追加で6消費。'],
  ['封鎖','相手のシュート3本に−10pt。守備に出た5人は毎回体力を3消費。'],
  ['立て直し','今コートにいる5人の体力をすぐに18回復。']
];
function callMenu(){
  const m=s.match;
  const left=m.callsLeft??2;
  const active=m.clutch?calls[m.clutch.kind][0]+' 発動中　残り'+m.clutch.left+'本':'試合中に合計2回。判定済みのシュートは対象外。';
  const targets=five(true).map(p=>{
    const i=goalFor(p),[name,key,count,label]=challenges[i];
    const progress=p.badges[i+12]===2?'習得済':goalDone(m,p)?'達成！':i===5&&m.starters?.includes(p.id)?'先発対象外':m.stats[p.id][key]+'/'+count;
    return '<div>'+p.last+'　'+name+'　'+label+'　'+progress+'</div>';
  });
  dialog('勝負手　残り'+left+'回','<p>'+active+'</p><div class="call-cards">'+calls.map(([name,desc],i)=>'<button '+(!left||m.clutch?'disabled':'')+' onclick="useCall('+i+')"><strong>'+name+'</strong><small>'+desc+'</small></button>').join('')+'</div><h3>出場中の選手目標</h3><div class="live-goals">'+targets.join('')+'</div>');
}
function useCall(kind){
  const m=s.match;
  if(!m||!calls[kind]||m.clutch||m.callsLeft===0)return;
  m.callsLeft=(m.callsLeft??2)-1;
  if(kind===2){
    for(const id of m.on)m.energy[id]=Math.min(100,m.energy[id]+18);
  }else m.clutch={kind,left:3};
  if(!m.shotReleased)m.shotPreview=null;
  closeDialog();save();render();toast(calls[kind][0]+' 発動！');
}
function callEffect(m,effect){
  const c=m.clutch;
  if(!c||m.homeBall!==(c.kind===0))return;
  effect(calls[c.kind][0],c.kind===0?.12:-.10,{playerName:'北陵',team:'home',kind:'勝負手',at:'shoot',major:true});
  m.callOnShot=true;
}
function chargeCall(m,p){
  if(!m.callOnShot||!m.clutch)return;
  const c=m.clutch;
  for(const id of c.kind===0?[p.id]:m.on)m.energy[id]=Math.max(0,m.energy[id]-(c.kind===0?6:3));
  if(--c.left===0)m.clutch=null;
  m.callOnShot=false;
}
