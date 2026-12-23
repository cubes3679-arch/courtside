'use strict';
// School, region, inaugural ace, slot, tactical identity, strength, specialty, counter, voice, signature attributes
const elite=[
 ['暁星館','福岡','火野 伊吹',2,2,58,'稲妻ドライブ','速攻を消す。戻りを優先しよう。','一歩目で置き去りにする。',[9,4,2]],
 ['御影大附属','兵庫','岩城 岳',4,1,62,'不動の壁','中は危険。外へ振って3Pを狙おう。','この下は、俺の場所だ。',[12,6,2]],
 ['湖西白嶺','滋賀','雪村 澪',1,0,61,'零角度の狙撃手','コーナーを空けない。3P警戒が有効。','リングが見えれば十分。',[0,1,8]],
 ['南風工業','沖縄','新垣 陽',0,3,60,'嵐のプレス','運び役にハンドリングの高い選手を。','そのパス、待ってたよ。',[5,9,4]],
 ['紅蓮学院','愛知','丹羽 真琴',3,1,64,'空中の支配者','攻撃リバウンドが強い。確保を優先。','外しても、俺がいる。',[6,10,2]],
 ['紫峰学園','神奈川','榊 悠玄',0,0,66,'盤上の指揮者','パスの起点をプレスで崩そう。','君の次の一手も見えてるよ。',[3,11,0]],
 ['帝都鳳凰','東京','鷹司 玲央',2,2,69,'王者のステップ','エースを重点マーク。味方への展開に注意。','最後の一本は、必ず俺が決める。',[4,1,2]]
];
const eliteIndex=name=>elite.findIndex(t=>t[0]===name);
const colors27=['#a82e30','#593d79','#224983','#edb438','#ba292c','#735797','#153052','#177977'];
function nationalTeams(){
 const l=club();if(l.natYear===s.year&&l.nat?.length===7)return l.nat;
 const past=l.nat;l.natYear=s.year;
 l.nat=elite.map(([name,area,first,slot,k,base,title,counter,voice,skills],i)=>{
 const a=Array.from({length:9},(_,j)=>{
 let p=past?.[i].a[j];
 if(!p||p.g===3){p=player(past?1:j===slot?2:1+j%3,j,base-(j>=5?6:0),false);
 if(j===slot){if(!past)[p.last,p.first]=first.split(' ');p.role=2;p.h=Math.max(p.h,[177,183,188,196,204][slot]);skills.forEach((n,r)=>p.a[n]=Math.min(96,base+22-r*4));p.badges[[7,3,0,6,4,2,1][i]]=1}}
 else{p.g++;p.a=p.a.map(v=>Math.min(97,v+rnd(1,3)))}
 p.kit27=i;p.star27=j===slot?i:null;return p});
 return {name,a,w:0,l:0}
 });return l.nat
}
function lookup27(name){return (eliteIndex(name)>=0?nationalTeams():schools()).find(t=>t.name===name)}
function portraits27(){
 const used=new Set();for(const p of s.roster){
 if(p.art27==null||used.has(p.art27)){let i=seedOf(p)%24;for(let j=0;j<24&&used.has(i);j++)i=(i+1)%24;p.art27=i}used.add(p.art27)
 }
}
function pic(p,w=42){
 if(p.art27==null&&s.roster.includes(p))portraits27();
 const n=p.star27!=null?12+(p.star27%4)+(p.star27>=4?16:0):p.ace27?31:((p.art27??(seedOf(p)%24))%12+((p.art27??(seedOf(p)%24))>=12?16:0));
 return '<span aria-hidden="true" class="art27" style="width:'+w+'px;height:'+w+'px;background-image:url(faces'+(n>=16?2:1)+'.webp);background-position:'+(n%4*100/3)+'% '+(Math.floor(n%16/4)*100/3)+'%"></span>'
}
function ace27(t){const i=eliteIndex(t.name);return i>=0?t.a[elite[i][3]]:t.name==='蒼陵高校'?t.a[1]:[...t.a.slice(0,5)].sort((a,b)=>overall(b)-overall(a))[0]}
function road27(index=-1){
 const m=s.match,e=m?.e||s.due||nextEvent(),name=index>=0?elite[index][0]:m?.name||(e?rivalName(e):elite[6][0]),i=eliteIndex(name),t=lookup27(name);
 const base=ace27(t);if(name==='蒼陵高校')base.ace27=true;const p=m&&name===m.name?m.away.find(x=>x.id===base.id)||m.away[base.pos]:base;
 const row=elite[i],r=s.records.find(x=>x.opp===name),spec=row?.[9]||p.a.map((x,j)=>j).sort((a,b)=>p.a[b]-p.a[a]).slice(0,3);
 const wins=s.records.filter(x=>x.year===s.year&&x.score[0]>x.score[1]&&/県予選|全国/.test(x.t));
 const stage=Math.max(0,...['夏','冬'].map(season=>wins.filter(x=>x.t.startsWith(season)).length));
 const path=['県初戦','県準決','県決勝','全国初戦','全国準決','全国決勝'].map((v,j)=>'<span class="'+(j<stage?'won27':'')+'">'+(j<stage?'✓ ':'')+v+'</span>').join('');
 const text=row?.[7]||scouting[school({name})][1],title=row?.[6]||styles[weapon(p)];
 const last=r?'前回 '+r.score.join(' – ')+(r.score[0]<r.score[1]?'　雪辱戦':''):'初対戦';
 const prep=preparation(),canStudy=!m&&e&&rivalName(e)===name&&i>=0;
 const study=canStudy&&(!s.due||prep.points[counter27[i]]>=2)?btn((prep.study===i?'✓ ':'')+drill27[i]+' '+Math.min(2,prep.points[counter27[i]])+'/2日','study27('+i+')','primary'):'';
 const buttons=m?btn('エースを重点マーク','mark27('+p.id+')','primary')+btn('チームで守る','closeDialog()')+btn('詳細指示','strategySheet()'):btn('次の相手','road27()')+elite.map((t,j)=>btn(t[1],'road27('+j+')',j===i?'primary':'')).join('');
 dialog(m?'対戦校スカウト':'全国制覇への道　今季最高 '+stage+' / 6','<div class="path27">'+path+'</div><div class="duel27">'+pic(p,120)+'<div><small>'+name+'　'+(row?.[1]||'県内')+'　'+last+'</small><h2>'+fullname(p)+'　'+POS[p.pos]+' <small>'+p.h+'cm</small></h2><b>'+title+'</b>　'+spec.map(k=>ATTR[k]+' '+Math.floor(p.a[k])).join('　')+'<p>「'+(row?.[8]||'うちのバスケを見せてやる。')+'」</p></div></div><p class="hint27">'+text+' '+study+(study?' 「'+routes26[counter27[i]][1]+'」で対策':m?.counter27!=null?'　対策発動：'+drill27[m.counter27]:'')+'</p><div class="tools27">'+buttons+'</div>');save()
}
function mark27(id){if(!s.match)return;s.match.mark=id;save();closeDialog();render();toast('重点マークを設定。ほかの選手が空きやすくなります')}
function signature27(m,p,h,d,effect){
 if(m.homeBall){scoutBonus27(m,p,effect);if(d.star27===1&&m.atRim)effect('不動の壁',-.055,{playerId:d.id,playerName:d.last,team:'away',kind:'エース技',at:'drive',major:true});return}
 scoutBonus27(m,p,effect);const i=p.star27;if(i!=null&&[m.fastBreak||m.atRim,m.atRim,m.long,m.fastBreak,m.system==='second',m.long,m.system==='iso'||m.clock<60][i])effect(elite[i][6],.055,{playerId:p.id,playerName:p.last,team:'away',kind:'エース技',at:m.long?'shoot':'drive',major:true});
 if(h.star27===5&&p!==h)effect('盤上の指揮者',.045,{playerId:h.id,playerName:h.last,team:'away',kind:'エース技',at:'pass',major:true})
}
const counter27=[2,1,2,0,2,0,0];
const drill27=['速攻の帰陣','外への展開','外角の密着守備','プレス回避','ボックスアウト','パスコース封鎖','ヘルプ守備'];
function study27(i){
 const e=s.due||nextEvent();if(!e||eliteIndex(rivalName(e))!==i||s.match)return;
 const a=preparation();a.study=i;a.pick=counter27[i];save();render();closeDialog();toast(drill27[i]+'を準備。'+routes26[a.pick][1]+'の練習を進めよう')
}
function scoutBonus27(m,p,effect){
 const i=m.counter27;if(i==null)return;
 const meta={playerName:'北陵',team:'home',kind:'相手対策'};
 if(m.homeBall){
 if(i===1&&m.long)effect(drill27[i],.06,{...meta,at:'shoot'});
 if(i===3&&m.system==='swing')effect(drill27[i],.045,{...meta,at:'pass'});
 }else if((i===0&&m.fastBreak)||(i===2&&m.long)||(i===4&&m.system==='second')||(i===5&&m.system==='swing')||(i===6&&p.star27===6))effect(drill27[i],-.085,{...meta,at:m.long?'shoot':'drive'})
}
function coronation27(){
 const r=s.records[0],best=[...r.rows].sort((a,b)=>(b.pts+2*b.ast+b.reb+2*b.blk+2*b.stl)-(a.pts+2*a.ast+a.reb+2*a.blk+2*a.stl))[0],p=person(best.id);
 dialog('全国制覇','<div class="title27"><small>'+r.year+'年目　'+r.t+'　決勝</small><h1>全国制覇</h1><b>北陵高校　'+r.score.join(' − ')+'　'+r.opp+'</b><div>'+pic(p,70)+'<span>決勝 MVP　'+best.name+'<br>'+best.pts+' 得点　'+best.reb+' REB　'+best.ast+' AST</span></div></div><div class="tools27">'+btn('決勝の成績','quarterReport()')+btn('記念館を見る','room(6)','primary')+'</div>')
}
