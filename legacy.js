'use strict';
function club(){return s.club??={money:3,lv:[0,0,0],teams:[],trust:0,hall:[],cups:[],caps:{},retired:[],screen:0}}
const traits=['負けず嫌い','研究熱心','世話好き','冷静沈着','自由奔放','努力家'],styles=['長距離砲','ミドル職人','切り込み隊長','司令塔','ドリブラー','守備の要','リバウンダー','鉄人','FT職人','スピードスター','跳躍力','コートの頭脳','守護神'],hairColors=['#201e2a','#59392b','#223244','#814634','#453138','#36394b'],skins=['#ce916f','#dba780','#efbd96','#b78060'];
const seedOf=p=>(Math.imul(p.id+31,2654435761)^Math.imul(p.hbase||p.h,1597334677))>>>0,weapon=p=>p.a.indexOf(Math.max(...p.a)),person=id=>[...s.roster,...s.alumni].find(x=>x.id===id),leader=()=>s.roster.find(p=>p.id===club().cap)||storyCast()[0];
const pairPanel=(a,b)=>'<div class="pair25"><section>'+a+'</section><section>'+b+'</section></div>';
function notebook(id){
 const p=person(id),n=seedOf(p),a=s.roster.filter(x=>x!==p).sort((x,y)=>chemistry(p,y)-chemistry(p,x)),weak=p.a.indexOf(Math.min(...p.a)),r=a.find(x=>x.pos===p.pos),mentor=person(p.mentor)||a.find(x=>x.g>p.g),friend=a[0];
 const rel=(t,x)=>x?'<p>'+t+'　'+fullname(x)+'　連係 '+Math.floor(chemistry(p,x))+'</p>':'';
 dialog('選手ノート',pairPanel(pic(p,64)+' <b>'+fullname(p)+'　'+traits[n%6]+'</b><p>'+['ミニバス時代は控え。','陸上部から転向。','兄の背中を追って入部。','公園のコートで独学。','中学時代は主将。'][(n>>>5)%5]+['「最後の一本は任せてください」','「相手の癖、見つけました」','「後輩と残っていいですか」','「まず一本、守りましょう」','「新しい技を試したいです」','「今日も朝練に来ました」'][n%6]+'</p>武器　'+styles[weapon(p)]+'　課題　'+ATTR[weak]+'<p>'+(p.path||p.form||'平常')+'　'+(p.inherit||'')+'</p>',s.roster.includes(p)?'目標　'+(p.goal||'先発出場')+(p.met?'　達成':'')+rel(friend&&chemistry(p,friend)>=12?'親友':'練習仲間',friend)+rel('競争相手',r)+rel(p.mentor?'師匠':'師匠候補',mentor)+btn('自主練を相談','talk('+id+')','primary')+btn('主将に任命','appoint('+id+')'):'引退　'+(p.left||'記録なし')+'年目　'+btn('永久欠番にする','retireNo('+id+')')))
}
function appoint(id){const l=club();if(l.cap!==id){l.cap=id;l.trust=0}save();closeDialog();render();toast('主将　'+fullname(person(id)))}
function retireNo(id){const p=person(id);if(club().retired.includes(p.no))return toast('登録済み');dialog('背番号 '+p.no+' を永久欠番にしますか',btn('登録する','club().retired.push('+p.no+');numbers();save();closeDialog();render()','primary'))}
function talk(id){const p=person(id),weak=p.a.indexOf(Math.min(...p.a));dialog(p.last+' の自主練','<p>「得意な'+ATTR[weapon(p)]+'と、苦手な'+ATTR[weak]+'。どちらを練習しましょう？」</p><p>個人課題を変えると成長の壁を越えられる。</p>'+[weapon(p),weak,-2].map(i=>btn(ATTR[i]||'バランス','setP('+id+',\'task\','+i+');closeDialog()')).join(''))}
function graduate(p){
 if(p.left)return;p.left=s.year;p.path=overall(p)>=75?'プロ入り':overall(p)>=53?'大学バスケ':'社会人クラブ';
 const a=s.roster.filter(x=>x.g<3).sort((x,y)=>chemistry(p,y)-chemistry(p,x)),kid=a.find(x=>x.mentor===p.id)||a.find(x=>x.pos===p.pos)||a[0];if(!kid)return;
 const i=p.badges.findIndex((v,i)=>v&&kid.badges[i]<skillCaps[i]);if(i<0)return growth(kid,weapon(p),1);
 kid.badges[i]++;kid.inherit=p.last+'先輩から '+badgeNames(kid)[i]+' を継承';log(kid.last+' が '+kid.inherit)
}
function clubDay(){
 const l=club();l.trust=Math.min(100,l.trust+.25);
 for(const p of s.roster)if(p.until&&p.until<=absolute()){p.form='平常';p.until=0}
 if(s.day%28)return;l.money++;const p=pick(s.roster);
 if(!p.awake&&Math.random()<.27){p.form=pick(['成長の壁','スランプ']);p.until=p.form==='スランプ'?absolute()+14:0;log(p.last+'　'+p.form+'。自主練を相談しよう')}
 if(s.alumni.length&&Math.random()<.35){let ob=pick(s.alumni);growth(p,weapon(ob),1.5);log('OB '+ob.last+' が '+p.last+' に'+ATTR[weapon(ob)]+'を指導')}
}
let agenda=[];
function arrangeWeek(j=-1){
 if(j<0)agenda=[];else if(agenda.includes(j))agenda=agenda.filter(x=>x!==j);else agenda.push(j);
 const days=agenda.reduce((n,i)=>n+s.hand[i].n,0);
 dialog('手札で週間計画','<div class="room25"><p>実施順に選択。再タップで解除。予定が入るとそこで停止し、最後のカードは残り日数分だけ練習します。</p>'+s.hand.map((c,i)=>btn((agenda.includes(i)?(agenda.indexOf(i)+1)+'．':'')+CARDS[c.type][0]+' '+c.n+'日','arrangeWeek('+i+')',agenda.includes(i)?'primary':'')).join('')+'<p>'+agenda.map(i=>CARDS[s.hand[i].type][0]).join(' → ')+'</p>'+(days?btn('最大'+Math.min(days,7)+'日進める','weekly(3)','primary'):'')+'</div>')
}
function busy25(){return s.match||s.due||s.lesson||s.scout||s.meet.length||seasonStory().pending!=null}
function weekly(mode){
 if(busy25())return toast('本日の予定を先に進めてください');
 closeDialog();const end=Math.min(365,s.day+7),year=s.year,start=s.day,done=[];
 while(s.day<end&&s.year===year&&!busy25()){
 if(mode===3&&!agenda.length)break;
 const priority=avg(s.roster.map(p=>p.fat))>43?[4,8,0,1,2,6]:[[8,0,1,2,3,6,7],[0,1,8,6,7],[2,3,8,6,7]][mode%3];
 const pref=priority.find(t=>s.hand.some(c=>c.type===t));card=mode===3?agenda.shift():pref==null?0:s.hand.findIndex(c=>c.type===pref);
 const prev=s.day;done.push(CARDS[s.hand[card].type][0]);advanceCard(end);
 if(s.day<=prev||nextEvent()?.d-s.day===7)break
 }
 club().report=md(start)+' → '+md(s.day)+'　'+done.join('・');log(club().report);save();render()
}
function special(i){
 const l=club(),week=s.year*100+Math.floor(s.day/7);if(l.special===week||busy25())return toast('今週は実施できません');
 if(i===1&&l.money<2)return toast('部費が足りません');if(i===2&&l.screen>=5)return toast('習得済み');
 const p=pick(s.roster.filter(x=>!s.line.includes(x.id)));if(!p)return toast('控えが必要です');const q=person(s.line[p.pos]);l.special=week;
 if(!i){const win=fit(p,p.pos)+rnd(-9,9)>fit(q,p.pos)+rnd(-9,9);growth(win?p:q,5,1);bond(p,q,3);l.report='紅白戦　'+p.last+' 対 '+q.last+'　'+(win?p:q).last+' が競り勝ち、対人守備を磨いた';if(win&&!p.awake&&Math.random()<.18){p.awake=true;p.form='開花';p.pot=Math.min(99,p.pot+8);l.report+='　才能開花！'}}
 if(i===1){l.money-=2;for(const x of s.roster){growth(x,x.tal,1.8);x.fat=Math.min(85,x.fat+6)}l.report='合宿で全員が得意課題に集中。疲労＋6'}
 if(i===2){l.screen++;l.report='スクリーン連係 Lv.'+l.screen+'　試合で成功率上昇'}
 if(i===3){const x=s.roster.filter(x=>x.g>p.g).sort((a,b)=>overall(b)-overall(a))[0]||q;if(x.g>p.g)p.mentor=x.id;bond(x,p,8);growth(p,weapon(x),1.5);l.report=x.last+' が '+p.last+' に '+ATTR[weapon(x)]+' を指導'}
 log(l.report);save();render();room()
}
function upgrade25(i){let l=club(),cost=l.lv[i]+2;if(l.money<cost||cost>6)return toast('部費不足または最大レベル');l.money-=cost;l.lv[i]++;save();room(1)}
function schools(){
 const l=club();if(l.year===s.year){l.teams[8].a[1].ace27=true;return l.teams;}
 const first=!l.teams.length;l.year=s.year;l.teams=[...rivals,'蒼陵高校'].map((name,i)=>{
 const prev=l.teams[i],a=Array.from({length:9},(_,j)=>{
 let p=prev?.a[j];if(!p||p.g>=3)return player(prev?1:1+j%3,j,40+i%4*2+Math.min(13,s.year),false);
 p.g++;p.a=p.a.map(x=>Math.min(96,x+rnd(1,4)));return p});
 return {name,a,w:0,l:0}
 });
 const story=seasonStory();if(first&&story.rival)l.teams[8].a[1]=story.rival;
 const ace=l.teams[8].a[1];ace.ace27=true;ace.a[0]=Math.max(67,ace.a[0]);ace.badges[0]=1;ace.role=2;story.rival=ace;return l.teams
}
function rivalName(e){if(!e.school&&e.t.includes("全国"))return elite[(s.year+(e.t.startsWith("冬")?2:0))%4][0];return e.school||(rivalGame(e)?'蒼陵高校':rivals[(e.d+s.year+e.round)%rivals.length])}
function versus(e){const a=structuredClone(lookup27(rivalName(e)).a);if(eliteIndex(rivalName(e))>=0)return a;for(const p of a)p.a=p.a.map(x=>clamp(x+opponent(e)-46,15,99));return a}
function tournament(m,win){
 const l=club(),e=m.e,teams=eliteIndex(m.name)>=0?nationalTeams():schools(),opp=teams.find(x=>x.name===m.name);
 if(opp)opp[win?'l':'w']++;
 l.money+=win?2:1;l.trust=Math.min(100,l.trust+(win?6:2));l.caps[s.year]=fullname(leader());
 for(const p of s.roster){const st=m.stats[p.id];if(!st)continue;
 if(m.starters?.includes(p.id)&&!p.met){p.met=true;log(p.last+' が先発目標を達成');growth(p,p.tal,.5)}
 if(st.pts>=15&&!p.awake&&Math.random()<.12){p.awake=true;p.form='覚醒';p.pot=Math.min(99,p.pot+6);log(p.last+' が覚醒！')}}
 if(e.t.includes('全国')&&e.round===3&&win)l.hall.unshift({year:s.year,title:e.t,ids:s.roster.map(x=>x.id)});
 if(!e.round)return;
 let cup=l.cups.find(c=>c.year===s.year&&c.title===e.t);if(!cup){cup={year:s.year,title:e.t,stages:[]};l.cups.unshift(cup)}
 const score=t=>Math.round(avg(t.a.map(overall))*1.3)+rnd(-8,14),other=teams.filter(t=>t.name!==m.name).sort((a,b)=>Number(b.name==='蒼陵高校')-Number(a.name==='蒼陵高校'));
 let list=(cup.rest||other.map(t=>t.name)).slice(0,[0,6,2,0][e.round]);
 for(let k=e.round;k<=3;k++){
 const rows=k===e.round?['北陵 '+m.score.join('–')+' '+m.name]:[],won=[];
 for(let j=0;j+1<list.length;j+=2){
 let a=teams.find(t=>t.name===list[j]),b=teams.find(t=>t.name===list[j+1]),x=score(a),y=score(b);if(x===y)y++;
 a[x>y?'w':'l']++;b[y>x?'w':'l']++;rows.push(a.name+' '+x+'–'+y+' '+b.name);won.push(x>y?a.name:b.name)}
 cup.stages[k-1]=rows;
 if(win){cup.rest=won.slice(1);if(k===3)cup.champ='北陵高校';return won[0]}
 list=k===e.round?[m.name,...won]:won;if(k===3)cup.champ=list[0]
 }
}
function room(i=0){
 const l=club(),teams=schools(),cap=leader(),tabs=['計画','施設','順位','選手','大会','記録','記念館'];
 const bar=tabs.map((t,j)=>btn(t,'room('+j+')',i===j?'primary':'')).join('');
 let html='',names=[...s.roster,...s.alumni];
 const rank=(a,k)=>[...a].sort((x,y)=>k(y)-k(x));
 if(!i)html=pairPanel('<b>最大7日間を自動進行</b><p>手札を自動選択。予定や試合通知で停止し、最後のカードは残り日数分だけ実施。</p>'+['連係優先','攻撃優先','守備優先'].map((t,j)=>btn(t,'weekly('+j+')','primary')).join('')+btn('自分で順番を決める','arrangeWeek()'),'<b>週に1度の特別練習</b><p>'+['紅白戦','合宿・部費2','スクリーン Lv.'+l.screen,'先輩の指導'].map((t,j)=>btn(t,'special('+j+')')).join('')+'</p>'+(l.report||'控えにもチャンスを。'));
 if(i===1)html='<p>28日ごとに部費＋1、試合で＋1、勝てばさらに＋1</p>'+['シュート場　シュート成長＋5％','トレーニング室　身体能力の成長＋5％','ケアルーム　休養の回復量＋2'].map((t,j)=>'<div class="row line">'+t+' Lv.'+l.lv[j]+btn(l.lv[j]>=5?'最大':'強化　部費'+(l.lv[j]+2),'upgrade25('+j+')')+'</div>').join('');
 if(i===2){const ours={name:'北陵高校',a:s.roster,w:s.records.filter(r=>r.year===s.year&&r.score[0]>r.score[1]).length,l:s.records.filter(r=>r.year===s.year&&r.score[0]<r.score[1]).length},power=t=>Math.round(avg(rank(t.a,overall).slice(0,5).map(overall)))+2*(t.w-t.l),list=rank([...nationalTeams(),...teams,ours],power).map((t,j)=>'<p>'+(j+1)+'　'+t.name+'　'+t.w+'勝 '+t.l+'敗　評価 '+power(t)+'</p>');html=pairPanel(list.slice(0,9).join(''),list.slice(9).join(''))}
 if(i===3){const all=[...teams,...nationalTeams()].flatMap(t=>t.a);html=[1,2,3].map(g=>'<p>'+g+'年　'+rank(all.filter(p=>p.g===g),overall).slice(0,3).map(p=>btn(pic(p,26)+' '+p.last+' '+overall(p),'watch25('+p.id+')')).join('')+'</p>').join('')+'名前を押すと他校の選手を視察'}
 if(i===4)html=l.cups.length?cupView(0):'公式戦後に他校の結果と勝ち上がりを表示';
 if(i===5){const sums={};for(const r of s.records)for(const x of r.rows){const a=sums[x.id]??=[0,0,0];a[0]+=x.pts;a[1]+=x.ast;a[2]+=x.reb}
 html=pairPanel('<b>歴代ベスト5・総合順</b>'+POS.map((t,j)=>{let p=rank(names.filter(x=>x.pos===j),overall)[0];return '<p>'+t+'　'+(p?fullname(p)+'　'+overall(p):'—')+'</p>'}).join(''),['得点','アシスト','リバウンド'].map((k,j)=>{let val=p=>sums[p.id]?.[j]||0;return '<p><b>'+k+'</b><br>'+rank(names,val).filter(val).slice(0,3).map(p=>p.last+' '+val(p)).join(' ／ ')+'</p>'}).join(''))}
 if(i===6)html=pairPanel('歴代主将　'+Object.entries(l.caps).map(([y,n])=>y+'年目 '+n).join(' ／ ')+'<p>永久欠番　'+(l.retired.join('・')||'なし')+'</p>卒業生の選手ノートから欠番を登録',l.hall.map(h=>'<p>'+h.year+'年目 '+h.title+' 優勝</p>'+h.ids.map(person).filter(Boolean).map(p=>pic(p,34)).join('')).join('')||'全国優勝でチームの集合イラストを記録');
 dialog('部室　部費 '+l.money+'　主将 '+cap.last+'　信頼 '+Math.floor(l.trust),'<div class="room25"><div class="roomnav">'+bar+'</div>'+html+'</div>');save()
}
function cupView(i){const c=club().cups[i];return '<select onchange="dialog(\'大会表\',cupView(+this.value))">'+options(club().cups.map(x=>x.year+'年目 '+x.title),i)+'</select>'+pairPanel('1回戦<p>'+(c.stages[0]||[]).join('<br>')+'</p>','準決勝<p>'+(c.stages[1]||[]).join('<br>')+'</p>決勝　'+(c.stages[2]||[]).join('')+'<p>優勝　'+(c.champ||'未定')+'</p>')}
function watch25(id){let t=[...schools(),...nationalTeams()].find(t=>t.a.some(x=>x.id===id)),p=t.a.find(x=>x.id===id);dialog(t.name+'　'+fullname(p),pic(p,70)+' '+POS[p.pos]+'　'+p.h+'cm　'+styles[weapon(p)]+'<p>'+ATTR.map((x,i)=>x+' '+Math.floor(p.a[i])).join(' ／ ')+'</p>'+btn('一覧に戻る','room(3)'))}
function flavor(m,p,h,effect){
 const team=m.homeBall?'home':'away',own=(player,at='shoot',kind='個性')=>({playerId:player.id,playerName:player.last,team,kind,at});
 if(p.form==='スランプ')effect('スランプ',-.04,own(p));
 if(m.homeBall&&m.system==='screen'&&club().screen)effect('連係戦術',club().screen*.008,{playerName:'北陵',team:'home',kind:'戦術',at:'screen'});
 if(m.homeBall&&m.on.includes(leader().id)&&club().trust>=50)effect('主将の信頼',.015,{playerId:leader().id,playerName:leader().last,team:'home',kind:'チーム',at:'shoot'});
 if(m.zone===p.id&&m.turn<m.zoneEnd)effect('ゾーン',.085,{...own(p,'shoot','覚醒'),major:true});
 if(m.move)effect(m.move,.025,{...own(p,m.move==='アリウープ'?'pass':'drive','技'),major:m.move==='アリウープ'});
 const k=seedOf(p)%6;if([m.q>=4,m.turn>65,false,m.clock<=45,m.system==='iso',false][k])effect(traits[k],.02,own(p,m.system==='iso'?'drive':'shoot'));
 if(seedOf(h)%6===2&&h!==p)effect('仲間思い',.015,own(h,'pass'))
}
function moveFor(m,p,h){
 if(m.thief!=null)return '';
 if(m.finishType==='ダンク'&&p!==h&&h.a[3]>=50)return 'アリウープ';
 if(m.system==='iso'&&p.a[4]>=45)return m.long?'ステップバック':'クロスオーバー';
 if(!m.long&&!m.atRim&&p.a[1]>=47)return 'フェイダウェイ';
 return ''
}
