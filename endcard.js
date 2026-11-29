/* result card: play again (online rematch) + working view board toggle */
(()=>{
  const $i=id=>document.getElementById(id);
  const css=document.createElement('style');
  css.textContent='#endPill{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:auto!important;margin:0!important;padding:8px 18px!important;font-size:13px;border-radius:20px;z-index:13;background:#262932;border:1px solid var(--acc);box-shadow:0 6px 18px rgba(0,0,0,.5)}#eagain[disabled]{opacity:.55}#endNote{font-size:12px;color:var(--dim);margin:0 0 6px;min-height:0}';
  document.head.appendChild(css);

  let pill=$i('endPill');
  if(!pill){pill=document.createElement('button');pill.id='endPill';pill.type='button';pill.className='alt hide';pill.textContent='\uD83C\uDFC1 result';document.body.appendChild(pill);}
  let note=$i('endNote');
  if(!note){note=document.createElement('div');note.id='endNote';const eb=$i('endbox');if(eb)eb.appendChild(note);}
  const say=t=>{if(note)note.textContent=t||'';};
  const setPill=on=>{if(pill)pill.classList.toggle('hide',!on);};

  function oppGone(){return !!(G.hostGone||G.oppLeft||(typeof G.resigned==='string'&&/left/i.test(G.resigned)));}
  function newRoom(){dismissEndCard();goMenu();try{showOnline()}catch(e){}}
  function rematch(){
    if(G.mode!=='online'){dismissEndCard();againG();return;}
    if(!G.conn){toast('your friend is not connected');return;}
    if(RT.out){toast('request already sent');return;}
    RT.out=1;try{send({t:'restart'})}catch(e){}
    const b=$i('eagain');if(b){b.textContent='waiting for friend...';b.disabled=true;}
    say('waiting for your friend to accept');
    RT.outT=setTimeout(()=>{if(RT.out){RT.out=0;toast('no answer, try again');cfgEnd();}},10500);
  }
  function cfgEnd(){
    const b=$i('eagain');if(!b)return;
    b.disabled=false;b.style.display='';say('');
    if(G.mode==='online'){
      if(oppGone()){b.textContent='new game';b.onclick=newRoom;}
      else{b.textContent='play again';b.onclick=rematch;}
    }else{b.textContent='play again';b.onclick=againG;}
  }
  window.cfgEnd=cfgEnd;
  window.showEndCard=()=>{show('end',true);};
  window.dismissEndCard=()=>{show('end',false);G.endShown=2;setPill(true);};

  pill.onclick=()=>window.showEndCard();
  const vb=[...document.querySelectorAll('#endbox button')].find(b=>/view board/i.test(b.textContent));
  if(vb)vb.onclick=()=>window.dismissEndCard();
  const endEl=$i('end');
  if(endEl)endEl.addEventListener('click',e=>{if(e.target===endEl)window.dismissEndCard();});

  const _show=show;
  window.show=function(id,on){_show(id,on);if(id==='end'){setPill(false);if(on)cfgEnd();}};

  const _begin=begin;
  window.begin=function(mode,my){G.hostGone=0;G.oppLeft=0;setPill(false);say('');_begin(mode,my);};

  const _endWin=endWin;
  window.endWin=function(sub){if(/left/i.test(sub||''))G.oppLeft=1;_endWin(sub);};

  const _hostLeft=hostLeft;
  window.hostLeft=function(){_hostLeft();G.oppLeft=1;};

  const _goMenu=goMenu;
  window.goMenu=function(){setPill(false);_goMenu();};

  const _sro=showRestartOffer;
  window.showRestartOffer=function(){_sro();const o=$i('rstart');if(o)o.style.zIndex=14;};

  const _onMsg=onMsg;
  window.onMsg=function(m){_onMsg(m);if(m&&m.t==='restart_no'){const e=$i('end');if(e&&!e.classList.contains('hide'))cfgEnd();}};
})();
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#endPill{top:8px;bottom:auto;left:50%;transform:translateX(-50%)}'}));

/* game clock + room settings (gear button on the online card, timer modes) */
(()=>{
  const $c=id=>document.getElementById(id);
  const MINS=[3,5,10],MOVES=10; /* MOVES = seconds per move */
  const TMS=['off','move','clock','both'];
  const fl=(v,d)=>v===undefined?d:!(v===false||v===0||v==='0');
  const cleanTm=s=>{if(TMS.includes(s.tm))return s.tm;if(s.timer!==undefined)return fl(s.timer,false)?'clock':'off';return 'off';};
  const cleanSet=s=>{s=s||{};const m=+s.mins;return {tm:cleanTm(s),mins:MINS.includes(m)?m:5,undo:fl(s.undo,true),chat:fl(s.chat,true),draw:fl(s.draw,true),hints:fl(s.hints,true),col:(s.col==='w'||s.col==='b'||s.col==='r')?s.col:'w'};};
  const wire=s=>({tm:s.tm,mins:s.mins,undo:s.undo?1:0,chat:s.chat?1:0,draw:s.draw?1:0,hints:s.hints?1:0,col:G.hostCol||'w'});
  const hasClock=S=>!!S&&(S.tm==='clock'||S.tm==='both');
  const hasMove=S=>!!S&&(S.tm==='move'||S.tm==='both');
  const tmText=S=>S.tm==='off'?'no timer':S.tm==='move'?MOVES+'s a move':S.tm==='clock'?S.mins+' min each':MOVES+'s a move + '+S.mins+' min each';
  let CFG=cleanSet({});
  try{const j=JSON.parse(localStorage.getItem('chesscfg')||'null');if(j)CFG=cleanSet(j);}catch(e){}
  const saveCfg=()=>{try{localStorage.setItem('chesscfg',JSON.stringify(CFG))}catch(e){}};

  /* ---- settings: hidden card behind a gear button on the online card ---- */
  const css=document.createElement('style');
  css.textContent='#setc .small{margin:8px 0 4px}#setc .row button{padding:10px 6px}#setNote{text-align:center;font-size:12px;color:var(--dim);min-height:15px;margin:2px 0}#setgear{flex:0 0 auto;width:auto;margin:6px 0;padding:13px 12px;font-size:17px}#setrow{margin:0}';
  document.head.appendChild(css);
  const onl=$c('onl');
  if(onl&&!$c('setc')){
    const d=document.createElement('div');d.className='card hide';d.id='setc';
    d.innerHTML='<div class="lbl">room settings</div>'+
      '<div class="small">timer</div><div class="row" id="stm"><button class="alt" data-v="off">off</button><button class="alt" data-v="move">'+MOVES+'s a move</button><button class="alt" data-v="clock">total clock</button><button class="alt" data-v="both">both</button></div>'+
      '<div id="smn"><div class="small">minutes per player</div><div class="row" id="smr"><button class="alt" data-v="3">3</button><button class="alt" data-v="5">5</button><button class="alt" data-v="10">10</button></div></div>'+
      '<div class="small">undo</div><div class="row" id="sun"><button class="alt" data-v="1">allowed</button><button class="alt" data-v="0">not allowed</button></div>'+
      '<div class="small">your color</div><div class="row" id="scl"><button class="alt" data-v="w">white</button><button class="alt" data-v="b">black</button><button class="alt" data-v="r">random</button></div>'+
      '<div class="small">chat</div><div class="row" id="sch"><button class="alt" data-v="1">on</button><button class="alt" data-v="0">off</button></div>'+
      '<div class="small">draw offers</div><div class="row" id="sdr"><button class="alt" data-v="1">allowed</button><button class="alt" data-v="0">not allowed</button></div>'+
      '<div class="small">show possible moves</div><div class="row" id="shn"><button class="alt" data-v="1">allowed</button><button class="alt" data-v="0">off</button></div>'+
      '<div class="small" style="margin-top:10px">timer and undo are used for every game you start. In a room your friend gets all of these settings.</div>';
    onl.after(d);
    const hb=onl.querySelector('button');
    if(hb){
      const row=document.createElement('div');row.className='row';row.id='setrow';
      hb.parentNode.insertBefore(row,hb);row.appendChild(hb);
      const g=document.createElement('button');g.id='setgear';g.className='alt';g.type='button';
      g.textContent='\u2699\uFE0E';g.setAttribute('aria-label','room settings');
      g.onclick=()=>{d.classList.toggle('hide');drawCfg();};
      row.appendChild(g);
    }
    const bind=(id,fn)=>d.querySelectorAll('#'+id+' button').forEach(b=>b.onclick=()=>{fn(b.dataset.v);saveCfg();drawCfg();});
    bind('stm',v=>CFG.tm=v);bind('smr',v=>CFG.mins=+v);bind('sun',v=>CFG.undo=v==='1');
    bind('scl',v=>CFG.col=v);bind('sch',v=>CFG.chat=v==='1');bind('sdr',v=>CFG.draw=v==='1');bind('shn',v=>CFG.hints=v==='1');
  }
  function drawCfg(){
    const on=(id,vals)=>document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.classList.toggle('on',vals[i]));
    on('stm',TMS.map(t=>CFG.tm===t));on('smr',MINS.map(m=>CFG.mins===m));on('sun',[CFG.undo,!CFG.undo]);on('scl',['w','b','r'].map(c=>CFG.col===c));on('sch',[CFG.chat,!CFG.chat]);on('sdr',[CFG.draw,!CFG.draw]);on('shn',[CFG.hints,!CFG.hints]);
    const mn=$c('smn');if(mn)mn.style.display=hasClock(CFG)?'':'none';
    const hb=onl&&onl.querySelector('button.pri');
    if(hb)hb.textContent='create room (you are '+(CFG.col==='w'?'white':CFG.col==='b'?'black':'random')+')';
  }
  drawCfg();
  if($c('status')&&!$c('setNote')){const n=document.createElement('div');n.id='setNote';$c('status').after(n);}

  /* ---- clock core ---- */
  function initClock(){const ms=hasClock(G.set)?G.set.mins*60000:0;G.clk={w:ms,b:ms};G.cstart=Date.now();G.tout=null;G.lowWarned=0;}
  window.resetClock=function(){G.cstart=Date.now();G.lowWarned=0;};
  function running(){return !!(G.chess&&G.clk&&!G.over&&G.set&&G.set.tm&&G.set.tm!=='off'&&(G.mode==='local'||G.mode==='cpu'||(G.mode==='online'&&G.conn)));}
  function rawLeft(c){let ms=G.clk[c];if(running()&&turn()===c)ms-=Date.now()-G.cstart;return ms;}
  const fmt=ms=>{const s=Math.ceil(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

  window.timeout=function(){};   /* old 30s pass rule is replaced by the game clock */
  window.showClock=function(){
    const c1=$c('cap1'),c2=$c('cap2');if(!c1||!c2)return;
    const note=$c('setNote'),ub=$c('ub');
    if(!G.chess||!G.mode){c1.textContent=c2.textContent='';return;}
    const flip=((G.mode==='local')?false:G.my==='b')!==!!G.flipped,topC=flip?'w':'b',botC=topC==='w'?'b':'w',tt=turn();
    $c('pl1').classList.toggle('act',!G.over&&tt===topC);$c('pl2').classList.toggle('act',!G.over&&tt===botC);
    const S=G.set;
    if(note)note.textContent=S?(tmText(S)+' · undo '+(S.undo?'on':'off')):'';
    const cb=$c('chatbox');if(cb&&G.mode==='online'&&S&&S.chat===false){cb.style.display='none';}else if(cb)cb.style.display='';
    const db=$c('drb');if(db)db.style.display=(S&&S.draw&&G.mode==='online'&&G.conn&&!G.over)?'':'none';
    if(G.over){const dv=$c('dstart');if(dv)dv.classList.add('hide');}
    if(ub)ub.style.display=(S&&S.undo&&!G.over&&(G.mode!=='online'||G.conn))?'':'none';
    if(!S||S.tm==='off'||!G.clk){c1.textContent=c2.textContent='';return;}
    const mv=hasMove(S)?Math.ceil(Math.max(0,MOVES*1000-(Date.now()-G.cstart))/1000):null;
    [[c1,topC],[c2,botC]].forEach(([el,c])=>{
      let t='',red=false;
      if(hasClock(S)){const ms=rawLeft(c);t=fmt(ms);red=ms<=10000&&running()&&tt===c;}
      if(hasMove(S)&&c===tt&&running()){t=(t?t+' · ':'')+mv+'s';red=red||mv<=3;}
      el.textContent=t;el.style.color=red?'#d23a3a':'#d8d8da';
    });
  };
  const _render=window.render;
  window.render=function(){
    _render();
    if(G.drawn)$c('status').textContent='draw agreed';
    if(G.tout){const lost=(G.mode==='local')?null:(G.tout===G.my);$c('status').textContent=(lost===null?(G.tout==='w'?'white':'black')+' ran out of time':(lost?'you ran out of time':'opponent ran out of time'));}
  };
  const _endScreen=window.endScreen;
  window.endScreen=function(){
    if(G.drawn){sfx('draw');setTimeout(()=>{if(!G.over||G.endShown!==1)return;$c('eic').textContent='\ud83e\udd1d';$c('eh').textContent='draw';$c('ep').textContent='draw agreed';$c('endbox').className='';$c('eagain').style.display=G.mode==='online'?'none':'';show('end',true);},300);return;}
    if(!G.tout)return _endScreen();
    const loser=G.tout;let h,c;
    if(G.mode==='local'){h=(loser==='w'?'black':'white')+' wins';c='win';}
    else{const lost=loser===G.my;h=lost?'you lose':'you win';c=lost?'lose':'win';}
    sfx(c);
    setTimeout(()=>{if(!G.over||G.endShown!==1)return;
      $c('eic').textContent=c==='win'?'\ud83c\udfc6':'\ud83d\udc80';$c('eh').textContent=h;$c('ep').textContent='ran out of time';$c('endbox').className=c;
      $c('eagain').style.display=G.mode==='online'?'none':'';show('end',true);},300);
  };
  function expire(side){G.tout=side;G.over=true;G.sel=null;render();}
  setInterval(()=>{
    if(!running())return;
    const side=turn(),now=Date.now(),el=now-G.cstart,raw=G.clk[side]-el;
    const clockOut=hasClock(G.set)&&raw<=0,moveOut=hasMove(G.set)&&el>=MOVES*1000;
    if(!clockOut&&!moveOut){
      if(!G.lowWarned&&((hasClock(G.set)&&raw<=10000)||(hasMove(G.set)&&MOVES*1000-el<=3000))){G.lowWarned=1;if(G.mode==='local'||side===G.my)sfx('lowtime');}
      return;
    }
    if(G.mode==='online'){
      if(side===G.my){expire(side);try{send({t:'tmo'})}catch(e){}}
      else{
        let overBy=-1;
        if(hasMove(G.set))overBy=Math.max(overBy,el-MOVES*1000);
        if(hasClock(G.set))overBy=Math.max(overBy,-raw);
        if(overBy>4000)endWin('your opponent ran out of time');
      }
    }else expire(side);
  },250);

  /* ---- settings follow the room ---- */
  const _begin=window.begin;
  window.begin=function(mode,my){
    if(mode!=='online'){G.set=cleanSet(CFG);G.set.hints=true;G.set.chat=true;G.set.draw=false;}
    else if(!G.set)G.set=cleanSet({undo:0,draw:0});
    G.drawn=0;dOut=0;clearTimeout(dOutT);clearInterval(dInT);const dv=$c('dstart');if(dv)dv.classList.add('hide');
    initClock();
    _begin(mode,my);
  };
  const _host=window.host;
  window.host=function(){G.set=cleanSet(CFG);G.host=1;G.hostCol=G.set.col==='r'?(Math.random()<.5?'w':'b'):G.set.col;window.HOSTCOL=G.hostCol;_host();};
  const _join=window.join;
  window.join=function(){G.set=cleanSet({undo:0,draw:0});G.host=0;_join();};

  const _doMove=window.doMove;
  window.doMove=function(from,to,pr,remote){
    if(G.over)return false;
    let ded=null;
    if(!remote&&running()&&hasClock(G.set)){const m=turn(),el=Date.now()-G.cstart;ded={m,el};G.clk[m]=Math.max(0,G.clk[m]-el);}
    const ok=_doMove(from,to,pr,remote);
    if(!ok&&ded)G.clk[ded.m]+=ded.el;
    return ok;
  };
  const _send=window.send;
  window.send=function(o){
    if(o&&(o.t==='state'||o.t==='undo')){
      if(G.clk)o.c={w:Math.round(G.clk.w),b:Math.round(G.clk.b)};
      if(o.t==='state'&&G.host&&G.set)o.s=wire(G.set);
    }
    return _send(o);
  };
  const okClk=c=>c&&typeof c.w==='number'&&typeof c.b==='number'&&c.w>=0&&c.b>=0&&c.w<=7200000&&c.b<=7200000;
  const _onMsg=window.onMsg;
  window.onMsg=function(m){
    const fresh=!!(m&&m.f!==CID&&!seen.has(m.id));
    if(fresh&&m.t==='state'&&m.s&&!G.host&&G.mode==='online'){
      const n=cleanSet(m.s),o=G.set||{};
      const nm=n.col==='b'?'w':'b';if(G.my!==nm){G.my=nm;G.flipped=false;G.sel=null;}
      if(['tm','mins','undo','chat','draw','hints'].some(k=>n[k]!==o[k])||!G.clk){G.set=n;initClock();}
    }
    if(m&&m.t==='chat'&&G.set&&G.set.chat===false)return;
    if(fresh&&G.mode==='online'&&!G.over&&G.set&&G.set.draw){
      if(m.t==='draw')showDraw();
      else if(m.t==='draw_ok'&&dOut){dOut=0;clearTimeout(dOutT);agreeDraw();}
      else if(m.t==='draw_no'&&dOut){dOut=0;clearTimeout(dOutT);toast('draw declined');}
    }
    if(fresh&&m.t==='tmo'&&G.mode==='online'&&!G.over){endWin('your opponent ran out of time');}
    if(fresh&&m.t==='undo'&&G.mode==='online'&&!G.over&&G.set&&G.set.undo&&Array.isArray(m.h)&&m.h.length<G.log.length&&m.h.every((e,i)=>e===G.log[i])){
      rebuild(m.h.slice());G.sel=null;G.last=null;
      if(okClk(m.c)){G.clk={w:m.c.w,b:m.c.b};}
      G.cstart=Date.now();render();toast('your opponent took back a move');
      return _onMsg(m);
    }
    _onMsg(m);
    if(fresh&&m.t==='state'&&okClk(m.c)&&Array.isArray(m.h)&&m.h.length===G.log.length&&G.set&&G.set.tm!=='off'){if(hasClock(G.set))G.clk={w:m.c.w,b:m.c.b};G.cstart=Date.now();showClock();}
  };


  /* ---- draw offers ---- */
  let dOut=0,dOutT=0,dInT=0;
  const dcss=document.createElement('style');
  dcss.textContent='#dstart{position:fixed;inset:0;background:rgba(0,0,0,.8);display:flex;align-items:center;justify-content:center;z-index:14}#dstart.hide{display:none!important}#dstart>div{background:var(--card);border:1px solid var(--acc);border-radius:14px;padding:16px;text-align:center;min-width:250px;max-width:86vw}#dstart h2{margin:0 0 8px;font-size:18px}';
  document.head.appendChild(dcss);
  const dov=document.createElement('div');dov.id='dstart';dov.className='hide';
  dov.innerHTML='<div><h2>draw?</h2><p id="dstxt"></p><p class="small">expires in <span id="dscnt">15</span>s</p><div class="row"><button class="pri" id="dyes">accept</button><button class="alt" id="dno">decline</button></div></div>';
  document.body.appendChild(dov);
  function hideDraw(){clearInterval(dInT);dov.classList.add('hide');}
  function agreeDraw(){G.drawn=1;G.over=true;G.sel=null;hideDraw();render();}
  function answerDraw(ok){hideDraw();if(ok){try{send({t:'draw_ok'})}catch(e){}agreeDraw();}else{try{send({t:'draw_no'})}catch(e){}}}
  function showDraw(){
    if(!dov.classList.contains('hide'))return;
    $c('dstxt').textContent=((OPP&&OPP.n)||'your friend')+' offers a draw';
    let left=15;$c('dscnt').textContent=left;dov.classList.remove('hide');clearInterval(dInT);
    dInT=setInterval(()=>{left--;if(left<=0){answerDraw(false);return;}$c('dscnt').textContent=left;},1000);
  }
  $c('dyes').onclick=()=>answerDraw(true);$c('dno').onclick=()=>answerDraw(false);
  const rowB=$c('ub')&&$c('ub').parentNode;
  if(rowB&&!$c('drb')){const b=document.createElement('button');b.id='drb';b.className='alt';b.textContent='draw';b.style.display='none';
    b.onclick=()=>{const S=G.set;if(!(S&&S.draw)||G.mode!=='online'||!G.conn||G.over)return;if(dOut){toast('offer already sent');return;}dOut=1;send({t:'draw'});toast('draw offer sent');dOutT=setTimeout(()=>{if(dOut){dOut=0;toast('draw offer expired');}},15500);};
    rowB.appendChild(b);}
  const _sc=window.sendChat;window.sendChat=function(){if(G.set&&G.set.chat===false)return;_sc();};

  /* ---- undo ---- */
  window.undo=function(){
    const S=G.set;
    if(!S||!S.undo){toast('undo is off');return;}
    if(G.over||!G.chess||G.busy)return;
    if(G.mode==='online'&&!G.conn)return;
    const h=G.chess.history({verbose:true});let k=0;
    if(G.mode==='local'){if(!h.length)return;k=1;}
    else{while(k<h.length){k++;if(h[h.length-k].color===G.my)break;}
      if(!k||h[h.length-k].color!==G.my){toast('nothing to undo');return;}}
    if(G.mode==='cpu'){for(let i=0;i<k;i++)G.chess.undo();G.log=G.chess.history();}
    else{rebuild(G.log.slice(0,G.log.length-k));}
    G.sel=null;G.last=null;G.cstart=Date.now();render();
    if(G.mode==='online')send({t:'undo',h:G.log.slice()});
    if(G.mode==='cpu'&&turn()!==G.my)setTimeout(cpuMove,350);
  };
})();

/* win/loss/draw stats, saved on the phone and shown on the profile */
(()=>{
  const $c=id=>document.getElementById(id);
  let ST={w:0,l:0,d:0};
  try{const j=JSON.parse(localStorage.getItem('chessstats')||'null');if(j)ST={w:+j.w||0,l:+j.l||0,d:+j.d||0};}catch(e){}
  const save=()=>{try{localStorage.setItem('chessstats',JSON.stringify(ST))}catch(e){}};
  function drawStats(){const el=$c('pstats');if(el)el.textContent='wins '+ST.w+' · losses '+ST.l+' · draws '+ST.d+' (vs computer and online)';}
  function bump(r){if(G.statDone)return;if(G.mode!=='online'&&G.mode!=='cpu')return;G.statDone=1;ST[r]++;save();drawStats();}
  const pb=document.querySelector('#prof .pbox');
  if(pb&&!$c('pstats')){const s=document.createElement('div');s.id='pstats';s.style.cssText='text-align:center;font-size:12px;color:var(--dim);margin:10px 0 0';pb.appendChild(s);}
  drawStats();
  const _sp=window.showProf;if(_sp)window.showProf=function(on){_sp(on);if(on)drawStats();};
  const _es=window.endScreen;
  window.endScreen=function(){
    if(!G.statDone&&G.mode&&G.mode!=='local'){
      let r=null;
      if(G.drawn)r='d';
      else if(G.tout)r=G.tout===G.my?'l':'w';
      else if(G.resigned)r='w';
      else if(G.flag)r=G.flag===G.my?'l':'w';
      else if(G.chess&&G.chess.in_checkmate())r=turn()===G.my?'l':'w';
      else if(G.chess&&(G.chess.in_stalemate()||G.chess.in_draw()))r='d';
      if(r)bump(r);
    }
    _es();
  };
  const _ew=window.endWin;window.endWin=function(s){bump('w');_ew(s);};
  const _hl=window.hostLeft;window.hostLeft=function(){bump('w');_hl();};
  const _ds=window.doSurrender;window.doSurrender=function(){bump('l');_ds();};
  const _bg=window.begin;window.begin=function(a,b){G.statDone=0;_bg(a,b);};
})();

/* post-game move-by-move review */
(()=>{
  const $c=id=>document.getElementById(id);
  const css=document.createElement('style');
  css.textContent='#rvbar{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;z-index:13;background:#262932;border:1px solid var(--acc);border-radius:20px;padding:8px 12px;box-shadow:0 6px 18px rgba(0,0,0,.5)}#rvbar.hide{display:none!important}#rvbar button{width:auto;flex:0 0 auto;margin:0;padding:8px 14px;font-size:15px}#rvbar button[disabled]{opacity:.45}#rvcnt{color:var(--dim);font-size:13px;min-width:52px;text-align:center}';
  document.head.appendChild(css);
  const bar=document.createElement('div');bar.id='rvbar';bar.className='hide';
  bar.innerHTML='<button class="alt" id="rvprev" aria-label="previous move">\u25C0</button><span id="rvcnt"></span><button class="alt" id="rvnext" aria-label="next move">\u25B6</button><button class="alt" id="rvx">done</button>';
  document.body.appendChild(bar);
  let rv=null;
  function rvShow(i){
    if(!rv)return;
    rv.i=Math.max(0,Math.min(rv.n,i));
    const ch=new Chess();let last=null;
    for(let k=0;k<rv.i;k++){
      const e=G.log[k];
      if(e==='PASS'){const f=ch.fen().split(' ');f[1]=f[1]==='w'?'b':'w';f[3]='-';ch.load(f.join(' '));last=null;}
      else if(e==='FLAG')break;
      else{const m=ch.move(e);if(m)last={from:m.from,to:m.to};}
    }
    G.chess=ch;G.last=last;G.sel=null;G.endShown=2;
    render();
    $c('status').textContent='reviewing: move '+rv.i+' of '+rv.n;
    $c('rvcnt').textContent=rv.i+' / '+rv.n;
    $c('rvprev').disabled=rv.i===0;$c('rvnext').disabled=rv.i===rv.n;
  }
  function rvStart(){
    if(!G.log||!G.log.length){toast('no moves to review');return;}
    const fi=G.log.indexOf('FLAG');
    rv={i:0,n:fi<0?G.log.length:fi};
    bar.classList.remove('hide');rvShow(rv.n);
  }
  function rvStop(){if(!rv)return;rv=null;bar.classList.add('hide');if(G.over&&G.log){rebuild(G.log.slice());G.over=true;G.endShown=2;render();}}
  $c('rvprev').onclick=()=>rvShow(rv.i-1);
  $c('rvnext').onclick=()=>rvShow(rv.i+1);
  $c('rvx').onclick=rvStop;
  const eb=$c('endbox');
  if(eb&&!$c('erev')){
    const b=document.createElement('button');b.className='alt';b.id='erev';b.type='button';b.textContent='review moves';
    b.onclick=()=>{if(window.dismissEndCard)window.dismissEndCard();else show('end',false);rvStart();};
    eb.appendChild(b);
  }
  const _bg=window.begin;window.begin=function(a,b){if(rv){rv=null;bar.classList.add('hide');}_bg(a,b);};
  const _gm=window.goMenu;window.goMenu=function(){if(rv){rv=null;bar.classList.add('hide');}_gm();};
})();

/* quick emoji reactions during online games */
(()=>{
  const $c=id=>document.getElementById(id);
  const EMOS=['\uD83D\uDE02','\uD83D\uDE2E','\uD83D\uDC4F','\uD83D\uDD25','\uD83D\uDE22','\uD83D\uDC80'];
  const css=document.createElement('style');
  css.textContent='#emotray{display:flex;gap:6px;justify-content:center;margin:2px 0}#emotray.hide{display:none!important}#emotray button{width:auto;flex:0 0 auto;margin:0;padding:6px 11px;font-size:18px;border-radius:16px}#emofly{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);font-size:84px;z-index:15;pointer-events:none;text-shadow:0 6px 24px rgba(0,0,0,.6);animation:emop 1.8s ease-out forwards}@keyframes emop{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}30%{transform:translate(-50%,-50%) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}';
  document.head.appendChild(css);
  const tray=document.createElement('div');tray.id='emotray';tray.className='hide';
  EMOS.forEach(e=>{const b=document.createElement('button');b.type='button';b.textContent=e;b.onclick=()=>sendEmo(e);tray.appendChild(b);});
  const game=$c('game'),rowB=$c('ub')&&$c('ub').parentNode;
  if(game&&rowB)game.insertBefore(tray,rowB);
  let lastSent=0,flyT=0;
  function vis(){const on=G.mode==='online'&&G.conn&&!G.over&&!(G.set&&G.set.chat===false);tray.classList.toggle('hide',!on);}
  function fly(e){const old=$c('emofly');if(old)old.remove();const f=document.createElement('div');f.id='emofly';f.textContent=e;document.body.appendChild(f);clearTimeout(flyT);flyT=setTimeout(()=>{const x=$c('emofly');if(x)x.remove();},1900);}
  function sendEmo(e){const now=Date.now();if(now-lastSent<2000){toast('slow down');return;}lastSent=now;fly(e);try{send({t:'emo',x:e})}catch(err){}}
  const _onMsg=window.onMsg;
  window.onMsg=function(m){
    if(m&&m.t==='emo'&&m.f!==CID&&!seen.has(m.id)){
      if(!(G.set&&G.set.chat===false)){fly(String(m.x).slice(0,8));sfx('notify');}
    }
    _onMsg(m);
  };
  const _sc=window.showClock;window.showClock=function(){const r=_sc();vis();return r;};
  const _bg=window.begin;window.begin=function(a,b){lastSent=0;_bg(a,b);vis();};
})();
