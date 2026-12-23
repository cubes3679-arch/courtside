/* Full-court renderer. Hitboxes use normalized canvas coordinates, with radius as a fraction of width. */
(() => {
  'use strict';
  const W=960,H=510, sessions=new WeakMap();
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,f)=>a+(b-a)*f;
  const project=(x,y)=>({x:480+(x-0.5)*(790+y*104),y:49+y*406});
  function line(c,points,color,width=2){
    c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
  }
  function polygon(c,points,color){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
  }
  function ellipse(c,x,y,rx,ry,color){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  function floorLayer(){
    const layer=document.createElement('canvas');layer.width=W*2;layer.height=H*2;
    const c=layer.getContext('2d');c.scale(2,2);
    const floorLine=(points,width=1.9,color='#fff0c7')=>line(c,points.map(([a,b])=>{const p=project(a,b);return[p.x,p.y]}),color,width);
    const floorFill=(points,color)=>polygon(c,points.map(([a,b])=>{const p=project(a,b);return[p.x,p.y]}),color);
    const arc=(x,y,rx,ry,a,b)=>Array.from({length:65},(_,i)=>[x+rx*Math.cos(mix(a,b,i/64)),y+ry*Math.sin(mix(a,b,i/64))]);
    const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#142a34');bg.addColorStop(1,'#0b1720');c.fillStyle=bg;c.fillRect(0,0,W,H);
    for(let row=0;row<4;row++){
      line(c,[[0,5+row*7],[960,5+row*7]],'#263e47',2);
      for(let i=0;i<58;i++){const x=i*18+(row%2)*7;ellipse(c,x,3+row*7,4,2.2,['#40555a','#34444b','#657174'][(i+row)%3]);}
    }
    floorFill([[-.018,-.033],[1.018,-.033],[1.018,1.04],[-.018,1.04]],'#124453');
    const woods=['#ce9c65','#d3a36b','#cd995f','#d6a76d','#d2a06a','#d5a575','#d2a16c'];
    for(let r=0;r<35;r++){
      for(let i=-1;i<9;i++){
        let l=clamp((i+((r*17%7)/7))/8,0,1),rr=clamp(l===0?(i+1+((r*17%7)/7))/8:l+1/8,0,1);
        if(rr<=l)continue;
        const t=r/35,b=(r+1)/35;
        floorFill([[l,t],[rr,t],[rr,b],[l,b]],woods[(r*11+(i+1)*19)%woods.length]);
        floorLine([[l,t],[rr,t]],.6,'rgba(86,58,38,.18)');
        floorLine([[l,t],[l,b]],.6,'rgba(86,58,38,.25)');
      }
    }
    const shine=c.createLinearGradient(130,0,820,H);shine.addColorStop(0,'#fff0d416');shine.addColorStop(.4,'#fff0d438');shine.addColorStop(1,'#41290e0b');
    floorFill([[0,0],[1,0],[1,1],[0,1]],shine);
    floorLine([[0,0],[1,0],[1,1],[0,1],[0,0]],3);
    floorLine([[.5,0],[.5,1]]);
    floorLine(arc(.5,.5,.065,.122,0,Math.PI*2));
    const center=project(.5,.5);c.save();c.translate(center.x,center.y);c.transform(1,0,-.15,.85,0,0);
    polygon(c,[[-28,-14],[-8,-14],[12,10],[1,10]],'#a66b4080');
    polygon(c,[[0,-14],[22,-14],[30,-4],[16,-4],[27,10],[19,10]],'#a66b4080');c.restore();
    for(const right of [false,true]){
      const side=points=>points.map(([x,y])=>[right?1-x:x,y]);
      floorFill(side([[0,.337],[.207,.337],[.207,.663],[0,.663]]),'#935f4159');
      floorLine(side([[0,.337],[.207,.337],[.207,.663],[0,.663]]));
      floorLine(side(arc(.207,.5,.065,.122,-Math.PI/2,Math.PI/2)));
      c.setLineDash([5,5]);floorLine(side(arc(.207,.5,.065,.122,Math.PI/2,1.5*Math.PI)));c.setLineDash([]);
      const end=.182;
      const three=arc(.056,.5,.24,.45,-Math.acos((end-.056)/.24),Math.acos((end-.056)/.24));
      floorLine(side([[0,three[0][1]],...three,[0,three[three.length-1][1]]]));
      floorLine(side(arc(.055,.5,.046,.085,-Math.PI/2,Math.PI/2)),1.7);
      [.055,.09,.125].forEach(x=>floorLine(side([[x,.324],[x,.337]]),2));
      [.055,.09,.125].forEach(x=>floorLine(side([[x,.663],[x,.676]]),2));
      const p=project(right?.981:.019,.5),d=right?-1:1;
      line(c,[[p.x-d*17,p.y+7],[p.x-d*17,p.y-24],[p.x,p.y-30]],'#2d414a',5);
      polygon(c,[[p.x,p.y-45],[p.x+2,p.y-43],[p.x+3,p.y-12],[p.x,p.y-14]],'#ddf8f6');
      line(c,[[p.x-2,p.y-42],[p.x+1,p.y-14]],'#efffff',3);
      const bx=p.x+d*8,by=p.y-24;
      for(let k=-3;k<=3;k++)line(c,[[bx+k*2,by],[bx+k*1.1,by+9]],'#fff3d9',.9);
      c.beginPath();c.ellipse(bx,by,7.5,3,0,0,Math.PI*2);c.strokeStyle='#ce4829';c.lineWidth=2.5;c.stroke();
    }
    return layer;
  }
  function jersey(c,p,x,y,home,offense,selected,marked,dribble,step,face,tired,release,scale,motion,jumpHeight){
    const seed=seedOf(p),look=seed%17;
    const h=clamp((Number(p.h)||178)/180,.87,1.16);
    c.save();c.translate(x,y);c.scale(h*scale*(.86+look*.018),h*scale);
    ellipse(c,0,1+jumpHeight/(h*scale),12,3.4,'#482b2152');
    if(selected||marked){
      c.beginPath();c.ellipse(0,1,13.5,4.5,0,0,Math.PI*2);c.lineWidth=2.5;c.strokeStyle=marked?'#e34e32':'#00e4e0';c.stroke();
    }
    const kit=home?'#104558':p.kit27!=null?colors27[p.kit27]:'#faf1dc',trim=home?'#67d9ce':p.kit27!=null?'#ffdf93':'#da6940',ink='#162636',skin=skins[(seed>>>6)%4];
    const stride=Math.sin(step)*motion,air=clamp(jumpHeight/8,0,1);
    const body=(offense?.6:2.3)+Math.abs(stride)*.95+2.2*Math.sin(Math.min(release*2,1)*Math.PI)*(1-air)-air;
    const lean=face*((offense?1.1:.6)+motion*2.1)*(1-air);
    function limb(points,w,color){line(c,points,ink,w+1.05);line(c,points,color,w);line(c,points.map(([x,y])=>[x-.55,y-.3]),'#fff3ce38',w*.35)}
    for(let s of [-1,1]){
      const swing=Math.max(0,s*Math.cos(step))*motion,stretch=offense?2.7:5.2;
      const foot=s*stretch+face*(stride*s*6.6-air*(s>0?1:5)),fy=-1.5-swing*5-air*(s>0?1:3);
      const hip=s*2.4,hy=-15+body,knee=(foot+hip)/2+face*(2.2+2.4*swing+body*.42+air*2),ky=(hy+fy)/2-1.5*swing;
      limb([[hip,hy],[knee,ky]],3.8,skin);limb([[knee,ky],[foot,fy]],2.85,skin);
      line(c,[[mix(knee,foot,.62),mix(ky,fy,.62)],[foot,fy]],'#f4efdc',3.2);
      line(c,[[foot-face,fy],[foot+face*3.3,fy+1.5*swing]],ink,3.1);
      line(c,[[foot-face,fy+.9],[foot+face*3.3,fy+.9+1.5*swing]],trim,1.05);
    }
    polygon(c,[[-4.7,-19+body],[4.8,-19+body],[5.3,-12+body],[.5,-12+body],[0,-15+body],[-.8,-12+body],[-5.3,-12+body]],kit);
    for(let s of [-1,1]){
      const dominant=s===face,run=offense&&!dribble?-s*stride*4:0;
      const lift=clamp(release*(dominant?1:.82),0,1),bounce=dribble&&dominant?Math.abs(Math.sin(step*1.45))*3:0;
      const shoulder=s*4+lean,elbow=mix(s*(offense?5:8)+run*.6+lean,lean+face*5,-lift*(lift-2));
      const wrist=mix(s*(offense?dominant&&dribble?9:5:11)+run,lean+face*(dominant?4:1),lift);
      const handY=mix((offense?-21:-22)+body+bounce+run*.36,-40+body,lift);
      limb([[shoulder,-26+body],[elbow,-21.5+body-11*lift],[wrist,handY]],2.65,skin);
      ellipse(c,wrist,handY,1.5,1.6,skin);
      if(lift>.65)line(c,[[wrist,handY],[wrist+face*2.4,handY+1.2]],skin,1.3)
    }
    polygon(c,[[lean-4.6,-29+body],[lean-2,-29.4+body],[lean,-27.6+body],[lean+2,-29.4+body],[lean+4.8,-28.6+body],[4.4,-19+body],[-4.6,-19+body]],ink);
    polygon(c,[[lean-4,-28.4+body],[lean-1.8,-29+body],[lean,-27.4+body],[lean+2,-29+body],[lean+4.1,-28.4+body],[3.9,-19.3+body],[-4,-19.3+body]],kit);
    line(c,[[lean-3.8,-26.8+body],[-3.8,-19.3+body]],trim,1.15);
    line(c,[[-4,-18.4+body],[4,-18.4+body]],trim,1.05);
    ellipse(c,lean,-32.2+body,3.05,3.8,skin);
    if(look%3===0)line(c,[[-4,-16+body],[-4,-11+body]],trim,1.4);
    if(look%4===1)line(c,[[4+lean,-25+body],[6,-22+body-9*release]],ink,3.1);
    ellipse(c,lean-face*.35,-34.1+body,3.25,1.4+look%4*.48,hairColors[seed%6]);
    ellipse(c,lean+face*1.6,-32.4+body,.46,.53,ink);
    line(c,[[lean+face*.7,-30.6+body],[lean+face*2,-30.6+body]],'#844d3e',.45);
    if(seed%5===1)line(c,[[lean-2.9,-33.8+body],[lean+3,-33.8+body]],trim,1);
    line(c,[[4,-17+body],[4,-13+body]],trim,1.1);
    c.textAlign='center';c.fillStyle=home||p.kit27!=null&&p.kit27!==3?'#fff9ea':'#253840';c.font='bold 8px Arial';c.fillText(String(p.no??''),lean,-21.2+body);
    if(Number.isFinite(tired)){c.fillStyle='#263b47';c.fillRect(-7,5,14,2);c.fillStyle=tired>.35?'#6fd6bc':'#ef8a53';c.fillRect(-7,5,14*clamp(tired,0,1),2);}
    c.restore();
  }
  function ball(c,x,y){
    ellipse(c,x,y,6.9,6.9,'#fff4ce');
    ellipse(c,x,y,5.7,5.7,'#683222');ellipse(c,x-.2,y-.4,4.7,4.7,'#ff842f');
    line(c,[[x-4.6,y-1],[x+4.5,y+1]],'#783821',.9);
    line(c,[[x+.7,y-4.5],[x-.9,y],[x-1.5,y+4.4]],'#783821',.9);
  }
  const formation=[[.65,.49],[.76,.18],[.89,.83],[.77,.71],[.88,.39]];
  const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)};
  const between=(a,b,v)=>({x:mix(a.x,b.x,v),y:mix(a.y,b.y,v)});
  function route(i,origin,finish,long,drive){
    const n=i===origin?0:i===0?origin:i;
    const [x,y]=formation[n];
    if(i!==finish)return [x,y];
    if(long){
      if(n===0)return [.68,.48];
      const upper=y<.5;
      return n===2||n===4?[.90,upper?.062:.938]:[.76,upper?.21:.79];
    }
    return [mix(x,.81,.44),mix(y,.5,drive?.15:.35)];
  }
  function arcTrail(c,at,u,shot){
    if(u<=.04||u>=.98)return;
    const path=[];
    for(let i=0;i<7;i++){
      const q=at(Math.max(0,u-.16*(1-i/6)));path.push([q.x,q.y]);
    }
    line(c,path,shot?'#31495394':'#fff4cfb0',shot?4.5:3.6);
    line(c,path,shot?'#ffeab5d9':'#b7633399',1.5);
  }
  window.drawCourt=function(canvas,m,time){
    if(!canvas||!m)return [];
    const w=canvas.clientWidth||W,h=canvas.clientHeight||H;
    const density=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(w*density))canvas.width=Math.round(w*density);
    if(canvas.height!==Math.round(h*density))canvas.height=Math.round(h*density);
    const c=canvas.getContext('2d');if(!c)return [];
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    let s=sessions.get(canvas);
    if(!s){s={floor:floorLayer(),pos:new Map(),start:new Map(),t:0,now:0};sessions.set(canvas,s)}
    c.drawImage(s.floor,0,0,W,H);
    const now=Number.isFinite(time)?time:performance.now(),dt=clamp(now-s.now,0,120);s.now=now;
    if(!m.paused)s.t+=dt;
    const f=clamp(Number(m.phase)||0,0,1),pf=clamp(Number(m.possessionPhase)||0,0,1);
    const cheer=m.made&&m.play==='shoot'&&f>.76;
    if(m.arena){
      c.save();c.fillStyle=m.arena===2?'#702739':'#18496c';c.fillRect(0,0,W,26);
      for(let j=0;j<(m.arena===2?86:53);j++){
        const x=j*11+6,y=18+(cheer?Math.sin(s.t*.02+j)*4:0);
        const col=['#7addd2','#fff1cb','#dd764d','#b4c4d1'][j%4];
        ellipse(c,x,y-6,3,3.5,'#dba780');line(c,[[x,y-2],[x,y+6]],col,6);
        if(cheer)line(c,[[x-5,y-9],[x,y],[x+5,y-9]],col,2)
      }
      c.fillStyle='#102541';c.fillRect(408,1,144,24);c.font='bold 16px sans-serif';c.fillStyle='#fff';c.textAlign='center';c.fillText(m.arena===2?'全国大会':'地区大会',480,19);c.restore()
    }
    for(let j=0;j<6;j++){
      const x=66+j*20,y=501-(cheer?6:0);
      ellipse(c,x,y-7,4,4,'#dba780');line(c,[[x,y-3],[x,y+6]],m.homeBall?'#47b6af':'#eee3cb',9);
      if(cheer)line(c,[[x-8,y-10],[x,y],[x+8,y-10]],'#dba780',2)
    }
    const holder=clamp(Number(m.holder)||0,0,4),origin=clamp(Number(m.originHolder??holder)||0,0,4);
    const finish=clamp(Number(m.finisher??m.target)||0,0,4),face=m.homeBall?1:-1;
    const starting=s.team!==m.homeBall||pf+.001<s.pf;
    if(starting){s.start=new Map(s.pos);s.previousBall=s.ball;s.team=m.homeBall;}
    s.pf=pf;
    const advance=m.play==='advance',pass=m.play==='pass'||m.play==='relay',driving=m.play==='drive',setting=m.play==='set',shoot=m.play==='shoot',recover=m.play==='recover';
    const setup=advance?smooth(f):1,penetration=m.drive?(driving?smooth(f):shoot||recover?1:0):0;
    const step=s.t*.008,scale=clamp(1040/w,1.12,1.44);
    const aspect=clamp((w/W)/(h/H),.84,1.78);
    const vertical=scale*aspect;
    const dunk=m.finishType==='ダンク',floater=m.finishType==='フローター';
    const blocked=Number.isInteger(m.blocker)&&m.blocker>=0&&m.blocker<5;
    const boardIndex=Number.isInteger(m.rebounder)?m.rebounder:-1;
    const shape=i=>{
      const base=route(i,origin,finish,m.long,m.drive);
      if(m.secondChance&&i===origin&&(i!==finish||m.drive))return [.916,.538];
      return base;
    };
    const towardRim=(x,y,index)=>{
      if(index!==finish)return [x,y];
      return [mix(x,dunk?.952:floater?.865:.93,penetration),mix(y,.5+(y<.5?-.035:.035),penetration)];
    };
    const [shotX,shotY]=towardRim(...shape(finish),finish);
    const secureAt=.72;
    const boardJump=recover?Math.sin(Math.PI*clamp((f-.44)/.56,0,1))*11:0;
    const blockJump=shoot?Math.sin(Math.PI*.5*smooth((f-.35)/.65))*13:recover?13*(1-smooth(f/.35)):0;
    const all=[];
    for(const home of [true,false]){
      const offense=home===!!m.homeBall,players=home?m.home:m.away;
      (players||[]).slice(0,5).forEach((p,i)=>{
        let [a,b]=shape(i);
        if(i!==finish&&i!==origin){a+=Number(p.role)===1?-.026:Number(p.role)===2?.018:0;}
        const cut=(pass?smooth(f):driving||setting||shoot||recover?1:0);
        if(i!==finish&&i!==origin){
          a+=.023*cut*Math.sin(i+1);b+=.058*cut*Math.cos(i+1);
          if(m.drive&&i===4){a-=.05*penetration;b-=.08*penetration;}
        }
        if(m.system==='iso'&&i!==finish)b=mix(b,b<.5?.12:.88,.55);
        if(m.system==='screen'&&i===m.screener){
          const set=smooth(pf/.45),roll=smooth((pf-.5)/.30);
          a=mix(a,mix(shotX-.03,.90,roll),set);b=mix(b,mix(shotY+.045,.56,roll),set);
        }
        if(m.system==='kick'){
          const collapse=smooth(pf/.34)*(1-smooth((pf-.37)/.28));
          if(i===origin){a=mix(a,.88,collapse);b=mix(b,.51,collapse)}
          if(!offense&&i===finish){a=mix(a,.9,collapse*.45);b=mix(b,.5,collapse*.56)}
        }
        if(m.system==='cut'&&i===finish){
          const cutIn=smooth((pf-.24-(offense?0:.08))/.34);
          a=mix(.71,.90,cutIn);b=mix(b<.5?.14:.86,b<.5?.41:.59,cutIn);
        }
        [a,b]=towardRim(a,b,i);
        if(offense&&i===finish){
          if(m.move==='クロスオーバー'&&driving)b+=.068*Math.sin(f*Math.PI*2);
          if(m.move==='ステップバック')a-=.058*(setting?smooth(f):shoot?1:0);
          if(m.move==='フェイダウェイ'&&shoot)a-=.04*smooth(f/.5);
        }
        const wave=Math.sin(step*.22+i*2)*.006;
        a+=wave;b+=Math.cos(step*.19+i)*.007;
        if(!offense){
          const marked=(m.homeBall?m.home:m.away)?.[i]?.id===m.mark;
          a=mix(a,.976,marked?.13:.24);b=mix(b,.5,marked?.09:.15);
          if(i!==finish&&m.drive&&i>=3){
            const help=.30*penetration;
            a=mix(a,shotX,help);b=mix(b,shotY,help);
          }
          if(i===finish&&m.drive)b+=(b<.5?-.024:.024)*penetration;
        }
        if(blocked&&!offense&&i===m.blocker&&(shoot||recover)){
          const close=shoot?smooth(f/.86):1;
          a=mix(a,Math.min(.955,shotX+.035),close);b=mix(b,shotY+.014,close);
        }
        if(recover){
          const follow=smooth(f/secureAt);
          const zoneX=blocked?clamp(shotX-.045,.57,.91):.905;
          const zoneY=blocked?clamp(shotY+.065,.10,.88):.5+(boardIndex%2?.07:-.07);
          const winner=offense===!!m.offensiveBoard&&i===boardIndex;
          const pull=winner?follow:follow*(i===finish||i===4?.42:.14);
          a=mix(a,zoneX,pull);b=mix(b,zoneY,pull);
        }
        const aim=project(m.homeBall?a:1-a,b),key=(home?'h':'a')+p.id;
        const inboundX=m.secondChance?(i===origin?.917:.72+i*.045):(offense?.10+i*.048:.19+i*.05);
        const initial=s.start.get(key)||project(m.homeBall?inboundX:1-inboundX,m.secondChance&&i===origin?.53:b);
        const paced=advance?smooth(f+((p.a?.[9]??50)-50)*.002*Math.sin(Math.PI*f)+(i===origin?0:Math.sin(i+1)*.07*Math.sin(Math.PI*f))):setup;
        const z=between(initial,aim,paced);
        const energy=p.energy>1?p.energy/100:p.energy;
        const prior=s.pos.get(key)||z;
        const distance=Math.hypot(z.x-prior.x,(z.y-prior.y)/aspect);
        const motion=m.paused?0:clamp(distance*5/Math.max(dt,1),0,1);
        const gait=(prior.gait??i*1.7)+(m.paused?0:Math.min(distance,dt*.75)*.146+dt*.0015);
        z.gait=gait;
        s.pos.set(key,z);all.push({...z,p,i,home,offense,energy,motion});
      });
    }
    // Keep defenders visible when a cut draws several players into the paint.
    for(let passIndex=0;passIndex<2;passIndex++)for(let i=0;i<all.length;i++){
      for(const other of all.slice(i+1)){
        const o=all[i],dx=other.x-o.x,dy=(other.y-o.y)/aspect;
        const gap=Math.hypot(dx,dy);
        if(gap>=19*scale)continue;
        const push=(19*scale-gap)*.45;
        const x=gap?dx/gap:1,y=gap?dy/gap:0;
        o.x-=push*x;other.x+=push*x;o.y-=push*y*aspect;other.y+=push*y*aspect;
      }
    }
    all.sort((a,b)=>a.y-b.y);
    const get=index=>all.find(o=>o.offense&&o.i===index);
    const sender=get(m.passFrom??origin),receiver=get(pass?m.passTo??finish:finish);
    const blocker=blocked?all.find(o=>!o.offense&&o.i===m.blocker):null;
    const winner=all.find(o=>o.offense===!!m.offensiveBoard&&o.i===boardIndex);
    const carrier=recover?(f>=secureAt?winner:null):get(holder);
    const rim=project(m.homeBall?.981:.019,.5);rim.x-=face*8;rim.y-=24;
    const elevation=dunk?23:floater?12:m.drive?10:6+(receiver?seedOf(receiver.p)%5:0);
    const jump=shoot?Math.sin(Math.PI*clamp(f/(dunk?.78:.5),0,1))*elevation:0;
    const prepared=m.drive?0:.22;
    const raised=setting?prepared*smooth(f):shoot?mix(prepared,1,smooth(f/.25))*(1-smooth((f-.25)/.53)):0;
    // Play traces: pass lane, drive/cut path, and the screen point.
    if(!m.paused){
      c.save();c.setLineDash([7,6]);c.lineCap='round';
      if(pass&&sender&&receiver){
        c.strokeStyle='rgba(255,244,190,.75)';c.lineWidth=2.4*scale;
        c.beginPath();c.moveTo(sender.x,sender.y-18*vertical);
        c.quadraticCurveTo((sender.x+receiver.x)/2,Math.min(sender.y,receiver.y)-42*vertical,receiver.x,receiver.y-18*vertical);c.stroke();
      }
      if((driving||m.system==='cut')&&receiver){
        c.strokeStyle=m.system==='cut'?'rgba(126,231,211,.8)':'rgba(255,177,92,.8)';c.lineWidth=3*scale;
        c.beginPath();c.moveTo(receiver.x-face*34*scale,receiver.y+3);
        c.quadraticCurveTo(receiver.x+face*12*scale,receiver.y-8*vertical,rim.x-face*12*scale,rim.y+24*vertical);c.stroke();
      }
      if(m.system==='screen'&&Number.isInteger(m.screener)){
        const screener=get(m.screener);
        if(screener){
          c.setLineDash([]);
          c.strokeStyle='rgba(220,244,111,.95)';c.lineWidth=3*scale;
          c.beginPath();c.ellipse(screener.x,screener.y+2,19*scale,6*scale,0,0,Math.PI*2);c.stroke();
          c.fillStyle='#dcf46f';c.font='bold '+(11*scale)+'px sans-serif';c.textAlign='center';
          c.fillText('SCREEN',screener.x,screener.y-48*vertical);
        }
      }
      c.restore();
    }
    for(const o of all){
      const shooting=o===receiver&&(shoot||setting);
      const contest=!o.offense&&o.i===finish&&shoot?Math.sin(Math.PI*clamp((f-.13)/.56,0,1))*8:0;
      const blockLift=o===blocker?blockJump:contest,boardLift=o===winner?boardJump:0;
      c.save();c.translate(o.x,o.y);c.scale(1,aspect);c.translate(-o.x,-o.y);
      jersey(c,o.p,o.x,o.y-Math.max(shooting?jump:0,blockLift,boardLift),o.home,o.offense,o.p.id===m.selected,o.p.id===m.mark,o===carrier,o.gait,o.offense?face:-face,o.energy,Math.max(shooting?raised:0,blockLift/13,boardLift/11),scale,o.motion,Math.max(shooting?jump:0,blockLift,boardLift));
      c.restore();
    }
    // Activated skills/tactics: ring, rising sparks, and a short label on the player.
    if(!m.paused&&Array.isArray(m.effects)){
      const shown=new Set();
      for(const e of m.effects.slice(0,4)){
        const o=all.find(x=>x.p.id===e.playerId);
        if(!o||shown.has(o.p.id))continue;
        shown.add(o.p.id);
        const color=e.team==='home'?'#dcf46f':'#ff9d76',pulse=1+Math.sin(s.t*.018)*.12;
        c.save();c.translate(o.x,o.y);c.scale(1,aspect);c.translate(-o.x,-o.y);
        c.strokeStyle=color;c.lineWidth=(e.major?3.4:2.4)*scale;
        c.beginPath();c.ellipse(o.x,o.y+2,18*scale*pulse,5.5*scale*pulse,0,0,Math.PI*2);c.stroke();
        c.strokeStyle=color+'99';c.lineWidth=1.4*scale;
        for(let i=0;i<5;i++){
          const a=-Math.PI/2+(i-2)*.48,rr=(15+((s.t*.045+i*7)%13))*scale;
          line(c,[[o.x+Math.cos(a)*rr*.72,o.y-8*vertical+Math.sin(a)*rr*.55],[o.x+Math.cos(a)*rr,o.y-8*vertical+Math.sin(a)*rr*.8]],color,1.5*scale);
        }
        const label=e.name+(e.delta==null?'':' '+(e.delta>0?'＋':'−')+Math.abs(e.delta));
        c.font='bold '+(11.5*scale)+'px sans-serif';c.textAlign='center';
        const tw=c.measureText(label).width+14,yy=clamp(o.y-54*vertical,14,H-14),xx=clamp(o.x,tw/2,W-tw/2);
        c.fillStyle=e.team==='home'?'rgba(13,64,58,.94)':'rgba(94,35,25,.94)';
        c.beginPath();c.roundRect(xx-tw/2,yy-10*scale,tw,20*scale,6*scale);c.fill();
        c.strokeStyle=color;c.lineWidth=1.2*scale;c.stroke();
        c.fillStyle='#fffbe9';c.fillText(label,xx,yy+4*scale);
        c.restore();
      }
    }
    const hand=o=>({x:o.x+face*9*scale,y:o.y-19*vertical});
    const dribble=(o,weight)=>{const q=hand(o);q.y+=weight*Math.abs(Math.sin(o.gait*1.45))*17*vertical;return q};
    const contact=()=>{
      if(!blocker)return boardIndex>=0?{x:rim.x-face*5*scale,y:rim.y-2*scale}:rim;
      return {x:blocker.x-face*8*scale,y:blocker.y-38*vertical-13*aspect};
    };
    let point;
    if(m.play==='steal'){
      const defender=all.find(o=>!o.offense&&o.i===m.thief);
      point=between(hand(get(holder)),hand(defender),smooth(f/.66));
    }else if(pass&&sender&&receiver){
      const a=hand(sender),b=hand(receiver);
      const at=u=>{const q=between(a,b,u);q.y-=Math.sin(Math.PI*u)*(m.move==='アリウープ'?54:15);return q};
      point=at(f);arcTrail(c,at,f,false);
    }else if(shoot&&receiver){
      const a=hand(receiver);a.y-=prepared*14*vertical;
      const up={x:a.x+face*2,y:receiver.y-39*vertical-jump*aspect};
      const windup=.21+(seedOf(receiver.p)%5)*.02;
      if(f<windup){point=between(a,up,smooth(f/windup));}
      else{
        const release={x:a.x+face*2,y:receiver.y-39*vertical-elevation*aspect};
        const at=u=>{const q=between(release,contact(),u);q.y-=Math.sin(Math.PI*u)*(blocker?7:dunk?2:floater?66:m.drive?24:m.long?65:47);return q};
        const flight=(f-windup)/(1-windup);
        const u=m.made?Math.min(1,flight/.80):flight;
        point=at(u);arcTrail(c,at,u,true);
        if(m.made&&flight>.80){
          const fall=(flight-.80)/.20;
          point.y+=23*scale*fall*fall;point.x+=face*2*scale*fall;
          c.strokeStyle='rgba(250,250,240,.85)';c.lineWidth=1.3*scale;
          for(const dx of [-5,0,5]){c.beginPath();c.moveTo(rim.x+dx*scale,rim.y);c.lineTo(rim.x+(dx*.7+Math.sin(fall*Math.PI)*2)*scale,rim.y+(8+5*Math.sin(fall*Math.PI))*scale);c.stroke()}
        }
      }
    }else if(recover&&winner){
      // Preserve the contact point as players land and chase the loose ball.
      if(!s.recoverStart||s.stage!=='recover'){
        s.recoverStart=s.stage==='shoot'&&s.ball?s.ball:contact();
      }
      const lift=boardJump/11;
      const catchPoint={x:winner.x+(winner.offense?face:-face)*8*scale,y:winner.y-(19+18*lift)*vertical-boardJump*aspect};
      if(f<secureAt){
        const at=u=>{const q=between(s.recoverStart,catchPoint,u);q.y-=Math.sin(Math.PI*u)*(blocker?18:33);return q};
        const u=f/secureAt;point=at(u);arcTrail(c,at,u,false);
      }else point=catchPoint;
    }else if(setting&&receiver){
      point=hand(receiver);point.y-=prepared*14*vertical*smooth(f);
    }else if(carrier){
      const weight=Math.sin(Math.PI*f);
      point=dribble(carrier,weight);
      if(advance&&s.previousBall){point=between(s.previousBall,point,smooth(f/.18));}
    }
    if(point){
      point.y=Math.max(11,point.y);
      c.save();c.translate(point.x,point.y);c.scale(1,aspect);c.rotate(s.t*.007*face);ball(c,0,0);c.restore();s.ball=point;
    }
    s.stage=m.play;
    const tagged=all.filter(o=>o===carrier||o.p.star27!=null||o.p.ace27||o.p.id===m.selected||(m.paused&&o.home));
    for(const o of tagged){
      const caption=(o.p.star27!=null||o.p.ace27?'★ ':'')+String(o.p.last||o.p.name||o.p.no||''),fs=12*scale;c.font='bold '+fs+'px sans-serif';c.textAlign='center';
      const tw=c.measureText(caption).width+12,yy=clamp(o.y-45*vertical,12,H-12),xx=clamp(o.x,tw/2,W-tw/2);
      c.save();c.translate(xx,yy);c.scale(1,aspect);c.translate(-xx,-yy);
      c.fillStyle=o.p.id===m.selected?'#176e77':o.home?'#173847':o.p.star27!=null||o.p.ace27?'#913731':'#513c37';c.fillRect(xx-tw/2,yy-fs*.67,tw,fs+4);
      c.fillStyle='#fff9ed';c.fillText(caption,xx,yy+fs*.38);c.restore();
    }
    return all.map(o=>({id:o.p.id,x:o.x/W,y:(o.y-17*vertical)/H,r:19*scale/W}));
  };
})();
