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
