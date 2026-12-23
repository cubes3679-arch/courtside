'use strict';
const scouting=[
 ['外角型','パスを回し、外のシューターを空ける。',1,.58,['kick','swing','screen','kick','swing']],
 ['高さ重視','スクリーンからゴール下へ。外への展開もある。',2,.18,['cut','screen','screen','cut','iso']],
 ['速攻型','守備リバウンドから走る。速い選手に注意。',2,.32,['cut','swing','iso','screen']],
 ['圧力型','パスコースを狙う。ボール運びが勝負。',0,.35,['iso','swing','screen','kick','cut']]
];
function school(m){const idx=eliteIndex(m.name);if(idx>=0)return elite[idx][4];return [0,1,2,3,1,0,3,2][rivals.indexOf(m.name)]??2}
function opposition(m,team){
 const k=school(m),info=scouting[k];
 m.system=pick(info[4]);
 m.long=m.system==='kick'||(m.system!=='cut'&&Math.random()<info[3]);
 const star=team.find(p=>p.star27!=null||p.ace27);
 if(star&&Math.random()<(m.mark===star.id?.19:.34)){
   const i=star.star27;
   if(i===5||i===3){m.holder=team.indexOf(star);m.system=i===5?'swing':'screen'}
   else{m.target=team.indexOf(star);m.long=i===2||star.ace27?Math.random()<.83:i===6&&Math.random()<.3;m.system=i===6||i===0?'iso':m.long?'kick':i===1?'screen':'cut';return}
 }
 const best=weighted(team,p=>(p.a[m.long?0:2]+(m.long?0:(p.h-175)*.5))**3);
 m.target=team.indexOf(best);
}
function trackPlay(m,o,side){
 const a=m.scoutData??={zones:Array.from({length:2},()=>[[0,0],[0,0],[0,0]]),runs:[0,0],best:[0,0],line:[m.score[0]-m.score[1]-(side?-1:1)*(o.points||0)],breaks:[0,0],second:[0,0],lost:[0,0],partial:m.turn>0};
 if(o.steal!=null){if(!m.charge)a.lost[side]++}
 else if(!o.free){const z=a.zones[side][m.long?2:m.atRim?0:1];z[1]++;if(o.points)z[0]++}
 if(o.points){
   if(m.system==='break')a.breaks[side]+=o.points;
   if(m.system==='second')a.second[side]+=o.points;
   a.runs[1-side]=0;a.runs[side]+=o.points;
   a.best[side]=Math.max(a.best[side],a.runs[side]);
   if(side&&a.runs[1]>=7&&a.runs[1]-o.points<7)m.alertRun=true;
 }
 a.line.push(m.score[0]-m.score[1]);
}
function isHighlight(m){
 return m.slow||m.toReq||m.clock<=35||m.q>=4&&m.clock<=120||(m.fastBreak&&m.turn%2===0)||m.putback||m.clutch||m.turn%13===0||m.finishType==='ダンク'||m.targetId!=null;
}
function chartLine(a){
 const high=Math.max(5,...a.line.map(Math.abs)),step=600/Math.max(1,a.line.length-1);
 const path=a.line.map((v,i)=>(i?'L':'M')+(step*i).toFixed(1)+' '+(36-v*32/high).toFixed(1)).join('');
 return '<svg viewBox="0 0 600 72" preserveAspectRatio="none" aria-label="点差の推移"><path stroke="#8096ab" stroke-dasharray="4 5" d="M0 36H600"/><path fill="none" stroke="#6ae1ce" stroke-width="2.5" vector-effect="non-scaling-stroke" d="'+path+'"/></svg>';
}
function readGame(){
 const m=s.match,r=m||s.records[Math.max(0,selectedRecord)],a=r.scoutData,name=m?m.name:r.opp;
 const info=scouting[school({name})],z=a?.zones[1],points=z?.map(([g],i)=>g*(i===2?3:2));
 let d=info[2],hint=info[1];
 if(points&&Math.max(...points)>=6){
   const i=points.indexOf(Math.max(...points));d=i===2?1:2;
   hint=['ゴール下','ミドル','3P'][i]+'から '+points[i]+' 失点。'+(d===1?'外を締めると中が空く。':'中を締めると外が空く。');
 }
 const row=(l,x,y)=>'<div class="duorow"><b>'+x+'</b><span>'+l+'</span><b>'+y+'</b></div>';
 const fmt=([g,n])=>n?g+'/'+n+'　'+Math.round(g/n*100)+'%':'—';
 const stats=a?['ゴール下','ミドル','3P'].map((l,i)=>row(l,fmt(a.zones[0][i]),fmt(a.zones[1][i]))).join('')+row('速攻得点',...a.breaks)+row('攻撃リバウンド後の得点',...a.second)+row('被スティール',...a.lost)+row('最大連続得点',...a.best):'<p>試合開始後にシュート成功数・試投数・成功率を表示</p>';
 const labels=['標準守備','3P警戒','ゴール下警戒','プレス守備'];
 const controls=m?'<div class="coach-buttons">'+labels.map((l,i)=>btn((m.def===i?'✓ ':'')+l,'applyDefense('+i+')',m.def===i?'primary':'')).join('')+'</div><small>プレスは体力消費が大きい。</small>':btn('振り返りに戻る','filmRoom()');
 dialog(m?'ベンチ分析':'試合分析','<div class="coach-grid"><section>'+row('成功 / 試投','北陵',name)+stats+(a?.partial?'<small>更新後のプレーのみ集計</small>':'')+'</section><section><div class="trend"><strong>北陵 '+r.score.join(' − ')+' '+name+'</strong>'+(a?chartLine(a)+'<small>上が北陵リード　／　横軸はプレー順</small>':'')+'</div><b>'+name+'　'+info[0]+'</b><p>'+hint+'</p>'+(m?'<small>推奨　'+labels[d]+'</small>':'')+controls+'</section></div>');
}
function applyDefense(i){
 const m=s.match;if(!m)return;
 m.def=i;if(!m.shotReleased)m.shotPreview=null;closeDialog();save();render();toast('守備を変更しました');
}
function filmAdvice(a){
 if(!a)return '';
 const [home,away]=a.zones;
 const attempts=home.reduce((n,z)=>n+z[1],0);
 const made=home.reduce((n,z)=>n+z[0],0);
 const pct=Math.round(100*made/Math.max(1,attempts));
 const [inside,,outside]=away;
 let why,lesson;
 if(a.lost[0]>=7&&a.lost[0]>a.lost[1]){
   why='相手にボールを奪われた回数は '+a.lost[0]+' 回。';lesson='パス判断';
 }else if(inside[1]>=10&&inside[0]/inside[1]>=.56){
   why='ゴール下で '+inside[1]+' 本中 '+inside[0]+' 本を決められた。';lesson='守備の読み';
 }else if(outside[0]>=7&&outside[0]/outside[1]>=.38){
   why='相手の3Pだけで '+outside[0]*3+' 失点。';lesson='守備の読み';
 }else if(attempts){
   why='北陵のFG成功率は '+pct+'%。'+(pct>=50?'好調な形を磨こう。':'シュートの精度を高めよう。');lesson='得点パターン';
 }else return '';
 return '<p class="film-note">'+why+'　おすすめ練習　<b>'+lesson+'</b></p>';
}
