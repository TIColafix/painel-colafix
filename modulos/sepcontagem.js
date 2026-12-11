/* Contagem do inventário no tablet da separação (v420, 11/12/2026).
   Pedido: "gostei mais do layout do tablet mas a lógica e funcionalidades do inventário; a pessoa da separação tem que ter o mesmo
   login do conferente 3 com os filtros e tudo" · escolhas: "Só a do inventário" e "Cargo separação com acesso de conferente 3".
   (A v419 tinha uma contagem própria, com esperado por saídas e "Abri palete": saiu inteira.)
   - Cargo `separacao` = acesso do conferente 3: locais Rejunte e Separação, Contar (ACS_PERFIS + acsP envolvida para os logins que
     já existem: locais vazios viram rej+sep; quem já tem locais escolhidos fica com eles), no js/13-inventario.js. O tablet continua
     abrindo sempre no bdsep.
   - Itens = os do inventário que a pessoa pode contar (almox.locais ∩ locais dela), filtro Todos · Rejunte · Separação.
   - Lista do dia e recontagens = `Painel.inv.dia()` (js/81). Recontagem pedida a outra pessoa não aparece para quem contou.
   - Contar igual ao programa: paletes × sacos por palete (`Painel.inv.palete`) + avulsos, rasgados, "Não tem nenhum" (zero
     confirmado). Itens com unidade própria (almox.un sem conversão) não têm paletes. Sem mostrar o saldo do sistema (conferente).
   - Salvar monta o MESMO registro de `salvarConferencia` (inventario/js/conferencia.js) e grava por `Painel.inv.gravar('salvarConf')`:
     a conferência aparece no inventário, e o js/81 abre as divergências e manda para o PCP como sempre.
   - Contagem em andamento guardada no aparelho (localStorage spInv). Coletor durante a contagem: cada bipe soma 1 avulso no item.
   Prefixo `pcnt`, ações `cnt-*`. */
(function(){ const P=window.Painel; if(!P) return; const SP=window.__sep; if(!SP||!SP.api) return;
  const esc=P.esc, S=P.S, A=SP.api, n=A.n;
  const LOC={a3:'Almox 3',a30:'Almox 30',rej:'Rejunte',sep:'Separação',a1:'Almox 1',a2:'Almox 2'};

  /* cargo da separação = conferente 3: fica no js/13-inventario.js (acsP e render são do núcleo, não dá para envolver daqui) */
  /* ---------- dados do inventário ---------- */
  const perm=()=>{ let p=null; try{ p=P.acsP(); }catch(e){} return p||{locais:[]}; };
  const meusLoc=()=>{ const p=perm(); return p.tudo?Object.keys(LOC):(p.locais||[]); };
  const locsIt=it=>((it&&it.almox&&it.almox.locais)||[]);
  const itensTodos=()=>(S.itens||[]).filter(i=>i.ativo!==false&&locsIt(i).length);
  const podeItem=it=>{ const L=meusLoc(); return locsIt(it).some(l=>L.includes(l)); };
  const meus=()=>itensTodos().filter(podeItem).sort((a,b)=>String(a.codigo).localeCompare(String(b.codigo),'pt-BR',{numeric:true}));
  const itemDe_=c=>{ c=String(c||'').toUpperCase(); return itensTodos().find(i=>String(i.codigo).toUpperCase()===c)||null; };
  const nomeIt=it=>it?(it.descricao||String(it.codigo)):'';
  const locDoIt=it=>{ const L=meusLoc(), ls=locsIt(it); return ['rej','sep','a1','a3','a2','a30'].filter(l=>ls.includes(l)&&L.includes(l)); };
  /* blocos como no programa: 3 = Almox 3 / Rejunte / Separação / Almox 1 · 30 = Almox 30 / Almox 2 */
  const blocos=it=>{ const l=locDoIt(it); return {b3:l.some(x=>['a3','rej','sep','a1'].includes(x)),b30:l.some(x=>['a30','a2'].includes(x))}; };
  const UNP={SC:['saco','sacos'],FD:['fardo','fardos'],PCT:['pacote','pacotes'],UN:['unidade','unidades'],CX:['caixa','caixas'],BD:['balde','baldes'],KG:['kg','kg']};
  function unDe(it){ const a=(it&&it.almox)||{}, conv=+a.conv||0;
    if(a.un&&!(conv>1)){ const u=String(a.un).toLowerCase(); return {s:u,p:u,pal:false}; } /* unidade própria: sem paletes (igual ao programa) */
    const k=it&&it.unidade&&UNP[it.unidade]?it.unidade:(locsIt(it).includes('rej')?'FD':'SC'); return {s:UNP[k][0],p:UNP[k][1],pal:true}; }
  const pp=c=>{ const v=+(K.val[c]&&K.val[c].pp)||0; if(v>0) return v; let x=0; try{ x=+P.inv.palete(c); }catch(e){} return x>0?x:88; };
  const dia=()=>{ try{ return (P.inv&&P.inv.dia&&P.inv.dia())||{itens:[]}; }catch(e){ return {itens:[]}; } };
  /* lista do dia só com o que a pessoa conta; recontagem pedida a outra pessoa some para quem contou */
  function lista(){ const D=dia(); return (D.itens||[]).filter(x=>{ const it=itemDe_(x.cod); return it&&podeItem(it)&&!(x.m==='rec'&&x.meu); }); }
  const pendentes=()=>lista().filter(x=>!x.feito||x.m==='rec');
  const pendente=()=>{ const D=dia(); return !!D.pronto&&pendentes().length>0; };

  /* ---------- estado da contagem ---------- */
  const K=window.__spCont={tela:'ini',sel:[],val:{},busca:'',filtro:'todos',salvando:false};
  try{ const g=JSON.parse(localStorage.getItem('spInv')||'null'); if(g&&g.sel&&g.sel.length){ K.sel=g.sel; K.val=g.val||{}; K.tela='contar'; } }catch(e){}
  const guarda=()=>{ try{ if(K.sel.length) localStorage.setItem('spInv',JSON.stringify({sel:K.sel,val:K.val,em:Date.now()})); else localStorage.removeItem('spInv'); }catch(e){} };
  const V=c=>K.val[c]||(K.val[c]={pal3:'',sac3:'',pal30:'',sac30:'',ras:'',zero:false});
  const contado=c=>{ const v=K.val[c]; return !!v&&((+v.pal3||0)>0||(+v.sac3||0)>0||(+v.pal30||0)>0||(+v.sac30||0)>0||(+v.ras||0)>0||!!v.zero); };
  const tot=(c,b)=>{ const v=K.val[c]||{}; return (+v['pal'+b]||0)*pp(c)+(+v['sac'+b]||0); };
  function poe(cods){ cods.forEach(c=>{ c=String(c).toUpperCase(); if(!K.sel.includes(c)){ K.sel.push(c); V(c); } }); guarda(); }

  /* ---------- telas ---------- */
  function view(){ return K.tela==='contar'&&K.sel.length?vContar():vIni(); }
  const tagLoc=it=>locDoIt(it).map(l=>`<span class="pcnt-loc l-${l}">${esc(LOC[l])}</span>`).join('');
  function vIni(){ const D=dia(), L=lista(), pend=pendentes(), feitos=L.filter(x=>x.feito&&x.m!=='rec'), locs=meusLoc().map(l=>LOC[l]).join(' e ');
    const pct=L.length?Math.round(feitos.length/L.length*100):0;
    const chip=x=>{ const it=itemDe_(x.cod); return `<li><b>${esc(x.cod)}</b><span>${esc(nomeIt(it))}</span>${x.m==='rec'?`<em class="rec">recontar${x.porNome?' · contou '+esc(x.porNome):''}</em>`:''}${tagLoc(it)}</li>`; };
    return `<div class="pcnt"><div class="pcnt-h"><div><span class="pcnt-k">Inventário · ${esc(locs||'sem locais')}</span><h2>Contagem do dia</h2>
        <p>${D.pronto?(pend.length?`${pend.length} ite${pend.length===1?'m':'ns'} para contar hoje.`:'A contagem de hoje está completa.'):'Preparando a lista de hoje…'}</p></div><button type="button" class="pcnt-x" data-act="cnt-sair">Voltar para a fila</button></div>
      ${D.pronto?`<div class="pcnt-dia"><div class="pcnt-anel" style="--p:${pct}"><b>${feitos.length}</b><span>de ${L.length}</span></div>
        <div class="pcnt-dl">${pend.length?`<ul>${pend.slice(0,8).map(chip).join('')}</ul>${pend.length>8?`<p class="pcnt-mais">e mais ${pend.length-8}</p>`:''}`:'<p class="pcnt-okk">Tudo da lista de hoje foi contado.</p>'}
        ${pend.length?`<button type="button" class="psep-b1" data-act="cnt-dia">Começar a contagem do dia (${pend.length})</button>`:''}</div></div>`:''}
      <div class="pcnt-achar"><h3>Contar o que estou vendo</h3>${filtros()}<input id="pcnt-busca" type="search" placeholder="Código ou nome do item" aria-label="Buscar item para contar" value="${esc(K.busca)}"><div class="pcnt-res" id="pcnt-res">${resBusca()}</div></div>
      ${D.meus?`<p class="pcnt-meus">Hoje você contou ${D.meus} ite${D.meus===1?'m':'ns'}${D.meusUlt?' · última às '+esc(D.meusUlt):''}.</p>`:''}</div>`; }
  function filtros(){ const L=meusLoc(); if(L.length<2) return ''; return `<div class="pcnt-fil" role="group" aria-label="Filtrar por local">${['todos'].concat(L).map(l=>`<button type="button" data-act="cnt-fil" data-v="${l}" aria-pressed="${K.filtro===l}">${l==='todos'?'Todos':esc(LOC[l])}</button>`).join('')}</div>`; }
  function resBusca(){ const q=String(K.busca||'').trim().toUpperCase(), ws=q.normalize('NFD').replace(/[̀-ͯ]/g,'').split(/\s+/).filter(Boolean);
    let r=meus().filter(it=>K.filtro==='todos'||locsIt(it).includes(K.filtro));
    if(ws.length) r=r.filter(it=>{ const t=(String(it.codigo)+' '+nomeIt(it)).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,''); return ws.every(w=>t.includes(w)); });
    else if(K.filtro==='todos') return '<span class="pcnt-nd">Digite parte do código ou do nome, ou escolha um local.</span>';
    r=r.slice(0,12); return r.length?r.map(it=>{ const c=String(it.codigo).toUpperCase(); return `<button type="button" data-act="cnt-add" data-c="${esc(c)}"><b>${esc(c)}</b> ${esc(nomeIt(it))} ${tagLoc(it)}</button>`; }).join(''):'<span class="pcnt-nd">Nenhum item seu com esse nome.</span>'; }
  function vContar(){ const feitos=K.sel.filter(contado).length, falta=K.sel.length-feitos;
    const campo=(c,k,lbl,u)=>`<label class="pcnt-f"><span>${esc(lbl)}</span><input id="pcnt-${esc(c)}-${k}" data-pc="${esc(c)}" data-k="${k}" type="number" inputmode="numeric" min="0" step="1" value="${esc(V(c)[k])}" aria-label="${esc(lbl)} de ${esc(c)}">${u?`<small>${esc(u)}</small>`:''}</label>`;
    const linha=c=>{ const it=itemDe_(c), u=unDe(it), b=blocos(it), v=V(c), ok=contado(c);
      const bloco=(bk,tit)=>`<div class="pcnt-bl">${tit?`<b class="pcnt-bt">${esc(tit)}</b>`:''}${u.pal?campo(c,'pal'+bk,'Paletes','× '+pp(c)):''}${campo(c,'sac'+bk,u.pal?'Avulsos':'Quantidade',u.p)}<span class="pcnt-tot" id="pcnt-tot-${esc(c)}-${bk}">= ${n(tot(c,bk))} ${esc(tot(c,bk)===1?u.s:u.p)}</span></div>`;
      return `<div class="pcnt-l${ok?' ok':''}${v.zero?' zero':''}" data-c="${esc(c)}"><div class="pcnt-id"><b>${esc(c)}</b><span>${esc(nomeIt(it))}</span><div>${tagLoc(it)}</div></div>
        <div class="pcnt-cs">${v.zero?'<p class="pcnt-z">Contei e não tem nenhum.</p>':(b.b3?bloco('3',b.b30?'Rejunte / Separação / Almox 3':''):'')+(b.b30&&!v.zero?bloco('30','Almox 30'):'')}
          <div class="pcnt-ex">${v.zero?'':campo(c,'ras','Rasgados',u.p)}<button type="button" class="pcnt-zb" data-act="cnt-zero" data-c="${esc(c)}" aria-pressed="${!!v.zero}">${v.zero?'Desfazer “não tem”':'Não tem nenhum'}</button><button type="button" class="pcnt-rm" data-act="cnt-tira" data-c="${esc(c)}" aria-label="Tirar ${esc(c)} da contagem">Tirar</button></div></div></div>`; };
    return `<div class="pcnt"><div class="pcnt-h"><div><span class="pcnt-k">Contagem do inventário</span><h2>${feitos} de ${K.sel.length} contados</h2><p>Paletes e avulsos do que está no local. Não precisa saber quanto tem no sistema.</p></div>
        <button type="button" class="pcnt-x" data-act="cnt-pausa">Pausar e voltar à fila</button></div>
      <div class="pcnt-ls">${K.sel.map(linha).join('')}</div>
      <div class="pcnt-add"><h3>Acrescentar item</h3>${filtros()}<input id="pcnt-busca" type="search" placeholder="Código ou nome do item" aria-label="Acrescentar item" value="${esc(K.busca)}"><div class="pcnt-res" id="pcnt-res">${resBusca()}</div></div>
      <div class="pcnt-acts"><button type="button" class="psep-b2" data-act="cnt-desc">Descartar</button><button type="button" class="psep-b1 ok${!feitos||K.salvando?' off':''}" data-act="cnt-salvar">${K.salvando?'Salvando…':!feitos?'Conte ao menos um item':falta?`Salvar ${feitos} contado${feitos>1?'s':''} (${falta} fica${falta>1?'m':''} para depois)`:'Salvar contagem'}</button></div></div>`; }

  /* ---------- salvar: o mesmo registro do programa do inventário ---------- */
  async function salvar(){ if(K.salvando) return; const cods=K.sel.filter(contado); if(!cods.length){ P.toast('Conte ao menos um item antes de salvar.'); return; }
    const L=meusLoc(), tem=l=>L.includes(l), ag=new Date(), dataStr=ag.toLocaleDateString('pt-BR'), horaStr=ag.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    const nome=(S.nomes&&S.nomes[S.uid])||A.nomeEu()||'—'; let perfilTx='—'; try{ const u=P.inv.usuario(); perfilTx=(u&&u.perfil)||'conferente 3'; }catch(e){ perfilTx='conferente 3'; }
    const p=perm(); const local=p.tudo?'Todos':tem('rej')&&!tem('a30')&&!tem('a3')?'Rejunte / Área Líquida':tem('sep')&&!tem('a30')&&!tem('a3')?'Separação':tem('a1')&&!tem('a30')&&!tem('a3')?'Almox 1':tem('a2')&&!tem('a30')&&!tem('a3')?'Almox 2':tem('a30')&&!tem('a3')?'Almox 30':tem('a3')&&!tem('a30')?'Almox 3':'Todos';
    const base=(()=>{ try{ return (P.inv.dados().base||{}).l||{}; }catch(e){ return {}; } })();
    const reg={numero:'CONF-'+Date.now()+'-'+Math.floor(Math.random()*1000),data:dataStr,hora:horaStr,dataHora:dataStr+' '+horaStr,usuario:perfilTx,nomeUsuario:nome,local,itens:{}};
    cods.forEach(c=>{ const it=itemDe_(c), v=K.val[c]||{}, b=blocos(it), sp=pp(c), i=x=>parseInt(x)||0;
      const pal3=b.b3?i(v.pal3):0, sac3=b.b3?i(v.sac3):0, pal30=b.b30?i(v.pal30):0, sac30=b.b30?i(v.sac30):0, t3=pal3*sp+sac3, t30=pal30*sp+sac30, ras=Math.max(0,i(v.ras));
      const s3=Math.round(+(base[c]||{}).a3||0), s30=Math.round(+(base[c]||{}).a30||0);
      if(!(pal3||sac3||pal30||sac30||ras||v.zero)) return;
      reg.itens[c]={nome:nomeIt(it),almox3:t3,almox30:t30,total:t3+t30,pal3,sac3,pal30,sac30,saldoSistema3:s3,saldoSistema30:s30,dif3:t3-s3,dif30:t30-s30,
        qtdRasgada:ras,qtdBoa:t3+t30,motivoRasgo:'',rasgoApontadoPor:ras>0?nome:'',rasgoDataHora:ras>0?dataStr+' '+horaStr:'',confirmadoZero:!!v.zero,pp:sp}; });
    if(!Object.keys(reg.itens).length){ P.toast('Nenhum item válido para salvar.'); return; }
    K.salvando=true; P.render();
    try{ await P.inv.gravar('salvarConf',reg.numero,reg);
      const fica=K.sel.filter(c=>!reg.itens[c]); K.sel=fica; cods.forEach(c=>delete K.val[c]); guarda();
      P.toast('Contagem salva · '+Object.keys(reg.itens).length+' ite'+(Object.keys(reg.itens).length===1?'m':'ns')+(fica.length?' · '+fica.length+' para depois':'')); if(!fica.length) K.tela='ini'; }
    catch(e){ P.toast('Não salvou. Confira a internet e tente de novo.'); }
    K.salvando=false; P.render(); window.scrollTo(0,0); }

  /* ---------- ações ---------- */
  function atuTot(c){ const it=itemDe_(c), u=unDe(it); ['3','30'].forEach(b=>{ const e=document.getElementById('pcnt-tot-'+c+'-'+b); if(e){ const q=tot(c,b); e.textContent='= '+n(q)+' '+(q===1?u.s:u.p); } });
    const l=document.querySelector(`.pcnt-l[data-c="${CSS.escape(c)}"]`); if(l) l.classList.toggle('ok',contado(c)); atuBarra(); }
  function atuBarra(){ const h=document.querySelector('.pcnt-h h2'), b=document.querySelector('.pcnt-acts .psep-b1'); if(!b||K.tela!=='contar') return; const f=K.sel.filter(contado).length, fa=K.sel.length-f;
    if(h) h.textContent=f+' de '+K.sel.length+' contados'; b.classList.toggle('off',!f); b.textContent=!f?'Conte ao menos um item':fa?`Salvar ${f} contado${f>1?'s':''} (${fa} fica${fa>1?'m':''} para depois)`:'Salvar contagem'; }
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t) return;
    if(t.dataset&&t.dataset.pc){ const c=t.dataset.pc; V(c)[t.dataset.k]=t.value===''?'':String(Math.max(0,Math.round(+t.value)||0)); guarda(); atuTot(c); return; }
    if(t.id==='pcnt-busca'){ K.busca=t.value; const r=document.getElementById('pcnt-res'); if(r) r.innerHTML=resBusca(); } });
  document.addEventListener('focusin',ev=>{ const t=ev.target; if(t&&t.dataset&&t.dataset.pc&&t.select) setTimeout(()=>{ try{ if(document.activeElement===t) t.select(); }catch(e){} },0); });
  document.addEventListener('keydown',ev=>{ const t=ev.target; if(ev.key!=='Enter'||!t||!t.dataset||!t.dataset.pc) return; ev.preventDefault(); const ins=[...document.querySelectorAll('[data-pc]')], i=ins.indexOf(t); if(ins[i+1]) ins[i+1].focus(); else t.blur(); });
  document.addEventListener('click',ev=>{ const b=ev.target.closest&&ev.target.closest('[data-act^="cnt-"]'); if(!b) return; ev.preventDefault(); acao(b.dataset.act,b.dataset.v,b.dataset.c); });
  const foca=id=>setTimeout(()=>{ const i=document.getElementById(id); if(i){ i.focus(); if(i.scrollIntoView) i.scrollIntoView({block:'center'}); } },60);
  function acao(a,v,c){
    if(a==='cnt-abrir'){ SP.tela='cont'; K.tela=K.sel.length?'contar':'ini'; K.busca=''; P.render(); window.scrollTo(0,0); return; }
    if(a==='cnt-sair'||a==='cnt-pausa'){ SP.tela=null; P.render(); return; }
    if(a==='cnt-dia'){ poe(pendentes().map(x=>x.cod)); K.tela='contar'; K.busca=''; P.render(); window.scrollTo(0,0); return; }
    if(a==='cnt-add'){ poe([c]); K.tela='contar'; K.busca=''; P.render(); const it=itemDe_(c); foca('pcnt-'+c+'-'+(unDe(it).pal?'pal':'sac')+(blocos(it).b3?'3':'30')); return; }
    if(a==='cnt-fil'){ K.filtro=v; P.render(); return; }
    if(a==='cnt-zero'){ const x=V(c); x.zero=!x.zero; if(x.zero){ x.pal3=x.sac3=x.pal30=x.sac30=x.ras=''; } guarda(); P.render(); return; }
    if(a==='cnt-tira'){ K.sel=K.sel.filter(x=>x!==c); delete K.val[c]; guarda(); if(!K.sel.length) K.tela='ini'; P.render(); return; }
    if(a==='cnt-desc'){ if(K.sel.some(contado)&&!confirm('Descartar os números digitados?')) return; K.sel=[]; K.val={}; guarda(); K.tela='ini'; P.render(); return; }
    if(a==='cnt-salvar'){ salvar(); return; } }
  /* coletor durante a contagem: soma 1 avulso no item (põe o item na contagem se for da pessoa) */
  K.bip=code=>{ const cod=A.codDe(code), it=cod&&itemDe_(cod); if(!it||!podeItem(it)){ A.bipErro(); P.toast('Item fora dos seus locais de contagem.'); return; }
    poe([cod]); K.tela='contar'; const v=V(cod), b=blocos(it).b3?'3':'30'; v.zero=false; v['sac'+b]=String((+v['sac'+b]||0)+1); guarda(); A.bipOk(); P.render(); foca('pcnt-'+cod+'-sac'+b); };
  K.view=view; K.pendente=pendente; K.rotulo=()=>K.sel.length?'Contagem em andamento ('+K.sel.length+')':pendente()?'Contagem do dia pendente':'Contagem'; K.contando=()=>SP.tela==='cont'&&K.tela==='contar';

  /* mantém o número que está sendo digitado quando o tablet redesenha sozinho (a fila muda) */
  let foco=null;
  document.addEventListener('focusin',ev=>{ const t=ev.target; if(t&&t.id&&/^pcnt-/.test(t.id)) foco=t.id; });
  document.addEventListener('pointerdown',ev=>{ const t=ev.target; if(!(t&&t.id&&/^pcnt-/.test(t.id))) foco=null; },true);
  new MutationObserver(()=>{ if(!foco||SP.tela!=='cont') return; const a=document.activeElement; if(a&&a.id===foco) return; if(a&&a!==document.body) return; const i=document.getElementById(foco); if(i) i.focus({preventScroll:true}); }).observe(document.body,{childList:true,subtree:true});

  document.head.insertAdjacentHTML('beforeend',`<style id="pcnt-css">
  .pcnt{flex:1;overflow:auto;padding:18px 24px;display:flex;flex-direction:column;gap:16px;min-height:0}
  .pcnt-h{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.pcnt-k{font-size:12px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#1f5f99}.pcnt-h h2{margin:2px 0 0;font-size:26px;font-weight:800;color:#14344a}.pcnt-h p{margin:4px 0 0;font-size:15px;color:#4f616b}
  .pcnt-x{min-height:48px;padding:0 18px;border-radius:12px;border:2px solid #c3ced5;background:#fff;color:#14344a;font:inherit;font-size:15px;font-weight:700;cursor:pointer;white-space:nowrap}
  .pcnt-dia{display:grid;grid-template-columns:150px 1fr;gap:20px;align-items:start;background:#fff;border-radius:16px;padding:18px 20px}
  .pcnt-anel{width:130px;height:130px;border-radius:50%;background:conic-gradient(#2f7a5a calc(var(--p)*1%),#e3e9ed 0);display:grid;place-content:center;text-align:center;position:relative}
  .pcnt-anel::before{content:"";position:absolute;inset:12px;border-radius:50%;background:#fff}.pcnt-anel b,.pcnt-anel span{position:relative}.pcnt-anel b{font-size:34px;color:#14344a;line-height:1}.pcnt-anel span{font-size:13px;color:#4f616b}
  .pcnt-dl ul{margin:0 0 12px;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}.pcnt-dl li{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:14.5px;padding:7px 10px;border-radius:10px;background:#f4f7f9}.pcnt-dl li b{color:#14344a}.pcnt-dl li span{color:#4f616b;flex:1;min-width:140px}
  .pcnt-dl em.rec{font-style:normal;font-size:11.5px;font-weight:800;color:#8e332c;text-transform:uppercase}.pcnt-mais{margin:0 0 12px;font-size:13px;color:#4f616b}.pcnt-okk{color:#1f6b4b;font-weight:700}
  .pcnt-loc{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;text-transform:uppercase;letter-spacing:.3px;background:#e8eef2;color:#34505f}.pcnt-loc.l-rej{background:#efe8f7;color:#5d3f8a}.pcnt-loc.l-sep{background:#fdeee3;color:#9a4a13}
  .pcnt-achar,.pcnt-add{background:#fff;border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:10px}.pcnt-achar h3,.pcnt-add h3{margin:0;font-size:17px;color:#14344a}
  .pcnt-fil{display:flex;gap:8px;flex-wrap:wrap}.pcnt-fil button{min-height:44px;padding:0 18px;border-radius:999px;border:2px solid #c3ced5;background:#fff;font:inherit;font-size:14.5px;font-weight:700;color:#14344a;cursor:pointer}.pcnt-fil button[aria-pressed="true"]{background:#14344a;border-color:#14344a;color:#fff}
  .pcnt input[type=search]{width:100%;height:50px;border:2px solid #c3ced5;border-radius:12px;padding:0 14px;font:inherit;font-size:16px;box-sizing:border-box}
  .pcnt-res{display:flex;flex-direction:column;gap:6px}.pcnt-res button{display:flex;align-items:center;gap:8px;flex-wrap:wrap;text-align:left;min-height:50px;border:2px solid #dbe3e8;background:#fff;border-radius:12px;font:inherit;font-size:15px;padding:8px 14px;cursor:pointer;color:#1b2b34}.pcnt-nd{font-size:13.5px;color:#6b7c85}
  .pcnt-meus{margin:0;font-size:14px;color:#4f616b}
  .pcnt-ls{display:flex;flex-direction:column;gap:10px}
  .pcnt-l{display:grid;grid-template-columns:minmax(180px,1fr) 2fr;gap:10px 18px;align-items:start;background:#fff;border:2px solid #e3e9ed;border-radius:14px;padding:12px 16px}
  .pcnt-l.ok{border-color:#a9d9bf;background:#f4fbf7}.pcnt-l.zero{background:#f4f7f9}
  .pcnt-id{display:flex;flex-direction:column;gap:4px;min-width:0}.pcnt-id b{font-size:18px;color:#14344a}.pcnt-id span{font-size:14px;color:#4f616b}
  .pcnt-cs{display:flex;flex-direction:column;gap:10px}.pcnt-bl{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap}.pcnt-bt{width:100%;font-size:12px;color:#4f616b;text-transform:uppercase}
  .pcnt-f{display:flex;flex-direction:column;gap:3px}.pcnt-f span{font-size:12.5px;font-weight:700;color:#4f616b}.pcnt-f input{width:96px;height:54px;border:2px solid #9fb0ba;border-radius:12px;font:inherit;font-size:24px;font-weight:800;text-align:center;color:#14344a}.pcnt-f small{font-size:12px;color:#6b7c85}
  .pcnt-tot{font-size:16px;font-weight:800;color:#1f6b4b;padding-bottom:22px}
  .pcnt-ex{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap}.pcnt-ex .pcnt-f input{width:80px;height:44px;font-size:18px;border-color:#c3ced5}
  .pcnt-zb,.pcnt-rm{min-height:44px;padding:0 14px;border-radius:999px;border:2px solid #c3ced5;background:#fff;font:inherit;font-size:14px;font-weight:700;color:#14344a;cursor:pointer}.pcnt-zb[aria-pressed="true"]{background:#14344a;color:#fff;border-color:#14344a}.pcnt-rm{border-color:transparent;color:#8e332c;margin-left:auto}
  .pcnt-z{margin:0;font-size:15px;font-weight:700;color:#4f616b;padding:12px 0}
  .pcnt-acts{display:flex;gap:10px;justify-content:flex-end;padding-bottom:6px;position:sticky;bottom:0;background:linear-gradient(transparent,#eef2f5 30%);padding-top:12px}
  .psep-cnt-b{height:48px;border-radius:12px;border:0;background:rgba(255,255,255,.14);color:#fff;font:inherit;font-size:14px;font-weight:700;padding:0 14px;cursor:pointer;white-space:nowrap}.psep-cnt-b.pend{background:#e0a000;color:#14344a;animation:psepPisca 1.4s infinite}
  @media (max-width:820px){ .pcnt-l{grid-template-columns:1fr} .pcnt-dia{grid-template-columns:1fr;justify-items:center} }
  </style>`);
})();
