/* Painel Colafix · 100-ordem-pal-rodando.js — pedidos de 28 e 29/12 na Programação:
   1) Nova ordem: a quantidade pode ser digitada em PALETES (vira sacos pelo padrão de palete do item, paleteDe).
   2) A ordem que o supervisor começou no posto/tablet (segmento aberto em prodSeg, otAberto) é a "ordem rodando":
      aparece em primeiro na sua linha, com o selo "Rodando agora · desde HH:MM" (ou "Pausada"); ordemRodando(l) passa a usá-la. */
"use strict";
const opRod=o=>!!(o&&o.status==='aberta'&&typeof otAberto==='function'&&otAberto(o));
/* 2 · a ordem que o supervisor marcou como rodando vale para todo o painel (paradas, telas da linha…) */
{ const _r=ordemRodando; ordemRodando=function(linha){ try{ const r=typeof otAtivaNaLinha==='function'?otAtivaNaLinha(linha):null; if(r&&r.status==='aberta') return r; }catch(e){} return _r.apply(this,arguments); }; }
/* … e vem primeiro na lista da linha */
{ const _c=seqCmp; seqCmp=function(a,b){ return (opRod(b)?1:0)-(opRod(a)?1:0)||_c.apply(this,arguments); }; }
{ const _o=ordRow; ordRow=function(o){ let h=_o.apply(this,arguments); try{ if(!o||o.status!=='aberta') return h;
    const u=typeof otAberto==='function'?otAberto(o):null, pz=!u&&typeof otPausada==='function'?otPausada(o):null; if(!u&&!pz) return h;
    const chip=u?`<span class="op-rod">Rodando agora · desde ${hora(u.ini)}</span>`:`<span class="op-rod pz">Pausada · desde ${hora(pz.fim)}</span>`;
    h=h.replace('<div class="orow ','<div class="orow '+(u?'op-rodando ':'op-pausada ')); return h.replace('<span class="op"><b>','<span class="op">'+chip+'<b>'); }catch(e){ return h; } }; }
/* 1 · quantidade em paletes na nova ordem */
const opPP=f=>{ try{ return +paleteDe({produto:(f&&f.produto)||''})||0; }catch(e){ return 0; } };
function opPalTxt(f){ const pp=opPP(f), pal=+String((f&&f.pal)||'').replace(',','.')||0, tot=+String((f&&f.total)||'').replace(/\./g,'').replace(',','.')||0;
  if(!String((f&&f.produto)||'').trim()) return 'Escolha o produto para converter paletes em sacos.';
  if(!pp) return 'Este item não tem o padrão de sacos por palete no cadastro: digite a quantidade em sacos.';
  if(pal) return '= '+Math.round(pal*pp).toLocaleString('pt-BR')+' sacos · 1 palete = '+pp.toLocaleString('pt-BR')+' sc';
  return '1 palete = '+pp.toLocaleString('pt-BR')+' sc'+(tot?' · '+(tot/pp).toLocaleString('pt-BR',{maximumFractionDigits:1})+' paletes':''); }
{ const _n=novaPainel; novaPainel=function(){ const h=_n.apply(this,arguments); try{ const f=S.ord.nf||{};
    return h.replace(/<label><span class="sub">Qtde total<\/span>(<input class="txt num" id="o-n-total"[^>]*>)<\/label>/,(m0,inp)=>`<label><span class="sub">Qtde total (sacos)</span>${inp}</label><label><span class="sub">ou em paletes</span><input class="txt num" id="o-n-pal" inputmode="decimal" placeholder="ex.: 12" value="${esc(f.pal||'')}"><span class="sub" id="o-n-palh" style="display:block;margin:4px 0 0;font-size:12px">${esc(opPalTxt(f))}</span></label>`); }catch(e){ return h; } }; }
document.addEventListener('input',ev=>{ const t=ev.target; if(!t||!t.id||!S.ord||!S.ord.nf) return; if(!['o-n-pal','o-n-produto','o-n-total'].includes(t.id)) return; const f=S.ord.nf; f[t.id.slice(4)]=t.value;
  if(t.id!=='o-n-total'){ const pp=opPP(f), pal=+String(f.pal||'').replace(',','.')||0; if(pp&&pal){ f.total=String(Math.round(pal*pp)); const i=document.getElementById('o-n-total'); if(i) i.value=f.total; } }
  else if(f.pal){ f.pal=''; const i=document.getElementById('o-n-pal'); if(i) i.value=''; } /* digitou em sacos: apaga os paletes */
  const hh=document.getElementById('o-n-palh'); if(hh) hh.textContent=opPalTxt(f); });
document.head.insertAdjacentHTML('beforeend',`<style id="op-css">
.op-rod{display:inline-flex;align-items:center;gap:6px;margin:0 0 3px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;background:var(--ok-tint,#e3f2e8);color:var(--ok-ink,#1f6b44)}
.op-rod::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--ok,#2f8a5b)}.op-rod.pz{background:var(--warn-tint,#fdf1d8);color:var(--warn-ink,#7a5200)}.op-rod.pz::before{background:var(--warn,#c98a00)}
.orow.op-rodando{box-shadow:inset 4px 0 0 var(--ok,#2f8a5b)}.orow.op-pausada{box-shadow:inset 4px 0 0 var(--warn,#c98a00)}.orow .op{display:flex;flex-direction:column;align-items:flex-start}
</style>`);
/* ===FIM ORDEM PALETES RODANDO=== */
