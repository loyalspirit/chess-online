/* review moves + mistake analysis: arrows on the board for your mistakes */
(()=>{
  const $a=id=>document.getElementById(id);
  const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const CL=900,cl=v=>Math.max(-CL,Math.min(CL,v));
  let A=null,token=0,cur=0;
  const css=document.createElement('style');
  css.textContent='#board{position:relative}#anasvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}#rvbar #rvworst{white-space:nowrap}#anaTag{font-size:13px}';
  document.head.appendChild(css);

  function histFromLog(){
    const ch=new Chess(),out=[];
    for(const e of G.log){
      if(e==='FLAG')break;
      if(e==='PASS')return null;
      const m=ch.move(e);if(!m)return null;out.push({from:m.from,to:m.to,promotion:m.promotion});
    }
    return out;
  }
  const visible=k=>G.mode==='local'||((k%2===0?'w':'b')===G.my);

  function start(){
    const mine=++token;A=null;
    const hist=histFromLog();
    const w=$a('rvworst');if(w){w.disabled=true;w.textContent='analyzing...';}
    if(!hist||hist.length<4){if(w)w.textContent='\u26A0 worst';return;}
    const n=hist.length,ucis=hist.map(m=>m.from+m.to+(m.promotion||''));
    const S=new Array(n+1),forced=new Array(n+1).fill(false),best=new Array(n+1).fill(null);
    const term=new Chess();for(const m of hist)term.move(m);
    let i=0;
    const step=()=>{
      if(mine!==token)return;
      if(i>n)return finish();
      if(w)w.textContent='analyzing '+Math.round(i/(n+1)*100)+'%';
      if(i===n){
        S[i]=term.in_checkmate()?-30000:0;
        if(term.moves().length){engineRun({fen:START,moves:ucis.slice(0,i),time:200,depth:14},r=>{if(mine!==token)return;S[i]=r?r.score:0;i++;setTimeout(step,0);});}
        else{i++;setTimeout(step,0);}
        return;
      }
      engineRun({fen:START,moves:ucis.slice(0,i),time:200,depth:14},r=>{
        if(mine!==token)return;
        if(!r)S[i]=0;else{S[i]=r.score;best[i]=r.move;if(r.depth===0&&r.nodes===0)forced[i]=true;}
        i++;setTimeout(step,0);
      });
    };
    step();
    function finish(){
      for(let k=n-1;k>=0;k--)if(forced[k])S[k]=-S[k+1];
      const loss=[];
      for(let k=0;k<n;k++){
        let l=cl(S[k])+cl(S[k+1]);
        if(S[k]>CL&&-S[k+1]>600)l=0;
        if(best[k]&&best[k]===ucis[k])l=0;
        loss.push(Math.max(0,l));
      }
      let wk=-1,wl=0;
      for(let k=0;k<n;k++)if(visible(k)&&loss[k]>wl){wl=loss[k];wk=k;}
      A={n,loss,best,ucis,wk:wl>=70?wk:-1};
      if(w){w.textContent='\u26A0 worst';w.disabled=false;}
      draw(cur);
    }
  }

  const NS='http://www.w3.org/2000/svg';
  function clearSvg(){const o=$a('anasvg');if(o)o.remove();}
  function arrowSvg(flip,pairs){
    const pos=sq=>{const f='abcdefgh'.indexOf(sq[0]),r=8-(+sq[1]);return [(flip?7-f:f)+.5,(flip?7-r:r)+.5];};
    let h='';
    for(const [m,col] of pairs){
      const [x1,y1]=pos(m.slice(0,2)),[x2,y2]=pos(m.slice(2,4));
      const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,hx=x2-ux*.32,hy=y2-uy*.32,px=-uy*.22,py=ux*.22;
      h+='<line x1="'+x1+'" y1="'+y1+'" x2="'+hx+'" y2="'+hy+'" stroke="'+col+'" stroke-width=".2" stroke-linecap="round" opacity=".92"/><polygon points="'+x2+','+y2+' '+(hx+px)+','+(hy+py)+' '+(hx-px)+','+(hy-py)+'" fill="'+col+'" opacity=".92"/>';
    }
    return h;
  }
  function draw(i){
    clearSvg();
    const st=$a('status');
    if(!A||i<0||i>=A.n)return;
    const k=i,l=A.loss[k];
    if(!visible(k)||l<70)return;
    const bd=$a('board');if(!bd)return;
    const flip=((G.mode==='local')?false:G.my==='b')!==!!G.flipped;
    const bm=A.best[k];
    const s=document.createElementNS(NS,'svg');s.id='anasvg';s.setAttribute('viewBox','0 0 8 8');
    s.innerHTML=arrowSvg(flip,[[A.ucis[k],'#ff2d3a']].concat(bm?[[bm,'#18e06a']]:[]));
    bd.appendChild(s);
    const kind=l>=300?'Blunder':l>=150?'Mistake':'Inaccuracy';
    const who=G.mode==='local'?((k%2===0)?'White':'Black'):'You';
    if(st)st.textContent=(who==='You'?'Your':who+"'s")+' next move is a '+kind.toLowerCase()+' (red = played, green = better)';
  }
  window.onReviewStart=start;
  window.onReviewStop=()=>{token++;A=null;clearSvg();const w=$a('rvworst');if(w)w.disabled=true;};
  window.onReviewStep=i=>{cur=i;draw(i);};
  document.addEventListener('click',e=>{
    if(e.target&&e.target.id==='rvworst'){
      if(!A)return;
      if(A.wk<0){toast('no real mistakes, clean game');return;}
      window.rvGo(A.wk);
    }
  });
})();
