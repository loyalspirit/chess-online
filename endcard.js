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

/* game clock + room settings (undo on/off, timer on/off, minutes) */
(()=>{
  const $c=id=>document.getElementById(id);
  const MINS=[3,5,10];
  const fl=(v,d)=>v===undefined?d:!(v===false||v===0||v==='0');
  const cleanSet=s=>{s=s||{};const m=+s.mins;return {timer:!!s.timer&&s.timer!=='0',mins:MINS.includes(m)?m:5,undo:fl(s.undo,true),chat:fl(s.chat,true),draw:fl(s.draw,true),hints:fl(s.hints,true),col:(s.col==='w'||s.col==='b'||s.col==='r')?s.col:'w'};};
  const wire=s=>({timer:s.timer?1:0,mins:s.mins,undo:s.undo?1:0,chat:s.chat?1:0,draw:s.draw?1:0,hints:s.hints?1:0,col:G.hostCol||'w'});
  let CFG=cleanSet({});
  try{const j=JSON.parse(localStorage.getItem('chesscfg')||'null');if(j)CFG=cleanSet(j);}catch(e){}
  const saveCfg=()=>{try{localStorage.setItem('chesscfg',JSON.stringify(CFG))}catch(e){}};

  /* ---- settings card in the menu ---- */
  const css=document.createElement('style');
  css.textContent='#setc .small{margin:8px 0 4px}#setc .row button{padding:10px 6px}#setNote{text-align:center;font-size:12px;color:var(--dim);min-height:15px;margin:2px 0}';
  document.head.appendChild(css);
  const menu=$c('menu');
  if(menu&&!$c('setc')){
    const d=document.createElement('div');d.className='card';d.id='setc';
    d.innerHTML='<div class="lbl">game settings</div>'+
      '<div class="small">timer</div><div class="row" id="stm"><button class="alt" data-v="0">off</button><button class="alt" data-v="1">on</button></div>'+
      '<div id="smn"><div class="small">minutes per player</div><div class="row" id="smr"><button class="alt" data-v="3">3</button><button class="alt" data-v="5">5</button><button class="alt" data-v="10">10</button></div></div>'+
      '<div class="small">undo</div><div class="row" id="sun"><button class="alt" data-v="1">allowed</button><button class="alt" data-v="0">not allowed</button></div>'+
      '<div class="lbl" style="margin-top:12px">room only</div>'+
      '<div class="small">your color</div><div class="row" id="scl"><button class="alt" data-v="w">white</button><button class="alt" data-v="b">black</button><button class="alt" data-v="r">random</button></div>'+
      '<div class="small">chat</div><div class="row" id="sch"><button class="alt" data-v="1">on</button><button class="alt" data-v="0">off</button></div>'+
      '<div class="small">draw offers</div><div class="row" id="sdr"><button class="alt" data-v="1">allowed</button><button class="alt" data-v="0">not allowed</button></div>'+
      '<div class="small">show possible moves</div><div class="row" id="shn"><button class="alt" data-v="1">allowed</button><button class="alt" data-v="0">off</button></div>'+
      '<div class="small" style="margin-top:10px">timer and undo are used for every game you start. In a room your friend gets all of these settings.</div>';
    menu.firstElementChild.after(d);
    const bind=(id,fn)=>d.querySelectorAll('#'+id+' button').forEach(b=>b.onclick=()=>{fn(b.dataset.v);saveCfg();drawCfg();});
    bind('stm',v=>CFG.timer=v==='1');bind('smr',v=>CFG.mins=+v);bind('sun',v=>CFG.undo=v==='1');
    bind('scl',v=>CFG.col=v);bind('sch',v=>CFG.chat=v==='1');bind('sdr',v=>CFG.draw=v==='1');bind('shn',v=>CFG.hints=v==='1');
  }
  function drawCfg(){
    const on=(id,vals)=>document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.classList.toggle('on',vals[i]));
    on('stm',[!CFG.timer,CFG.timer]);on('smr',MINS.map(m=>CFG.mins===m));on('sun',[CFG.undo,!CFG.undo]);on('scl',['w','b','r'].map(c=>CFG.col===c));on('sch',[CFG.chat,!CFG.chat]);on('sdr',[CFG.draw,!CFG.draw]);on('shn',[CFG.hints,!CFG.hints]);
    const mn=$c('smn');if(mn)mn.style.display=CFG.timer?'':'none';
  }
  drawCfg();
  if($c('status')&&!$c('setNote')){const n=document.createElement('div');n.id='setNote';$c('status').after(n);}

  /* ---- clock core ---- */
  function initClock(){const ms=(G.set&&G.set.timer)?G.set.mins*60000:0;G.clk={w:ms,b:ms};G.cstart=Date.now();G.tout=null;G.lowWarned=0;}
  window.resetClock=function(){G.cstart=Date.now();G.lowWarned=0;};
  function running(){return !!(G.chess&&G.clk&&!G.over&&G.set&&G.set.timer&&(G.mode==='local'||G.mode==='cpu'||(G.mode==='online'&&G.conn)));}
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
    if(note)note.textContent=S?((S.timer?S.mins+' min each':'no timer')+' · undo '+(S.undo?'on':'off')):'';
    const cb=$c('chatbox');if(cb&&G.mode==='online'&&S&&S.chat===false){cb.style.display='none';}else if(cb)cb.style.display='';
    const db=$c('drb');if(db)db.style.display=(S&&S.draw&&G.mode==='online'&&G.conn&&!G.over)?'':'none';
    if(G.over){const dv=$c('dstart');if(dv)dv.classList.add('hide');}
    if(ub)ub.style.display=(S&&S.undo&&!G.over&&(G.mode!=='online'||G.conn))?'':'none';
    if(!(S&&S.timer)||!G.clk){c1.textContent=c2.textContent='';return;}
    [[c1,topC],[c2,botC]].forEach(([el,c])=>{const ms=rawLeft(c);el.textContent=fmt(ms);el.style.color=(ms<=10000&&running()&&tt===c)?'#d23a3a':'#d8d8da';});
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
    const side=turn(),raw=G.clk[side]-(Date.now()-G.cstart);
    if(raw>0){if(raw<=10000&&!G.lowWarned){G.lowWarned=1;if(G.mode==='local'||side===G.my)sfx('lowtime');}return;}
    if(G.mode==='online'){
      if(side===G.my){expire(side);try{send({t:'tmo'})}catch(e){}}
      else if(raw<-4000){endWin('your opponent ran out of time');}
    }else expire(side);
  },250);

  /* ---- settings follow the room ---- */
  const _begin=window.begin;
  window.begin=function(mode,my){
    if(mode!=='online'){G.set=cleanSet(CFG);G.set.hints=true;G.set.chat=true;G.set.draw=false;}
    else if(!G.set)G.set=cleanSet({timer:0,undo:0,draw:0});
    G.drawn=0;dOut=0;clearTimeout(dOutT);clearInterval(dInT);const dv=$c('dstart');if(dv)dv.classList.add('hide');
    initClock();
    _begin(mode,my);
  };
  const _host=window.host;
  window.host=function(){G.set=cleanSet(CFG);G.host=1;G.hostCol=G.set.col==='r'?(Math.random()<.5?'w':'b'):G.set.col;window.HOSTCOL=G.hostCol;_host();};
  const _join=window.join;
  window.join=function(){G.set=cleanSet({timer:0,undo:0,draw:0});G.host=0;_join();};

  const _doMove=window.doMove;
  window.doMove=function(from,to,pr,remote){
    if(G.over)return false;
    let ded=null;
    if(!remote&&running()){const m=turn(),el=Date.now()-G.cstart;ded={m,el};G.clk[m]=Math.max(0,G.clk[m]-el);}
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
      if(['timer','mins','undo','chat','draw','hints'].some(k=>n[k]!==o[k])||!G.clk){G.set=n;initClock();}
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
    if(fresh&&m.t==='state'&&okClk(m.c)&&Array.isArray(m.h)&&m.h.length===G.log.length&&G.set&&G.set.timer){G.clk={w:m.c.w,b:m.c.b};G.cstart=Date.now();showClock();}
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
