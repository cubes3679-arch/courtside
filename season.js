'use strict';
const routes26=[
 ['連係','パスで崩す','連係練習・パス回し','パス回しとスクリーン',1],
 ['得点','外から狙う','シュート・速攻','3ポイント',2],
 ['守備','守り切る','守備・走り込み','相手のゴール下',3]
];
function preparation(){return s.prep26??={points:[0,0,0],pick:0}}
function prepDay(type){
 const a=preparation(),i=[1,1,2,2,-1,-1,0,-1,0][type];
 if(i>=0)a.points[i]=Math.min(5,a.points[i]+1)
}
function prepEffect(m,effect){
 const i=m.plan26;if(i==null)return;
 const n=m.ready26[i];if(!n)return;
 const meta={playerName:'北陵',team:'home',kind:'練習の成果'};
 if(i===0&&m.homeBall&&['screen','swing'].includes(m.system))effect('連係練習',n*.012,{...meta,at:m.system==='screen'?'screen':'pass'});
 if(i===1&&m.homeBall&&m.long)effect('外角練習',n*.01,{...meta,at:'shoot'});
 if(i===2&&!m.homeBall&&m.atRim)effect('守備練習',-n*.011,{...meta,at:'drive'})
}
function choose26(i){
 const m=s.match;if(m){if(m.turn||!m.paused)return;m.plan26=i;m.scheme=[1,5,0][i];m.attack=[0,1,0][i];m.def=i===2?2:0;plan();save();render();closeDialog();return}
 preparation().pick=i;save();render()
}
function tactics26(){
 const m=s.match,a=m?.ready26||preparation().points;
 dialog('次戦のゲームプラン','<p>練習1日で対応するメーターが1上昇。次戦で選んだ作戦だけが有効。試合後にリセット。</p><div class="routes26">'+routes26.map((r,i)=>btn('<b>'+r[1]+'</b><small>'+r[2]+'</small>'+meter26(a[i])+'<small>'+r[3]+'の成功率 '+(i===2?'−':'＋')+Number((a[i]*[1.2,1,1.1][i]).toFixed(1))+'pt</small>','choose26('+i+')',(m?m.plan26:preparation().pick)===i?'chosen26':'')).join('')+'</div><p>試合開始前に選ぶと攻守の指示も切り替わります。試合中の指示は自由に変更できます。</p>')
}
function meter26(n){return '<span class="bar26">'+Array.from({length:5},(_,j)=>'<i class="'+(j<n?'filled':'')+'"></i>').join('')+'</span>'}
function prospect26(){
 const a=preparation(),candidates=s.roster.filter(p=>!s.line.includes(p.id));
 const fresh=candidates.filter(x=>!s.records.slice(0,3).some(r=>r.promisedId===x.id));return s.roster.find(x=>x.id===a.kid)||(fresh.length?fresh:candidates).sort((x,y)=>Number(y.form==='成長の壁')-Number(x.form==='成長の壁')||overall(y)-overall(x))[0]||leader()
}
function promise26(){
 const a=preparation(),p=prospect26(),q=person(s.line[p.pos]),other=s.roster.filter(x=>x!==p&&x.g>p.g).sort((x,y)=>overall(y)-overall(x))[0]||q;
 const intro='<div class="ask26">'+pic(p,64)+'<div><b>'+fullname(p)+'　'+POS[p.pos]+'・'+p.g+'年</b><p>'+traits[seedOf(p)%6]+' ／ '+styles[weapon(p)]+'　総合 '+overall(p)+'</p></div></div>';
 let content=a.job?'<p>'+job26(a,p)+'</p>':'<p>「次の試合、自分にもチャンスをもらえませんか？」</p><div class="routes26">'+[['出場を約束','合計5分出場で得意技を磨く。未達で主将の信頼 −3'],['先発に挑戦','先発で出場し4得点。達成で潜在能力＋2'],['練習を支える',other.last+'と3日練習して連係＋8。出場条件なし']].map(([t,d],i)=>btn('<b>'+t+'</b><small>'+d+'</small>','pledge26('+(i+1)+')')).join('')+'</div>';
 dialog('監督への相談',intro+content+'<div class="actions">'+btn('選手ノート','notebook('+p.id+')')+btn('能力を比較','closeDialog();openBoard('+p.pos+')')+(a.job===2&&!s.line.includes(p.id)?btn('先発にする','lineChange('+p.pos+','+p.id+');closeDialog()','primary'):'')+'</div>')
}
function pledge26(job){
 const a=preparation(),p=prospect26();if(a.job||s.match)return;if(job===3&&(!nextEvent()||s.due||nextEvent().d-s.day<3))return toast('次戦まで練習日が3日必要です');
 a.kid=p.id;a.job=job;a.days=0;a.teacher=(s.roster.filter(x=>x!==p&&x.g>p.g).sort((x,y)=>overall(y)-overall(x))[0]||person(s.line[p.pos])).id;
 save();render();promise26()
}
function job26(a,p){return ['出場機会を相談したい','次戦で5分出場','先発で4得点',a.days>=3?'合同課題を達成！':'合同課題　'+a.days+' / 3日'][a.job||0]}
function settle26(m){
 const a=preparation(),p=person(a.kid),st=p&&m.stats[p.id];let msg='';
 if(a.job&&p&&st){m.promisedId=p.id;
 const ok=a.job===1?st.sec>=300:a.job===2?m.starters?.includes(p.id)&&st.pts>=4:a.days>=3;
 if(ok&&a.job===1)growth(p,weapon(p),2);
 if(ok&&a.job===2)p.pot=Math.min(99,p.pot+2);
 if(!ok&&a.job===1)club().trust=Math.max(0,club().trust-3);
 msg=p.last+'　'+job26(a,p)+'　'+(ok?['','達成・'+ATTR[weapon(p)]+'強化','達成・潜在能力＋2','連係＋8'][a.job]:a.job===1?'未達・主将の信頼 −3':'未達');
 log(msg)
 }
 s.prep26=null;s.result26=msg;return msg
}
function day26(type){
 prepDay(type);const a=preparation();
 if(a.job===3&&a.days<3&&![4,5,7].includes(type)&&++a.days===3){bond(person(a.kid),person(a.teacher),8);log(person(a.kid).last+' が合同課題を達成')}
}
function openCards26(){
 dialog('手動練習','<div class="manual26">'+s.hand.map((c,i)=>{const a=CARDS[c.type];return btn('<strong>'+a[0]+'</strong><small>'+md(stopDay(c.n))+'まで・'+(stopDay(c.n)-s.day)+'日</small><span>'+(a[3].map(j=>ATTR[j]).join('・')||['疲労回復','選手を視察','おまかせ','次の練習2倍'][c.type-4])+'</span>','closeDialog();card='+i+';advanceCard()')}).join('')+'</div><p>カードを押すとその日まで進みます。予定がある日は手前で止まります。</p>'+btn('順番を決めてまとめて進める','arrangeWeek()'))
}
function go26(){
 if(seasonStory().pending!=null)return storyView();
 if(s.lesson)return lessonView();if(s.scout)return s.scout===true?scoutDialog():inspect(s.scout);
 if(s.meet.length)return meetView();if(s.due)return navigate('編成');
 weekly(preparation().pick)
}
function home26(){
 const a=preparation(),e=s.due||nextEvent(),p=prospect26(),r=routes26[a.pick],left=e?e.d-s.day:365-s.day;
 const notice=seasonStory().pending!=null?'物語を進める':s.lesson?'個別指導へ':s.scout?'視察を続ける':s.meet.length?'進路面談へ':s.due?'試合前の編成へ':'練習を進める';
 const target=Math.min(stopDay(7),...Array.from({length:7},(_,i)=>s.day+i+1).filter(bonus));
 const form=s.roster.filter(x=>x.fat>=45).length;
 const checks=[
  e?(left?'次戦まで '+left+'日':'今日が試合日'):'新年度へ',
  '方針「'+r[1]+'」準備 '+a.points[a.pick]+'/5',
  a.job?'約束：'+job26(a,p):'約束なし',
  form?'疲労気味 '+form+'人':'疲労は問題なし'
 ];
 const dates=Array.from({length:7},(_,i)=>{const d=s.day+i,v=s.calendar.find(x=>x.d===d),story=chapters.find(x=>x[0]===d);return '<div class="'+(!i?'today26':v?'game26':'')+'"><small>'+dayName(d)+'</small><b>'+date(d).getUTCDate()+'</b><em>'+(v?'試合':story?'物語':bonus(d)?'指導':i?'':'今日')+'</em></div>'}).join('');
 return '<div class="season26"><div class="banner26">'+btn('全国制覇への道 ›','road27()','road27')+'<div><small>'+s.year+'年目　／　'+schoolRank()+'　北陵高校</small><h1>'+md(s.day)+' <span>'+dayName(s.day)+'曜日</span></h1><strong>'+(e?'対 '+rivalName(e):'新年度へ')+'</strong><p>'+(e?matchName(e)+'　'+(left?'あと'+left+'日':'本日開催'):'新入生を迎えよう')+'</p></div></div><section class="week26"><div class="top26"><b>今週の予定</b>'+btn('予定表 ›','calendarView()')+'</div><div class="dates26">'+dates+'</div><div class="check26">'+checks.map(x=>'<span>'+x+'</span>').join('')+'</div><div class="tip26">'+(s.result26||s.log[0])+'</div></section><section class="plan26"><div class="top26"><b>次戦の方針</b>'+btn('方針の効果 ›','tactics26()')+'</div><div class="routes26">'+routes26.map((t,i)=>btn('<b>'+(a.pick===i?'✓ ':'')+t[1]+'</b>'+meter26(a.points[i])+'<small>'+t[2]+'</small>','choose26('+i+')',a.pick===i?'chosen26':'')).join('')+'</div></section><section class="kid26"><div class="top26"><b>'+(a.job?'選手との約束':'監督への相談')+'</b><small>控え選手の出番</small></div>'+btn(pic(p,54)+'<span><b>'+fullname(p)+'　'+POS[p.pos]+'</b><small>'+styles[weapon(p)]+' ／ '+traits[seedOf(p)%6]+'</small><strong>'+job26(a,p)+' ›</strong></span>','promise26()','ask26')+'</section><div class="foot26"><div class="team-tools"><span>チーム管理</span>'+btn('練習カード',busy25()?'go26()':'openCards26()')+btn('選手・育成','openBoard()')+btn('部室・施設','room()')+btn('監督ノート','notesView()')+btn('はじめ方','guideView()',guideState().done?'':'guide-new')+'</div><span class="foot-status">'+(busy25()?'今日の予定を優先':(s.boost?'次の練習2倍　':form?form+'人が疲労気味　':'')+'最長 '+md(target)+' まで')+'</span>'+btn('<small>今日やること</small><strong>'+notice+'　→</strong>','go26()','next26')+'</div></div>'
}
function starters26(){
 const a=preparation(),p=person(a.kid);
 const title=s.due?'対 '+rivalName(s.due)+'　'+matchName(s.due):'スタメン編成';
 return '<div class="five26"><div class="row"><h2>'+title+'</h2><div class="actions">'+(lineUndo?.team===s?btn('元に戻す','undoLine()'):'')+btn('おまかせ編成','rememberLine();autoLine();save();render()')+'</div></div><div class="slots26">'+s.line.map((id,i)=>{
 const x=person(id),fit=Math.floor(positionSkill(x,i));
 return '<section><div class="row"><b>'+POS[i]+'</b><strong>'+overall(x)+' '+gradeBadge(overall(x))+'</strong></div>'+btn(pic(x,52)+'<b>'+fullname(x)+'</b><small>'+(a.kid===id?'★ 約束の選手':styles[weapon(x)])+'</small>','notebook('+id+')','face26')+'<div class="row"><small '+(fit<70?'class="warn26"':'')+'>適性 '+fit+'%</small><small '+(x.fat>40?'class="warn26"':'')+'>疲労 '+Math.round(x.fat)+'</small></div><select aria-label="'+POS[i]+'の先発" onchange="lineChange('+i+',+this.value)">'+s.roster.map(y=>'<option value="'+y.id+'" '+(y.id===id?'selected':'')+'>'+fullname(y)+'　'+POS[y.pos]+'　適性 '+Math.floor(positionSkill(y,i))+'％　総合 '+overall(y)+'</option>').join('')+'</select>'+btn('比較して変更','openBoard('+i+')','primary')+'</section>'
 }).join('')+'</div><div class="control26">'+rotationControl()+'<label>自動方針 <select onchange="s.policy=+this.value;save()">'+options(POLICY,s.policy)+'</select></label>'+(p?btn(p.last+'・'+job26(a,p),'promise26()'):btn('方針を確認','tactics26()'))+(s.due?(canSkip()?btn('省略','startMatch(true)'):'')+btn('試合開始 →','startMatch()','primary'):btn('ホームへ',"navigate(\'練習\')",'primary'))+'</div></div>'
}
function liveGoal26(m){
 const a=s.prep26,p=person(a?.kid),st=m.stats[a?.kid];if(!st||!p||a.job===3)return '';
 const label=a.job===1?Math.floor(st.sec/60)+'分 / 5分':m.starters?.includes(p.id)?st.pts+' / 4点':'先発外';
 return btn('★ '+p.last+' '+label,'focusGoal26()','goal26')
}
function focusGoal26(){
 const id=s.prep26.kid,p=person(id),m=s.match;substitution();
 if(subDraft.line.includes(id))subDraft.slot=subDraft.line.indexOf(id);
 else{subDraft.slot=p.pos;subDraft.candidate=id}
 quickSubSheet()
}
