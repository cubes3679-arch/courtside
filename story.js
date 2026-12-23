'use strict';
const chapters=[
  [1,'放課後の挑戦状','「蒼陵のエース、去年はうちから30点取ったそうです。最初の試合、どう守りますか？」','外を徹底研究','相手の3P判定 −5pt','走り勝つ','速攻の判定 ＋7pt'],
  [22,'体育館の鍵','「最後の一本だけ、先輩にパスを出してもらえませんか」','二人で居残る','主将と新人の連係 ＋18、疲労 ＋5','全員で休む','全員の疲労 −12'],
  [47,'予選前夜','「残り10秒で同点。最後のボールは誰に託しますか？」','主将を信じる','主将のシュート判定 ＋6pt','新人に託す','新人のシュート判定 ＋8pt'],
  [90,'夏の一対一','「一度でいいから、先輩を抜きたいんです」','抜き方を教える','新人のドライブ巧者 ＋4経験','守り方を教える','新人の密着守備 ＋5経験'],
  [150,'再戦の約束','「あの時の映像、何度も見ました。今度はこっちの番です」','パスコースを読む','スティール率 ＋4pt','裏をかく','裏へのカット判定 ＋9pt'],
  [195,'冬に残すもの','「苦しい時こそ、練習で何度もやった形に戻ろう」','外へ展開','ドライブ＆キック判定 ＋8pt','壁を作る','スクリーン判定 ＋8pt'],
  [255,'新しい背中','「新チームで、最初に仕上げたいのは何ですか？」','二人の呼吸','主将と新人の連係 ＋20','次の練習に集中','次の練習効率2倍'],
  [301,'新人戦の作戦盤','「先輩がいなくても、自分たちで流れを変えたい」','パスをつなぐ','パス回し判定 ＋7pt','一対一で仕掛ける','アイソ判定 ＋7pt']
];
function storyCast(){
  const best=list=>[...list].sort((a,b)=>b.g-a.g||overall(b)-overall(a))[0];
  const captain=s.roster.find(x=>x.id===s.club?.cap)||best(s.roster);
  const rookie=best(s.roster.filter(p=>p.g===1&&p!==captain))||s.roster.find(p=>p!==captain);
  return [captain,rookie];
}
function seasonStory(){
  if(s.story?.year!==s.year)s.story={year:s.year,history:[],rival:null,matchups:[],pending:null,bonus:null};
  return s.story;
}
function rivalGame(e){if(e.school)return e.school==='蒼陵高校';return e.t==='練習試合'||(e.t.includes('県予選')&&e.round===2)}
function rivalAce(){
  const story=seasonStory();
  if(!story.rival&&s.club?.teams?.length)schools();if(!story.rival){
    const p=player(2,1,44);
    p.no=5;p.a[0]=67;p.a[9]=60;p.badges[0]=1;p.role=2;
    p.ace27=true;story.rival=p;
  }
  return story.rival;
}
function rivalLineup(e,away){
  if(!rivalGame(e))return;
  const ace=structuredClone(rivalAce());
  ace.a[0]=Math.min(87,ace.a[0]+seasonStory().matchups.length*3);
  ace.ace27=true;away[1]=ace;
}
function jerseyCard(p,title,away=false){
  return '<div class="cast-card '+(away?'visitor':'')+'">'+pic(p,53)+'<div><small>'+title+'　'+POS[p.pos]+'</small><strong>'+fullname(p)+'</strong></div></div>';
}
function storyView(){
  const t=seasonStory(),[captain,rookie]=storyCast(),ace=rivalAce();
  const episode=t.pending!=null?chapters[t.pending]:null;
  const next=chapters.find(c=>c[0]>s.day);
  const last=t.matchups.at(-1);
  const lead=episode?'<p><b>'+rookie.last+'</b> '+episode[2]+'</p><div class="answers">'+[0,1].map(i=>btn(episode[3+i*2]+'<small>'+episode[4+i*2]+'</small>','storyChoice('+i+')')).join('')+'</div>':
    '<p>'+(t.bonus?'次戦　'+t.bonus.label+'　':'')+(next?'次の出来事　'+md(next[0])+' '+next[1]:'今季の章は終了')+'</p>'+
    t.history.slice().reverse().map(x=>'<div class="line">'+x+'</div>').join('');
  dialog(episode?episode[1]:'北陵の物語','<div class="story-stage">'+jerseyCard(captain,'主将')+jerseyCard(rookie,'期待の新人')+jerseyCard(ace,'蒼陵のエース',true)+'</div>'+
    '<div class="rival-line">蒼陵高校　'+(last?'前回 '+last+'　対戦数 '+t.matchups.length:'初対決を待つ')+'　｜　得意技　コーナー3P</div>'+lead);
  save();
}
function storyChoice(i){
  const t=seasonStory();
  if(t.pending==null||![0,1].includes(i))return;
  const k=t.pending,c=chapters[k],[captain,rookie]=storyCast();
  if(k===1){
    if(i)s.roster.forEach(p=>p.fat=Math.max(0,p.fat-12));
    else{bond(captain,rookie,18);for(const p of [captain,rookie])p.fat=Math.min(90,p.fat+5)}
  }else if(k===3)threshold(rookie,i?10:7,i?5:4);
  else if(k===6){if(i)s.boost=true;else bond(captain,rookie,20)}
  else t.bonus={k,i,id:(i?rookie:captain).id,label:c[4+i*2]};
  const entry=c[1]+'　'+c[3+i*2];
  t.history.push(md(s.day)+'　'+entry);log(entry);t.pending=null;
  closeDialog();save();render();toast(c[4+i*2]);
}
function storyImpact(m,p,effect){
  const b=m.storyBonus;if(!b)return;
  const meta={playerName:'北陵',team:'home',kind:'物語',major:true};
  if(!m.homeBall){if(b.k===0&&!b.i&&m.long)effect('外を研究',-.05,{...meta,at:'shoot'});return}
  if(b.k===0&&b.i&&m.fastBreak)effect('走り勝つ',.07,{...meta,at:'drive'});
  if(b.k===2&&p.id===b.id)effect('信頼',b.i?.08:.06,{...meta,playerId:p.id,playerName:p.last,at:'shoot'});
  if(b.k===4&&b.i&&m.system==='cut')effect('裏をかく',.09,{...meta,playerId:p.id,playerName:p.last,at:'drive'});
  if(b.k===5&&m.system===(b.i?'screen':'kick'))effect('冬の特訓',.08,{...meta,at:b.i?'screen':'pass'});
  if(b.k===7&&m.system===(b.i?'iso':'swing'))effect('作戦盤',.07,{...meta,at:b.i?'drive':'pass'});
}
function duelIntro(m){
  const ace=m.away[1],last=seasonStory().matchups.at(-1);
  dialog(last?'蒼陵との再戦':'ライバル登場','<div class="story-stage">'+jerseyCard(five(true)[1],'北陵')+'<b class="versus">VS</b>'+jerseyCard(ace,'蒼陵',true)+'</div><p>'+ace.last+'「'+(last?'前回は '+last+'。今日は同じ展開にはさせない。':'コーナーで一瞬でも離れたら、打つよ。')+'」</p><p>3P '+Math.floor(ace.a[0])+'　コーナーシューター○　'+(m.storyBonus?.label||'')+'</p>'+btn('作戦を決める','strategySheet()','primary')+' '+btn('コートへ','closeDialog()'));
}
