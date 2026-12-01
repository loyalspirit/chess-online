/* post-game analysis: finds your worst mistake and the better move */
(()=>{
  const $a=id=>document.getElementById(id);
  const css=document.createElement('style');
  css.textContent='#ana{position:fixed;inset:0;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;z-index:15;overflow:auto}#ana.hide{display:none}#anabox{width:min(92vw,380px);margin:auto;border-radius:20px;padding:18px 16px 14px;text-align:center;background:linear-gradient(180deg,#262a33,#17191e);border:2px solid var(--acc);box-shadow:0 0 50px var(--accsh)}#anabox h3{margin:0 0 4px;font-size:20px;letter-spacing:2px}#anabox .sub{color:var(--dim);font-size:13px;margin:0 0 10px}#anabox .res{margin:10px 0;font-size:15px;line-height:1.5}#anabox .res b{color:#fff}#anabox .bad{color:#ff6b6f}#anabox .good{color:#6fdc8c}#anabar{height:6px;border-radius:3px;background:#2f3239;overflow:hidden;margin:12px 0}#anabar i{display:block;height:100%;width:0;background:var(--acc);transition:width .2s}#anab{display:grid;grid-template-columns:repeat(8,1fr);width:min(80vw,296px);aspect-ratio:1;margin:8px auto;border-radius:6px;overflow:hidden;border:1px solid var(--line)}#anab div{aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:clamp(18px,7vw,28px);line-height:1;position:relative}#anab .lt{background:var(--l)}#anab .dk{background:var(--d)}#anab .fr{box-shadow:inset 0 0 0 3px #ff6b6f}#anab .tg{box-shadow:inset 0 0 0 3px #ff6b6f;background-image:linear-gradient(rgba(255,107,111,.35),rgba(255,107,111,.35))}#anab .bf{box-shadow:inset 0 0 0 3px #2fd36b}#anab .bt{box-shadow:inset 0 0 0 3px #2fd36b;background-image:linear-gradient(rgba(47,211,107,.4),rgba(47,211,107,.4))}#anab .pw{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 0 3px #000}#anab .pb{color:#111;text-shadow:0 0 1px rgba(255,255,255,.4)}#anabox .lg{font-size:12px;color:var(--dim);margin:2px 0 8px}#anabox button{margin-top:6px}';
  document.head.appendChild(css);
  const ov=document.createElement('div');ov.id='ana';ov.className='hide';
  ov.innerHTML='<div id="anabox"><h3>GAME ANALYSIS</h3><div class="sub" id="anasub"></div><div id="anabar"><i></i></div><div id="anabody"></div><button class="pri" id="anaclose" type="button">back</button></div>';
  document.body.appendChild(ov);
  let token=0;
  const close=()=>{token++;ov.classList.add('hide');};
  $a('anaclose').onclick=close;

  const START='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const CL=900;
  const cl=v=>Math.max(-CL,Math.min(CL,v));
  const uciOf=m=>m.from+m.to+(m.promotion||'');

  function analyse(){
    const mine=++token;
    const hist=G.chess.history({verbose:true});
    ov.classList.remove('hide');
    $a('anabody').innerHTML='';$a('anabar').style.display='';$a('anaclose').textContent='cancel';
    if(hist.length<4){
      $a('anasub').textContent='';$a('anabar').style.display='none';$a('anaclose').textContent='back';
      $a('anabody').innerHTML='<div class="res">The game was too short to analyze.</div>';return;
    }
    const ucis=hist.map(uciOf),n=hist.length,S=new Array(n+1),forced=new Array(n+1).fill(false),best=new Array(n+1).fill(null);
    const fens=[];
    const rp=new Chess();fens.push(rp.fen());for(const m of hist){rp.move({from:m.from,to:m.to,promotion:m.promotion});fens.push(rp.fen());}
    const term=new Chess(fens[n]);
    let i=0;
    const bar=$a('anabar').firstChild;
    const step=()=>{
      if(mine!==token)return;
      if(i>n){return finish();}
      $a('anasub').textContent='checking move '+Math.min(i+1,n)+' of '+n+'...';
      bar.style.width=Math.round(i/(n+1)*100)+'%';
      if(i===n){
        if(term.in_checkmate())S[i]=-30000;else S[i]=0;
        if(term.moves().length){
          engineRun({fen:START,moves:ucis.slice(0,i),time:220,depth:14},r=>{if(mine!==token)return;S[i]=r?r.score:0;i++;setTimeout(step,0);});
        }else{i++;setTimeout(step,0);}
        return;
      }
      engineRun({fen:START,moves:ucis.slice(0,i),time:220,depth:14},r=>{
        if(mine!==token)return;
        if(!r){S[i]=0;}else{S[i]=r.score;best[i]=r.move;if(r.depth===0&&r.nodes===0)forced[i]=true;}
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
      const sides=G.mode==='local'?['w','b']:[G.my];
      $a('anabar').style.display='none';$a('anaclose').textContent='back';
      $a('anasub').textContent=n+' moves checked';
      let html='';
      for(const side of sides){
        let wk=-1,wl=0,cnt=0,sum=0,c=0;
        for(let k=0;k<n;k++){if((k%2===0?'w':'b')!==side)continue;c++;sum+=loss[k];if(loss[k]>=70)cnt++;if(loss[k]>wl){wl=loss[k];wk=k;}}
        const who=G.mode==='local'?(side==='w'?'White':'Black'):'You';
        const acc=Math.max(0,Math.min(100,Math.round(100-(sum/Math.max(1,c))/3)));
        if(wk<0||wl<70){
          html+='<div class="res"><b>'+who+'</b>: <span class="good">no real mistakes</span>, clean game. Accuracy ~'+acc+'%</div>';
          continue;
        }
        const kind=wl>=300?'Blunder':wl>=150?'Mistake':'Inaccuracy';
        const b=new Chess(fens[wk]);
        const bm=best[wk]||'';
        let bsan='?';
        if(bm){const mv=b.move({from:bm.slice(0,2),to:bm.slice(2,4),promotion:bm[4]||'q'});if(mv)bsan=mv.san;}
        const num=Math.floor(wk/2)+1;
        const pn=wl>=900?'a huge swing':'about '+(wl/100).toFixed(1)+' pawns';
        const pre=G.mode==='local'?who+"'s":'Your';
        html+='<div class="res"><b>'+pre+' worst move</b>: <span class="bad">'+kind+'</span> (move '+num+', '+pn+')<br><span style="color:var(--dim);font-size:13px">Accuracy ~'+acc+'%</span></div>';
        html+=boardHTML(wk,bm,hist,fens,side);
        html+='<div class="lg"><span class="bad">\u25CF red arrow</span> = what you played<br><span class="good">\u25CF green arrow</span> = the better move</div>';
      }
      const out=html;
      $a('anabody').innerHTML=out;
    }
  }

  function boardHTML(k,bm,hist,fens,side){
    const ch=new Chess(fens[k]);const bd=ch.board();
    const mv=hist[k];
    const flip=(G.mode==='local')?(side==='b'):(G.my==='b');
    const hl={};
    const key=(sq)=>sq;
    hl[mv.from]='fr';hl[mv.to]='tg';
    if(bm){hl[bm.slice(0,2)]='bf';hl[bm.slice(2,4)]='bt';}
    let h='<div id="anab">';
    for(let r=0;r<8;r++)for(let f=0;f<8;f++){
      const rr=flip?7-r:r,ff=flip?7-f:f;
      const sq='abcdefgh'[ff]+(8-rr);
      const p=bd[rr][ff];
      const lt=((rr+ff)%2===0);
      h+='<div class="'+(lt?'lt':'dk')+' '+(hl[sq]||'')+'">'+(p?'<span class="'+(p.color==='w'?'pw':'pb')+'">'+GL[p.type]+'</span>':'')+'</div>';
    }
    h+='</div>';
    const pos=sq=>{const f='abcdefgh'.indexOf(sq[0]),r=8-(+sq[1]);const x=(flip?7-f:f)+.5,y=(flip?7-r:r)+.5;return [x,y];};
    const arrow=(m,col)=>{const [x1,y1]=pos(m.slice(0,2)),[x2,y2]=pos(m.slice(2,4));const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;const hx=x2-ux*.32,hy=y2-uy*.32;
      const px=-uy*.22,py=ux*.22;
      return '<line x1="'+x1+'" y1="'+y1+'" x2="'+hx+'" y2="'+hy+'" stroke="'+col+'" stroke-width=".2" stroke-linecap="round" opacity=".92"/><polygon points="'+x2+','+y2+' '+(hx+px)+','+(hy+py)+' '+(hx-px)+','+(hy-py)+'" fill="'+col+'" opacity=".92"/>';};
    let svg='<svg viewBox="0 0 8 8" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none">'+arrow(mv.from+mv.to,'#ff2d3a')+(bm?arrow(bm,'#18e06a'):'')+'</svg>';
    return '<div style="position:relative;width:min(80vw,296px);margin:8px auto">'+h.replace('<div id="anab">','<div id="anab" style="width:100%">')+svg+'</div>';
  }

  /* button on the result card */
  function addBtn(){
    const eb=$a('endbox');if(!eb||$a('eanalyze'))return;
    const b=document.createElement('button');b.id='eanalyze';b.type='button';b.className='alt';b.textContent='analyze game';
    b.onclick=analyse;
    const vb=[...eb.querySelectorAll('button')].find(x=>/view board/i.test(x.textContent));
    eb.insertBefore(b,vb||null);
  }
  addBtn();
  const _show=window.show;
  window.show=function(id,on){_show(id,on);if(id==='end'&&on){addBtn();const b=$a('eanalyze');if(b){b.style.display=(G.chess&&G.chess.history().length>=4)?'':'none';}}};
  window.analyseGame=analyse;
})();
