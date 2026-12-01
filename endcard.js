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
  css.textContent='#setc .small{margin:8px 0 4px}#setc .row button{padding:10px 6px}#setgear{flex:0 0 auto;width:auto;margin:6px 0;padding:13px 12px;font-size:17px}#setrow{margin:0}';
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

  /* ---- clock core ---- */
  function initClock(){const ms=hasClock(G.set)?G.set.mins*60000:0;G.clk={w:ms,b:ms};G.cstart=Date.now();G.tout=null;G.lowWarned=0;}
  window.resetClock=function(){G.cstart=Date.now();G.lowWarned=0;};
  function running(){return !!(G.chess&&G.clk&&!G.over&&G.set&&G.set.tm&&G.set.tm!=='off'&&(G.mode==='local'||G.mode==='cpu'||(G.mode==='online'&&G.conn)));}
  function rawLeft(c){let ms=G.clk[c];if(running()&&turn()===c)ms-=Date.now()-G.cstart;return ms;}
  const fmt=ms=>{const s=Math.ceil(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};

  window.timeout=function(){};   /* old 30s pass rule is replaced by the game clock */
  window.showClock=function(){
    const c1=$c('cap1'),c2=$c('cap2');if(!c1||!c2)return;
    const ub=$c('ub');
    if(!G.chess||!G.mode){c1.textContent=c2.textContent='';return;}
    const flip=((G.mode==='local')?false:G.my==='b')!==!!G.flipped,topC=flip?'w':'b',botC=topC==='w'?'b':'w',tt=turn();
    $c('pl1').classList.toggle('act',!G.over&&tt===topC);$c('pl2').classList.toggle('act',!G.over&&tt===botC);
    const S=G.set;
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
  bar.innerHTML='<button class="alt" id="rvprev" aria-label="previous move">\u25C0</button><span id="rvcnt"></span><button class="alt" id="rvnext" aria-label="next move">\u25B6</button><button class="alt" id="rvworst" disabled>\u26A0 worst</button><button class="alt" id="rvx">done</button>';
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
    if(window.onReviewStep)window.onReviewStep(rv.i,rv.n);
  }
  window.rvGo=rvShow;
  function rvStart(){
    if(!G.log||!G.log.length){toast('no moves to review');return;}
    const fi=G.log.indexOf('FLAG');
    rv={i:0,n:fi<0?G.log.length:fi};
    if(window.onReviewStart)window.onReviewStart();
    bar.classList.remove('hide');rvShow(rv.n);
  }
  function rvStop(){if(!rv)return;if(window.onReviewStop)window.onReviewStop();rv=null;bar.classList.add('hide');if(G.over&&G.log){rebuild(G.log.slice());G.over=true;G.endShown=2;render();}}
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
  const EMOS=['\uD83D\uDE2D','\uD83D\uDE02','\uD83D\uDC80','\uD83D\uDCA4','\uD83D\uDE22','\uD83D\uDD25'];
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

/* hidden cheat menu: .1337 in chat opens it, .1-.5 on|off toggles. local only, nothing is sent */
(()=>{
  const $c=id=>document.getElementById(id);
  const css=document.createElement('style');
  css.textContent='#cheatx{position:fixed;inset:0;background:rgba(0,0,0,.87);display:flex;align-items:center;justify-content:center;z-index:16;animation:cxfade .18s ease-out}#cheatx.hide{display:none!important}@keyframes cxfade{from{opacity:0}to{opacity:1}}'+
  '#cheatcard{background:#0d0e11;border:1px solid #e5484d;border-radius:14px;padding:18px 16px 12px;min-width:264px;max-width:86vw;animation:cxglow 2.6s ease-in-out infinite}'+
  '@keyframes cxglow{0%,100%{box-shadow:0 0 16px rgba(229,72,77,.18),0 14px 40px rgba(0,0,0,.75)}50%{box-shadow:0 0 34px rgba(229,72,77,.45),0 14px 40px rgba(0,0,0,.75)}}'+
  '.cx-title{color:#fff;font-size:16px;letter-spacing:4px;text-transform:uppercase;text-align:center;margin:0 0 2px;text-shadow:0 0 12px rgba(229,72,77,.65)}'+
  '.cx-sub{color:#8d93a0;font-size:11px;text-align:center;letter-spacing:1px;margin:0 0 12px}'+
  '.cx-item{display:flex;gap:10px;align-items:center;background:#16181d;border:1px solid #2f3239;border-left:3px solid #e5484d;border-radius:10px;padding:10px 12px;margin:8px 0;cursor:pointer}'+
  '.cx-item.cx-on{border-color:#e5484d;box-shadow:0 0 12px rgba(229,72,77,.25)}'+
  '.cx-num{color:#e5484d;font-weight:700;font-size:16px;min-width:14px;text-align:center}'+
  '.cx-name{color:#eceef2;font-size:14px;font-weight:600}'+
  '.cx-hint{color:#8d93a0;font-size:12px;margin-top:2px}.cx-hint b{color:#e5484d;font-weight:600}'+
  '.cx-more{color:#5c616c;font-size:11px;text-align:center;letter-spacing:3px;margin:12px 0 0}'+
  '.cx-tip{color:#484c55;font-size:10px;text-align:center;margin:8px 0 0}'+
  '#clog .sys.cx{color:#e5484d}'+
  '#evwrap{height:7px;background:#0d0e11;border:1px solid #2f3239;border-radius:4px;overflow:hidden;margin:4px 2px}'+
  '#evwrap.hide{display:none!important}'+
  '#evfill{height:100%;background:#eceef2;width:50%;transition:width .45s ease}'+
  '#cheatinfo{font-size:12px;color:#8d93a0;margin:2px 4px 0;text-align:left;letter-spacing:.3px}'+
  '#cheatinfo.hide{display:none!important}#cheatinfo b{color:#e5484d;font-weight:600}#topline{margin-top:1px}';
  document.head.appendChild(css);
  const ov=document.createElement('div');ov.id='cheatx';ov.className='hide';
  ov.innerHTML='<div id="cheatcard">'+
    '<div class="cx-title">cheat menu</div>'+
    '<div class="cx-sub">only you can see this · nothing is sent</div>'+
    '<div class="cx-item" id="cxit1"><div class="cx-num">1</div><div>'+
      '<div class="cx-name">expert bot plays for you</div>'+
      '<div class="cx-hint">waits 5-8s like a human · <b>.1 on</b> / <b>.1 off</b> · now: <b id="cxbot1">off</b></div>'+
    '</div></div>'+
    '<div class="cx-item" id="cxit2"><div class="cx-num">2</div><div>'+
      '<div class="cx-name">bot only when your clock is low</div>'+
      '<div class="cx-hint">under 15s on your clock, or 3s on the move timer · <b>.2 on</b> / <b>.2 off</b> · now: <b id="cxbot2">off</b></div>'+
    '</div></div>'+
    '<div class="cx-item" id="cxit3"><div class="cx-num">3</div><div>'+
      '<div class="cx-name">evaluation bar</div>'+
      '<div class="cx-hint">who is winning, above the board · <b>.3 on</b> / <b>.3 off</b> · now: <b id="cxbot3">off</b></div>'+
    '</div></div>'+
    '<div class="cx-item" id="cxit4"><div class="cx-num">4</div><div>'+
      '<div class="cx-name">practice mode</div>'+
      '<div class="cx-hint">shows you the best move, you play it · <b>.4 on</b> / <b>.4 off</b> · now: <b id="cxbot4">off</b></div>'+
    '</div></div>'+
    '<div class="cx-item" id="cxit5"><div class="cx-num">5</div><div>'+
      '<div class="cx-name">top 3 moves</div>'+
      '<div class="cx-hint">your three best options every turn · <b>.5 on</b> / <b>.5 off</b> · now: <b id="cxbot5">off</b></div>'+
    '</div></div>'+
    '<div class="cx-more">more soon</div>'+
    '<div class="cx-tip">tap outside to close</div></div>';
  document.body.appendChild(ov);
  ov.addEventListener('click',e=>{if(e.target===ov)ov.classList.add('hide');});

  /* eval bar + hint lines above the board, local only */
  const evw=document.createElement('div');evw.id='evwrap';evw.className='hide';
  evw.innerHTML='<div id="evfill"></div>';
  const info=document.createElement('div');info.id='cheatinfo';info.className='hide';
  info.innerHTML='<div id="hintline"></div><div id="topline"></div>';
  const bd=$c('board');
  if(bd){bd.parentNode.insertBefore(info,bd);bd.parentNode.insertBefore(evw,info);}
  const NAMES={1:'the expert bot plays your moves',2:'bot takes over when your clock is low',3:'evaluation bar',4:'practice mode: shows the best move',5:'top 3 moves'};
  const BOT={always:false,low:false,evalbar:false,practice:false,top3:false,busy:false,pend:0};
  const FEN0='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  /* one engine request at a time; bot moves jump the queue */
  const EQ=[];let eqBusy=false;
  function eqRun(req,cb,prio){prio?EQ.unshift([req,cb]):EQ.push([req,cb]);pump();}
  function pump(){if(eqBusy||!EQ.length)return;eqBusy=true;const q=EQ.shift();engineRun(q[0],r=>{eqBusy=false;try{q[1](r);}catch(e){}pump();});}

  function evalDraw(){
    const on=BOT.evalbar&&!!(G.chess&&G.mode);
    evw.classList.toggle('hide',!on);
    if(!on)return;
    let s=0;try{s=evalB(G.chess);}catch(e){}
    if(G.chess.in_checkmate&&G.chess.in_checkmate())s=turn()==='w'?-100000:100000;
    const p=1/(1+Math.exp(-s/400));
    $c('evfill').style.width=(p*100).toFixed(1)+'%';
  }
  function hintVis(){
    const any=(BOT.practice||BOT.top3)&&G.mode==='online'&&!G.over&&G.chess&&turn()===G.my;
    info.classList.toggle('hide',!any);
    if(!any)return;
    $c('hintline').style.display=BOT.practice?'':'none';
    $c('topline').style.display=BOT.top3?'':'none';
  }

  const hasClock=()=>!!(G.set&&(G.set.tm==='clock'||G.set.tm==='both'));
  const hasMove=()=>!!(G.set&&(G.set.tm==='move'||G.set.tm==='both'));
  const clockLeft=()=>hasClock()&&G.clk?G.clk[G.my]-(Date.now()-G.cstart):null;
  const moveLeft=()=>hasMove()?10000-(Date.now()-G.cstart):null;
  const lowTime=()=>{const c=clockLeft();if(c!==null&&c<=15000)return true;const m=moveLeft();return m!==null&&m<=3000;};
  const active=()=>BOT.always||(BOT.low&&lowTime());

  function drawBot(){
    const m={1:BOT.always,2:BOT.low,3:BOT.evalbar,4:BOT.practice,5:BOT.top3};
    [1,2,3,4,5].forEach(k=>{
      const b=$c('cxbot'+k),it=$c('cxit'+k);
      if(b)b.textContent=m[k]?'on':'off';
      if(it)it.classList.toggle('cx-on',m[k]);
    });
  }
  function sysline(t){const l=$c('clog');if(!l)return;const d=document.createElement('div');d.className='sys cx';d.textContent=t;l.appendChild(d);l.scrollTop=l.scrollHeight;}
  function openMenu(){drawBot();ov.classList.remove('hide');}
  function setBot(k,on){
    if(k===1)BOT.always=on;else if(k===2)BOT.low=on;else if(k===3)BOT.evalbar=on;else if(k===4)BOT.practice=on;else BOT.top3=on;
    drawBot();evalDraw();hintVis();
    sysline('cheat '+k+' '+(on?'on':'off')+': '+NAMES[k]);
    if(on&&(k===1||k===2))kick();
    if(on&&(k===4||k===5)){hintFor=-1;hintKick();}
  }
  $c('cxit1').onclick=()=>setBot(1,!BOT.always);
  $c('cxit2').onclick=()=>setBot(2,!BOT.low);
  $c('cxit3').onclick=()=>setBot(3,!BOT.evalbar);
  $c('cxit4').onclick=()=>setBot(4,!BOT.practice);
  $c('cxit5').onclick=()=>setBot(5,!BOT.top3);

  /* ---- autoplay bot (items 1 and 2) ---- */
  function kick(){
    if(BOT.busy||BOT.pend)return;
    if(!(G.mode==='online'&&G.conn&&!G.over&&G.chess))return;
    if(turn()!==G.my||!active())return;
    const myGame=G.chess;
    let delay=BOT.always?5000+Math.random()*3000:700+Math.random()*500;
    let think=Math.min(OPT.think,3000);
    const cl=clockLeft();
    if(cl!==null&&cl-delay-think<2500)delay=Math.max(600,cl-think-2500);
    const ml=moveLeft();
    if(ml!==null){
      think=Math.min(think,Math.max(800,ml-delay-1200));
      if(ml-delay-think<800)delay=Math.max(400,ml-think-800);
    }
    BOT.pend=setTimeout(()=>{
      BOT.pend=0;
      if(!active()||G.chess!==myGame||G.mode!=='online'||G.over||turn()!==G.my)return;
      botMove(myGame,think);
    },delay);
  }
  function botMove(myGame,think){
    if(BOT.busy)return;BOT.busy=true;
    const ch=G.chess,ms=ch.moves({verbose:true});
    if(!ms.length){BOT.busy=false;return;}
    const hist=ch.history({verbose:true}).map(m=>m.from+m.to+(m.promotion||''));
    eqRun({fen:FEN0,moves:hist,time:think,depth:30,noise:0},r=>{
      BOT.busy=false;
      if(G.chess!==myGame||G.mode!=='online'||G.over||turn()!==G.my)return;
      let pick=null;
      if(r&&r.move)pick=ms.find(m=>m.from===r.move.slice(0,2)&&m.to===r.move.slice(2,4)&&(!m.promotion||m.promotion===(r.move[4]||'q')));
      if(!pick)pick=ms[0];
      window.doMove(pick.from,pick.to,pick.promotion);
    },true);
  }

  /* ---- hints (items 4 and 5) ---- */
  let hintFor=-1,hintBusy=false;
  function hintKick(){
    hintVis();
    const want=(BOT.practice||BOT.top3)&&G.mode==='online'&&G.conn&&!G.over&&G.chess&&turn()===G.my;
    if(!want){hintFor=-1;return;}
    const key=G.log.length;
    if(hintBusy||hintFor===key)return;
    hintFor=key;computeHints(key);
  }
  function computeHints(key){
    hintBusy=true;
    const ch=G.chess,fen=ch.fen(),ms=ch.moves({verbose:true});
    const hist=ch.history({verbose:true}).map(m=>m.from+m.to+(m.promotion||''));
    const sanOf=m=>{try{const t=new Chess(fen);const mv=t.move({from:m.from,to:m.to,promotion:m.promotion||'q'});return mv?mv.san:m.from+m.to;}catch(e){return m.from+m.to;}};
    const stale=()=>!G.chess||G.log.length!==key||G.over||turn()!==G.my;
    eqRun({fen:FEN0,moves:hist,time:1500,depth:30,noise:0},r=>{
      let best=null;
      if(r&&r.move)best=ms.find(m=>m.from===r.move.slice(0,2)&&m.to===r.move.slice(2,4)&&(!m.promotion||m.promotion===(r.move[4]||'q')));
      if(!best)best=ms[0];
      if(!stale()&&BOT.practice){hintVis();$c('hintline').innerHTML='best move: <b>'+sanOf(best)+'</b>';}
      if(!BOT.top3){hintBusy=false;return;}
      const cands=order(new Chess(fen)).slice(0,6);
      if(!cands.some(c=>c.from===best.from&&c.to===best.to))cands[cands.length-1]=best;
      const bestUci=best.from+best.to+(best.promotion||''),scored=[];
      let i=0;
      const finish=()=>{
        hintBusy=false;
        if(stale()||!BOT.top3)return;
        scored.sort((x,y)=>y.s-x.s);
        hintVis();
        $c('topline').innerHTML='top 3: '+scored.slice(0,3).map((x,j)=>'<b>'+sanOf(x.m)+'</b>').join(' · ');
      };
      const step=()=>{
        if(i>=cands.length){finish();return;}
        const c=cands[i++],uci=c.from+c.to+(c.promotion||'');
        if(uci===bestUci&&r&&typeof r.score==='number'){scored.push({m:c,s:r.score});step();return;}
        eqRun({fen:FEN0,moves:hist.concat([uci]),time:600,depth:24,noise:0},rr=>{
          scored.push({m:c,s:rr&&typeof rr.score==='number'?-rr.score:0});
          step();
        });
      };
      step();
    });
  }

  function handleCmd(x){
    const c=x.toLowerCase().replace(/\s+/g,' ').trim();
    if(c==='.1337'){openMenu();return;}
    const m=c.match(/^\.([1-5])\s+(on|off)$/);
    if(m){setBot(+m[1],m[2]==='on');return;}
    sysline('unknown cheat');
  }
  const _sc=window.sendChat;
  window.sendChat=function(){
    const i=$c('cin'),x=(i&&i.value||'').trim();
    if(x.charAt(0)==='.'){if(i)i.value='';handleCmd(x);return;}
    _sc();
  };
  const _r=window.render;
  window.render=function(){_r();evalDraw();hintKick();kick();};
  setInterval(kick,500);
})();
