/* Diário de bordo da expedição (27/11/2026). Pedidos da Iasmyn: "me mostre como seria" o diário de bordo da planilha
   (ORDEM, MOTORISTA, CLIENTE, PLACA, CHEGADA, TIPO CARREGA/PIT/DESISTENTE, MIX, FATURADO, CARREGADO, FINALIZADO, VEÍCULO);
   "tem que ser adequado para deixar na TV e no monitor"; "layout parecido com o diário"; "a portaria tem que pôr os pedidos e
   escolher o representante numa listagem"; melhorias 2 (alerta de demora), 4 (motorista que já veio), 5 (relatório do mês),
   6 (desistente com motivo) e 7 (não compareceu); "uma aba na TV separando o diário de bordo e um igual com agendados" com os
   próximos dias e no diário "marcar se tá agendado ou se veio antecipado"; aba do faturamento para as solicitações que chegam
   por email (em avaliação, liberado, recebido; confirmar o dia até meio-dia, carregar em 2 dias úteis); "um link para
   substituir o email para o representante" que "pode reagendar e cancelar"; "pode já implantar".
   - Módulo `bordo` (telas `bordo` Diário de bordo, `bordosol` Solicitações, `bordotv` TV, `bordorel` Relatório do mês).
   - Portaria: a tela `bdport` "Caminhões" fica no módulo da portaria (modulos/carros.js chama Painel.bordoPort), então o
     porteiro que já tem a portaria ganha sem mexer no cargo.
   - Cargo pronto "TV do diário de bordo" (`tvbordo`, só ver): entra direto na TV em tela inteira.
   - Dados: bordo/<id> (um caminhão no dia) · bordosol/<id> (solicitação de agendamento) · bordofalta/<agId>_<dia>
     (não compareceu) · bordorep/<token> (link do representante, lido sem login pela página rep.html) · config/bordo.
   - Liga com os Agendamentos (agendamentos/<id>): chegada marca `chegou` e o nº do diário, Faturado marca `fat`,
     Finalizado marca o pedido como carregado; solicitação liberada cria/atualiza o agendamento (data e horário).
   Prefixo `bd`. */
/* 17/12/2026 ("o diário anda travando muito, os agendamentos também"): toLocaleString('pt-BR',{…}) cria um formatador novo a cada número
   (milhares por tela). Guarda um Intl.NumberFormat por jeito de formatar — mesmo resultado, muito mais rápido. Vale para o painel todo. */
(()=>{ const N=Number.prototype, T0=N.toLocaleString; if(T0.__cacheBR) return; const C=new Map();
  const f=function(loc,o){ if(loc!=='pt-BR'||(o!=null&&typeof o!=='object')) return T0.call(this,loc,o); const k=o?JSON.stringify(o):''; let nf=C.get(k); if(!nf){ try{ nf=new Intl.NumberFormat('pt-BR',o||undefined); }catch(e){ return T0.call(this,loc,o); } C.set(k,nf); } return nf.format(this); };
  f.__cacheBR=true; N.toLocaleString=f; })();
(function(){ const P=window.Painel; if(!P) return;
  if(P.icone){ P.icone('caminhao','<path d="M2.5 6.5h11v9.5h-11z"/><path d="M13.5 9.5h4l3 3.2V16h-7z"/><circle cx="6.5" cy="17.2" r="1.7"/><circle cx="17" cy="17.2" r="1.7"/>'); }
  const esc=P.esc, S=P.S, hoje=()=>P.hojeStr();
  const B={cfg:{},lido:{},ent:[],diaLive:'',dia:'',outro:null,ag:[],sol:[],falta:[],f:null,ov:null,filt:'todos',tv:(()=>{ let c=null; try{ c=localStorage.getItem('bdTvCong'); }catch(e){} let fl={}; try{ fl=JSON.parse(localStorage.getItem('bdTvFil')||'{}')||{}; }catch(e){} return {aba:c==='agend'?'agend':'diario',troca:Date.now(),fixo:0,cheia:false,cong:!!c,emp:fl.emp||'',pend:!!fl.pend}; })(),
    solAba:'quadro',nova:null,libF:{},edRep:null,rel:{mes:'',d:null,lendo:false},port:{feito:null},_fcri:{},_scri:{}};
  window.__bordo=B; B.sinc=()=>sincroniza();
  const ETAPAS=[['mix','Mix'],['fat','Faturado'],['carr','Carregado'],['fim','Finalizado']], ETN=Object.fromEntries(ETAPAS);
  const LIM_PAD={mix:60,fat:30,carr:60,fim:30,desc:90};
  /* 04/12/2026 ("o luciano pozosul é diferente, ele é descarregamento de material"): tipo Descarga · não tem Mix/Faturado/Carregado nem carga/agenda;
     o tempo conta da chegada até o Finalizado (descarregou e saiu), limite B.cfg.lim.desc ou 90 min */
  const ehDesc=e=>!!e&&e.tipo==='desc';
  const tipoN=e=>e.tipo==='pit'?'PIT':ehDesc(e)?'Descarga':'Carrega';
  const VEICS=[['CAMIONETE','Camionete'],['HR','HR'],['TOCO','Toco'],['TRUCK','Truck'],['BITRUCK','Bitruck'],['CARRETA','Carreta'],['CARRETA_GRANELEIRA','Carreta graneleira'],['CARRETA_SIDER','Carreta sider']];
  const PAR={fat:'mix',fim:'carr'}; /* 27/11 (faturamento): Mix e Carregado se marcam sozinhos; Faturado preenche o Mix e Finalizado o Carregado se estiverem vazios */ const juntos=()=>{ try{ return !(B.cfg&&B.cfg.juntos===false); }catch(e){ return true; } };
  const MOTIVOS=['Demora no pátio','Falta de material','Documento / nota com problema','Veículo não serve para a carga','Cliente cancelou','Outro'];
  const SOL_ST=[['recebido','Recebido','Chegou e ninguém olhou ainda'],['avaliacao','Em avaliação','Conferindo saldo, crédito e veículo'],['liberado','Agendamento liberado','Dia e horário confirmados: já está nos Agendamentos e na TV']];
  /* 17/12 13h32 ("coloque a opção de apertar e copiar o número da carga"): botãozinho ⧉ ao lado do número da carga */
  const cpBt=n=>{ const z=String(n||'').replace(/^0+(?=\d)/,''); return z&&/\d/.test(z)?`<button type="button" class="bd-cp" data-act="bd-cp" data-v="${esc(z)}" title="Copiar o número da carga ${esc(z)}" aria-label="Copiar o número da carga ${esc(z)}">⧉</button>`:''; };
  async function copiaTx(t){ try{ await navigator.clipboard.writeText(t); return true; }catch(e){ try{ const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.cssText='position:fixed;left:-999px;top:0;opacity:0'; document.body.appendChild(a); a.select(); const ok=document.execCommand('copy'); a.remove(); return ok; }catch(e2){ return false; } } }
  const veicN=k=>(VEICS.find(v=>v[0]===k)||[k,k||''])[1];
  /* 17/12 ("vamos encontrar falhas nessas telas"): na TV, nome curto do veículo (cabia "CARRET/" e "CAMIONI") */
  /* 18/12 14h45 ("por que apareceu esse VER?"): carga achada pelo agendamento sem número → usa o número do agendamento ou da carga do Focco dos pedidos */
  function cgNumEnt(e,cg){ if(cg&&cg.num) return cg.num; try{ for(const x of agsVivosEnt(e)){ if(x.carga) return x.carga; const c=cargaDoAg(x); if(c&&c.num) return c.num; } }catch(er){} return e.carga||''; }
  const veicTv=k=>veicN(k).replace(/graneleira/i,'granel');
  /* representante: "Colafix"/"Fixcol" no lugar do representante = a portaria escolheu a empresa; vale o do agendamento/Focco se houver */
  const repEmpresa=r=>/^\s*(colafix|fixcol)\s*$/i.test(String(r||''));
  function repDaEnt(e){ const r0=e.repNome||''; if(r0&&!repEmpresa(r0)) return r0; let r=''; try{ const xs=agsVivosEnt(e); for(const x of xs){ const so=B.sol.find(s=>(s.lib||{}).agId===x._id); const c=(so&&so.repNome)||x.rep||''; if(c&&!repEmpresa(c)){ r=c; break; } } }catch(er){} return r||r0; }
  const DS=['dom','seg','ter','qua','qui','sex','sáb'], DSL=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const addD=(d,n)=>{ const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return P.hojeStr(x); };
  const br=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
  const dsem=d=>DS[new Date(d+'T12:00:00').getDay()];
  const hm=iso=>{ if(!iso) return ''; const d=new Date(iso); return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
  const diaDe=iso=>iso?P.hojeStr(new Date(iso)):'';
  const minDe=(a,b)=>Math.max(0,Math.round(((b?new Date(b):new Date())-new Date(a))/60000));
  const dur=m=>{ if(m==null||isNaN(m)) return '—'; m=Math.round(m); if(m<60) return m+' min'; const h=Math.floor(m/60); return h+'h'+String(m%60).padStart(2,'0'); };
  const util=d=>{ const w=new Date(d+'T12:00:00').getDay(); if(w===0||w===6) return false; try{ if(P.feriadoDe&&P.feriadoDe(d)) return false; }catch(e){} return true; };
  const proxUtil=(d,n)=>{ let x=d,k=0; while(k<(n||1)){ x=addD(x,1); if(util(x)) k++; } return x; };
  const eu=()=>(S.nomes||{})[S.uid]||P.nomeDe(S.uid)||'';
  const novoId=p=>(p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  /* 02/12/2026: "só ver" por pessoa (Ajustar acesso › soVerMods com 'bordo') também trava o diário (ex.: analista comercial só com a TV) */
  const soVerBordo=()=>{ try{ const A=S.acs; return !!(A&&!A.dono&&A.doc&&(A.doc.soVerMods||[]).includes('bordo')); }catch(e){ return false; } };
  const pode=()=>!P.soVer()&&!soVerBordo();
  const ehFatCargo=()=>{ try{ const A=S.acs||{}; return !!A.dono||((A.doc||{}).perfil==='faturamento'); }catch(e){ return false; } }; P.ehFatCargo=ehFatCargo;
  const adm=()=>P.dono()||((P.viewOk('bordosol')||P.viewOk('agsol'))&&!P.soVer()&&!soVerBordo());
  const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
  const plN=p=>String(p||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const pedLimpo=s=>(String(s||'').match(/\d{4,8}/g)||[]);
  const pedsDe=x=>(x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[\s,;|]+/)).map(p=>String(p).replace(/\D/g,'')).filter(Boolean);
  const docs=s=>s.docs.map(d=>Object.assign({_id:d.id},d.data()));
  const lim=k=>{ const v=+((B.cfg.lim||{})[k]); return v>0?v:LIM_PAD[k]; };
  const ini=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  /* ---------- prazos das solicitações: confirmar o dia até 12:00 (depois do meio-dia → 12:00 do próximo dia útil);
     carregar em até 2 dias úteis depois que o pedido chegou ---------- */
  function prazos(rec){ const t=new Date(rec), d=P.hojeStr(t), cd=util(d)&&t.getHours()<12?d:proxUtil(d,1); return {conf:new Date(cd+'T12:00:00').toISOString(),carr:proxUtil(d,2)}; }

  /* ---------- banco ---------- */
  const U={};
  function ouvir(k,mk,cb){ if(U[k]){ try{ U[k](); }catch(e){} } let t=0; const vai=()=>{ try{ U[k]=mk().onSnapshot(s=>{ t=0; B.atu=Date.now(); cb(s); },e=>{ console.warn('[bordo]',k,e&&e.code); if(++t<7) setTimeout(vai,3000*t); }); }catch(e){ console.warn('[bordo]',k,e); } }; vai(); }
  let iniBase=false, iniEsc=false;
  function iniciarBase(){ if(iniBase||!P.db()) return; iniBase=true;
    ouvir('cfg',()=>P.db().doc('config/bordo'),g=>{ B.cfg=g&&g.exists?g.data()||{}:{}; B.lido.cfg=true; P.rerender(); });
    /* 19/12: quem confirma o 1º dia (para quem não tem o módulo de Agendamentos aberto) */
    if(!B._confLido){ B._confLido=true; P.db().doc('config/agendamentos').get().then(g=>{ B.confirmam=(g&&g.exists&&(g.data()||{}).confirmam)||[]; }).catch(()=>{}); }
    ouvirDia(); setInterval(tique,30000); }
  /* 28/11/2026 ("se a pessoa não carregou em um dia ela tem que ficar para o próximo dia ser a primeira"): lê também os caminhões
     dos últimos 7 dias que ficaram no pátio (sem finalizar nem desistir) e mostra junto; quem grava (portaria/escritório) muda o dia
     deles para hoje (ficouDe guarda o dia original) e renumera pela chegada, então eles ficam no topo, com as etapas já feitas. */
  const junta=()=>{ const h=B.entH||[], ids=new Set(h.map(e=>e._id)); B.ent=(B.antes||[]).filter(e=>!ids.has(e._id)).concat(h); };
  function ouvirDia(){ B.diaLive=hoje(); if(!B.dia) B.dia=B.diaLive; const d0=B.diaLive;
    ouvir('dia',()=>P.db().collection('bordo').where('dia','==',d0).limit(300),s=>{ B.entH=docs(s); junta(); B.lido.dia=true; P.rerender(); puxaOntem(); devolvePux(); });
    ouvir('antes',()=>P.db().collection('bordo').where('dia','>=',addD(d0,-7)).where('dia','<',d0).limit(300),s=>{ B.antes=docs(s).filter(e=>{ const k=estado(e).k; return k==='pend'; }); junta(); P.rerender(); puxaOntem(); }); }
  let _pux=false;
  async function puxaOntem(){ if(_pux||!pode()||!P.db()||!B.lido.dia) return; const h=B.diaLive, xs=vivos(B.ent).filter(e=>e.dia<h&&estado(e).k==='pend'); if(!xs.length) return; _pux=true;
    try{ let mud=0; for(const e0 of xs){ const ref=P.db().collection('bordo').doc(e0._id); let feito=null;
        /* 03/12 ("do nada ele veio pra cá, ele é de ontem"): um computador que acorda de manhã mostra primeiro o que tinha guardado (já velho)
           e puxava um caminhão que já tinha finalizado. Agora relê do servidor antes de puxar e só puxa se ainda estiver no pátio. */
        await (async()=>{ const g=await ref.get({source:'server'}); if(!g.exists) return; const e={...g.data(),_id:e0._id}; if(e.removido||!(e.dia<h)||estado(e).k!=='pend') return;
          const fd=(e.ficouDe||[]).concat(e.ficouDe&&e.ficouDe.includes(e.dia)?[]:[e.dia]).slice(-10), up={dia:h,ficouDe:fd};
          /* pernoite que já acabou vai para as pausas (assim pode marcar de novo à noite) */
          if(e.pern&&e.pern.em&&!emPern(e)){ up.pausas=(e.pausas||[]).concat([{de:e.pern.em,ate:e.pern.ate||pernAte(e.pern.em)}]); up.pern=null; }
          await ref.update(up); feito=up; })();
        if(feito){ Object.assign(e0,feito); mud++; } }
      if(mud) await renumera(h); }catch(er){ console.warn('[bordo] ficou de ontem',er&&er.code); } finally{ _pux=false; } }
  /* 03/12: devolve ao dia certo quem foi puxado por engano (já tinha finalizado/desistido antes de hoje) */
  let _dev=false;
  async function devolvePux(){ if(_dev||!pode()||!P.db()||!B.lido.dia) return; const h=B.diaLive;
    const fimAnt=e=>{ const f=(e.et||{}).fim||(e.des&&e.des.em); return f&&diaDe(f)<h?diaDe(f):''; };
    const xs=vivos(B.entH||[]).filter(e=>e.dia===h&&(e.ficouDe||[]).length&&fimAnt(e)); if(!xs.length) return; _dev=true; const dias=new Set();
    try{ for(const e0 of xs){ const ref=P.db().collection('bordo').doc(e0._id); let feito=null;
        await (async()=>{ const g=await ref.get({source:'server'}); if(!g.exists) return; const e=g.data(), d=fimAnt(e); if(e.dia!==h||!d) return;
          const fd=(e.ficouDe||[]).filter(x=>x<d); const up={dia:d,ficouDe:fd.length?fd:null}; await ref.update(up); feito=up; })();
        if(feito){ Object.assign(e0,feito); dias.add(feito.dia); } }
      if(dias.size){ await renumera(h); for(const d of dias){ try{ const q=await P.db().collection('bordo').where('dia','==',d).limit(300).get(); const ys=q.docs.map(x=>({...x.data(),_id:x.id})).filter(e=>!e.removido).sort((a,b)=>String(a.cheg).localeCompare(String(b.cheg))); let n=0; for(const e of ys){ n++; if(+e.ord!==n) await P.db().collection('bordo').doc(e._id).update({ord:n}); } }catch(er){} } } }catch(er){ console.warn('[bordo] devolver ao dia',er&&er.code); } finally{ _dev=false; } }
  const ficou=e=>{ const f=e.ficouDe||[]; return f.length?f[0]:(e.dia&&e.dia<B.diaLive?e.dia:''); };
  function iniciar(){ iniciarBase(); if(iniEsc||!P.db()) return; iniEsc=true;
    ouvir('ag',()=>P.db().collection('agendamentos').where('aberto','==',true).limit(600),s=>{ B.ag=docs(s); B.lido.ag=true; P.rerender(); });
    if(pode()) ouvir('repuid',()=>P.db().collection('bordorepuid').limit(200),s=>{ B.repUid=docs(s); if(S.view==='agsol') P.rerender(); });
    /* 03/12 ("não está considerando todas no filtro Tudo"): o agendamento que carregou fecha (aberto:false) e sumia dos Totais do dia;
       lê também os agendamentos de hoje até 2 dias úteis, abertos ou não */
    { const h0=hoje(), h2=proxUtil(h0,2); ouvir('agd',()=>P.db().collection('agendamentos').where('data','>=',h0).where('data','<=',h2).limit(400),s=>{ B.agD=docs(s); if(B.tot) P.rerender(); setTimeout(antVigia,800); }); }
    /* 30/11/2026 · "não reconheceu que a carga veio do sistema": a carga montada no Focco (lida pelo robô, ainda sem agendamento) também conta */
    ouvir('ger',()=>P.db().doc('cargasfocco/gerenciar'),g=>{ const nv=g&&g.exists?g.data():null; /* 17/12: o robô regrava a cada 5 min só para dizer que leu; se as cargas não mudaram (em igual), não redesenha */ if(nv&&B.ger&&nv.em&&nv.em===B.ger.em){ B.ger.lido=nv.lido; return; } B.ger=nv; P.rerender(); });
    /* 15/12 ("algumas cargas eu gostaria de separar antecipadamente: um botão que crie o PDF para separar e deixe avisado que está separado"):
       sepantes/<nº da carga sem zeros à esquerda> {num, dia, em, por, its:[{c,d,un,q,emp}], cli, emp} */
    if(pode()){ ouvir('emfila',()=>P.db().collection('emailfila').where('st','==','pend').limit(30),s=>{ B.emFila=docs(s); emProcessa(); });
      ouvir('emrecv',()=>P.db().collection('emailrec').where('em','>=',addD(hoje(),-30)).limit(400),s=>{ B.emRecv=docs(s); P.rerender(); });
      ouvir('emrec',()=>P.db().collection('emailfila').where('em','>=',addD(hoje(),-7)).limit(80),s=>{ B.emRec=docs(s); if(B.solAba==='ajustes') P.rerender(); }); }
    ouvir('sepant',()=>P.db().collection('sepantes').where('dia','>=',addD(hoje(),-30)).limit(400),s=>{ const M={}; docs(s).forEach(d=>{ if(!d.desfeito) M[d._id]=d; }); B.sepA=M; P.rerender(); });
    /* 30/11/2026 · coluna "Carregada": solicitações carregadas nos últimos 3 dias */
    ouvir('solc',()=>P.db().collection('bordosol').where('carregado','>=',new Date(Date.now()-3*864e5).toISOString()).limit(60),s=>{ B.solC=docs(s); P.rerender(); });
    ouvir('sol',()=>P.db().collection('bordosol').where('aberto','==',true).limit(300),s=>{ B.sol=docs(s); B.lido.sol=true; P.rerender(); });
    ouvir('falta',()=>P.db().collection('bordofalta').where('dia','>=',addD(hoje(),-40)).limit(400),s=>{ B.falta=docs(s); B.lido.falta=true; P.rerender(); });
    setTimeout(()=>sincroniza(),3500); }
  const escritorio=()=>iniEsc&&P.viewOk('bordo')&&pode();
  function tique(){ if(hoje()!==B.diaLive){ const era=B.diaLive; ouvirDia(); if(B.dia===era) B.dia=B.diaLive; }
    if(escritorio()) sincroniza(); const v=S.view; if(v==='bordo'||v==='bordotv'||v==='bdport'||v==='bordomot'||v==='bdmot') P.rerender(); }
  const entDe=id=>B.ent.find(e=>e._id===id)||((B.outro||[]).find(e=>e._id===id));
  const solDe=id=>B.sol.find(s=>s._id===id);
  const agDe=id=>B.ag.find(a=>a._id===id);
  const reps=()=>(B.cfg.reps||[]).filter(r=>!r.removido).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt'));
  const repsAt=()=>reps().filter(r=>r.ativo!==false);
  const repDe=id=>reps().find(r=>r.id===id);
  const linkBase=()=>{ let b=(window.claude&&window.claude.link)||(location.origin+location.pathname.replace(/[^/]*$/,'')); if(!/\/$/.test(b)) b+='/'; return b; };
  const linkRep=r=>linkBase()+'rep.html?t='+encodeURIComponent(r.tok);

  /* avisos no celular pelo ntfy.sh (mesmo jeito dos carros): chega com o app fechado */
  window.__bdNtfy=[];
  async function ntfy(topic,title,message,pri){ if(!topic) return; window.__bdNtfy.push({topic,title,message});
    try{ await fetch('https://ntfy.sh/',{method:'POST',body:JSON.stringify({topic,title,message,priority:pri||4,tags:['truck']})}); }catch(e){ console.warn('[bordo] ntfy',e&&e.message); } }
  const avisaRep=(repId,title,msg)=>{ const r=repDe(repId); if(r&&r.topico) ntfy(r.topico,title,msg,4); };
  /* 15/12/2026 ("vincular e-mail do Outlook no agendamento e disparar automático as respostas"; escolheu: Carga confirmada e Reagendado/
     não compareceu, para o representante, saindo da caixa do faturamento). Quem confirma/reagenda grava o e-mail na fila (emailfila);
     o computador conectado ao Outlook do faturamento (Ajustes › E-mails automáticos) manda pela Microsoft (Graph, Mail.Send) e marca
     enviado/erro. emailfila/<id> {para,cc,assunto,html,tipo:'conf'|'reag',solId,repId,rep,em,por,st:'pend'|'enviando'|'ok'|'erro',de,enviadoEm,erro} */
  const emCfg=()=>B.cfg.email||{};
  function emailHtml(r,tit,intro,linhas){ const td='style="padding:6px 12px;border-bottom:1px solid #e3e8ec;font:14px Arial,sans-serif;color:#1c2830"';
    return `<div style="font:14px Arial,sans-serif;color:#1c2830;max-width:560px"><p>Olá ${esc(String(r.nome||'').split(' ')[0])},</p><p>${esc(intro)}</p>
      <table style="border-collapse:collapse;margin:8px 0 14px;background:#f6f8fa;border-radius:8px">${linhas.filter(l=>l&&l[1]).map(([k,v])=>`<tr><td ${td}><b>${esc(k)}</b></td><td ${td}>${esc(v)}</td></tr>`).join('')}</table>
      <p>Qualquer dúvida, é só responder este e-mail.</p><p style="color:#5d6d78">Colafix · Faturamento<br><small>E-mail automático do Painel Colafix.</small></p></div>`; }
  /* 15/12 17h22 ("vincular os e-mails recebidos com a carga para criar uma resposta automática"): se chegou e-mail sobre o pedido/carga
     (emailrec), a resposta automática vai COMO RESPOSTA desse e-mail (mesma conversa, para quem escreveu, com o representante em cópia);
     senão vai para o e-mail do representante. Sem nenhum dos dois, fica "sem destino". */
  function emailRep(s,tipo,tit,intro,linhas){ try{ const C=emCfg(); if(!C.ativo||C[tipo]===false||!s) return; const r=repDe(s.repId), em=r&&/@/.test(r.em||'')?String(r.em).trim():'';
    const L=linhas.filter(l=>l&&l[1]);
    P.db().collection('emailfila').add({para:em,cc:C.cc||'',assunto:'Colafix · '+tit+' · pedido '+(s.peds||[]).join(', ')+(s.cli?' · '+s.cli:''),html:emailHtml(r||{nome:''},tit,intro,L),tit,intro,linhas:L.map(l=>({k:l[0],v:String(l[1])})),tipo,solId:s._id||'',peds:(s.peds||[]).map(String),repId:r?r.id:'',rep:r?r.nome||'':'',em:new Date().toISOString(),por:eu(),st:'pend'}).catch(e=>console.warn('[bordo] emailfila',e)); }catch(e){ console.warn('[bordo] email',e); } }
  /* e-mails recebidos ligados à carga: emailrec/<hash> {msgId,conv,de,deNome,assunto,em,prev,link,peds,cgs,sols,ags,lidoEm} */
  const emHash=t=>{ let h=5381; for(const ch of String(t)) h=((h<<5)+h+ch.charCodeAt(0))>>>0; return 'm'+h.toString(36)+String(t).length.toString(36); };
  function emMatch(txt){ const nums=[...new Set(String(txt||'').match(/\b\d{6,10}\b/g)||[])], nk=new Set(nums.map(n=>sepK(n))), peds=new Set(), cgs=new Set(), sols=new Set(), ags=new Set();
    (B.sol||[]).forEach(z=>{ const ps=(z.peds||[]).map(p=>String(p).replace(/\D/g,'')); const hit=ps.filter(p=>nums.includes(p)); if(hit.length){ sols.add(z._id); hit.forEach(p=>peds.add(p)); } });
    (B.ag||[]).forEach(x=>{ const ps=pedsDe(x).map(String), c=sepK(x.carga), hit=ps.filter(p=>nums.includes(p)); if(hit.length||(c&&nk.has(c))){ ags.add(x._id); if(c) cgs.add(c); hit.forEach(p=>peds.add(p)); } });
    Object.keys((B.ger&&B.ger.cargas)||{}).forEach(k=>{ const c=sepK(k); if(c&&nk.has(c)&&c.length>=8) cgs.add(c); });
    return {peds:[...peds],cgs:[...cgs],sols:[...sols],ags:[...ags]}; }
  const emRecDe=o=>(B.emRecv||[]).filter(r=>(o.sol&&(r.sols||[]).includes(o.sol))||(o.peds||[]).some(p=>(r.peds||[]).includes(String(p)))||(o.carga&&(r.cgs||[]).includes(sepK(o.carga)))).sort((a,b)=>String(b.em).localeCompare(String(a.em)));
  function emChip(o){ const R=emRecDe(o), F=(B.emRec||[]).filter(x=>(o.sol&&x.solId===o.sol)||(o.peds||[]).some(p=>(x.peds||[]).includes(String(p)))); if(!R.length&&!F.length) return '';
    return `<button type="button" class="bd-emchip" data-act="bd-emv" data-v="${esc(JSON.stringify({sol:o.sol||'',peds:(o.peds||[]).map(String),carga:o.carga||''}))}" title="E-mails desta carga">✉ ${R.length}${F.length?` · ↩ ${F.length}`:''}</button>`; }
  function emJanela(o){ const R=emRecDe(o), F=(B.emRec||[]).filter(x=>(o.sol&&x.solId===o.sol)||(o.peds||[]).some(p=>(x.peds||[]).includes(String(p)))), when=t=>br(P.hojeStr(new Date(t)))+' '+hm(t);
    const it=[...R.map(r=>({t:r.em,h:`<li class="rec"><b>✉ ${esc(r.deNome||r.de)}</b> <small>${esc(r.de)} · ${esc(when(r.em))}</small><span>${esc(r.assunto)}</span><p>${esc(r.prev)}</p>${r.link?`<a href="${esc(r.link)}" target="_blank" rel="noopener">Abrir no Outlook ↗</a>`:''}</li>`})),
      ...F.map(x=>({t:x.enviadoEm||x.em,h:`<li class="env ${esc(x.st)}"><b>↩ ${x.st==='ok'?'Resposta automática enviada':x.st==='erro'?'Erro ao enviar':x.st==='sem'?'Sem destino':'Na fila'}</b> <small>${x.respPara?'para '+esc(x.respPara)+' (na conversa)':x.para?'para '+esc(x.para):''} · ${esc(when(x.enviadoEm||x.em))}</small><span>${esc(String(x.assunto||'').replace(/^Colafix · /,''))}</span>${x.erro?`<p>${esc(x.erro)}</p>`:''}</li>`}))].sort((a,b)=>String(b.t).localeCompare(String(a.t)));
    if(P.ui&&P.ui.janela) P.ui.janela({id:'bd-emj',tit:'E-mails · '+((o.peds||[]).length?'pedido '+o.peds.join(', '):'carga '+(o.carga||'')),corpo:`<ul class="bd-emth">${it.map(x=>x.h).join('')||'<li>Nenhum e-mail.</li>'}</ul>`,foco:false}); }
  let emLendo=false;
  async function emLer(){ const O=window.OneDrive&&window.OneDrive.envio; if(emLendo||!O||!O.conectado()||!O.leitura||!O.leitura()||!emCfg().ativo||!pode()) return; emLendo=true;
    try{ let desde=''; try{ desde=localStorage.getItem('bd.emDesde')||''; }catch(e){} const min=new Date(Date.now()-3*864e5).toISOString(); if(!desde||desde<min) desde=min;
      const ms=await O.recebidos(desde), ja=new Set((B.emRecv||[]).map(r=>r._id)); let ult=desde;
      for(const m of ms){ if(m.em>ult) ult=m.em; const id=emHash(m.id); if(ja.has(id)) continue; const M=emMatch(m.assunto+' '+m.texto); if(!M.peds.length&&!M.cgs.length) continue;
        await P.db().collection('emailrec').doc(id).set({msgId:m.id,conv:m.conv,de:m.de,deNome:m.deNome,assunto:String(m.assunto).slice(0,200),em:m.em,prev:String(m.prev).slice(0,300),link:m.link,peds:M.peds,cgs:M.cgs,sols:M.sols,ags:M.ags,lidoEm:new Date().toISOString()}); }
      try{ localStorage.setItem('bd.emDesde',ult); }catch(e){} }
    catch(e){ console.warn('[bordo] ler e-mails',e); } finally{ emLendo=false; } }
  setInterval(()=>{ try{ emLer(); }catch(e){} },120000);
  P.bordoEmail={ler:()=>emLer(),processa:()=>emProcessa()};
  const diaTx=d=>d?DSL[new Date(d+'T12:00:00').getDay()]+', '+br(d):'';
  let emOcup=false;
  async function emProcessa(){ const O=window.OneDrive&&window.OneDrive.envio; if(emOcup||!O||!O.conectado()||!emCfg().ativo||!pode()) return; const xs=(B.emFila||[]).filter(x=>x.st==='pend').sort((a,b)=>String(a.em).localeCompare(String(b.em))); if(!xs.length) return; emOcup=true;
    try{ for(const x of xs){ const ref=P.db().collection('emailfila').doc(x._id); try{ await ref.update({st:'enviando',porUid:S.uid||'',tent:new Date().toISOString()});
          const rec=O.leitura&&O.leitura()?emRecDe({sol:x.solId,peds:x.peds})[0]:null, eu0=String(O.conta()||'').toLowerCase();
          if(rec&&String(rec.de).toLowerCase()!==eu0){ const html=x.linhas?emailHtml({nome:rec.deNome||String(rec.de).split('@')[0]},x.tit,x.intro,x.linhas.map(l=>[l.k,l.v])):x.html, cc=[x.para&&String(x.para).toLowerCase()!==String(rec.de).toLowerCase()?x.para:'',x.cc].filter(Boolean).join(';');
            await O.responder(rec.msgId,{html,cc}); await ref.update({st:'ok',enviadoEm:new Date().toISOString(),de:O.conta()||'',resp:rec._id,respPara:rec.de}); }
          else if(x.para){ await O.enviar({para:x.para,cc:x.cc,assunto:x.assunto,html:x.html}); await ref.update({st:'ok',enviadoEm:new Date().toISOString(),de:O.conta()||''}); }
          else await ref.update({st:'sem',erro:'sem e-mail do representante e nenhum e-mail recebido sobre este pedido'}); }
        catch(e){ console.warn('[bordo] envio de e-mail',e); try{ await ref.update({st:'erro',erro:String((e&&e.message)||e).slice(0,200)}); }catch(er){} if(e&&e.code==='nao-conectado') break; } } }
    finally{ emOcup=false; } }
  setInterval(()=>{ try{ emProcessa(); }catch(e){} },60000);

  /* ---------- agendamentos ligados aos pedidos ---------- */
  async function agsDosPeds(peds){ peds=(peds||[]).map(String); if(!peds.length) return [];
    if(B.lido.ag) return B.ag.filter(x=>pedsDe(x).some(p=>peds.includes(p)));
    const out=new Map();
    for(const p of peds.slice(0,10)){ try{ const [a,b]=await Promise.all([P.db().collection('agendamentos').where('pedido','==',p).limit(5).get(),P.db().collection('agendamentos').where('pedidos','array-contains',p).limit(5).get()]);
      a.docs.concat(b.docs).forEach(d=>{ const x=Object.assign({_id:d.id},d.data()); if(x.aberto) out.set(x._id,x); }); }catch(e){ console.warn('[bordo] agendamento',e&&e.code); } }
    return [...out.values()]; }
  function classAg(ags,dia){ const ag=ags.filter(x=>x.status==='agendado'&&x.data); if(!ag.length) return {k:'sem'}; const d=ag.map(x=>x.data).sort()[0];
    return d===dia?{k:'agendado',d}:d>dia?{k:'antecipado',d}:{k:'atrasado',d}; }
  /* 03/12 ("deixe a data de quando foi agendado e para quando foi agendado"): quando o agendamento foi feito (último "Agendado/Reagendado" do histórico, senão a criação) */
  const agFeito=x=>{ if(!x) return ''; const h=(x.hist||[]).filter(z=>/^(re)?agendad/i.test(String(z.t||''))).pop(); return (h&&h.em)||x.criadoEm||''; };
  /* 03/12 ("DAISA está agendado para hoje e não apareceu"): a chegada sem pedido entra como "sem agenda". Procura a solicitação
     liberada do caminhão (pelos pedidos, pelo agendamento ligado, pelo nº do diário ou, no mesmo dia, pelo nome do cliente) */
  const solDaEnt=e=>{ const L=(B.sol||[]).concat(B.solC||[]).filter(s=>s.st!=='cancelado'&&s.st!=='cancelada').sort((a,b)=>String(b.recebido||'').localeCompare(String(a.recebido||''))), ps=(e.peds||[]).map(String), ag=e.agIds||[];
    /* 21/12 09h25 ("essa carga não foi agendada e conta como agendada"): a JR Com de Cimento tinha DOIS caminhões hoje; o 2º (carga 2112202611,
       sem agendamento) pegava pelo NOME do cliente a solicitação do 1º (carga 2112202608) e a sincronização gravava o agendamento dela nele
       (agAutoAg). Agora: o agendamento gravado pela sincronização não conta para achar a solicitação; nome do cliente só quando o caminhão não tem
       pedido nem carga; pelo nº do diário, só se os pedidos batem (quando os dois têm pedidos). */
    const agF=ag.filter(i=>!e.agAutoAg||i!==e.agAutoAg), temId=ps.length||!!String(e.carga||'').replace(/\D/g,''), bate=s=>!ps.length||!(s.peds||[]).length||(s.peds||[]).some(p=>ps.includes(String(p)));
    return L.find(s=>(s.peds||[]).some(p=>ps.includes(String(p))))||L.find(s=>s.lib&&s.lib.agId&&agF.includes(s.lib.agId))||L.find(s=>s.diario&&+s.diario===+e.ord&&s.chegou&&diaDe(s.chegou)===e.dia&&bate(s))
      ||(temId?null:L.find(s=>s.lib&&s.lib.dia===e.dia&&s.cli&&e.cli&&norm(s.cli).trim()===norm(e.cli).trim()))||null; };
  const kDe=(dAg,dia)=>dAg===dia?'agendado':dAg>dia?'antecipado':'atrasado';
  /* 07/12/2026 (antecipar para hoje): chegou "veio antes" e depois a carga foi antecipada para o dia dele → "✓ Agendado p/ hoje" */
  const antecipouEnt=e=>{ if(!e||e.agKind!=='antecipado') return null; try{ const xs=agsVivosEnt(e).filter(a=>a.status!=='cancelado'&&a.data&&a.data<=e.dia&&antDe(a)); return xs.length?xs[0]:null; }catch(er){ return null; } };
  /* 21/12 09h54 ("estamos agendando cargas, não pedidos"): o GABRIEL levava a carga 2212202602 (agendada 22/12) e tinha no registro também o
     pedido 170823, com um agendamento antigo SÓ DE PEDIDO (sem carga) para hoje → "agendado p/ hoje". Quando o caminhão tem carga e existe
     agendamento COM esse nº de carga, a agenda é a da carga; agendamento só de pedido não decide. O que a portaria gravou na chegada continua
     valendo se bate com o dia da carga (atrasado/antecipado da chegada não muda). */
  const zNc=x=>String(x||'').replace(/\D/g,'').replace(/^0+/,'');
  const agsDaCargaEnt=e=>{ if(!e||ehDesc(e)) return []; let cs=[e.carga]; try{ const cg=cargaDaEnt0(e); if(cg&&cg.num) cs=cs.concat(String(cg.num).split(/\s*\+\s*/)); }catch(er){}
    cs=[...new Set(cs.map(zNc).filter(Boolean))]; if(!cs.length) return []; return agsVivosEnt(e).filter(a=>a.carga&&cs.includes(zNc(a.carga))&&a.status==='agendado'&&a.data); };
  const agEf0=e=>{ const k=e.agKind||'sem'; { const a=antecipouEnt(e); if(a) return {k:'agendado',d:e.dia,ant:true}; }
    { const cg=agsDaCargaEnt(e); if(cg.length){ const ds=cg.map(a=>a.data).sort(); if(k!=='sem'&&e.agData&&ds.includes(e.agData)&&!e.agAuto) return {k,d:e.agData};
        const s=solDaEnt(e), d=ds[0]; return Object.assign({k:kDe(d,e.dia),d},s&&s.lib&&cg.some(a=>a._id===s.lib.agId)?{sol:s}:{}); } } /* 21/12 08h45: agKind gravado pela sincronização (agAuto) a partir de uma solicitação SEM data de recebido (solEm vazio) ficava
       congelado aqui ("agendado p/ hoje" com o agendamento já em 22/12). Gravado pela sincronização = recalcula sempre. */
    if(k!=='sem'&&!e.solEm&&!e.agAuto) return {k,d:e.agData}; const s=solDaEnt(e); if(s&&s.st==='liberado'&&s.lib&&s.lib.dia){
      /* 21/12 08h30 ("está agendado para amanhã e marcado hoje"): a solicitação guarda o dia da liberação; se o agendamento foi mudado depois
         (reagendado para 22/12), vale o dia ATUAL do agendamento ligado, não o da solicitação */
      const xv=agsVivosEnt(e).filter(a=>a.status==='agendado'&&a.data); if(xv.length){ const d=xv.map(a=>a.data).sort()[0]; return {k:kDe(d,e.dia),d,sol:s}; }
      return {k:kDe(s.lib.dia,e.dia),d:s.lib.dia,sol:s}; } if(k!=='sem'&&!e.agAuto&&!e.solEm) return {k,d:e.agData};
    const xs=agsVivosEnt(e).filter(a=>(a.status==='agendado'||a.status==='carregado')&&a.data); if(xs.length){ const d=xs.map(a=>a.data).sort()[0]; return {k:kDe(d,e.dia),d,vivo:true}; } return {k:'sem'}; };
  /* 07/12/2026 ("e aparece no diário nas duas abas que foi antecipado?"): agendado p/ hoje cuja carga foi antecipada leva ant={de,…} */
  const agEf=e=>{ const A=agEf0(e); if(A.k!=='agendado'||ehDesc(e)) return A; let a=null; try{ a=agsVivosEnt(e).map(antDe).filter(Boolean)[0]||null; }catch(er){} return a?Object.assign({},A,{ant:a}):A; };
  const antEra=A=>A&&A.ant&&A.ant.de?dsem(A.ant.de)+' '+br(A.ant.de):'';
  /* 07/12/2026 ("o nº 11 tem carga agendada para amanhã e mesmo assim aparece sem agenda"): a Agenda ficava com o que valia NA CHEGADA.
     Caminhão que chegou sem agenda e depois teve a carga agendada passa a mostrar o agendamento de agora: pelos agendamentos ligados,
     pelos pedidos do caminhão e pelo nº da carga (o mesmo que aparece na coluna Carga). Só para quem chegou "sem agenda": a agenda da
     chegada (ex.: "Atrasado · era 03/12") continua como foi gravada. */
  /* abertos + os de hoje a 2 dias úteis já fechados (o caminhão que carregou fecha o agendamento) */
  /* 21/12 09h25: o agendamento que a sincronização ligou por uma solicitação (agAutoAg) só vale enquanto essa solicitação ainda é a deste
     caminhão (senão a JR do 2º caminhão "herdava" o agendamento do 1º). Todos os usos de e.agIds passam por aqui. */
  const agIdsDe=e=>{ const ids=e&&e.agIds||[]; if(!e||!e.agAutoAg||!ids.includes(e.agAutoAg)) return ids; return memo('aid',e._id+'|'+e.agAutoAg+'|'+ids.join(','),()=>{ const s=solDaEnt(e); return s&&s.lib&&s.lib.agId===e.agAutoAg?ids:ids.filter(i=>i!==e.agAutoAg); }); };
  const agPool=()=>{ const v=new Map(); (B.agD||[]).concat(B.ag||[]).forEach(a=>v.set(a._id,a)); return [...v.values()]; };
  function agsVivosEnt(e){ if(!e||e.tipo==='desc') return []; const m=new Map(), zN=x=>String(x||'').replace(/\D/g,'').replace(/^0+/,''), pool=agPool();
    agIdsDe(e).map(id=>pool.find(a=>a._id===id)).filter(Boolean).forEach(a=>m.set(a._id,a));
    try{ agsLocal(e.peds||[]).forEach(a=>m.set(a._id,a)); }catch(er){}
    let cs=[e.carga]; try{ const cg=cargaDaEnt0(e); if(cg&&cg.num) cs.push(cg.num); }catch(er){}
    cs=[...new Set(cs.map(zN).filter(Boolean))]; if(cs.length) pool.forEach(a=>{ if(a.carga&&cs.includes(zN(a.carga))&&a.status!=='cancelado'&&a.status!=='devolvido') m.set(a._id,a); });
    /* 21/12 07h53 ("não está puxando a agenda pois já tem essa carga agendada"): o caminhão veio só com o nº da carga e o agendamento não tem
       o nº gravado (só os pedidos). Pelo Gerenciar cargas do Focco: os pedidos dessa carga → agendamentos sem carga (ou com a mesma) desses pedidos. */
    if(cs.length){ try{ const C=(B.ger&&B.ger.cargas)||{}, ps=new Set(); Object.keys(C).forEach(k=>{ if(!cs.includes(zN(k))) return; [C[k]].concat(C[k].outras||[]).forEach(c=>(c.peds||[]).forEach(p=>{ const n=zN(p.n); if(n) ps.add(n); })); });
        if(ps.size) pool.forEach(a=>{ if(m.has(a._id)||a.status==='cancelado'||a.status==='devolvido') return; if(a.carga&&!cs.includes(zN(a.carga))) return; if(pedsDe(a).some(p=>ps.has(zN(p)))) m.set(a._id,a); }); }catch(er){} }
    let xs=[...m.values()]; try{ const fset=new Set(focAtuais(e.peds||[]).map(o=>zN(o.num))); if(fset.size) xs=xs.filter(a=>!a.carga||fset.has(zN(a.carga))); }catch(er){} /* pedido que mudou de carga no Focco: vale a carga de agora */
    return xs; }
  const solEmDe=e=>{ const s=solDaEnt(e); return (s&&(s.recebido||(s.hist&&s.hist[0]&&s.hist[0].em)))||(e.agAuto?'':e.solEm)||''; };
  const agEmDe=e=>{ if(e.agEm) return e.agEm; const xs=agIdsDe(e).map(id=>B.ag.find(a=>a._id===id)).filter(Boolean); const v=xs.map(agFeito).filter(Boolean).sort().pop(); if(v) return v; const s=solDaEnt(e); return (s&&s.lib&&s.lib.em)||''; };
  const agTxt=e=>e.tipo==='desc'?'Descarga':e.agKind==='agendado'?'Agendado':e.agKind==='antecipado'?'Agendado para '+br(e.agData)+' (veio antes)':e.agKind==='atrasado'?'Atrasado · era '+br(e.agData):'Sem agenda';
  async function gravaAg(x,o,t){ const em=new Date().toISOString(); o=Object.assign({},o,{alteradoEm:em,alteradoPor:S.uid,alteradoPorNome:eu()}); if(t) o.hist=(x.hist||[]).concat([{em,por:eu(),t}]).slice(-40);
    await P.db().collection('agendamentos').doc(x._id).set(o,{merge:true}); Object.assign(x,o); }
  const solDosPeds=peds=>B.sol.find(s=>(s.peds||[]).some(p=>peds.includes(String(p))));

  /* ---------- estado de um caminhão ---------- */
  /* 02/12/2026 ("queremos um botão com ficou para outro dia"): e.pern={em,ate,por} pausa o relógio da hora marcada até a abertura
     (07:00, ou config/bordo.abre) do próximo dia útil; pernoites passados ficam em e.pausas=[{de,ate}]. Os tempos (etapa, no pátio,
     média, relatório) descontam as pausas, e durante o pernoite não há atraso nem aviso. */
  const ABRE=()=>{ const a=String((B.cfg||{}).abre||''); return /^([01]?\d|2[0-3]):[0-5]\d$/.test(a)?a:'07:00'; };
  const pernAte=em=>{ const d=new Date(em), dia=diaDe(em), [hh,mm]=ABRE().split(':').map(Number), alvo=(d.getHours()*60+d.getMinutes()<hh*60+mm)?dia:proxUtil(dia,1); const x=new Date(alvo+'T00:00:00'); x.setHours(hh,mm,0,0); return x.toISOString(); };
  const abreDe=dia=>{ const [hh,mm]=ABRE().split(':').map(Number), x=new Date(dia+'T00:00:00'); x.setHours(hh,mm,0,0); return x.toISOString(); };
  /* 02/12/2026 ("por que antec.? não pode ficar cinza e deixar escrito que vai ficar para amanhã?"): quem chegou antes do dia agendado
     já fica "para o dia dele" sozinho (relógio parado da chegada até a abertura do dia agendado), a não ser que alguém marque uma etapa
     antes disso (então está carregando hoje) ou toque em "Carregar hoje" (pernNao). */
  function autoPern(e){ if(!e||e.pern||e.pernNao||e.agKind!=='antecipado'||!e.agData||!e.cheg||e.agData<=diaDe(e.cheg)) return null; if(antecipouEnt(e)) return null; /* antecipado para hoje: carrega hoje */ const ate=abreDe(e.agData);
    const et=e.et||{}; if(Object.values(et).some(t=>t&&t<ate)) return null; return {em:e.cheg,ate,auto:true}; }
  const pernDe=e=>e&&e.pern&&e.pern.em?{em:e.pern.em,ate:e.pern.ate||pernAte(e.pern.em)}:autoPern(e);
  const pausasDe=e=>(e.pausas||[]).concat(pernDe(e)?[pernDe(e)]:[]);
  const pernTxt=e=>{ const p=pernDe(e); if(!p) return ''; const d=diaDe(p.ate), h=hoje(); return d===addD(h,1)?'amanhã':d===h?'hoje '+hm(p.ate):dsem(d)+' '+br(d); };
  function pausaMin(e,a,b){ if(!a) return 0; const A=new Date(a).getTime(), Z=b?new Date(b).getTime():Date.now(); let t=0;
    pausasDe(e).forEach(p=>{ const x=Math.max(A,new Date(p.de).getTime()), y=Math.min(Z,new Date(p.ate).getTime()); if(y>x) t+=y-x; }); return Math.round(t/60000); }
  const emPern=e=>{ const p=pernDe(e); return !!(p&&!e.des&&!(e.et||{}).fim&&Date.now()<new Date(p.ate).getTime()); };
  function estado(e){ if(e.removido) return {k:'rem'}; if(e.des) return {k:'des'}; const et=e.et||{}; if(et.fim) return {k:'fim'}; let prev=e.cheg;
    if(ehDesc(e)){ const m=Math.max(0,minDe(prev)-pausaMin(e,prev)), pn=emPern(e); return {k:'pend',etapa:'fim',min:m,atr:!pn&&m>lim('desc'),desde:prev,pern:pn}; }
    for(const [k] of ETAPAS){ if(et[k]){ prev=et[k]; continue; } const m=Math.max(0,minDe(prev)-pausaMin(e,prev)), pn=emPern(e); return {k:'pend',etapa:k,min:m,atr:!pn&&m>lim(k),desde:prev,pern:pn}; } return {k:'fim'}; }
  const patioMin=e=>{ const fim=(e.et||{}).fim||(e.des&&e.des.em); return e.cheg?Math.max(0,minDe(e.cheg,fim||null)-pausaMin(e,e.cheg,fim||null)):null; };
  const ordena=xs=>xs.slice().sort((a,b)=>(+a.ord||0)-(+b.ord||0)||String(a.cheg).localeCompare(String(b.cheg)));
  const vivos=xs=>xs.filter(e=>!e.removido);

  /* ---------- ações ---------- */
  function novoForm(o){ return Object.assign({placa:'',mot:'',peds:[],repId:'',veic:'',tipo:'carrega',cli:'',info:null,prev:null,err:null,edit:null,hora:'',ets:{},obs:'',carga:'',cgEsc:null,fora:'',fjOrig:'Nop Cimento',fjPeds:''},o||{}); }
  /* 04/12/2026 ("no sem carga temos clientes que não são do Focco: ter a opção de colocar Nop Cimento e o número dos pedidos"):
     origem dos pedidos fora do Focco (e.fora = 'Nop Cimento' ou o nome digitado). Com origem, não procura carga no Focco e a TV mostra a origem no lugar de "sem carga". */
  const FORA_ORIG=['Nop Cimento'];
  const foraDe=F=>String((F&&F.fora)||'').trim();
  /* 08/12/2026 ("mudar o diário com a possibilidade de ter uma carga do Focco e também ter Nop"): o caminhão pode levar a carga do Focco E pedidos
     de fora (e.foraJ = {orig:'Nop Cimento', peds:[...]}). Diferente de e.fora (só pedidos de fora, sem Focco). A TV mostra a carga do Focco e embaixo "+ Nop Cimento nº". */
  const fjPedsDe=t=>String(t||'').split(/[\s,;\/]+/).map(x=>x.trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).slice(0,30);
  const fjDe=F=>{ if(foraDe(F)) return null; const ps=fjPedsDe(F.fjPeds); return ps.length?{orig:String(F.fjOrig||'Nop Cimento').trim()||'Nop Cimento',peds:ps}:null; };
  const fjTxt=e=>e&&e.foraJ&&(e.foraJ.peds||[]).length?e.foraJ.orig+' '+e.foraJ.peds.join(', '):'';
  const fjSel=e=>{ const f=e&&e.foraJ; if(!f||!(f.peds||[]).length) return ''; return `<small class="bd-tvfj" title="${esc('Também leva pedidos de '+f.orig+': '+f.peds.join(', '))}">+ ${esc(f.orig)} ${esc(f.peds.slice(0,2).join(' · '))}${f.peds.length>2?' +'+(f.peds.length-2):''}</small>`; };
  /* 27/11/2026 · hora digitada (lançar depois os caminhões que já vieram): HH:MM do dia do registro → ISO */
  const ETID={mix:'bd-f-et-mix',fat:'bd-f-et-fat',carr:'bd-f-et-carr',fim:'bd-f-saida'};
  const hmOk=t=>/^([01]?\d|2[0-3]):[0-5]\d$/.test(String(t||'').trim());
  const isoDe=(dia,t)=>{ const [h,m]=String(t).trim().split(':').map(Number); const d=new Date(dia+'T00:00:00'); d.setHours(h,m,0,0); return d.toISOString(); };
  async function renumera(dia){ try{ const xs=vivos(B.ent).filter(e=>e.dia===dia).sort((a,b)=>String(a.cheg).localeCompare(String(b.cheg))); let n=0;
    for(const e of xs){ n++; if(+e.ord!==n){ e.ord=n; await P.db().collection('bordo').doc(e._id).update({ord:n}); } } }catch(e){ console.warn('[bordo] ordem',e); } }
  /* 02/12/2026 ("poder colocar o número da carga e já puxar os pedidos; um ou outro se equivale"): no campo dos pedidos pode ir o nº da carga
     (9+ dígitos, ou um nº que é carga do Focco/agendamento): entram os pedidos dela e a carga fica guardada. Mesmo nº nas duas empresas: escolher. */
  function cargaCands(num){ const k=String(num||'').replace(/\D/g,''); if(!k) return []; const out=[]; const C=(B.ger&&B.ger.cargas)||{}, z=k.replace(/^0+/,''), c0=C[k]||C[Object.keys(C).find(x=>x.replace(/^0+/,'')===z)]; /* 03/12: com ou sem o 0 na frente */
    if(c0) [c0].concat(c0.outras||[]).forEach(c=>{ const ps=(c.peds||[]).map(p=>nPed(p.n)).filter(Boolean); if(ps.length) out.push({emp:empCurta(c.emp)||'',peds:ps,cli:[...new Set((c.peds||[]).map(p=>p.cli).filter(Boolean))].join(' / ')}); });
    if(!out.length){ const xs=(B.ag||[]).filter(x=>String(x.carga||'').replace(/\D/g,'').replace(/^0+/,'')===z&&x.status!=='cancelado'&&x.status!=='devolvido'); const g={};
      xs.forEach(x=>{ const e=(x.empresa&&x.empresa.nome)||''; const o=g[e]||(g[e]={emp:empCurta(e),peds:[],cli:[]}); pedsDe(x).forEach(p=>{ if(!o.peds.includes(p)) o.peds.push(p); }); if(x.cliente) o.cli.push(x.cliente); });
      Object.values(g).forEach(o=>out.push({emp:o.emp,peds:o.peds,cli:[...new Set(o.cli)].join(' / ')})); }
    return out; }
  function poeCargaF(num,cand){ const F=B.f; F.carga=String(num).replace(/\D/g,''); F.cgEsc=null; cand.peds.forEach(p=>{ if(!F.peds.includes(p)) F.peds.push(p); }); F.peds=F.peds.slice(0,20); if(!F.cli&&cand.cli) F.cli=cand.cli; }
  function addPeds(txt){ const F=B.f; if(!F) return; let mudou=false; const toks=String(txt||'').match(/\d{4,}/g)||[];
    const ehPed=t=>Object.values((B.ger&&B.ger.cargas)||{}).some(c=>[c].concat(c.outras||[]).some(x=>(x.peds||[]).some(p=>nPed(p.n)===t)))||(B.ag||[]).some(x=>pedsDe(x).includes(t));
    for(const t of toks){ const cs=t.length>=9?cargaCands(t):(ehPed(t)?[]:cargaCands(t));
      if(t.length>=9||cs.length){ if(cs.length===1){ poeCargaF(t,cs[0]); mudou=true; } else if(cs.length>1){ F.cgEsc={num:t,cs}; mudou=true; } else { F.carga=t; F.info={t:'warn',x:'Carga '+t+' não encontrada no Focco nem nos agendamentos: digite os pedidos.'}; mudou=true; } continue; }
      if(!F.peds.includes(t)&&F.peds.length<20){ F.peds.push(t); mudou=true; } }
    if(!mudou) return false; olhaAg(); return true; }
  /* 03/12/2026 ("possibilidade de colocar o número da carga e puxar os pedidos" na Nova solicitação): mesma regra da chegada */
  function addPedsN(txt){ const N=B.nova; if(!N) return false; let mudou=false; N.info=null; const toks=String(txt||'').match(/\d{4,}/g)||[];
    const ehPed=t=>Object.values((B.ger&&B.ger.cargas)||{}).some(c=>[c].concat(c.outras||[]).some(x=>(x.peds||[]).some(p=>nPed(p.n)===t)))||(B.ag||[]).some(x=>pedsDe(x).includes(t));
    for(const t of toks){ const cs=t.length>=9?cargaCands(t):(ehPed(t)?[]:cargaCands(t));
      if(t.length>=9||cs.length){ if(cs.length===1) poeCargaN(t,cs[0]); else if(cs.length>1) N.cgEsc={num:t,cs}; else N.info='Carga '+t+' não encontrada no Focco nem nos agendamentos: cole os pedidos.'; mudou=true; continue; }
      if(!N.peds.includes(t)&&N.peds.length<20){ N.peds.push(t); mudou=true; } }
    return mudou; }
  function poeCargaN(num,c){ const N=B.nova; const cl=document.getElementById('bd-n-cli'); if(cl) N.cli=cl.value; N.carga=String(num).replace(/\D/g,''); N.cgEsc=null; c.peds.forEach(p=>{ if(!N.peds.includes(p)) N.peds.push(p); }); N.peds=N.peds.slice(0,20); if(!N.cli&&c.cli) N.cli=c.cli; N.info='Carga '+N.carga+(c.emp?' ('+c.emp+')':'')+': '+c.peds.length+' pedido'+(c.peds.length>1?'s':'')+' puxado'+(c.peds.length>1?'s':'')+'.'; }
  let _agT=0;
  async function olhaAg(){ const F=B.f; if(!F) return; const my=++_agT; if(!F.peds.length){ F.info=null; rr(); return; }
    if(foraDe(F)){ F.info={t:'info',x:'Pedidos de '+foraDe(F)+' (fora do Focco): não procura carga nem agendamento.'}; rr(); return; }
    const ags=await agsDosPeds(F.peds); if(my!==_agT||B.f!==F) return;
    /* 03/12 ("não tem que aparecer o pedido e sim a carga · dá pra incluir o pedido para puxar a carga"): o pedido puxa a carga do Focco */
    const fc=focCargas(F.peds).filter(o=>!o.naoEnc), lid=B.ger&&(B.ger.lido||B.ger.em), hl=lid?' (o robô leu o Focco às '+hm(lid)+')':'';
    if(fc.length){ if(!F.carga) F.carga=fc[0].num; if(!F.cli){ const cl=[...new Set((fc[0].c.peds||[]).map(p=>p.cli).filter(Boolean))].join(' / '); if(cl) F.cli=cl; } }
    const cgT=fc.length?' · carga '+fc[0].num.replace(/^0+/,'')+(fc[0].emp?' ('+empCurta(fc[0].emp)+')':''):'';
    if(!ags.length){ F.info={t:fc.length?'info':'warn',x:(fc.length?'Carga '+fc[0].num.replace(/^0+/,'')+(fc[0].emp?' ('+empCurta(fc[0].emp)+')':'')+' puxada pelo pedido. ':'Nenhuma carga do Focco com '+(F.peds.length>1?'esses pedidos':'esse pedido')+hl+'. ')+'Nenhum agendamento aberto: vai entrar como "sem agenda".'}; rr(); return; }
    const c=classAg(ags,hoje()), a=ags[0], peso=pesoAg(ags); if(!F.cli&&a.cliente) F.cli=a.cliente;
    const sol=solDosPeds(F.peds); if(!F.repId){ const rid=(sol&&sol.repId)||(reps().find(r=>norm(r.nome)===norm(a.rep||''))||{}).id; if(rid) F.repId=rid; }
    F.info={t:c.k==='agendado'?'ok':c.k==='sem'?'warn':'info',x:(c.k==='agendado'?'✓ Agendado para hoje':c.k==='antecipado'?'Veio antes: agendado para '+dsem(c.d)+' '+br(c.d):c.k==='atrasado'?'Veio depois do dia: era '+br(c.d):'Agendamento sem data')+(a.carga?' · carga '+a.carga:cgT||' · sem carga no Focco'+hl)+' · '+(a.cliente||'cliente?')+(peso?' · '+fT(peso):'')};
    rr(); }
  let _plT=0;
  async function olhaPlaca(){ const F=B.f; if(!F||F.edit) return; const pl=plN(F.placa); if(pl.length<7) return; const my=++_plT;
    try{ const q=await P.db().collection('bordo').where('placa','==',pl).limit(40).get(); if(my!==_plT||B.f!==F) return;
      const xs=docs(q).filter(e=>!e.removido&&e.dia!==hoje()).sort((a,b)=>String(b.cheg).localeCompare(String(a.cheg))); const u=xs[0]; if(!u){ F.prev=null; rr(); return; }
      if(!F.mot) F.mot=u.mot||''; if(!F.veic) F.veic=u.veic||''; if(!F.repId&&u.repId&&repDe(u.repId)&&repDe(u.repId).ativo!==false) F.repId=u.repId; F.prev={dia:u.dia,mot:u.mot}; rr(); }
    catch(e){ console.warn('[bordo] placa',e&&e.code); } }
  async function salvarChegada(){ const F=B.f; if(!F) return; const ftx=document.getElementById('bd-f-fora-tx'); if(ftx) F.fora=ftx.value.trim()||''; const fjx=document.getElementById('bd-f-fj'); if(fjx) F.fjPeds=fjx.value; const inp=document.getElementById('bd-f-ped'); if(inp&&inp.value.trim()){ addPeds(inp.value); inp.value=''; }
    const pl=plN(F.placa); F.err=null;
    if(pl.length<7) F.err={id:'bd-f-placa',t:'Digite a placa completa (ex.: ABC1D23).'};
    else if(String(F.mot||'').trim().length<3) F.err={id:'bd-f-mot',t:'Escreva o nome do motorista.'};
    else if(!F.veic) F.err={id:'bd-f-veic',t:'Escolha o veículo.'};
    const eOld=F.edit?entDe(F.edit):null, diaR=eOld?eOld.dia:hoje(), agoraMs=Date.now()+60000;
    let chegMan=null;
    if(!F.err&&String(F.hora||'').trim()){ if(!hmOk(F.hora)) F.err={id:'bd-f-hora',t:'Hora da chegada inválida. Use 07:30.'}; else { chegMan=isoDe(diaR,F.hora); if(new Date(chegMan).getTime()>agoraMs) F.err={id:'bd-f-hora',t:'A hora da chegada não pode ser depois de agora.'}; } }
    const etMan={}; if(!F.err&&F.edit){ const ch=chegMan||(eOld&&eOld.cheg); for(const [k,n] of ETAPAS){ const v=String((F.ets||{})[k]||'').trim(); if(!v){ etMan[k]=null; continue; }
        if(!hmOk(v)){ F.err={id:ETID[k],t:'Hora do '+n.toLowerCase()+' inválida. Use 16:45.'}; break; } const iso=isoDe(diaR,v);
        if(new Date(iso).getTime()>agoraMs){ F.err={id:ETID[k],t:n+': a hora não pode ser depois de agora.'}; break; }
        if(ch&&iso.slice(0,16)<String(ch).slice(0,16)){ F.err={id:ETID[k],t:(k==='fim'?'A saída':n)+' tem que ser depois da chegada.'}; break; } etMan[k]=iso; } }
    if(F.err){ P.render(); return; }
    if(!pode()){ P.toast('Seu acesso é só para ver.'); return; }
    if(F.salvando) return; F.salvando=true; P.render();
    try{ const agora=new Date().toISOString(), r=repDe(F.repId);
      if(F.edit){ const e=entDe(F.edit); const ags=await agsDosPeds(F.peds); const c=classAg(ags,e.dia);
        const up={placa:pl,mot:F.mot.trim(),peds:F.peds,repId:F.repId||'',repNome:r?r.nome:'',veic:F.veic,tipo:F.tipo,fora:foraDe(F)||null,foraJ:fjDe(F),cli:F.cli||(ags[0]&&ags[0].cliente)||'',agIds:ags.map(x=>x._id),agKind:c.k,agData:c.d||null,agEm:ags.map(agFeito).filter(Boolean).sort().pop()||null,obs:String(F.obs||'').trim().slice(0,300),carga:F.carga||(ags.find(x=>x.carga)||{}).carga||((focCargas(F.peds).filter(o=>!o.naoEnc)[0]||{}).num)||'',editEm:agora,editPor:eu()};
        const mudouH=chegMan&&chegMan.slice(0,16)!==String(e.cheg||'').slice(0,16); if(mudouH) up.cheg=chegMan;
        { const et0=e.et||{}, et=Object.assign({},et0), por=Object.assign({},e.etPor||{}); let mud=false;
          for(const [k] of ETAPAS){ const nv=etMan[k]; if(String(nv||'').slice(0,16)===String(et0[k]||'').slice(0,16)) continue; mud=true; et[k]=nv; por[k]=nv?(por[k]||eu()):null; }
          if(juntos()){ if(et.fat&&!et.mix&&!(F.ets||{}).mix){ et.mix=et.fat; por.mix=por.mix||eu(); } if(et.fim&&!et.carr&&!(F.ets||{}).carr){ et.carr=et.fim; por.carr=por.carr||eu(); } }
          if(mud){ up.et=et; up.etPor=por; } }
        await P.db().collection('bordo').doc(F.edit).update(up); Object.assign(e,up); if(mudouH) await renumera(e.dia);
        B.f=null; B.ov=null; P.toast('Corrigido.'); P.render(); return; }
      const ags=await agsDosPeds(F.peds), c=classAg(ags,hoje()), ord=Math.max(0,...vivos(B.ent).map(e=>+e.ord||0))+1, id='b'+hoje().replace(/-/g,'')+'-'+novoId();
      const d={dia:hoje(),ord,placa:pl,mot:F.mot.trim().replace(/\s+/g,' '),veic:F.veic,tipo:F.tipo||'carrega',fora:foraDe(F)||null,foraJ:fjDe(F),peds:F.peds,cli:F.cli||(ags[0]&&ags[0].cliente)||'',repId:F.repId||'',repNome:r?r.nome:'',
        agIds:ags.map(x=>x._id),agKind:c.k,agData:c.d||null,agEm:ags.map(agFeito).filter(Boolean).sort().pop()||null,carga:F.carga||(ags.find(x=>x.carga)||{}).carga||((focCargas(F.peds).filter(o=>!o.naoEnc)[0]||{}).num)||'',cheg:chegMan||agora,horaDigitada:!!chegMan,obs:String(F.obs||'').trim().slice(0,300),et:{},etPor:{},al:{},des:null,por:S.uid,porN:eu(),criado:agora};
      await P.db().collection('bordo').doc(id).set(d); B.ent=B.ent.filter(e=>e._id!==id).concat([Object.assign({_id:id},d)]);
      if(chegMan&&vivos(B.ent).some(e=>e._id!==id&&e.dia===d.dia&&String(e.cheg)>chegMan)){ await renumera(d.dia); d.ord=(entDe(id)||d).ord; }
      for(const x of ags){ const o={chegou:agora}; if(!x.diario) o.diario=String(ord); if(!x.placa) o.placa=pl; try{ await gravaAg(x,o,'Caminhão chegou às '+hm(d.cheg)+' (diário de bordo nº '+ord+', '+pl+')'); }catch(e){ console.warn('[bordo] agendamento',e); } }
      B.port.feito=Object.assign({_id:id},d); B.f=null; B.ov=null; P.toast('Chegada registrada · nº '+ord+'.');
      if(S.view==='bdport') setTimeout(()=>{ if(B.port.feito&&B.port.feito._id===id){ B.port.feito=null; P.render(); } },7000);
    }catch(e){ P.erro(e); }
    finally{ if(B.f) B.f.salvando=false; P.render(); } }
  async function marcar(id,k,quando){ const e=entDe(id); if(!e||e.des||e.removido) return; if(!pode()) return P.toast('Seu acesso é só para ver.');
    const et=Object.assign({},e.et||{}), por=Object.assign({},e.etPor||{}), on=!et[k];
    if(!on&&!confirm('Desmarcar "'+ETN[k]+'"'+(PAR[k]&&juntos()&&(e.et||{})[PAR[k]]===(e.et||{})[k]?' e "'+ETN[PAR[k]]+'"':'')+' de '+e.mot+'?')) return;
    const agora=quando||new Date().toISOString(), velho=et[k]; et[k]=on?agora:null; por[k]=on?eu():null;
    /* 27/11/2026 · como no programa antigo: Mix e Faturado saem juntos, Carregado e Finalizado também (um toque marca os dois) */
    const pk=ehDesc(e)?null:PAR[k], mk=[k]; if(pk&&juntos()){ if(on&&!et[pk]){ et[pk]=agora; por[pk]=eu(); mk.push(pk); } else if(!on&&et[pk]&&et[pk]===velho){ et[pk]=null; por[pk]=null; mk.push(pk); } }
    const nomeMk=mk.length>1?ETAPAS.filter(([x])=>mk.includes(x)).map(([,n])=>n).join(' e '):ETN[k];
    const xF=!on&&k==='fat'&&/^Focco/.test(String((e.etPor||{}).fat||''))?{fatFoccoNao:true}:{}; /* desmarcou o Faturado que veio do Focco: não marcar de novo */
    try{ await P.db().collection('bordo').doc(id).update(Object.assign({et,etPor:por},xF)); e.et=et; e.etPor=por; Object.assign(e,xF);
      /* 15/12 ("quero que troque, o dia do diário é o real"): ao Finalizar guarda o que saiu (itens da carga) no próprio caminhão: e.saiu.
         É o que a Tendência do mês usa; não depende de a carga/agendamento ainda estar na memória daqui a 20 dias. */
      if(on&&mk.includes('fim')&&!ehDesc(e)){ try{ const cg=cargaDaEnt(e); const its=cg&&typeof cg.it==='function'?(cg.it()||[]).filter(i=>+i.q>0).map(i=>({c:String(i.c||''),d:String(i.d||'').slice(0,80),un:String(i.un||''),q:+i.q})):[];
        if(its.length){ const sa={em:agora,num:String(cg.num||''),its}; await P.db().collection('bordo').doc(id).update({saiu:sa}); e.saiu=sa; } }catch(er){ console.warn('[bordo] saiu',er); } }
      for(const k of mk.filter(x=>on&&(x==='fat'||x==='fim'))){ const ags=agIdsDe(e).map(agDe).filter(Boolean); const lst0=ags.length?ags:await agsDosPeds(e.peds||[]); let viv=[]; try{ viv=agsVivosEnt(e); }catch(er){} const lst=[...new Map(lst0.concat(viv).map(a=>[a._id,a])).values()]; /* 07/12: também o agendamento ligado só pelo nº da carga */
        for(const x of lst){ try{ if(k==='fat'&&!x.fat) await gravaAg(x,{fat:agora},'Faturado às '+hm(agora)+' (diário de bordo)');
          if(k==='fim'&&x.aberto){ const ac=antCarregou(x,agora); await gravaAg(x,Object.assign({status:'carregado',aberto:false,fechadoEm:agora,carregadoEm:agora,carregadoDia:hoje()},ac||{}),'Carregado às '+hm(agora)+' (diário de bordo nº '+e.ord+')'+(ac?' · antecipado (era '+br(x.data)+')':'')); } }catch(er){ console.warn('[bordo] agendamento',er); } } }
      P.toast(on?nomeMk+' às '+hm(agora)+' · '+e.mot:nomeMk+(mk.length>1?' desmarcados.':' desmarcado.')); if(escritorio()) sincroniza(); }
    catch(er){ P.erro(er); } P.render(); }
  /* 28/11/2026 (faturamento): "Chamar motorista" (cham) → a TV dos motoristas mostra ENTRADA LIBERADA; a portaria dá ok
     de que ele entrou (entrou) → CARREGANDO; Finalizado → FINALIZADO. Situação do pedido marcada pelo faturamento (pedSt 'ok'|'rep'|'fab'; 02/12: 'fab' = Aguardando fábrica). */
  async function grava1(id,o,msg){ const e=entDe(id); if(!e) return; if(!pode()) return P.toast('Seu acesso é só para ver.');
    try{ await P.db().collection('bordo').doc(id).update(o); Object.assign(e,o); if(msg) P.toast(msg); }catch(er){ P.erro(er); } P.render(); }
  const marca=()=>({em:new Date().toISOString(),por:eu()});
  function pernoite(id){ const e=entDe(id); if(!e) return; const ps=(e.pausas||[]).slice();
    if(emPern(e)){ if(!confirm((e.pern?'Desfazer "ficou para outro dia"':'Carregar '+e.mot+' hoje (ele veio antes do dia agendado)')+'? O relógio volta a contar desde a chegada.')) return;
      return grava1(id,e.pern?{pern:null}:{pernNao:true},e.pern?'Desfeito: o relógio voltou a contar.':'Vai carregar hoje: o relógio voltou a contar.'); }
    if(e.pern&&e.pern.em) ps.push({de:e.pern.em,ate:e.pern.ate||pernAte(e.pern.em)});
    const em=new Date().toISOString(), ate=pernAte(em), d=diaDe(ate);
    return grava1(id,{pern:{em,ate,por:eu()},pausas:ps,pernNao:null},'Ficou para outro dia: o relógio para até '+hm(ate)+' de '+dsem(d)+' '+br(d)+'.'); }
  function chamar(id){ const e=entDe(id); if(!e) return; if(e.cham){ if(!confirm('Desfazer o chamado de '+e.mot+'? A TV volta para AGUARDANDO.')) return; return grava1(id,{cham:null,entrou:null},'Chamado desfeito.'); }
    return grava1(id,{cham:marca()},e.mot+' chamado · a TV dos motoristas mostra ENTRADA LIBERADA.'); }
  function entrou(id){ const e=entDe(id); if(!e) return; if(e.entrou){ if(!confirm('Desfazer a entrada de '+e.mot+'?')) return; return grava1(id,{entrou:null},'Entrada desfeita.'); }
    return grava1(id,{entrou:marca(),cham:e.cham||marca()},e.mot+' entrou · a TV mostra CARREGANDO.'); }
  function pedSt(id,v){ const e=entDe(id); if(!e) return; const nv=e.pedSt===v?null:v; return grava1(id,{pedSt:nv,pedStEm:nv?new Date().toISOString():null,pedStPor:nv?eu():null},nv==='ok'?'Pedido OK.':nv==='rep'?'Aguardando representante.':nv==='fab'?'Aguardando fábrica.':'Situação do pedido apagada.'); }
  /* situação para a TV dos motoristas */
  function mtSit(e){ const st=estado(e), et=e.et||{}; if(st.k==='fim') return {k:'fim',t:'SAÍDA LIBERADA'}; if(ehDesc(e)) return e.entrou?{k:'carr',t:'DESCARREGANDO'}:e.cham?{k:'cham',t:'ENTRADA LIBERADA'}:{k:'ag',t:'AGUARDANDO'}; if(e.entrou||et.carr) return {k:'carr',t:'CARREGANDO'}; if(e.cham) return {k:'cham',t:'ENTRADA LIBERADA'}; return {k:'ag',t:'AGUARDANDO'}; }
  const pedTxt=e=>e.pedSt==='rep'?{k:'rep',t:'Aguardando representante'}:e.pedSt==='fab'?{k:'fab',t:'Aguardando fábrica'}:(e.pedSt==='ok'||(e.et||{}).fat)?{k:'ok',t:'Pedido OK'}:{k:'',t:'—'};
  async function desistir(id){ const e=entDe(id), D=B.ov&&B.ov.des; if(!e||!D) return; if(!D.motivo){ D.err='Escolha o motivo.'; P.render(); return; }
    try{ const des={em:new Date().toISOString(),motivo:D.motivo,obs:String(D.obs||'').trim().slice(0,200),por:eu()}; await P.db().collection('bordo').doc(id).update({des}); e.des=des; B.ov=null; P.toast(e.mot+' marcado como desistente.'); }
    catch(er){ P.erro(er); } P.render(); }
  async function apagarEnt(id){ const e=entDe(id); if(!e) return; if(!confirm('Apagar o registro de '+e.mot+' ('+e.placa+')? Use só para lançamento errado.')) return;
    try{ await P.db().collection('bordo').doc(id).update({removido:true,removidoEm:new Date().toISOString(),removidoPor:eu()}); e.removido=true; B.ov=null; B.f=null; P.toast('Registro apagado.'); }catch(er){ P.erro(er); } P.render(); }

  /* ---------- sincronização (computadores do escritório): solicitações ↔ caminhões, alertas de demora, não compareceu ---------- */
  /* 30/11/2026 · "as opções tendo que rolar ficou muito ruim": o menu ⋯ abre por cima da tela (fixo), não dentro da tabela que rola */
  function mnPos(){ const m=document.querySelector('.bd-mnl'); if(!m) return; const b=m.parentElement.querySelector('.bd-mnb'); if(!b) return; const r=b.getBoundingClientRect();
    m.style.position='fixed'; m.style.right=Math.max(8,innerWidth-r.right)+'px'; m.style.left='auto'; const h=m.offsetHeight||200;
    if(r.bottom+4+h>innerHeight-8&&r.top-4-h>8){ m.style.top=(r.top-4-h)+'px'; } else m.style.top=Math.min(r.bottom+4,innerHeight-8-h)+'px'; m.style.visibility='visible'; }
  if(!window.__bdMnPos){ window.__bdMnPos=1; addEventListener('scroll',()=>mnPos(),true); addEventListener('resize',()=>mnPos()); }
  let _sinc=false; B._pdq=B._pdq||{}; B._agf=B._agf||{};
  const _fimFeito=new Set();
  async function sincroniza(){ if(_sinc||!escritorio()||!B.lido.dia) return; _sinc=true;
    try{ const h=hoje(), vs=vivos(B.ent);
      /* 21/12 15h03 ("esse de amanhã foi carregado hoje, não vai atrapalhar?"): caminhão FINALIZADO hoje cuja carga/agendamento só ficou ligado
         depois (pela carga do Focco/pedidos) continuava "agendado" para amanhã → contava amanhã no Peso, Faltam chegar, Cargas do dia (PCP) e
         depois em Não compareceram. Agora: agendamento aberto ligado a caminhão finalizado = carregado no dia do caminhão (antecipado, se era depois). */
      if(B.lido.ag) for(const e of vs.filter(e=>!e.des&&(e.et||{}).fim&&!ehDesc(e))){ let xs=[]; try{ xs=agsVivosEnt(e).filter(x=>x.aberto&&x.status==='agendado'&&!_fimFeito.has(x._id)); }catch(er){}
        for(const x of xs){ _fimFeito.add(x._id); const em=typeof e.et.fim==='string'?e.et.fim:new Date().toISOString(), ac=antCarregou(x,em,e.dia);
          try{ await gravaAg(x,Object.assign({status:'carregado',aberto:false,fechadoEm:em,carregadoEm:em,carregadoDia:e.dia},ac||{}),'Carregado (diário de bordo nº '+e.ord+', finalizado '+hm(em)+')'+(ac?' · antecipado (era '+br(x.data)+')':'')+' (automático)'); }catch(er){ console.warn('[bordo] fim→carregado',er&&er.code); } } }
      if(B.lido.ag) for(const e of vs.filter(e=>!e.des&&!(e.et||{}).fim&&!!e.prio!==entPrioAg(e))){ try{ await P.db().collection('bordo').doc(e._id).update({prio:entPrioAg(e)}); e.prio=entPrioAg(e); }catch(er){} }
      /* 03/12: chegou como "sem agenda" mas a solicitação dele estava liberada → grava a agenda certa no registro */
      /* 03/12 ("colocamos 07/12, cancelamos e fizemos um novo, ainda puxa o errado"): quem foi corrigido pela solicitação é conferido de novo;
         solicitação cancelada sai e entra a nova; sem nenhuma, volta para "sem agenda" */
      if(B.lido.sol) for(const e of vs.filter(e=>!ehDesc(e)&&((e.agKind||'sem')==='sem'||e.solEm||e.agAuto))){ const A=agEf(e);
        let up=null; if(A.sol){ const lid=A.sol.lib.agId, ids=(e.agIds||[]).filter(i=>!e.agAuto||i!==e.agAutoAg||i===lid);
          up={agKind:A.k,agData:A.d,agEm:A.sol.lib.em||null,solEm:A.sol.recebido||(A.sol.hist&&A.sol.hist[0]&&A.sol.hist[0].em)||null,agAuto:A.sol._id,agAutoAg:lid||null,agIds:lid&&!ids.includes(lid)?ids.concat([lid]):ids}; }
        else if(e.agAuto||e.solEm) up={agKind:'sem',agData:null,agEm:null,solEm:null,agAuto:null,agAutoAg:null,agIds:(e.agIds||[]).filter(i=>i!==e.agAutoAg)};
        if(!up) continue; const mud=Object.keys(up).some(k=>JSON.stringify(e[k]==null?null:e[k])!==JSON.stringify(up[k]==null?null:up[k])); if(!mud||B._agf[e._id+JSON.stringify(up)]) continue; B._agf[e._id+JSON.stringify(up)]=1;
        try{ await P.db().collection('bordo').doc(e._id).update(up); Object.assign(e,up); }catch(er){ console.warn('[bordo] agenda pela solicitação',er&&er.code); } }
      if(B.lido.sol) for(const s of B.sol.filter(s=>s.st!=='cancelado'&&s.aberto!==false&&!s.carregado)){ let e=vs.find(x=>(x.peds||[]).some(p=>(s.peds||[]).includes(p)));
        /* 30/11/2026 · "esse pedido no diário de bordo já foi carregado, não deveria ir para carga carregada?": procura também o caminhão de dias
           anteriores (uma consulta pelos pedidos a cada 10 min por solicitação) e vale para qualquer coluna, não só a confirmada */
        if(!e){ const ps=(s.peds||[]).map(String).filter(Boolean).slice(0,10), ck=B._pdq[s._id]; if(ps.length&&(!ck||Date.now()-ck.t>6e5)){ B._pdq[s._id]={t:Date.now(),e:null};
            try{ const q=await P.db().collection('bordo').where('peds','array-contains-any',ps).limit(10).get(); const ys=q.docs.map(d=>Object.assign({_id:d.id},d.data())).filter(x=>!x.removido).sort((a,b)=>String(b.dia).localeCompare(String(a.dia))); B._pdq[s._id].e=ys.find(x=>(x.et||{}).fim)||ys[0]||null; }catch(er){ console.warn('[bordo] pedidos no diário',er&&er.code); } }
          e=B._pdq[s._id]&&B._pdq[s._id].e; }
        if(!e) continue;
        if((e.et||{}).fim&&!B._scri[s._id+'f']){ B._scri[s._id+'f']=1; const up={carregado:e.et.fim,aberto:false,diario:e.ord||null,hist:(s.hist||[]).concat([{em:new Date().toISOString(),t:'Carregado às '+hm(e.et.fim)+' de '+br(e.dia)+' (diário de bordo nº '+(e.ord||'?')+', '+(e.placa||'')+')',por:'painel'}]).slice(-40)}; if(!s.chegou&&e.cheg) up.chegou=e.cheg;
          await P.db().collection('bordosol').doc(s._id).update(up); Object.assign(s,up); avisaRep(s.repId,'Carregado','Pedido '+(s.peds||[]).join(', ')+' · '+(s.cli||'')+' carregado às '+hm(e.et.fim)+'.'); continue; }
        if(s.st!=='liberado') continue;
        if(!s.chegou&&!B._scri[s._id+'c']){ B._scri[s._id+'c']=1; await P.db().collection('bordosol').doc(s._id).update({chegou:e.cheg,diario:e.ord}); avisaRep(s.repId,'Caminhão chegou','Pedido '+(s.peds||[]).join(', ')+' · '+(s.cli||'')+': caminhão '+e.placa+' no pátio desde '+hm(e.cheg)+'.'); }
        if((e.et||{}).fim&&!s.carregado&&!B._scri[s._id+'f']){ B._scri[s._id+'f']=1; await P.db().collection('bordosol').doc(s._id).update({carregado:e.et.fim,aberto:false}); avisaRep(s.repId,'Carregado','Pedido '+(s.peds||[]).join(', ')+' · '+(s.cli||'')+' carregado às '+hm(e.et.fim)+'.'); }
        if(e.des&&!s.desistiu&&!B._scri[s._id+'d']){ B._scri[s._id+'d']=1; await P.db().collection('bordosol').doc(s._id).update({desistiu:e.des.em,desMotivo:e.des.motivo}); } }
      const tops=B.cfg.tops||{};
      for(const e of vs){ const st=estado(e); if(st.k!=='pend'||!st.atr) continue; const k=st.etapa; if((e.al||{})[k]||!tops[k]) continue;
        const al=Object.assign({},e.al||{},{[k]:new Date().toISOString()}); e.al=al; await P.db().collection('bordo').doc(e._id).update({al});
        ntfy(tops[k],'Atraso no '+ETN[k].toLowerCase(),'Nº '+e.ord+' · '+e.mot+' ('+e.placa+')'+(e.cli?' · '+e.cli:'')+': esperando '+ETN[k].toLowerCase()+' há '+dur(st.min)+' (combinado '+lim(k)+' min).',5); }
      if(B.lido.ag&&B.lido.falta){
        for(const x of B.ag){ if(x.status!=='agendado'||!x.data||x.data>=h||x.chegou||x.carregadoEm) continue; const fid=x._id+'_'+x.data; if(B.falta.some(f=>f._id===fid)||B._fcri[fid]) continue; B._fcri[fid]=1;
          await P.db().collection('bordofalta').doc(fid).set({agId:x._id,dia:x.data,hora:x.hora||'',cli:x.cliente||'',peds:pedsDe(x),rep:x.rep||'',carga:x.carga||'',acao:null,em:new Date().toISOString()}); }
        for(const f of B.falta){ if(f.acao) continue; const x=agDe(f.agId); if(x&&x.status==='agendado'&&x.data===f.dia&&!x.chegou) continue;
          await P.db().collection('bordofalta').doc(f._id).update({acao:x&&x.chegou?'veio':'resolvido',acaoEm:new Date().toISOString()}); f.acao='resolvido'; } }
      /* 17/12 13h21 ("se ele já está faturado tem que já puxar no diário"): caminhão que chega com a carga já "Faturada total" no Focco
         (faturamento antecipado) ganha o Faturado (e o Mix, se vazio) sozinho, com a hora da chegada. Quem desmarcar não é marcado de novo. */
      if(B.ger) for(const e of vs.filter(e=>!e.des&&!e.removido&&!ehDesc(e)&&e.cheg&&!(e.et||{}).fat&&!(e.et||{}).fim&&!e.fatFoccoNao)){
        const nums=[...new Set(agsVivosEnt(e).map(x=>x.carga).concat([e.carga]).map(c=>String(c||'').replace(/\D/g,'')).filter(Boolean))]; if(!nums.length) continue;
        if(!nums.every(n=>fatEst({carga:n})==='tot')) continue;
        const et=Object.assign({},e.et||{}), por=Object.assign({},e.etPor||{}); et.fat=e.cheg; por.fat='Focco (já faturado)'; if(juntos()&&!et.mix){ et.mix=e.cheg; por.mix='Focco (já faturado)'; }
        try{ await P.db().collection('bordo').doc(e._id).update({et,etPor:por}); e.et=et; e.etPor=por; }catch(er){ console.warn('[bordo] fat Focco',er); } }
    }catch(e){ console.warn('[bordo] sincroniza',e); } finally{ _sinc=false; } }

  /* ---------- peso (kg da descrição, como nos Agendamentos) ---------- */
  /* 19/12: peso por unidade do Focco (P.kgFoc, coluna Peso (kg) do Gerenciar cargas) primeiro; senão pela descrição */
  function kgItem(i){ try{ const f=P.kgFoc?P.kgFoc(i.cod||i.c||''):0; if(f>0) return f; }catch(e){} const m=String(i.desc||'').match(/(\d+(?:[.,]\d+)?)\s*(?:X\s*(\d+(?:[.,]\d+)?)\s*)?KG/i); if(!m) return 0; return (+m[1].replace(',','.'))*(m[2]?+m[2].replace(',','.'):1); }
  const qtdIt=i=>i.pend!=null?Math.max(0,+i.pend||0):Math.max(0,+i.qtd||0);
  const pesoAg=xs=>(Array.isArray(xs)?xs:[xs]).reduce((t,x)=>t+(x.itens||[]).reduce((s,i)=>s+qtdIt(i)*kgItem(i),0),0);
  /* 18/12 17h48 ("tem cargas que não estão puxando o peso"): o peso vinha só do PENDENTE dos itens do agendamento — agendamento sem itens
     (só a carga) ou com pendente zerado por faturar antes ficava "—". Com a carga lida do Focco, o peso e os paletes saem dos itens da carga
     (quantidade − cancelada); sem leitura, do agendamento como antes. k = chave para somar cada carga uma vez nos totais. */
  /* 18/12 17h55 ("o robô pode pegar o peso direto?"): o robô já lê o "Peso líquido da carga" (pl) e o bruto (pb) do Gerenciar cargas.
     Esse peso vale primeiro; a conta pelos itens fica para quando o robô não tem o peso. Mesma carga em duas empresas: a do agendamento. */
  /* 21/12 07h53: agendamento sem o nº da carga gravado (a TV mostra a carga achada pelos pedidos no Focco) também pega o peso dessa carga */
  const numsCargaAg=x=>{ if(x&&x.carga) return [String(x.carga)]; try{ const cg=cargaDoAg(x); if(cg&&cg.k!=='ag'&&cg.num) return String(cg.num).split(/\s*\+\s*/).filter(Boolean); }catch(e){} return []; };
  function pesoGer(x){ const ns=numsCargaAg(x); return ns.reduce((t,n)=>t+pesoGer1(x,n),0); }
  function pesoGer1(x,num){ try{ const C=(B.ger&&B.ger.cargas)||{}, z=String(num||'').replace(/\D/g,'').replace(/^0+/,''); if(!z) return 0;
      const kk=Object.keys(C).find(k=>k.replace(/\D/g,'').replace(/^0+/,'')===z); if(!kk) return 0; const vs=[C[kk]].concat(C[kk].outras||[]);
      const em=empCurta((x.empresa&&(x.empresa.nome||x.empresa.cod&&('Empresa '+x.empresa.cod)))||''); const v=vs.length>1&&em?(vs.find(c=>empCurta(c.emp)===em)||null):vs[0];
      const usa=v?[v]:vs; return usa.reduce((t,c)=>t+(+c.pl>0?+c.pl:+c.pb>0?+c.pb:0),0); }catch(e){ return 0; } }
  function pesoTvDe(x){ const r=pesoTvDe0(x), g=pesoGer(x); if(g>0) return {kg:g,pal:r.pal,k:'c'+numsCargaAg(x).map(n=>String(n).replace(/^0+(?=\d)/,'')).join('+'),ger:true}; return r; }
  function pesoTvDe0(x){ try{ const cg=x?cargaDoAg(x):null; if(cg&&cg.k!=='ag'){ const its=(cg.it()||[]).filter(i=>(+i.q||0)>0); if(its.length){
        const kg=its.reduce((t,i)=>t+(+i.q||0)*kgItem({desc:i.d||'',c:i.c}),0); let pal=0; try{ const r=P.agSomaItens?P.agSomaItens(its.map(i=>({c:i.c,d:i.d||'',un:i.un||'',q:+i.q||0}))):null; pal=r&&r.pal>0?r.pal:0; }catch(e){}
        if(kg>0||pal>0) return {kg,pal,k:'c'+(x.carga?String(x.carga):String(cg.num||x._id)).replace(/^0+(?=\d)/,'')}; } } }catch(e){}
    return {kg:pesoAg(x),pal:null,k:'a'+(x&&x._id)}; }
  /* 23/12 14h21 ("consegue colocar aqui o peso total do que foi carregado?"): peso dos caminhões de hoje já carregados (carregado ou finalizado).
     Por caminhão: pelos agendamentos ligados (mesmo peso da TV de Agendados); sem agendamento, pela carga do caminhão (peso do robô; senão, pelos itens).
     Cada carga conta uma vez. */
  function kgCarregado(es){ const vz=new Set(); let kg=0, sem=0;
    es.forEach(e=>{ let k0=kg; try{ const ags=agsVivosEnt(e); if(ags.length) ags.forEach(a=>{ const p=pesoTvDe(a); if(!vz.has(p.k)){ vz.add(p.k); kg+=p.kg||0; } });
      else { const cg=cargaDaEnt(e); if(cg){ const ns=String(cg.num||e.carga||'').split(/\s*\+\s*/).filter(Boolean), key='c'+ns.map(n=>n.replace(/^0+(?=\d)/,'')).join('+');
        if(!vz.has(key)){ vz.add(key); const g=ns.reduce((t,n)=>t+pesoGer1({},n),0); kg+=g>0?g:(cg.it()||[]).reduce((t,i)=>t+(+i.q||0)*kgItem({desc:i.d||'',c:i.c}),0); } else k0=-1; } } }catch(er){}
      if(k0>=0&&kg===k0) sem++; });
    return {kg,sem}; }
  const kgTvSoma=xs=>{ const vz=new Set(); return xs.reduce((t,x)=>{ const p=pesoTvDe(x); if(vz.has(p.k)) return t; vz.add(p.k); return t+p.kg; },0); };
  const fT=kg=>kg>=1000?(kg/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' t':Math.round(kg).toLocaleString('pt-BR')+' kg';
  function faltaAg(x){ try{ if(!P.agendResumo||!P.agendResumo.lido||!P.agendResumo.lido()) return null; const r=P.agendResumo.pedido(pedsDe(x)[0])||[]; const y=r.find(o=>o.id===x._id)||r[0]; return y?(y.falta||[]):null; }catch(e){ return null; } }

  /* ---------- formulário de chegada (portaria e escritório) ---------- */
  function formChegada(cel){ const F=B.f, er=F.err||{}, eB=id=>er.id===id?`<p class="bd-err" id="${id}-e" role="alert">${esc(er.t)}</p>`:'';
    const rs=repsAt(), rsel=repDe(F.repId);
    return `<div class="bd-form${cel?' cel':''}">
      ${F.prev?`<p class="bd-prev"><b>Já esteve aqui em ${esc(br(F.prev.dia))}.</b> Motorista, veículo e representante vieram da última vez. Confira e mude se precisar.</p>`:''}
      <div class="bd-f2"><label class="bd-lb">Placa<input id="bd-f-placa" class="bd-in bd-plin" maxlength="8" autocomplete="off" autocapitalize="characters" value="${esc(F.placa)}" placeholder="ABC1D23"${er.id==='bd-f-placa'?' aria-invalid="true"':''}></label>
        <label class="bd-lb">Motorista<input id="bd-f-mot" class="bd-in" maxlength="60" autocomplete="off" value="${esc(F.mot)}" placeholder="Nome do motorista"${er.id==='bd-f-mot'?' aria-invalid="true"':''}></label></div>${eB('bd-f-placa')}${eB('bd-f-mot')}
      <div class="bd-f2"><label class="bd-lb">Chegou às<input id="bd-f-hora" class="bd-in" inputmode="numeric" maxlength="5" autocomplete="off" value="${esc(F.hora||'')}" placeholder="agora (${esc(hm(new Date().toISOString()))})"${er.id==='bd-f-hora'?' aria-invalid="true"':''}></label>
        ${F.edit?'<p class="bd-hint" style="align-self:end">Corrija as horas abaixo. Campo vazio = etapa não marcada.</p>':'<p class="bd-hint" style="align-self:end">Deixe vazio para usar a hora de agora. Para lançar um caminhão que já veio, digite a hora em que ele chegou.</p>'}</div>${eB('bd-f-hora')}
      ${F.edit?`<div class="bd-f4">${ETAPAS.map(([k,n])=>`<label class="bd-lb">${k==='fim'?'Finalizado (saiu)':n}<input id="${ETID[k]}" class="bd-in" inputmode="numeric" maxlength="5" autocomplete="off" value="${esc((F.ets||{})[k]||'')}" placeholder="—"${er.id===ETID[k]?' aria-invalid="true"':''}></label>`).join('')}</div>${ETAPAS.map(([k])=>eB(ETID[k])).join('')}`:''}
      <label class="bd-lb">Cliente <small>(opcional)</small><input id="bd-f-cli" class="bd-in" maxlength="80" autocomplete="off" value="${esc(F.cli||'')}" placeholder="Nome do cliente (vem sozinho do pedido agendado)"></label>
      <label class="bd-lb">Observação <small>(opcional)</small><textarea id="bd-f-obs" class="bd-in" rows="2" maxlength="300" placeholder="Ex.: veio sem lona, motorista vai almoçar, carga parcial, chegou com outro caminhão">${esc(F.obs||'')}</textarea></label>
      ${(()=>{ const auto=!F.carga&&F.peds.length?((agsLocal(F.peds).find(x=>x.carga)||{}).carga||((focCargas(F.peds).filter(o=>!o.naoEnc)[0]||{}).num)||''):''; return `<label class="bd-lb">Carga <small>(digite o nº e aperte Enter: os pedidos entram sozinhos)</small><input id="bd-f-cg" class="bd-in bd-cgin" inputmode="numeric" autocomplete="off" value="${esc(F.carga||'')}" placeholder="${auto?esc(auto)+' (pelo pedido)':'Nº da carga do sistema'}"></label>`; })()}
      <div class="bd-lb">Pedidos<div class="bd-chips" id="bd-f-chips">${F.peds.map((p,i)=>`<span class="bd-chip">${esc(p)}<button type="button" data-act="bd-f-px" data-v="${i}" aria-label="Tirar o pedido ${esc(p)}">×</button></span>`).join('')}<input id="bd-f-ped" inputmode="numeric" autocomplete="off" placeholder="${F.peds.length?'mais pedidos…':'Digite ou cole os pedidos'}"></div>
        ${(()=>{ const fo=foraDe(F), outro=!!fo&&!FORA_ORIG.includes(fo)||F.fora===' '; return `<div class="bd-lb">Origem dos pedidos<div class="bd-seg bd-fora"><button type="button" data-act="bd-f-fora" data-v="" aria-pressed="${!fo&&F.fora!==' '}">Focco</button>${FORA_ORIG.map(o=>`<button type="button" data-act="bd-f-fora" data-v="${esc(o)}" aria-pressed="${fo===o}">${esc(o)}</button>`).join('')}<button type="button" data-act="bd-f-fora" data-v="*" aria-pressed="${outro}">Outro</button></div>${outro?`<input id="bd-f-fora-tx" class="bd-in" autocomplete="off" maxlength="40" value="${esc(fo)}" placeholder="Nome da empresa dos pedidos">`:''}</div>`; })()}
        ${foraDe(F)||F.fora===' '?'':`<label class="bd-lb">Pedidos do ${esc(F.fjOrig||'Nop Cimento')} nesta mesma carga <small>(opcional · quando o caminhão leva a carga do Focco e pedidos do Nop juntos)</small><input id="bd-f-fj" class="bd-in" inputmode="numeric" autocomplete="off" maxlength="200" value="${esc(F.fjPeds||'')}" placeholder="Nº dos pedidos do Nop Cimento, separados por vírgula"></label>`}
        ${F.cgEsc?`<div class="bd-cgesc"><b>A carga ${esc(F.cgEsc.num)} existe nas duas empresas. Qual é?</b>${F.cgEsc.cs.map((c,i)=>`<button type="button" class="bd-b0 sm" data-act="bd-f-cgesc" data-v="${i}">${esc(c.emp||'Empresa '+(i+1))} · pedido${c.peds.length>1?'s':''} ${esc(c.peds.join(', '))}${c.cli?' · '+esc(c.cli):''}</button>`).join('')}</div>`:''}
        ${F.info?`<p class="bd-info ${F.info.t}">${esc(F.info.x)}</p>`:'<p class="bd-hint">Enter ou vírgula separa os pedidos. Pode colar vários de uma vez.</p>'}</div>
      <div class="bd-lb">Representante
        ${rsel&&!F.repAbre?`<div class="bd-repsel"><span class="bd-rdot on" aria-hidden="true"></span><span class="bd-rst"><b>${esc(rsel.nome)}</b><small>${esc([rsel.reg,rsel.ct&&rsel.ct!==rsel.nome?'Contato: '+rsel.ct:''].filter(Boolean).join(' · '))}</small></span><button type="button" class="bd-b0 sm" data-act="bd-f-reptroca">Trocar</button></div>`
        :rs.length?`<div class="bd-replst"><input id="bd-f-repq" class="bd-repq" autocomplete="off" placeholder="Buscar representante" aria-label="Buscar representante">
          <div class="bd-reps" role="radiogroup" aria-label="Representante">${rs.map(r=>`<button type="button" class="bd-rep" role="radio" aria-checked="${r.id===F.repId}" data-act="bd-f-rep" data-v="${esc(r.id)}" data-b="${esc(norm(r.nome+' '+(r.reg||'')+' '+(r.ct||'')))}"><span class="bd-rdot" aria-hidden="true"></span><span class="bd-rn">${esc(r.nome)}</span><small>${esc(r.reg||'')}</small></button>`).join('')}</div></div>`
          :'<p class="bd-hint">Nenhum representante cadastrado (Agendamentos › Solicitações dos representantes › Representantes).</p>'}${rsel?'':''}</div>
      <fieldset class="bd-fs"><legend>Veículo</legend><div class="bd-seg">${VEICS.map(([k,n])=>`<button type="button" data-act="bd-f-veic" data-v="${k}" aria-pressed="${F.veic===k}">${esc(n)}</button>`).join('')}</div>${eB('bd-f-veic')}</fieldset>
      <fieldset class="bd-fs"><legend>Tipo</legend><div class="bd-seg two three"><button type="button" data-act="bd-f-tipo" data-v="carrega" aria-pressed="${F.tipo==='carrega'}">Carrega</button><button type="button" data-act="bd-f-tipo" data-v="pit" aria-pressed="${F.tipo==='pit'}">PIT</button><button type="button" data-act="bd-f-tipo" data-v="desc" aria-pressed="${F.tipo==='desc'}" title="Descarregamento de material (fornecedor): sem Mix, Faturado e Carregado">Descarga</button></div></fieldset>
      <div class="bd-facts">${F.edit?`<button type="button" class="bd-b0" data-act="bd-apaga" data-v="${esc(F.edit)}">Apagar registro</button>`:''}<button type="button" class="bd-b1 ok" data-act="bd-f-ok"${F.salvando?' disabled':''}>${F.salvando?'Gravando…':F.edit?'Salvar correção':'Registrar chegada · '+(hmOk(F.hora)?String(F.hora).trim().padStart(5,'0'):hm(new Date().toISOString()))}</button></div></div>`; }

  /* ---------- telas: Diário de bordo (escritório) ---------- */
  function linhasDia(){ return B.dia===B.diaLive?B.ent:(B.outro||[]); }
  async function lerOutro(d){ B.outro=null; P.render(); try{ const q=await P.db().collection('bordo').where('dia','==',d).limit(300).get(); if(B.dia===d){ B.outro=docs(q); P.render(); } }catch(e){ P.erro(e); } }
  function kpis(xs){ const vs=vivos(xs), pat=vs.filter(e=>estado(e).k==='pend'), fim=vs.filter(e=>estado(e).k==='fim'), des=vs.filter(e=>e.des);
    const tms=fim.map(patioMin).filter(n=>n!=null), med=tms.length?tms.reduce((a,b)=>a+b,0)/tms.length:null;
    const et={}; ETAPAS.forEach(([k])=>et[k]=[]); vs.forEach(e=>{ let prev=e.cheg; ETAPAS.forEach(([k])=>{ const t=(e.et||{})[k]; if(t&&prev){ et[k].push(Math.max(0,minDe(prev,t)-pausaMin(e,prev,t))); prev=t; } }); });
    const lenta=ETAPAS.map(([k,n])=>({k,n,m:et[k].length?et[k].reduce((a,b)=>a+b,0)/et[k].length:null})).filter(o=>o.m!=null).sort((a,b)=>b.m-a.m)[0];
    const espera=pat.map(e=>({e,s:estado(e)})).sort((a,b)=>b.s.min-a.s.min)[0];
    return {n:vs.length,pat,fim,des,med,lenta,espera}; }
  function celEtapa(e,k,st){ const t=(e.et||{})[k], po=(e.etPor||{})[k];
    if(e.des||(ehDesc(e)&&k!=='fim')) return `<td class="bd-et"><span class="bd-ex">—</span></td>`;
    if(t) return `<td class="bd-et"><button type="button" class="bd-ok" data-act="bd-et" data-v="${esc(e._id)}|${k}" title="${esc(ETN[k]+' por '+(po||'?')+' · tocar para desmarcar')}">${esc(hm(t))}</button></td>`;
    const ag=st.k==='pend'&&st.etapa===k;
    return `<td class="bd-et"><button type="button" class="${ag?(st.atr?'bd-atr':'bd-esp'):'bd-nx'}" data-act="bd-et" data-v="${esc(e._id)}|${k}" title="Marcar ${esc(ETN[k])} agora">${ag?`<span class="bd-etn">${esc(ETQ[k])}</span><small class="bd-ett">${st.atr?'⚠ ':''}${esc(dur(st.min))}</small>`:'marcar'}</button></td>`; }
  const ETQ={mix:'Mix pronto',fat:'Faturou',carr:'Carregou',fim:'Saiu'};
  /* 28/11/2026 ("melhorar os botões … para serem o mais funcional possível", layout aprovado no canvas):
     Próximo passo = um botão que muda (Chamar motorista → Entrou · carregando → Carregando desde…); Pedido = dois botões colados
     (o marcado fica colorido, tocar de novo desmarca); ⋯ = Motivo da demora, Desistiu, Corrigir (vermelho se passou do tempo sem motivo). */
  function acoesLinha(e,st){ const id=esc(e._id), w=pode();
    let px='';
    if(st.k==='fim') px=`<span class="bd-pxf ok">Saiu ${esc(hm(e.et.fim))}</span>`;
    else if(st.k==='des') px=`<span class="bd-pxf">Desistiu ${esc(hm(e.des.em))}</span>`;
    else if(e.entrou) px=`<span class="bd-pxs">Carregando desde ${esc(hm(e.entrou.em))}</span>${w?`<button type="button" class="bd-pxu" data-act="bd-entrou" data-v="${id}">desfazer entrada</button>`:''}`;
    else if(e.cham) px=w?`<button type="button" class="bd-px ent" data-act="bd-entrou" data-v="${id}">Entrou · carregando</button><button type="button" class="bd-pxu" data-act="bd-cham" data-v="${id}">Chamado ${esc(hm(e.cham.em))} · desfazer</button>`:`<span class="bd-pxs">Entrada liberada ${esc(hm(e.cham.em))}</span>`;
    else px=w?`<button type="button" class="bd-px" data-act="bd-cham" data-v="${id}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>Chamar motorista</button>`:`<span class="bd-pxf">Aguardando</span>`;
    const pd=st.k==='des'?'':w?`<div class="bd-seg2" role="group" aria-label="Situação do pedido"><button type="button" class="ok" aria-pressed="${e.pedSt==='ok'}" data-act="bd-ped" data-v="${id}|ok">${e.pedSt==='ok'?'✓ ':''}Pedido OK</button><button type="button" class="rep" aria-pressed="${e.pedSt==='rep'}" data-act="bd-ped" data-v="${id}|rep">Aguard. rep.</button><button type="button" class="fab" aria-pressed="${e.pedSt==='fab'}" data-act="bd-ped" data-v="${id}|fab">${e.pedSt==='fab'?'✓ ':''}Aguard. fábrica</button></div>`
      :`<span class="bd-pxf">${esc(e.pedSt==='ok'?'Pedido OK':e.pedSt==='rep'?'Aguardando representante':e.pedSt==='fab'?'Aguardando fábrica':'—')}</span>`;
    const alerta=st.k==='pend'&&st.atr&&!e.dem, aberto=B.menu===e._id;
    if(aberto) setTimeout(mnPos,0);
    const mn=w?`<div class="bd-mn"><button type="button" class="bd-mnb${alerta?' crit':''}" data-act="bd-mais" data-v="${id}" aria-expanded="${aberto}" aria-label="Mais ações${alerta?': falta o motivo da demora':''}">⋯</button>${aberto?`<div class="bd-mnl" role="menu">
        ${st.k!=='des'?`<button type="button" role="menuitem" class="${alerta?'crit':''}" data-act="bd-dem" data-v="${id}">${e.dem?'Motivo da demora ✓ (mudar)':alerta?'⚠ Motivo da demora':'Motivo da demora'}</button>`:''}
        ${st.k==='pend'?`<button type="button" role="menuitem" data-act="bd-pern" data-v="${id}">${st.pern?(e.pern?'🌙 Fica para '+esc(pernTxt(e))+' ✓ (desfazer)':'Carregar hoje (veio antes do dia)'):'🌙 Ficou para outro dia'}</button>`:''}
        ${st.k==='pend'?`<button type="button" role="menuitem" data-act="bd-des" data-v="${id}">Desistiu</button>`:''}
        ${cargaDaEnt(e)&&P.viewOk('agendamentos')?`<button type="button" role="menuitem" data-act="bd-cg" data-v="${id}">Abrir a ${esc(cargaDaEnt(e).t)}</button>`:''}
        <button type="button" role="menuitem" data-act="bd-ed" data-v="${id}">Corrigir</button></div>`:''}</div>`:'';
    return `<td class="bd-pxc">${px}</td><td class="bd-pdc">${pd}</td><td class="bd-mnc">${mn}</td>`; }
  /* 28/11/2026 · carga do Focco no diário: atendido e a hora real do carregamento (robô das cargas, pelo módulo Agendamentos) */
  function focDaEnt(e){ if(!P.agFoc) return null; const cg=e.carga||(agIdsDe(e).map(agDe).find(x=>x&&x.carga)||{}).carga; return cg?P.agFoc(cg,(e.peds||[]).length?{pedidos:e.peds}:null):null; }
  function focLinha(e){ const fj=fjTxt(e)?`<small class="bd-fo">+ pedidos ${esc(fjTxt(e))} (fora do Focco)</small>`:''; return focLinha0(e)+fj; }
  function focLinha0(e){ if(e.fora) return `<small class="bd-fo">${esc(e.fora)} · fora do Focco</small>`; const f=focDaEnt(e); if(!f) return ''; const pc=f.q?Math.round(f.at/f.q*100):0, et=e.et||{};
    const t=f.ok?'Focco: itens atendidos'+(f.okEm?' às '+hm(f.okEm):'')+(f.fat&&!/fatur/i.test(f.fat)?' · faturamento '+String(f.fat).toLowerCase():''):f.at>0?'Focco: carregando'+(f.iniEm?' desde '+hm(f.iniEm):'')+' · '+pc+'%':'Focco: carga '+f.num+' · nada atendido';
    return `<small class="bd-foc${f.ok?' ok':''}">${esc(t)}</small>${f.ok&&f.okEm&&!et.carr&&!e.des&&pode()?`<button type="button" class="bd-focb" data-act="bd-foccar" data-v="${esc(e._id)}" title="O Focco mostra todos os itens atendidos (expedidos) às ${esc(hm(f.okEm))}. Ainda não está marcado: toque para marcar Carregado com essa hora. Faturamento é outra coisa (Pendente = ainda não faturada).">Marcar Carregado · Focco atendeu às ${esc(hm(f.okEm))}</button>`:''}`; }
  function vDiario(){ iniciar(); if(!B.lido.dia) return '<section class="card"><div class="empty">Carregando o diário de bordo…</div></section>';
    const d=B.dia, xs=linhasDia(), live=d===B.diaLive; if(!live&&!B.outro) return topoDia(d)+'<section class="card"><div class="empty">Carregando o dia '+esc(br(d))+'…</div></section>';
    const K=kpis(xs), vs=ordena(vivos(xs)), f=B.filt;
    const rows=vs.filter(e=>{ const s=estado(e).k; return f==='todos'||(f==='patio'&&s==='pend')||(f==='fim'&&s==='fim')||(f==='des'&&s==='des'); });
    const kp=`<section class="bd-kpis" aria-label="Resumo do dia">
      <div><span>No pátio agora</span><b>${K.pat.length}</b><small>${K.espera?esc(K.espera.e.mot.split(' ')[0])+' esperando '+esc(ETN[K.espera.s.etapa].toLowerCase())+' há '+esc(dur(K.espera.s.min)):'ninguém esperando'}</small></div>
      <div><span>Finalizados</span><b class="ok">${K.fim.length}</b><small>de ${K.n} chegada${K.n===1?'':'s'}</small></div>
      <div><span>Desistentes</span><b class="mut">${K.des.length}</b><small>${K.des.length?esc(K.des.map(e=>e.des.motivo).slice(0,2).join(', ')):'nenhum'}</small></div>
      <div><span>Tempo médio no pátio</span><b>${esc(dur(K.med))}</b><small>da chegada ao finalizado</small></div>
      <div><span>Etapa mais lenta</span><b class="warn">${K.lenta?esc(K.lenta.n):'—'}</b><small>${K.lenta?esc(dur(K.lenta.m))+' em média':'sem etapas marcadas'}</small></div></section>`;
    const ch=(k,n,c)=>`<button type="button" class="bd-fc" data-act="bd-filt" data-v="${k}" aria-pressed="${f===k}">${n} <b>${c}</b></button>`;
    const linha=e=>{ const st=estado(e), pm=patioMin(e), cls=(st.k==='fim'?'fim':st.k==='des'?'des':st.pern?'bd-pn':st.atr?'atr':'')+(st.k==='pend'&&(e.et||{}).fat?' fat':'');
      return `<tr class="${cls}" data-b="${esc(norm([e.mot,e.cli,e.placa,e.repNome,(e.peds||[]).join(' '),e.obs||'',(e.dem||{}).motivo||'',(e.dem||{}).obs||''].join(' ')))}">
        <td class="bd-ord">${e.ord}</td>
        <td><b class="bd-nm">${esc(e.mot)}</b>${ficou(e)?`<span class="bd-ficou">Ficou de ${esc(br(ficou(e)))}</span>`:''}${st.pern?`<span class="bd-pern">🌙 Fica para ${esc(pernTxt(e))}</span>`:''}${entPrio(e)?'<span class="bd-prt">★ Prioridade</span>':''}<small>${esc(e.cli||'—')}${e.repNome?' · '+esc(e.repNome):''}</small>${(()=>{ const cg=cargaDaEnt(e); return cg&&P.viewOk('agendamentos')?`<button type="button" class="bd-lk bd-cgl" data-act="bd-cg" data-v="${esc(e._id)}" title="Abrir a carga nos Agendamentos">${esc(cg.t)} ↗</button>`:''; })()}${e.obs?`<small class="bd-obs" title="${esc(e.obs)}">Obs.: ${esc(e.obs)}</small>`:''}${e.dem?`<small class="bd-dem" title="${esc(e.dem.obs||'')}">Demora: ${esc(e.dem.motivo)}${e.dem.obs?' · '+esc(e.dem.obs):''}</small>`:''}</td>
        <td class="bd-frt">${freteSelo(freteDe(e))}</td>
        <td>${placaMini(e.placa)}<small>${esc(veicN(e.veic))}</small></td>
        <td class="bd-num">${esc(hm(e.cheg))}</td>
        ${ehDesc(e)?'<td><span class="bd-ag desc">Descarga</span>':(()=>{ const A=agEf(e), t=A.ant?'⏩ Antecipado para hoje · era '+antEra(A):agTxt(Object.assign({},e,{agKind:A.k,agData:A.d})), fe=A.k==='sem'?'':agEmDe(e), se=solEmDe(e); return `<td><span class="bd-ag ${A.k}${A.ant?' ant':''}">${esc(t)}</span>${se||fe?`<small>${esc([se?'solicitado em '+br(diaDe(se)):'',fe?'agendado em '+br(diaDe(fe)):''].filter(Boolean).join(' · '))}</small>`:''}`; })()}${(e.peds||[]).length?`<small>${esc((e.peds||[]).join(', '))}</small>`:''}${focLinha(e)}</td>
        <td><span class="bd-tp ${e.des?'des':e.tipo}">${e.des?'Desistente':tipoN(e)}</span>${e.des?`<small>${esc(e.des.motivo)}</small>`:''}</td>
        ${ETAPAS.map(([k])=>celEtapa(e,k,st)).join('')}
        <td class="bd-num bd-pt${st.atr?' atr':''}">${e.des?'saiu '+esc(hm(e.des.em)):esc(dur(pm))}</td>
        ${acoesLinha(e,st)}</tr>`; };
    const tab=vs.length?`<div class="bd-tw"><table class="bd-tab"><thead><tr><th>#</th><th>Motorista · cliente</th><th title="Tipo de frete da carga no Focco (CIF: a Colafix paga · FOB: o cliente paga)">Frete</th><th>Placa · veículo</th><th>Chegada</th><th>Agenda</th><th>Tipo</th>${ETAPAS.map(([,n])=>`<th>${n}</th>`).join('')}<th class="r">No pátio</th><th>Próximo passo</th><th>Pedido</th><th><span class="sr">Mais ações</span></th></tr></thead><tbody>${rows.map(linha).join('')||'<tr><td colspan="16" class="bd-vz">Nada neste filtro.</td></tr>'}</tbody></table></div>
      <p class="bd-leg">Toque na etapa para marcar a hora${juntos()?' (Faturado preenche o Mix se estiver vazio; Finalizado preenche o Carregado). Para mudar uma hora, use Corrigir':''}. Laranja: esperando agora, com o tempo · vermelho: passou do tempo combinado (${ETAPAS.map(([k,n])=>n.toLowerCase()+' '+lim(k)+' min').join(', ')}) · verde: finalizado · cinza: desistente.</p>`
      :`<div class="bd-vz2"><b>${live?'Nenhum caminhão chegou ainda hoje.':'Nenhum caminhão neste dia.'}</b><span>${live?'A portaria registra a chegada pelo celular, ou use "+ Registrar chegada".':''}</span></div>`;
    return topoDia(d)+(B.imp&&live?impHtml():'')+kp+`<section class="card bd-card"><div class="bd-bar"><h2>Fila ${live?'de hoje':'do dia'}</h2>${ch('todos','Todos',vs.length)}${ch('patio','No pátio',K.pat.length)}${ch('fim','Finalizados',K.fim.length)}${ch('des','Desistentes',K.des.length)}
      <label class="bd-busca"><span class="sr">Buscar</span><input id="bd-q" type="search" placeholder="Motorista, cliente, placa ou pedido" value="${esc(B.q||'')}"></label></div>${tab}</section>`+ovHtml(); }
  /* 27/11/2026 · trazer as linhas do dia do programa antigo (Diario de Bordo 1.0.14): colar o texto (copiado da tela ou de uma planilha)
     com ORDEM, MOTORISTA, HISTORICO, PLACA, CHEGADA, TIPO, MIX, FATURADO, CARREGADO, FINALIZADO, VEICULO — separado por tab, ";" ou "|".
     Só no dia de hoje; quem já está no painel (mesma placa e mesma hora de chegada) não repete. Desistente vira desistente. */
  function impLer(txt){ const out=[], VK=VEICS.map(v=>v[0]);
    String(txt||'').split(/\r?\n/).forEach(l=>{ if(!l.trim()) return; const c=l.split(/\t|;|\|/).map(x=>x.trim()); if(c.length<5) return; if(/^ordem$/i.test(c[0])||(/^motorista$/i.test(c[1]||'')&&!/\d/.test(c[0]))) return;
      const t=x=>{ const m=String(x||'').match(/^(\d{1,2}):(\d{2})/); return m?String(+m[1]).padStart(2,'0')+':'+m[2]:''; };
      const tipoT=String(c[5]||'').toUpperCase(), vRaw=String(c[10]||'').toUpperCase().replace(/\s+/g,'_'), veic=VK.includes(vRaw)?vRaw:(VK.find(k=>vRaw.startsWith(k))||'');
      const o={ord:+c[0]||0,mot:c[1]||'',cli:c[2]||'',placa:plN(c[3]||''),cheg:t(c[4]),tipo:/PIT/.test(tipoT)?'pit':'carrega',des:/DESIST/.test(tipoT),et:{mix:t(c[6]),fat:t(c[7]),carr:t(c[8]),fim:t(c[9])},veic,veicTxt:c[10]||''};
      if(o.mot&&o.cheg) out.push(o); }); return out; }
  function impHtml(){ const I=B.imp, L=I.lst, ja=o=>vivos(B.ent).some(e=>e.placa===o.placa&&hm(e.cheg)===o.cheg);
    return `<section class="card bd-nova"><h2>Trazer do programa antigo</h2><p class="bd-sub">Cole as linhas de hoje (Ordem, Motorista, Histórico, Placa, Chegada, Tipo, Mix, Faturado, Carregado, Finalizado, Veículo), uma por linha, separadas por tab ou ponto e vírgula. Quem já está no painel não repete.</p>
      <textarea id="bd-imp-txt" class="bd-in" rows="7" style="width:100%;font:inherit;font-size:13px">${esc(I.txt||'')}</textarea>
      <div class="bd-libb"><button type="button" class="bd-b0" data-act="bd-impver">Conferir</button><button type="button" class="bd-lk" data-act="bd-impx">Cancelar</button></div>
      ${L?(L.length?`<div class="bd-tw"><table class="bd-tab"><thead><tr><th>#</th><th>Motorista · cliente</th><th>Placa</th><th>Chegada</th><th>Tipo</th>${ETAPAS.map(([,n])=>`<th>${n}</th>`).join('')}<th>Veículo</th></tr></thead><tbody>${L.map(o=>`<tr${ja(o)?' style="opacity:.45"':''}><td>${o.ord||''}</td><td><b>${esc(o.mot)}</b><small>${esc(o.cli)}${ja(o)?' · já está no painel':''}</small></td><td>${esc(o.placa)}</td><td>${esc(o.cheg)}</td><td>${o.des?'Desistente':o.tipo==='pit'?'PIT':'Carrega'}</td>${ETAPAS.map(([k])=>`<td>${esc(o.et[k]||'')}</td>`).join('')}<td>${o.veic?esc(veicN(o.veic)):`<span class="bd-err">${esc(o.veicTxt||'?')}</span>`}</td></tr>`).join('')}</tbody></table></div>
        <div class="bd-libb"><button type="button" class="bd-b1" data-act="bd-impok"${I.salv?' disabled':''}>${I.salv?'Gravando…':'Trazer '+L.filter(o=>!ja(o)).length+' caminhões'}</button></div>`:'<p class="bd-err" role="alert">Não achei nenhuma linha. Confira se cada linha tem as colunas separadas por tab ou ponto e vírgula.</p>'):''}</section>`; }
  async function impGrava(){ const I=B.imp; if(!I||!I.lst||I.salv) return; if(!pode()) return P.toast('Seu acesso é só para ver.'); const dia=B.diaLive, agMs=Date.now()+60000;
    const ja=o=>vivos(B.ent).some(e=>e.placa===o.placa&&hm(e.cheg)===o.cheg); const xs=I.lst.filter(o=>!ja(o)&&new Date(isoDe(dia,o.cheg)).getTime()<=agMs); if(!xs.length){ P.toast('Nada novo para trazer.'); return; }
    I.salv=true; P.render(); let n=0;
    try{ for(const o of xs){ const cheg=isoDe(dia,o.cheg), et={}, por={}; ETAPAS.forEach(([k])=>{ if(o.et[k]){ et[k]=isoDe(dia,o.et[k]); por[k]='programa antigo'; } });
        const id='b'+dia.replace(/-/g,'')+'-'+novoId(); const des=o.des?{em:et.fat||et.mix||cheg,motivo:'Outro',obs:'Registrado no programa antigo',por:eu()}:null;
        const d={dia,ord:o.ord||99,placa:o.placa,mot:o.mot,veic:o.veic||'',tipo:o.tipo,peds:[],cli:o.cli,repId:'',repNome:'',agIds:[],agKind:'sem',agData:null,carga:'',cheg,horaDigitada:true,obs:'',et,etPor:por,al:{},des,por:S.uid,porN:eu(),criado:new Date().toISOString(),origem:'programa antigo'};
        await P.db().collection('bordo').doc(id).set(d); B.ent=B.ent.filter(e=>e._id!==id).concat([Object.assign({_id:id},d)]); n++; }
      await renumera(dia); B.imp=null; P.toast(n+' caminhões trazidos do programa antigo.'); }
    catch(e){ I.salv=false; P.erro(e); } P.render(); }
  function topoDia(d){ const live=d===B.diaLive, dt=new Date(d+'T12:00:00');
    return `<header class="bd-top"><div><p class="bd-eb"><button type="button" class="bd-dn" data-act="bd-dia" data-v="-1" aria-label="Dia anterior">‹</button>${esc(DSL[dt.getDay()])}, ${esc(br(d))}${live?' · hoje':''}<button type="button" class="bd-dn" data-act="bd-dia" data-v="1" aria-label="Próximo dia"${live?' disabled':''}>›</button>${live?'':'<button type="button" class="bd-lk" data-act="bd-dia" data-v="0">Voltar para hoje</button>'}</p><h1>Diário de bordo</h1>${P.agRobo?`<p class="bd-robo">${P.agRobo()}</p>`:''}</div>
      <div class="bd-ta">${adm()&&live&&!B.imp?'<button type="button" class="btn sec" data-act="bd-imp">Trazer do programa antigo</button>':''}<button type="button" class="btn sec" data-act="bd-ib" title="Quanto de cada item nas cargas dos caminhões de hoje">🔍 Itens das cargas</button><button type="button" class="btn sec" data-act="bd-csv">Planilha do dia</button>${P.viewOk('bordotv')?`<a class="btn sec" href="${esc(tvUrl())}" target="_blank" rel="noopener" title="Abre numa aba nova: arraste para o monitor e aperte F11">TV ↗</a>`:''}${pode()&&live?'<button type="button" class="btn" data-act="bd-nova">+ Registrar chegada</button>':''}</div></header>`; }
  function placaMini(p){ p=plN(p); return `<span class="bd-pl" aria-label="Placa ${esc(p)}">${esc(p)}</span>`; }
  function ovHtml(){ if(B.ib&&S.view!=='bordotv') return itemBuscaHtml(); const O=B.ov; if(!O) return '';
    if(O.f&&B.f) return `<div class="bd-ov" role="dialog" aria-modal="true" aria-label="${B.f.edit?'Corrigir registro':'Registrar chegada'}"><div class="bd-ovb"><div class="bd-ovh"><h2>${B.f.edit?'Corrigir registro':'Registrar chegada'}</h2><button type="button" class="bd-x" data-act="bd-ovx" aria-label="Fechar">×</button></div>${formChegada(false)}</div></div>`;
    if(O.dem){ const e=entDe(O.dem.id); if(!e) return ''; return `<div class="bd-ov" role="dialog" aria-modal="true" aria-label="Motivo da demora"><div class="bd-ovb sm">${demHtml(e)}</div></div>`; }
    if(O.des){ const e=entDe(O.des.id); if(!e) return ''; return `<div class="bd-ov" role="dialog" aria-modal="true" aria-label="Marcar desistente"><div class="bd-ovb sm">${desHtml(e)}</div></div>`; }
    if(O.email) return `<div class="bd-ov" role="dialog" aria-modal="true" aria-label="Colar email"><div class="bd-ovb"><div class="bd-ovh"><h2>Colar o email do representante</h2><button type="button" class="bd-x" data-act="bd-ovx" aria-label="Fechar">×</button></div>
      <p class="bd-hint">Copie o email inteiro no Outlook (Ctrl+A, Ctrl+C) e cole aqui. O painel acha os pedidos, o representante, o cliente e a hora do email.</p><textarea id="bd-em-tx" class="bd-ta2" rows="10" placeholder="Cole o email aqui"></textarea><div class="bd-facts"><button type="button" class="bd-b1" data-act="bd-em-ok">Ler o email</button></div></div></div>`;
    return ''; }
  /* 27/11/2026 · motivo da demora (a expedição marca e pode colar uma observação) */
  const DEMS=['Aguardando produção','Falta de material','Aguardando liberação financeira','Aguardando nota fiscal','Fila de carregamento','Falta de pessoal','Veículo inadequado','Ajuste no pedido / carga parcial','Problema no sistema','Outro'];
  function demHtml(e){ const D=B.ov.dem, st=estado(e);
    return `<div class="bd-ovh"><div><h2>Motivo da demora</h2><p class="bd-sub">Nº ${e.ord} · ${esc(e.mot)} · ${esc(e.placa)} · chegou ${esc(hm(e.cheg))} · ${esc(dur(patioMin(e)))} no pátio${st.k==='pend'&&st.etapa?' · esperando '+esc(ETN[st.etapa].toLowerCase()):''}</p></div><button type="button" class="bd-x" data-act="bd-ovx" aria-label="Fechar">×</button></div>
      <fieldset class="bd-fs"><legend>Por que está demorando?</legend><div class="bd-mots" role="radiogroup">${DEMS.map(m=>`<button type="button" class="bd-rep" role="radio" aria-checked="${D.motivo===m}" data-act="bd-demm" data-v="${esc(m)}"><span class="bd-rdot" aria-hidden="true"></span><span class="bd-rn">${esc(m)}</span></button>`).join('')}</div></fieldset>
      <label class="bd-lb">Observação <small>(pode colar um texto)</small><textarea id="bd-dem-obs" class="bd-in" rows="4" maxlength="600" placeholder="Ex.: aguardando o lote 5012 da Linha 1; financeiro liberou às 14h">${esc(D.obs||'')}</textarea></label>
      ${D.err?`<p class="bd-err" role="alert">${esc(D.err)}</p>`:''}
      <div class="bd-facts">${e.dem?`<button type="button" class="bd-lk" data-act="bd-demx" data-v="${esc(e._id)}">Apagar o motivo</button>`:''}<button type="button" class="bd-b0" data-act="bd-ovx">Voltar</button><button type="button" class="bd-b1" data-act="bd-demok" data-v="${esc(e._id)}">Salvar</button></div>`; }
  function desHtml(e){ const D=B.ov.des;
    return `<div class="bd-ovh"><div><h2>Marcar como desistente</h2><p class="bd-sub">${esc(e.mot)} · ${esc(e.placa)} · chegou ${esc(hm(e.cheg))} · ${esc(dur(patioMin(e)))} no pátio</p></div><button type="button" class="bd-x" data-act="bd-ovx" aria-label="Fechar">×</button></div>
      <fieldset class="bd-fs"><legend>Por que ele foi embora?</legend><div class="bd-mots" role="radiogroup">${MOTIVOS.map(m=>`<button type="button" class="bd-rep" role="radio" aria-checked="${D.motivo===m}" data-act="bd-dmot" data-v="${esc(m)}"><span class="bd-rdot" aria-hidden="true"></span><span class="bd-rn">${esc(m)}</span></button>`).join('')}</div></fieldset>
      <label class="bd-lb">Observação <small>opcional</small><input id="bd-dobs" class="bd-in" maxlength="200" value="${esc(D.obs||'')}" placeholder="Ex.: esperou o mix e não liberou"></label>${D.err?`<p class="bd-err" role="alert">${esc(D.err)}</p>`:''}
      <div class="bd-facts"><button type="button" class="bd-b0" data-act="bd-ovx">Voltar</button><button type="button" class="bd-b1 mut" data-act="bd-dok" data-v="${esc(e._id)}">Marcar desistente</button></div>`; }
  function csvDia(){ const xs=ordena(vivos(linhasDia())); if(!xs.length) return P.toast('Nada neste dia.');
    const L=[['Ordem','Motorista','Cliente','Representante','Pedidos','Placa','Veículo','Chegada','Agenda','Tipo','Mix','Faturado','Carregado','Finalizado','No pátio (min)','Desistente','Motivo','Observação','Motivo da demora','Obs. da demora']].concat(xs.map(e=>[e.ord,e.mot,e.cli,e.repNome,(e.peds||[]).join(' ')+(e.fora?' ('+e.fora+')':'')+(fjTxt(e)?' + '+fjTxt(e):''),e.placa,veicN(e.veic),hm(e.cheg),agTxt(e),tipoN(e)].concat(ETAPAS.map(([k])=>hm((e.et||{})[k]))).concat([patioMin(e),e.des?hm(e.des.em):'',e.des?e.des.motivo:'',e.obs||'',(e.dem||{}).motivo||'',(e.dem||{}).obs||''])));
    baixar('diario-de-bordo-'+B.dia+'.csv',L); }
  function baixar(nome,L){ const t='﻿'+L.map(r=>r.map(c=>{ c=c==null?'':String(c); return /[;"\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c; }).join(';')).join('\r\n');
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'})); a.download=nome; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }

  /* ---------- tela da TV (aba Diário de bordo + aba Agendados, trocam sozinhas) ---------- */
  const tvSolo=()=>{ try{ const A=S.acs; if(!A||!A.pronto||S.view!=='bordotv') return false; if(B.tv.cheia) return true; if(/[?&]tv=bordo\b/.test(location.search)) return true; return (A.doc||{}).perfil==='tvbordo'; }catch(e){ return false; } };
  const segTV=()=>Math.max(10,+B.cfg.tvSeg||30);
  /* 02/12/2026 ("tem que ter uma coluna carga e quando apertar nela apareça os itens"): janela grande com os itens da carga na TV */
  function tvItensHtml(){ const I=B.tv.itens; if(!I) return ''; const so=I.sol?solDe(I.id):null, e=I.ag||I.sol?null:entDe(I.id), xa=I.ag?agDe(I.id):null, cg=I.sol?cargaDoSol(so):I.ag?cargaDoAg(xa):(e&&cargaDaEnt(e)); if(!cg){ B.tv.itens=null; return ''; }
    const sub=I.sol?[so.cli||'',so.repNome||'',(so.peds||[]).join(' · '),cg.emp||''].filter(Boolean).join(' · '):I.ag?[cg.cli||xa.cliente||'',xa.data?dsem(xa.data)+' '+br(xa.data)+(xa.hora?' às '+xa.hora:''):'',veicN(xa.veiculo)||'',cg.emp||''].filter(Boolean).join(' · '):'Nº '+e.ord+' · '+e.mot+' · '+e.placa+(cg.cli?' · '+cg.cli:'');
    /* 16/12 17h15 ("acho mais prático ser aqui em itens e eu poder marcar o dia aqui quando aperto Ver itens"): na janela de itens da
       solicitação ou do agendamento, o estoque já agendado/livre por item e um campo para marcar o dia (e a hora) ali mesmo */
    let cx=null, dia='', hora='', barra='';
    if(so||xa){ const hj=hoje(), ax=so?agsLocal(so.peds).find(x=>x.carga):xa, fc=so?focCargas(so.peds||[]).find(o=>!o.naoEnc&&o.num):null;
      const key=ax?cgKey(ax):fc?'c'+String(fc.num).replace(/\D/g,'').replace(/^0+/,''):so?'s'+so._id:'';
      const d0=so?(so.lib&&so.lib.dia)||'':xa.status==='agendado'||xa.status==='aguardando'?xa.data||'':'', h0=so?(so.lib&&so.lib.hora)||'':xa.hora||'';
      dia=I.dia!=null?I.dia:d0; hora=I.hora!=null?I.hora:h0; cx={key,ord:dia?(dia<hj?hj:dia)+' '+(hora||'99:99'):''};
      const podeMarcar=I.quadro&&pode()&&(so?!so.carregado&&so.st!=='cancelado':xa.status==='aguardando'||xa.status==='agendado');
      /* 17/12 14h07 ("deixar claro aqui o dia que foi pedido para carregar e pra quando querem carregar") */
      const sp=so||B.sol.find(z=>(z.lib||{}).agId===(xa&&xa._id))||(xa?solDosPeds(pedsDe(xa)):null), pe0=sp?sp.recebido:(xa&&((xa.hist||[])[0]||{}).em)||'';
      const qd=sp&&sp.quer&&sp.quer.dia?sp.quer:null, pz=sp&&sp.prazoCarr?String(sp.prazoCarr).slice(0,10):'';
      const ori=sp?(sp.origem==='link'?'pelo link do representante':sp.origem==='email'?'por e-mail':sp.origem==='focco'?'pelo faturamento (carga do Focco)':sp.origem==='login'?'pelo login do representante':'pelo painel'):'';
      const info=pe0||qd?`<div class="bd-itped">${pe0?`<span><small>Pedido em</small><b>${esc(dsem(diaDe(pe0))+' '+br(diaDe(pe0))+' '+hm(pe0))}</b>${ori?`<small>${esc(ori)}${sp&&sp.repNome?' · '+esc(sp.repNome):''}</small>`:''}</span>`:''}${qd?`<span class="q"><small>Querem carregar</small><b>${esc(dsem(qd.dia)+' '+br(qd.dia)+(qd.turno?' · '+qd.turno:'')+(qd.hora?' · '+qd.hora:''))}</b></span>`:''}${pz?`<span><small>Prazo para carregar</small><b>até ${esc(dsem(pz)+' '+br(pz))}</b></span>`:''}</div>`:'';
      if(!podeMarcar&&info) barra=`<div class="bd-itdia">${info}</div>`;
      if(podeMarcar) barra=`<div class="bd-itdia">${info}<b>${d0?'Dia marcado: '+esc(dsem(d0)+' '+br(d0)+(h0?' às '+h0:''))+' · mudar para':'Marcar o dia'}</b>
        <label>Dia <input type="date" id="bd-itd-dia" value="${esc(dia)}"${diaLivre()?'':` min="${esc(hj)}"`}></label><label>Hora <input type="time" id="bd-itd-hora" value="${esc(hora)}"></label>${so?`<label>Veículo <select id="bd-itd-veic"><option value="">—</option>${VEICS.map(([k,n])=>`<option value="${k}"${((I.veic!=null?I.veic:(so.lib&&so.lib.veic)||so.veic)||'')===k?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}
        <button type="button" class="bd-b1 sm" data-act="bd-itdok"${dia&&!(dia===d0&&hora===h0)?'':' disabled'}>${d0?'Mudar o dia':'Confirmar o dia'}</button>${I.err?`<span class="bd-err" role="alert">${esc(I.err)}</span>`:''}
        <span class="bd-itdn">${dia?'A coluna "Já agendado" conta as cargas confirmadas antes de '+esc(dsem(dia)+' '+br(dia)+(hora?' '+hora:'')):'Sem dia: "Já agendado" conta todas as cargas confirmadas'} (sem o já faturado).</span></div>`; }
    return itensCorpo(cg,sub,!!I.sol,cx,barra); }
  /* marcar o dia pela janela de itens */
  async function itdOk(){ const I=B.tv.itens; if(!I) return; const g=id=>(document.getElementById(id)||{}).value||''; const dia=g('bd-itd-dia'), hora=g('bd-itd-hora'), veic=g('bd-itd-veic');
    if(!dia){ I.err='Escolha o dia.'; P.render(); return; } if(dia<hoje()&&!diaLivre()){ I.err='O dia já passou.'; P.render(); return; } I.err='';
    try{ if(I.sol){ if(await liberar(I.id,{dia,hora,veic})==='nao'){ I.err=confMsg(); P.render(); return; } P.toast('Dia marcado: '+dsem(dia)+' '+br(dia)+(hora?' às '+hora:'')+'. A resposta ao representante está em "Copiar resposta".'); }
      else if(I.ag){ const x=agDe(I.id); if(!x) return; if(!(x.status==='agendado'&&x.data)&&!confirma()){ I.err=confMsg(); P.render(); return; } const agora=new Date().toISOString(), o={data:dia,status:'agendado',aberto:true}; if(hora) o.hora=hora;
        if(x.status==='agendado'&&x.data&&x.data!==dia){ const an=dia<x.data; o.reag=(x.reag||[]).concat([Object.assign({de:x.data,para:dia,motivo:'',em:agora,por:eu()},an?{ant:true}:{})]).slice(-20); if(an) o.antecip=(x.antecip||[]).concat([{de:x.data,em:agora,por:eu()}]).slice(-10); }
        await gravaAg(x,o,(x.status==='agendado'&&x.data?'Dia mudado de '+br(x.data)+' para ':'Agendado para ')+br(dia)+(hora?' às '+hora:'')+' (janela de itens)'); Object.assign(x,o); P.toast('Carga marcada para '+dsem(dia)+' '+br(dia)+(hora?' às '+hora:'')+'.'); }
      I.dia=null; I.hora=null; I.veic=null; }catch(e){ P.erro(e); } P.render(); }
  /* 03/12: lista dos clientes do caminhão (o +N da TV do diário) */
  function tvCliHtml(){ const C=B.tv.cli; if(!C) return ''; const e=entDe(C.id); if(!e){ B.tv.cli=null; return ''; } const cl=String(e.cli||'').split(/\s*\/\s*/).filter(Boolean), cg=cargaDaEnt(e);
    return `<div class="bd-tvit" role="dialog" aria-modal="true" aria-label="Clientes" data-act="bd-tvitx"><div class="bd-tvitb bd-tvclb" data-act="bd-tvitin">
      <div class="bd-tvith"><div><span class="bd-tvitk">${cl.length} clientes</span><b>${esc(e.mot)}</b><span>${esc('Nº '+e.ord+' · '+e.placa+(cg&&cg.num?' · carga '+cg.num:''))}</span></div><button type="button" class="bd-tvitc" data-act="bd-tvitx" aria-label="Fechar">✕ Fechar</button></div>
      <ol class="bd-tvcl">${cl.map(c=>`<li>${esc(c)}</li>`).join('')}</ol>${cg?`<p><button type="button" class="bd-tvcgb" data-act="bd-tvit" data-v="${esc(e._id)}">Ver os itens da carga</button></p>`:''}
      <p class="bd-tvitn">Fecha sozinha em 1 minuto · toque fora para fechar · arraste pela barra do título para ver atrás</p></div></div>`; }
  function itensCorpo(cg,sub,fora,cx,barra){ const comp=!!(cx&&estMapa());
    let its=[]; try{ its=typeof cg.it==='function'?cg.it()||[]:[]; }catch(er){ console.warn('[bordo] itens da carga',er); }
    /* 03/12 noite: carga com pedidos nas duas empresas → uma linha por material e empresa, coluna Empresa e o resumo de cada uma */
    const empsI=[...new Set(its.map(i=>i.emp).filter(Boolean))], multi=empsI.length>1;
    const tot={}; its.forEach(i=>{ const k=String(i.c||i.d).toUpperCase()+(multi?'|'+(i.emp||''):''); const t=tot[k]||(tot[k]={c:i.c,d:i.d,un:i.un,emp:i.emp||'',q:0,at:0,peds:new Set(),fatd:true}); if(!i.fatd) t.fatd=false; t.q+=i.q; t.at+=i.at||0; if(i.ped) t.peds.add(i.ped); });
    const ls=Object.values(tot).sort((a,b)=>String(a.emp).localeCompare(String(b.emp))||String(a.c).localeCompare(String(b.c))), S_=P.agSomaItens?P.agSomaItens(ls.map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))):null;
    const n=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?2:d}), un={}; ls.forEach(i=>{ const u=(i.un||'un').toUpperCase(); un[u]=(un[u]||0)+i.q; });
    const sc=un.SC||0, outras=Object.entries(un).filter(([u])=>u!=='SC'), pal=S_&&S_.pal>0?S_.pal:0, semPal=S_?S_.semPal.length:0, kg=S_?S_.kg:0;
    let pf=0, solto=0; ls.forEach(i=>{ const pp=S_&&S_.porCod[String(i.c).toUpperCase()]; if(pp>0){ const z=palSc(i.q,i.q/pp,i.un); pf+=z.f; if(String(i.un||'').toUpperCase()==='SC') solto+=z.r; } else if(String(i.un||'').toUpperCase()==='SC') solto+=i.q; });
    const chip=(v,r,c)=>`<div class="bd-tvchip${c?' '+c:''}"><b>${v}</b><span>${r}</span></div>`;
    const ppDe=c=>{ const S1=P.agSomaItens?P.agSomaItens(ls.filter(i=>String(i.c).toUpperCase()===String(c).toUpperCase()).map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))):null, t=ls.filter(i=>String(i.c).toUpperCase()===String(c).toUpperCase()).reduce((a,i)=>a+i.q,0), pl=S1&&S1.porCod[String(c).toUpperCase()]; return pl>0?t/pl:0; };
    const zDe=i=>{ const por=ppDe(i.c); return por>0?palSc(i.q,por,i.un):null; };
    if(multi){ pf=0; solto=0; ls.forEach(i=>{ const z=zDe(i), sc_=String(i.un||'').toUpperCase()==='SC'; if(z){ pf+=z.f; if(sc_) solto+=z.r; } else if(sc_) solto+=i.q; }); }
    const resEmp=multi?`<div class="bd-totemp">${empsI.map(em=>{ let f=0,r=0,k=0; ls.filter(i=>i.emp===em).forEach(i=>{ const z=zDe(i); if(z){ f+=z.f; if(String(i.un||'').toUpperCase()==='SC') r+=z.r; } else if(String(i.un||'').toUpperCase()==='SC') r+=i.q; k++; }); return `<span class="bd-tvemp ${/fixcol/i.test(em)?'fx':'cf'}">${esc(em)}</span> <b>${f}</b> palete${f===1?'':'s'} fechado${f===1?'':'s'}${r?' + '+n(r,0)+' sc soltos':''} · ${k} ite${k===1?'m':'ns'}`; }).join('<i></i>')}</div>`:'';
    return `<div class="bd-tvit${fora?' fora':''}" role="dialog" aria-modal="true" aria-label="Itens da carga" data-act="bd-tvitx"><div class="bd-tvitb" data-act="bd-tvitin">
      <div class="bd-tvith"><div><span class="bd-tvitk">${cg.k==='foc'?'Carga do Focco':'Carga'}</span><b>${esc(cg.num?String(cg.num).replace(/^0+(?=\d)/,''):cg.t)}${cpBt(cg.num)}${(()=>{ const es=[...new Set((cg.emps&&cg.emps.length?cg.emps:String(cg.emp||'').split(' + ')).concat(empsI).filter(Boolean))]; return es.length?` <span class="bd-tvitemp">${es.map(x=>`<em class="${/fixcol/i.test(x)?'fx':/colafix/i.test(x)?'cf':''}">${esc(x)}</em>`).join('')}</span>`:''; })()}</b><span>${esc(sub)}</span></div><button type="button" class="bd-tvitc" data-act="bd-tvitx" aria-label="Fechar">✕ Fechar</button></div>
      ${barra||''}<div class="bd-tvchips">${chip(pal?String(pf):'—','paletes fechados','pal')}${chip(n(solto,0),'sacos soltos','sc')}${chip(n(sc,0),'sacos no total')}${pal?chip(n(pal),'paletes (com os soltos)'):''}${outras.map(([u,q])=>chip(n(q,0),esc(u.toLowerCase()))).join('')}${kg?chip(n(kg/1000,1)+' t','peso'):''}${chip(ls.length,'ite'+(ls.length===1?'m':'ns'))}</div>
      ${semPal?`<p class="bd-tvitw">${semPal} ite${semPal>1?'ns':'m'} sem palete cadastrado: o total de paletes não inclui ${semPal>1?'esses itens':'esse item'}.</p>`:''}
      ${resEmp}${ls.length?`<table class="bd-tvitt"><thead><tr>${multi?'<th class="l">Empresa</th>':''}<th>Código</th><th class="l">Produto</th><th>Quantidade</th><th>Paletes fechados</th><th>Soltos</th>${cg.k==='foc'?'<th>Já atendido</th>':''}${estMapa()?'<th title="Estoque no Focco (almoxarifado da expedição)">Estoque</th>':''}${comp?'<th title="Cargas já confirmadas, ainda não carregadas, sem o já faturado'+(cx.ord?', antes do dia escolhido':'')+'">Já agendado</th><th title="Estoque − já agendado">Livre</th>':''}<th class="l">Pedido</th></tr></thead><tbody>${ls.map(i=>{ return `<tr>${multi?`<td class="l"><span class="bd-tvemp ${/fixcol/i.test(i.emp)?'fx':'cf'}">${esc(i.emp||'—')}</span></td>`:''}<td class="b cd">${esc(i.c)}</td><td class="l">${esc(i.d)}</td><td class="b">${n(i.q)} <small>${esc(i.un)}</small></td>${(()=>{ const z=zDe(i); return z?`<td class="b">${z.f||'—'}</td><td>${z.r?n(z.r)+' <small>'+esc(i.un)+'</small>':'—'}</td>`:'<td>—</td><td>—</td>'; })()}${cg.k==='foc'?`<td>${i.at?n(i.at):'—'}</td>`:''}${estMapa()?`<td class="bd-estc">${i.fatd?'<span class="bd-est fat" title="Já faturado: o estoque já foi baixado no Focco">faturado</span>':estCel(i.emp,i.c,i.q,i.un,false)+(()=>{ const v=estDe(i.emp,i.c); return estOutra(i.emp,i.c,v==null?0:Math.max(0,i.q-(i.at||0)-v)); })()}</td>`:''}${comp?(()=>{ const em=empCurta(i.emp||cg.emp||''), v=estDe(em,i.c); if(i.fatd||v==null) return '<td class="bd-compc">—</td><td class="bd-compc">—</td>';
        const cp=compDe(em,String(i.c).toUpperCase(),cx), lv=v-cp.q, pd=Math.max(0,i.q-(i.at||0)), f=pd>lv+0.0001, nf=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
        return `<td class="bd-compc">${cp.q?`${nf(cp.q)}<small>${cp.n} carga${cp.n===1?'':'s'}</small>`:'—'}</td><td class="bd-compc lv${f?' f':''}">${nf(Math.max(0,lv))}${f?`<small>faltam ${nf(pd-Math.max(0,lv))}</small>`:'<small>✓</small>'}</td>`; })():''}<td class="l ps">${esc([...i.peds].join(', '))}</td></tr>`; }).join('')}</tbody></table>`:`<p class="bd-tvvz">${cg.k==='ag'?'Sem itens: o agendamento ainda não tem o PDF do pedido e a carga ainda não chegou do Focco.':'Sem itens: a carga ainda não tem os itens do Focco.'}</p>`}
      <p class="bd-tvitn">Arraste pela barra do título para ver atrás · dois cliques no título voltam para o meio</p></div></div>`; }
  /* 02/12/2026 ("um botão com totais do dia para ver quanto de cada material"): soma os itens de todas as cargas agendadas do dia
     (itens do agendamento; sem itens, os da carga do Focco), com paletes fechados e sacos soltos por material e em quantas cargas aparece */
  /* 03/12 ("essas buscas tem que separar o que já foi e o que ainda não foi"): carga que já carregou = agendamento "carregado"
     ou o caminhão dela já marcou Carregado/Finalizado no diário */
  /* 03/12 noite ("esses que ficaram hoje vão para amanhã né?"): não mudam de dia sozinhos (a data só muda reagendando, com o motivo);
     até alguém reagendar, o agendamento que não veio (de até 7 dias atrás, sem caminhão no diário) aparece no Hoje como "ficou de dd/mm" e conta no que falta */
  const diaMenos=(d,n)=>{ const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()-n); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
  const entLig=x=>vivos(B.ent||[]).find(e=>agIdsDe(e).includes(x._id)||(e.peds||[]).some(p=>pedsDe(x).includes(p)));
  const ficouAg=x=>{ const h=B.diaLive; return !!(h&&x.status==='agendado'&&x.aberto!==false&&!x.chegou&&x.data&&x.data<h&&x.data>=diaMenos(h,7)&&!entLig(x)); };
  const jaFoi=x=>{ if(x.status==='carregado') return true; const e=vivos(B.ent||[]).find(e=>agIdsDe(e).includes(x._id)||(e.peds||[]).some(p=>pedsDe(x).includes(p))); return !!(e&&e.et&&(e.et.carr||e.et.fim)); };
  function totDia(d,ver){ const h0=B.diaLive, ds=d==='prox'?[h0,proxUtil(h0,1),proxUtil(h0,2)]:[d], vis=new Set(), base=(B.ag||[]).concat(B.agD||[]).filter(x=>!vis.has(x._id)&&vis.add(x._id)), todos=base.filter(x=>(ds.includes(x.data)&&(x.status==='agendado'||x.status==='carregado'))||(ds.includes(h0)&&ficouAg(x))), vistos=new Set(), it={}; let nC=0, semIt=0, nFoi=0, nFal=0;
    const vk=new Set(); todos.forEach(x=>{ const k=x.carga?'c'+x.carga:'a'+x._id; if(vk.has(k)) return; vk.add(k); if(jaFoi(x)) nFoi++; else nFal++; });
    /* 17/12 16h58 ("esse PDF não está batendo com a realidade, está puxando os caminhões que ficaram para amanhã"): hoje, sem os caminhões em pernoite */
    const pernX=x=>{ if(d!==h0||ver==='foi') return false; const en=entLig(x); return !!(en&&emPern(en)); }, nPern=new Set(todos.filter(pernX).map(x=>x.carga?'c'+x.carga:'a'+x._id)).size;
    const xs=todos.filter(x=>(ver==='tudo'||(ver==='foi'?jaFoi(x):!jaFoi(x)))&&!pernX(x));
    xs.forEach(x=>{ const k=x.carga?'c'+x.carga:'a'+x._id; if(vistos.has(k)) return; vistos.add(k); const cg=cargaDoAg(x), its=cg?cg.it():[]; nC++; if(!its.length){ semIt++; return; }
      its.forEach(i=>{ const c=String(i.c||i.d).toUpperCase(), o=it[c]||(it[c]={c:i.c,d:i.d,un:i.un,q:0,cs:new Set(),pe:{}}); o.q+=i.q; o.cs.add(cg.num||x.cliente||x._id); const em=i.emp||cg.emp||'Sem empresa'; o.pe[em]=(o.pe[em]||0)+i.q; if(!i.fatd){ o.pef=o.pef||{}; o.pef[em]=(o.pef[em]||0)+i.q; }
        const en=entLig(x); (o.det||(o.det=[])).push({num:String(cg.num||x.carga||'').replace(/^0+(?=\d)/,''),emp:em,q:i.q,un:i.un,ped:i.ped||'',cli:i.cli||x.cliente||cg.cli||'',mot:en?en.mot:(x.motorista||''),ord:en?en.ord:'',placa:en?en.placa:(x.placa||''),dia:x.data||''}); }); });
    return {nC,semIt,nFoi,nFal:Math.max(0,nFal-nPern),nFic:todos.filter(ficouAg).length,nPern,ls:Object.values(it).sort((a,b)=>b.q-a.q)}; }
  /* 04/12/2026 ("nos Totais do dia, nessa aba considerar só os caminhões que estão aí, e no Agendados só os agendados"):
     aberto na aba Diário de bordo, soma as cargas dos caminhões da lista (falta = ainda não carregou · já carregou = Carregado ou Finalizado);
     aberto na aba Agendados, continua somando os agendamentos do dia (totDia). Descarga e desistente não entram. */
  function totPatio(ver){ const v0=vivos(B.ent||[]).filter(e=>!e.des&&!ehDesc(e)), nPern=v0.filter(e=>emPern(e)).length, vs=v0.filter(e=>!emPern(e)) /* 17/12: pernoite (ficou para amanhã) fora */, foi=e=>!!((e.et||{}).carr||(e.et||{}).fim), vistos=new Set(), it={}; let nC=0, semIt=0;
    const nFoi=vs.filter(foi).length, nFal=vs.length-nFoi;
    vs.filter(e=>ver==='tudo'||(ver==='foi'?foi(e):!foi(e))).forEach(e=>{ nC++; const cg=cargaDaEnt(e); if(!cg){ semIt++; return; } const k=(cg.k||'')+'|'+(cg.num||e._id); if(vistos.has(k)) return; vistos.add(k);
      let its=[]; try{ its=cg.it()||[]; }catch(er){} if(!its.length){ semIt++; return; }
      its.forEach(i=>{ const c=String(i.c||i.d).toUpperCase(), o=it[c]||(it[c]={c:i.c,d:i.d,un:i.un,q:0,cs:new Set(),pe:{}}); o.q+=i.q; o.cs.add(String(cg.num||e.mot).replace(/^0+(?=\d)/,'')); const em=i.emp||cg.emp||'Sem empresa'; o.pe[em]=(o.pe[em]||0)+i.q; if(!i.fatd){ o.pef=o.pef||{}; o.pef[em]=(o.pef[em]||0)+i.q; }
        (o.det||(o.det=[])).push({num:String(cg.num||'').replace(/^0+(?=\d)/,''),emp:em,q:i.q,un:i.un,ped:i.ped||'',cli:i.cli||cg.cli||e.cli||'',mot:e.mot||'',ord:e.ord||'',placa:e.placa||'',dia:e.dia||''}); }); });
    return {nC,semIt,nFoi,nFal,nFic:0,nPern,pat:true,ls:Object.values(it).sort((a,b)=>b.q-a.q)}; }
  /* 04/12 tarde ("um PDF do que falta carregar, com detalhe de que motorista e carga é, por produto"): A4 retrato; um bloco por produto
     (maior quantidade primeiro) com o total e paletes, e embaixo cada carga: nº do diário, motorista, placa, carga, empresa, cliente, pedido, quantidade, paletes */
  /* 07/12 noite ("no Diário de bordo também"): os dois PDFs daqui no PADRÃO do painel (Painel.pdf, js/34: capa com a logo, quadros, seções, tabelas zebradas, rodapé) */
  async function pdfPadrao(){ const PP=window.Painel&&window.Painel.pdf; if(!PP||!PP.novo){ P.toast('O gerador de PDF ainda não carregou. Tente de novo.'); return null; }
    try{ if(!(window.jspdf&&window.jspdf.jsPDF)&&PP.carregar) await PP.carregar(); }catch(e){}
    if(!(window.jspdf&&window.jspdf.jsPDF)){ P.toast('O gerador de PDF não carregou. Confira a internet e tente de novo.'); return null; } return PP; }
  async function faltaPdf(){ const T=B.totPdf; if(!T||!T.ls.length) return P.toast('Nada para listar neste filtro.'); const PP=await pdfPadrao(); if(!PP) return;
    const nf=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1}), h0=B.diaLive;
    const dias=[h0,proxUtil(h0,1),proxUtil(h0,2)], nomeDia=x=>(x===h0?'Hoje · ':'')+DSL[new Date(x+'T12:00:00').getDay()]+' '+br(x);
    const per=T.pat?'Caminhões do diário · '+nomeDia(h0):T.dia==='prox'?'Agendados de hoje até '+DSL[new Date(dias[2]+'T12:00:00').getDay()]+' '+br(dias[2]):'Agendados · '+nomeDia(T.dia||h0);
    const tit=T.ver==='falta'?'O que falta carregar':T.ver==='foi'?'O que já carregou':'Tudo do dia (falta + já carregado)';
    const ppDe=i=>{ const pp=T.S_&&T.S_.porCod[String(i.c).toUpperCase()]; return pp>0?i.q/pp:null; };
    const zDe=(i,q)=>{ const pp=ppDe(i); return pp?palSc(q,pp,i.un):null; };
    const pal=(i,q)=>{ const z=zDe(i,q); if(!z) return '—'; const u=String(i.un||'').toLowerCase(); return z.f?z.f+' pal.'+(z.r?' + '+nf(z.r)+' '+u:''):(z.r?nf(z.r)+' '+u:'—'); };
    let pf=0, sol=0, sc=0; T.ls.forEach(i=>{ const u=String(i.un||'').toUpperCase(), z=zDe(i,i.q); if(u==='SC') sc+=i.q; if(z){ pf+=z.f; if(u==='SC') sol+=z.r; } else if(u==='SC') sol+=i.q; });
    const nCg=T.pat?T.nC+' caminh'+(T.nC===1?'ão':'ões'):T.nC+' carga'+(T.nC===1?'':'s');
    try{ const img=await PP.imgs(), Q=PP.novo(tit,per+' · '+T.ls.length+' produto'+(T.ls.length===1?'':'s')+' · '+nCg,img); Q.capa();
      Q.secao('Total');
      Q.kpis([{t:'Paletes fechados',v:T.S_&&T.S_.pal>0?String(pf):'—',s:sol?'+ '+nf(sol)+' sc soltos':'',c:'pet'},{t:'Sacos no total',v:nf(sc)},{t:'Paletes (com os soltos)',v:T.S_&&T.S_.pal>0?nf(T.S_.pal):'—'},{t:'Peso',v:T.S_&&T.S_.kg?nf(T.S_.kg/1000)+' t':'—'},
        {t:'Produtos',v:String(T.ls.length)},{t:T.pat?'Caminhões':'Cargas',v:String(T.nC),s:T.ver==='tudo'?(T.nFoi||0)+' já carregaram':''}],4);
      /* 16/12: o que precisa produzir (sai − estoque do Focco) */
      if(T.prod&&T.ver!=='foi'){ Q.secao('O que precisa produzir',T.prod.length?T.prod.length+' sem estoque suficiente'+(T.prodOk?' · '+T.prodOk+' com estoque':''):'o estoque cobre tudo');
        if(T.prod.length) Q.tabela([{t:'Código',w:15},{t:'Material',w:60},{t:'Sai',w:20,al:'r'},{t:'Estoque',w:20,al:'r'},{t:'Produzir',w:22,al:'r'},{t:'Paletes',w:16,al:'r'}],T.prod.map(r=>{ const u=String(r.un||'').toLowerCase(); return [r.c,r.d||'',nf(r.q)+' '+u,nf(r.est)+' '+u+(r.semL&&r.semL.length?' ('+r.semL.join('/')+' sem leitura)':''),nf(r.pr)+' '+u,r.palP?nf(Math.ceil(r.palP*10)/10):'—']; })); }
      const emps=[...new Set(T.ls.flatMap(i=>Object.keys(i.pe||{})))].sort((a,b)=>(a==='Sem empresa')-(b==='Sem empresa')||a.localeCompare(b)), multi=emps.length>1;
      Q.secao('Produtos','quantidade, paletes fechados + soltos'+(multi?' e por empresa':''));
      const rows=T.ls.map(i=>{ const u=String(i.un||'').toLowerCase(), z=zDe(i,i.q); return [i.c,i.d||'',nf(i.q)+' '+u,z?String(z.f||'—'):'—',z?(z.r?nf(z.r)+' '+u:'—'):'s/ palete'].concat(multi?emps.map(em=>(i.pe||{})[em]?pal(i,i.pe[em]):'—'):[]).concat([String(i.cs?i.cs.size:(i.det||[]).length)]); });
      const tr=['Total','',nf(sc)+' sc',String(pf),nf(sol)+' sc'].concat(multi?emps.map(()=>''):[]).concat([T.pat?String(T.nC):String(T.nC)]); tr._tot=1; rows.push(tr);
      Q.tabela([{t:'Código',w:15},{t:'Material',w:multi?34:58},{t:'Qtd.',w:17,al:'r'},{t:'Paletes',w:13,al:'r'},{t:'Soltos',w:13,al:'r'}].concat(multi?emps.map(em=>({t:em,w:22,al:'r'})):[]).concat([{t:T.pat?'Caminh.':'Cargas',w:14,al:'r'}]),rows);
      const showDia=T.dia==='prox'&&!T.pat;
      Q.secao('Por produto','quanto vai em cada caminhão');
      const cols=[{t:'Nº',w:8},{t:'Motorista',w:26},{t:'Placa',w:16},{t:'Carga',w:20},{t:'Empresa',w:16},{t:'Cliente',w:showDia?32:40},{t:'Pedidos',w:14},{t:'Qtd.',w:17,al:'r'},{t:'Paletes',w:19,al:'r'}]; if(showDia) cols.splice(1,0,{t:'Dia',w:10});
      const rc=[]; T.ls.forEach(i=>{ const u=String(i.un||'').toLowerCase(); const g=[i.c,i.d||''].concat(cols.slice(2,-2).map(()=>'')).concat([nf(i.q)+' '+u,pal(i,i.q)]); g._tot=1; rc.push(g);
        /* 17/12 17h01 ("aqui pode ser por placa, total, para saber quanto vai em cada caminhão"): uma linha por caminhão (dia + nº + placa;
           sem caminhão ainda = por carga), somando os pedidos; cargas, clientes e pedidos juntos na linha */
        const porCam=new Map(); (i.det||[]).forEach(r=>{ const k=r.placa||r.ord?[r.dia,r.ord,r.placa,r.mot].join('|'):'c|'+r.dia+'|'+r.num; const o=porCam.get(k); if(!o){ porCam.set(k,Object.assign({},r,{nums:[r.num],emps:[r.emp],clis:[r.cli],peds:[String(r.ped||'')]})); return; } o.q+=r.q; o.nums.push(r.num); o.emps.push(r.emp); o.clis.push(r.cli); o.peds.push(String(r.ped||'')); });
        const uq=xs=>[...new Set(xs.filter(x=>x&&x!=='—'&&x!=='Sem empresa'))];
        [...porCam.values()].map(o=>Object.assign(o,{num:uq(o.nums).join(', '),emp:uq(o.emps).join(' + '),cli:uq(o.clis).join(' / '),ped:uq(o.peds).join(', ')})).sort((a,b)=>String(a.dia).localeCompare(String(b.dia))||(+a.ord||999)-(+b.ord||999)||b.q-a.q).forEach(r=>{ const v=[r.ord?String(r.ord):'—'].concat(showDia?[r.dia?br(r.dia).slice(0,5):'']:[]).concat([r.mot||'—',r.placa||'—',r.num||'—',r.emp==='Sem empresa'?'—':(r.emp||'—'),r.cli||'—',String(r.ped||'—'),nf(r.q)+' '+u,pal(i,r.q)]); rc.push(v); }); });
      /* a linha do produto (em destaque): código na coluna Motorista, descrição na Cliente, total e paletes no fim */
      rc.forEach(r=>{ if(r._tot){ const c=r[0], d=r[1]; r.fill('',0,r.length-2); r[showDia?2:1]=c; r[showDia?6:5]=d; } });
      Q.tabela(cols,rc);
      Q.fim((T.ver==='falta'?'falta-carregar-':T.ver==='foi'?'ja-carregou-':'cargas-por-produto-')+(T.dia==='prox'?'proximos-dias-':'')+h0+'.pdf'); P.toast('PDF baixado.'); }
    catch(e){ console.warn('[bordo] pdf',e); P.toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
  /* soma por unidade: "425 sc · 15 fd · 8 cx" */
  const porUn=(rows,k)=>{ const m={}; rows.forEach(r=>{ const v=+r[k]||0; if(v>0){ const u=String(r.un||'un').toLowerCase(); m[u]=(m[u]||0)+v; } }); return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([u,v])=>nfE(v)+' '+u).join(' · '); };
  const palTxtR=(r,u)=>r.pf==null?'—':r.pf>0?r.pf+' pal.'+(r.ps?' + '+nfE(r.ps)+' '+u:''):(r.ps?nfE(r.ps)+' '+u:'—');
  /* PDF da transferência Colafix → Fixcol · 04/12 tarde: duas partes (enviar · falta produzir), totais por unidade · 07/12: no padrão do painel */
  async function transfPdf(){ const T=B.totTransf; if(!T||!T.rows.length) return P.toast('Nada para transferir neste filtro.'); const PP=await pdfPadrao(); if(!PP) return;
    const nf=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
    const env=T.rows.filter(r=>r.env>0).sort((a,b)=>b.env-a.env), sem=T.rows.filter(r=>!(r.env>0)).sort((a,b)=>b.prod-a.prod);
    try{ const img=await PP.imgs(), Q=PP.novo('Transferência Colafix → Fixcol',String(T.per||'')+' · '+(T.ver==='tudo'?'tudo (falta + já carregado)':'o que falta carregar'),img); Q.capa();
      Q.secao('Resumo','estoque do Focco (almox. expedição)'+(T.lido?' lido às '+hm(T.lido)+' de '+br(diaDe(T.lido)):''));
      Q.kpis([{t:'Enviar',v:porUn(T.rows,'env')||'nada',s:env.length+' materia'+(env.length===1?'l':'is'),c:'pet'},{t:'Paletes fechados',v:T.tPal?String(T.tPal):'—',s:'a enviar'},{t:'Falta produzir',v:T.tProd>0?porUn(T.rows,'prod'):'nada',s:T.tProd>0?'a Colafix também não tem':'',c:T.tProd>0?'crit':'ok'},{t:'Materiais',v:String(T.rows.length),s:'com falta na Fixcol'}],4);
      Q.secao('Enviar da Colafix para a Fixcol',env.length?'total '+porUn(env,'env')+(T.tPal?' · '+T.tPal+' palete'+(T.tPal===1?'':'s')+' fechado'+(T.tPal===1?'':'s'):''):'');
      if(env.length){ const rs=env.map(r=>{ const u=String(r.un||'').toLowerCase(), x=[r.c,r.d,nf(r.nF)+' '+u,nf(r.eF),nf(r.sC),nf(r.env)+' '+u,palTxtR(r,u),r.prod>0?nf(r.prod):'—']; if(r.prod>0) x._cor=[null,null,null,null,null,null,null,'crit']; return x; });
        Q.tabela([{t:'Código',w:14},{t:'Material',w:44},{t:'Precisa',w:16,al:'r'},{t:'Est. Fixcol',w:17,al:'r'},{t:'Sobra Colafix',w:20,al:'r'},{t:'Enviar',w:15,al:'r'},{t:'Paletes',w:21,al:'r'},{t:'Falta prod.',w:17,al:'r'}],rs); }
      else Q.vazio('A Colafix não tem sobra para enviar.');
      Q.secao('Falta produzir','a Colafix também não tem'+(sem.length?' · total '+porUn(sem,'prod'):''));
      if(sem.length){ const rs=sem.map(r=>{ const u=String(r.un||'').toLowerCase(), x=[r.c,r.d,nf(r.nF)+' '+u,nf(r.eF),nf(r.sC),nf(r.prod)+' '+u]; x._cor=[null,null,null,null,null,'crit']; return x; });
        Q.tabela([{t:'Código',w:14},{t:'Material',w:62},{t:'Precisa',w:18,al:'r'},{t:'Est. Fixcol',w:19,al:'r'},{t:'Sobra Colafix',w:21,al:'r'},{t:'Falta produzir',w:24,al:'r'}],rs); }
      else Q.vazio('Nada: a sobra da Colafix cobre o que falta na Fixcol.');
      Q.secao('Como ler');
      { const doc=Q.doc, ls=doc.splitTextToSize('Precisa = o que falta carregar nas cargas da Fixcol. Est. Fixcol = estoque da Fixcol no Focco. Sobra Colafix = estoque da Colafix menos o que as cargas da Colafix precisam. Enviar = o menor entre a falta da Fixcol e a sobra da Colafix; o resto é o que falta produzir.',Q.cw); Q.cabe(ls.length*4+4);
        doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(85,102,111); doc.text(ls,Q.M,Q.y+2); Q.y+=ls.length*4+4; }
      Q.fim('transferencia-colafix-fixcol-'+B.diaLive+'.pdf'); P.toast('PDF da transferência baixado.'); }
    catch(e){ console.warn('[bordo] pdf transf',e); P.toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
  /* 13/12/2026 ("ranking dos produtos, quantidade que está saindo, com a foto do produto" → "eu quero dentro da TV do diário, e é um ranking
     de barra dos caminhões que chegaram hoje"): botão 🏆 Ranking no rodapé da TV. Soma os itens da carga (cargaDaEnt → it(): Focco ou PDF)
     de cada caminhão que chegou hoje (sem desistentes e descargas; a mesma carga conta uma vez), em barras, com a foto do produto
     (itemfotos/<código>, cadastro de itens, cache S.itFoto). Ordena por quantidade (cada um na sua unidade) ou por paletes (cadastro).
     A TV não troca de aba com o ranking aberto; fecha sozinho em 5 min. */
  function rkFoto(cod){ const c=String(cod||'').toUpperCase(); S.itFoto=S.itFoto||{}; const f=S.itFoto[c];
    if(f===undefined&&P.db()){ S.itFoto[c]=false; P.db().doc('itemfotos/'+c).get().then(g=>{ S.itFoto[c]=g&&g.exists&&(g.data()||{}).f||null; if(B.rk) P.rerender(); }).catch(()=>{ S.itFoto[c]=null; }); }
    return f?`<img class="bd-rkft" src="${f}" alt="">`:'<span class="bd-rkft vz">sem foto</span>'; }
  function rkDados(){ const h0=B.diaLive, vistos=new Set(), it={}; let nC=0, semIt=0;
    /* 16/12 10h40 ("tem como o ranking do agendado ser de acordo com a aba?"): aberto na aba Agendados, soma as cargas agendadas para hoje
       (agendado ou carregado, e as de dias anteriores que não vieram), uma vez por carga, como os Totais do dia dessa aba. */
    /* 17/12 12h05 ("consegue fazer o ranking do agendados para os próximos dias também?"): Hoje | Amanhã (próximo dia útil) | Próximos 5 dias
       úteis (hoje + 4); em vários dias, cada produto mostra quanto sai em cada dia */
    const dias=B.rk&&B.rk.src==='ag'?rkDias(B.rk.per):[h0];
    if(B.rk&&B.rk.src==='ag'){ const vis=new Set(), base=(B.ag||[]).concat(B.agD||[]).filter(x=>!vis.has(x._id)&&vis.add(x._id)), todos=base.filter(x=>(dias.includes(x.data)&&(x.status==='agendado'||x.status==='carregado'))||(dias.includes(h0)&&ficouAg(x)));
      todos.forEach(x=>{ const kc=x.carga?'c'+x.carga:'a'+x._id; if(vistos.has(kc)) return; let cg=null, its=[]; try{ cg=cargaDoAg(x); its=cg?cg.it()||[]:[]; }catch(er){}
        if(B.rk.semEmp&&empCurta((cg&&cg.emp)||(x.empresa&&(x.empresa.nome||'Empresa '+x.empresa.cod))||'')===B.rk.semEmp) return; /* 22/12: o tablet do supervisor não conta a Fixcol */
        vistos.add(kc); nC++; const dx=x.data<h0?h0:x.data; if(!its.length){ semIt++; return; }
        its.forEach(i=>{ const q=+i.q||0; if(!(q>0)) return; const c=String(i.c||i.d).toUpperCase(), o=it[c]||(it[c]={c:i.c||'',d:i.d||'',un:i.un||'',q:0,cam:new Set(),pd:{}}); o.q+=q; o.cam.add(kc); o.pd[dx]=(o.pd[dx]||0)+q; if(x.status==='carregado') o.ja=(o.ja||0)+q; /* 22/12: o que já saiu (carga carregada) */ }); }); }
    else
    /* 15/12 09h32 ("saiu 18 paletes desse caminhão e não está contabilizando"): contava só quem CHEGOU hoje; o caminhão que ficou de ontem
       (pernoite, puxado para hoje: e.dia = hoje, ficouDe = dia original) carregou hoje e ficava de fora. Agora conta todo caminhão da lista
       de hoje (e.dia ou chegada hoje), menos desistente, descarga e quem ainda está parado para amanhã. */
    (B.ent||[]).filter(e=>!e.des&&!e.fora&&!ehDesc(e)&&e.cheg&&(e.dia===h0||diaDe(e.cheg)===h0)&&!emPern(e)).forEach(e=>{ nC++; const cg=cargaDaEnt(e); if(!cg){ semIt++; return; }
      const k=(cg.k||'')+'|'+(cg.num||e._id); if(vistos.has(k)) return; vistos.add(k); let its=[]; try{ its=cg.it()||[]; }catch(er){} if(!its.length){ semIt++; return; }
      its.forEach(i=>{ const q=+i.q||0; if(!(q>0)) return; const c=String(i.c||i.d).toUpperCase(), o=it[c]||(it[c]={c:i.c||'',d:i.d||'',un:i.un||'',q:0,cam:new Set()}); o.q+=q; o.cam.add(e._id); }); });
    const L=Object.values(it).map(o=>{ const cad=(S.itens||[]).find(x=>String(x.codigo||x._id).toUpperCase()===String(o.c).toUpperCase()); const pp=cad&&+cad.palete>0?+cad.palete:0;
      return Object.assign(o,{nm:(cad&&cad.descricao)||o.d,pal:pp?o.q/pp:0,ncam:o.cam.size}); });
    const k=(B.rk&&B.rk.ord)==='pal'?'pal':'q'; L.sort((a,b)=>b[k]-a[k]||b.q-a.q); return {L,nC,semIt,k,dias}; }
  function rkDias(per){ const h=B.diaLive; if(per==='dia'&&B.rk&&B.rk.dia) return [B.rk.dia]; /* 17/12 14h22 ("deixar escolher o dia") */ if(per==='amanha') return [proxUtil(h,1)]; if(per==='prox'){ const d=[h]; for(let i=1;i<5;i++) d.push(proxUtil(h,i)); return d; } return [h]; }
  /* 15/12 09h38 ("conseguimos gerar uma tendência do mês? os dias que mais saem cada produto"): no Ranking, botão Hoje | Mês.
     O Mês lê os cargasfocco/<dia> do mês (o mesmo que os Indicadores do mês usam) e soma o ATENDIDO de cada item por dia (o que saiu;
     sem atendido ainda, não conta). Mostra, por produto (os 15 que mais saíram), a média por dia da semana (seg a sáb) num mapa de calor,
     com o dia mais forte destacado, o total do mês e o melhor dia (data). Quantidade ou Paletes, como no Ranking. */
  /* Tendência pelo DIA EM QUE O CAMINHÃO FINALIZOU no Diário (o real). Lê do mês: bordo (caminhões), agendamentos carregados e cargasfocco.
     Itens de cada caminhão finalizado, nesta ordem: 1) e.saiu (foto gravada ao finalizar, a partir de 15/12); 2) itens dos agendamentos
     ligados (agIds ou pedidos); 3) itens da carga no Focco pelo nº (atendido, ou a quantidade se não tiver atendido). Mesma carga conta uma vez. */
  function rkMesLer(mes){ B.rkMes={mes,lendo:true}; const db=P.db(), a0=mes+'-01', a1=mes+'-31', z=x=>String(x||'').replace(/\D/g,'').replace(/^0+/,'');
    Promise.all([db.collection('bordo').where('dia','>=',a0).where('dia','<=',a1).limit(3000).get(),
      db.collection('agendamentos').where('carregadoEm','>=',a0).where('carregadoEm','<=',a1+'T23:59:59').limit(3000).get().catch(e=>{ console.warn('[bordo] tendência ag',e); return {docs:[]}; }),
      db.collection('cargasfocco').where('dia','>=',addD(a0,-20)).where('dia','<=',a1).limit(60).get().catch(e=>{ console.warn('[bordo] tendência focco',e); return {docs:[]}; })]).then(([qb,qa,qf])=>{
      const ags=qa.docs.map(d=>Object.assign({_id:d.id},d.data())), agId={}, agPed={}; ags.forEach(x=>{ agId[x._id]=x; pedsDe(x).forEach(p=>(agPed[p]=agPed[p]||[]).push(x)); });
      const foc={}; qf.docs.map(d=>d.data()).sort((a,b)=>String(a.dia).localeCompare(String(b.dia))).forEach(D=>Object.entries(D.cargas||{}).forEach(([n,c])=>{ foc[z(n)]=[c].concat(c.outras||[]).flatMap(x=>(x.it||[]).map(i=>({c:i.c,d:i.d||'',un:i.um||i.un||'',q:+i.at>0?+i.at:(+i.q||0)-(+i.ca||0)}))).filter(i=>i.q>0); }));
      const dias={}, vistos=new Set(); let nC=0, semIt=0, fontes={saiu:0,ag:0,foc:0};
      qb.docs.map(d=>Object.assign({_id:d.id},d.data())).filter(e=>!e.removido&&!e.des&&!e.fora&&!ehDesc(e)&&(e.et||{}).fim&&diaDe(e.et.fim).slice(0,7)===mes).forEach(e=>{
        const dd=diaDe(e.et.fim); nC++; let its=null, num='', fonte='';
        if(e.saiu&&(e.saiu.its||[]).length){ its=e.saiu.its; num=String(e.saiu.num||'').split(/\s*\+\s*/).map(x=>z(x)||x).filter(Boolean).join('+'); fonte='saiu'; }
        if(!its){ let xs=agIdsDe(e).map(id=>agId[id]).filter(Boolean); if(!xs.length) xs=[...new Map((e.peds||[]).flatMap(p=>agPed[String(p).replace(/\D/g,'')]||[]).map(x=>[x._id,x])).values()];
          const n1=[...new Set(xs.map(x=>x.carga).filter(Boolean))]; if(n1.length){ const v2=new Set(); xs=ags.filter(x=>x.carga&&n1.includes(x.carga)).concat(xs).filter(x=>!v2.has(x._id)&&v2.add(x._id)); }
          const ii=xs.flatMap(y=>(y.itens||[]).map(i=>({c:i.cod||i.c||'',d:i.desc||i.d||'',un:i.un||i.um||'',q:+(i.qtd!=null?i.qtd:i.q)||0}))).filter(i=>i.q>0);
          if(ii.length){ its=ii; num=n1.map(z).join('+'); fonte='ag'; }
          else { const ns=(n1.length?n1:[e.carga]).map(z).filter(Boolean), fi=ns.flatMap(n=>foc[n]||[]); if(fi.length){ its=fi; num=ns.join('+'); fonte='foc'; } } }
        if(!its){ semIt++; return; } const k=num?'c'+num:'e'+e._id; if(vistos.has(k)) return; vistos.add(k); fontes[fonte]++;
        const t=dias[dd]||(dias[dd]={}); its.forEach(i=>{ const cc=String(i.c||i.d).toUpperCase(); if(!cc) return; const o=t[cc]||(t[cc]={c:i.c||'',d:i.d||'',un:i.un||'',q:0}); o.q+=+i.q||0; }); });
      B.rkMes={mes,lendo:false,dias,nC,semIt,fontes,lidoEm:Date.now()}; P.rerender(); }).catch(e=>{ console.warn('[bordo] tendência do mês',e); B.rkMes={mes,lendo:false,erro:(e&&e.message)||'erro',dias:{}}; P.rerender(); }); }
  /* só dias completos (até ontem): o dia de hoje ainda não acabou e puxaria a média do dia da semana para baixo; hoje está no botão Hoje */
  function rkMesDados(k){ const R=B.rkMes, ds=Object.keys(R.dias||{}).filter(d=>d<B.diaLive&&Object.keys(R.dias[d]).length).sort(), nSem=[0,0,0,0,0,0,0], P_={};
    ds.forEach(d=>{ const w=new Date(d+'T12:00:00').getDay(); nSem[w]++; Object.values(R.dias[d]).forEach(i=>{ const cc=String(i.c).toUpperCase(); const o=P_[cc]||(P_[cc]={c:i.c,d:i.d,un:i.un,tot:0,sem:[0,0,0,0,0,0,0],dia:{}}); o.tot+=i.q; o.sem[w]+=i.q; o.dia[d]=(o.dia[d]||0)+i.q; }); });
    const L=Object.values(P_).map(o=>{ const cad=(S.itens||[]).find(x=>String(x.codigo||x._id).toUpperCase()===String(o.c).toUpperCase()), pp=cad&&+cad.palete>0?+cad.palete:0, f=x=>k==='pal'?(pp?x/pp:0):x;
      const med=o.sem.map((v,w)=>nSem[w]?f(v)/nSem[w]:0), best=[1,2,3,4,5,6].reduce((b,w)=>med[w]>med[b]?w:b,1), bd=Object.entries(o.dia).sort((a,b)=>b[1]-a[1])[0];
      return Object.assign(o,{nm:(cad&&cad.descricao)||o.d,pp,v:f(o.tot),med,best,bd:bd?{d:bd[0],q:f(bd[1])}:null}); }).filter(o=>o.v>0).sort((a,b)=>b.v-a.v);
    return {L:L.slice(0,15),n:L.length,ds,nSem}; }
  /* 17/12 14h50 ("pode colocar um filtro pra mim pesquisar o material?"): campo no Ranking que filtra por código ou nome, enquanto digita */
  const rkQ=()=>norm((B.rk&&B.rk.q)||'').split(/\s+/).filter(Boolean);
  const rkEsc=o=>{ const ps=rkQ(), b=norm(o.c+' '+(o.nm||'')); return ps.length&&!ps.every(p=>b.includes(p))?' hidden':''; };
  const rkBusca=()=>`<label class="bd-rkq" title="Filtrar por código ou nome do material"><span aria-hidden="true">🔍</span><input type="search" id="bd-rk-q" placeholder="Pesquisar material" value="${esc((B.rk&&B.rk.q)||'')}" autocomplete="off" aria-label="Pesquisar material no ranking"></label>`;
  function rkFiltra(){ const ps=rkQ(); let n=0; document.querySelectorAll('.bd-rk [data-b]').forEach(el=>{ const ok=!ps.length||ps.every(p=>(el.dataset.b||'').includes(p)); el.hidden=!ok; if(ok) n++; }); let vz=document.querySelector('.bd-rkqvz'); if(ps.length&&!n){ if(!vz){ vz=document.createElement('p'); vz.className='bd-rkvz bd-rkqvz'; const l=document.querySelector('.bd-rk .bd-rkls,.bd-rk .bd-rkm'); l&&l.insertAdjacentElement('beforebegin',vz); } vz.textContent='Nenhum material com "'+((B.rk&&B.rk.q)||'').trim()+'".'; } else if(vz) vz.remove(); }
  document.addEventListener('input',ev=>{ const t=ev.target; if(t&&t.id==='bd-rk-q'&&B.rk){ B.rk.q=t.value; B.rk.em=Date.now(); rkFiltra(); } });
  function rkMesHtml(k,cab){ const h0=B.diaLive, mes=(B.rkMesSel||h0.slice(0,7)); if(!B.rkMes||B.rkMes.mes!==mes){ if(P.db()) rkMesLer(mes); return cab+'<p class="bd-rkvz">Lendo o mês…</p>'; }
    if(B.rkMes.lendo) return cab+'<p class="bd-rkvz">Lendo o mês…</p>';
    const {L,n,ds,nSem}=rkMesDados(k), nfm=(x,dd)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:dd||0}), DS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'], WS=[1,2,3,4,5,6];
    if(!L.length) return cab+`<p class="bd-rkvz">${B.rkMes.erro?'Não consegui ler o mês ('+esc(B.rkMes.erro)+').':'Nenhum caminhão finalizado com os itens da carga neste mês ainda.'}</p>`;
    const un=o=>k==='pal'?'pal.':String(o.un||'').toLowerCase();
    const row=(o,i)=>{ const mx=Math.max(...WS.map(w=>o.med[w]))||1;
      return `<tr data-b="${esc(norm(o.c+' '+(o.nm||'')))}"${rkEsc(o)}><td class="n">${i+1}</td><td class="p"><div class="bd-rkmp">${rkFoto(o.c)}<div class="bd-rkt"><b>${esc(o.c)}</b><span>${esc(o.nm)}</span></div></div></td>
        ${WS.map(w=>{ const v=o.med[w], a=v/mx; const al=v>0?a*0.85+0.08:0; return `<td class="h"><span class="bd-rkhc${w===o.best&&v>0?' mx':''}${al>0.55?' esc':''}" style="--a:${al.toFixed(2)}">${v>0?nfm(v,k==='pal'?1:0):'—'}</span></td>`; }).join('')}
        <td class="f"><b>${DS[o.best]}</b></td><td class="t"><b>${nfm(o.v,k==='pal'?1:0)}</b> <small>${esc(un(o))}</small>${o.bd?`<small class="bd-rkmb">melhor dia ${esc(br(o.bd.d).slice(0,5))} · ${nfm(o.bd.q,k==='pal'?1:0)}</small>`:''}</td></tr>`; };
    const [Y,M]=mes.split('-').map(Number), nm=new Date(Y,M-1,1,12).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    return cab+`<div class="bd-rkm"><p class="bd-rkmi"><b>${esc(nm.charAt(0).toUpperCase()+nm.slice(1))}</b> · ${B.rkMes.nC||0} caminh${B.rkMes.nC===1?'ão finalizado':'ões finalizados'} no Diário${B.rkMes.semIt?` (${B.rkMes.semIt} sem itens da carga)`:''} · ${ds.length} dia${ds.length===1?'':'s'} com saída (${WS.filter(w=>nSem[w]).map(w=>nSem[w]+' '+DS[w].toLowerCase()).join(', ')}) · média por dia da semana, até ontem${n>15?` · os 15 que mais saíram de ${n}`:''}</p>
      <table class="bd-rkmt"><thead><tr><th></th><th class="p">Produto</th>${WS.map(w=>`<th>${DS[w]}</th>`).join('')}<th>Dia forte</th><th>No mês</th></tr></thead><tbody>${L.map(row).join('')}</tbody></table>
      <p class="bd-rknt">Conta pelo dia em que o caminhão finalizou no Diário de bordo (o dia real da saída), com os itens da carga dele; a mesma carga conta uma vez. Cada célula é a média daquele dia da semana; quanto mais escuro, mais sai. ${k==='q'?'Cada produto na sua unidade; para comparar, use Paletes.':'Produto sem palete no cadastro não aparece em Paletes.'}</p></div>`; }
  function rkHtml(){ if(!B.rk) return ''; if(rkQ().length) requestAnimationFrame(rkFiltra); const {L,nC,semIt,k,dias}=rkDados(), ag=B.rk.src==='ag', varios=ag&&dias.length>1, dN=d=>d===B.diaLive?'Hoje':dsem(d)+' '+br(d).slice(0,5), max=L.length?(L[0][k]||1):1, nfm=(x,dd)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:dd||0});
    const UNP={SC:['saco','sacos'],FD:['fardo','fardos'],PC:['pacote','pacotes'],PCT:['pacote','pacotes'],CX:['caixa','caixas'],BD:['balde','baldes'],UN:['unidade','unidades'],KG:['kg','kg']};
    const ut=(u,q)=>{ const x=UNP[String(u||'').toUpperCase()]; return x?(Math.round(q)===1?x[0]:x[1]):String(u||'').toLowerCase(); };
    const val=o=>k==='pal'?(o.pal?`<b>${nfm(o.pal,1)}</b> palete${Math.round(o.pal*10)/10>1?'s':''}`:'<small>sem palete no cadastro</small>'):`<b>${nfm(o.q)}</b> ${esc(ut(o.un,o.q))}`;
    const sub=o=>[k==='pal'?nfm(o.q)+' '+ut(o.un,o.q):(o.pal?'≈ '+nfm(o.pal,1)+' palete'+(Math.round(o.pal*10)/10>1?'s':''):''),(ag?o.ncam+' carga'+(o.ncam===1?'':'s'):o.ncam+' caminh'+(o.ncam===1?'ão':'ões'))].concat(varios&&o.pd?[dias.filter(d=>o.pd[d]).map(d=>dN(d)+' '+nfm(o.pd[d])).join(' · ')]:[]).filter(Boolean).join(' · ');
    const linha=(o,i)=>`<li class="bd-rkl" data-b="${esc(norm(o.c+' '+(o.nm||'')))}"${rkEsc(o)}><span class="bd-rkn">${i+1}</span>${rkFoto(o.c)}<div class="bd-rkt"><b>${esc(o.c)}</b><span>${esc(o.nm)}</span><small>${esc(sub(o))}</small></div>
      <div class="bd-rkbar"><i style="width:${o[k]>0?Math.max(1,Math.round(o[k]/max*100)):0}%"></i></div><span class="bd-rkv">${val(o)}</span></li>`;
    const per=`<div class="bd-rko" role="group" aria-label="Período">${(ag?[['hoje','Hoje'],['amanha',(()=>{ const d=proxUtil(B.diaLive,1); return d===addD(B.diaLive,1)?'Amanhã':dsem(d)+' '+br(d).slice(0,5); })()],['prox','Próximos 5 dias'],['mes','Tendência do mês']]:[['hoje','Hoje'],['mes','Tendência do mês']]).map(([v,t])=>`<button type="button" data-act="bd-rkper" data-v="${v}" aria-pressed="${(B.rk.per||'hoje')===v}">${t}</button>`).join('')}${ag?`<label class="bd-rkdia${B.rk.per==='dia'?' on':''}" title="Escolher um dia">Dia <input type="date" id="bd-rk-dia" value="${esc(B.rk.per==='dia'&&B.rk.dia?B.rk.dia:'')}"></label>`:''}</div>`;
    if(B.rk.per==='mes'){ const ordB=`<div class="bd-rko" role="group" aria-label="Ordenar">${[['q','Quantidade'],['pal','Paletes']].map(([v,t])=>`<button type="button" data-act="bd-rkord" data-v="${v}" aria-pressed="${k===v}">${t}</button>`).join('')}</div>`;
      return `<div class="bd-rk" role="dialog" aria-modal="true" aria-label="Tendência do mês" data-act="bd-rkx"><div class="bd-rkb" data-act="bd-rkin">`+rkMesHtml(k,`<header class="bd-rkh"><div><h2>Tendência do mês</h2><p>Os dias da semana em que cada produto mais sai (dia da saída no Diário)</p></div><div class="bd-rkf">${per}${ordB}${rkBusca()}<button type="button" class="bd-rkx" data-act="bd-rkx" aria-label="Fechar">✕</button></div></header>`)+'</div></div>'; }
    return `<div class="bd-rk" role="dialog" aria-modal="true" aria-label="Ranking dos produtos" data-act="bd-rkx"><div class="bd-rkb" data-act="bd-rkin">
      <header class="bd-rkh"><div><h2>Ranking dos produtos${ag?' · Agendados':''}</h2><p>${ag?`Cargas agendadas ${varios?`de hoje até ${esc(dsem(dias[dias.length-1])+' '+br(dias[dias.length-1]))} (dias úteis, com as que ficaram de antes)`:dias[0]===B.diaLive?`para hoje (${esc(br(B.diaLive))}, com as que ficaram de antes)`:`para ${esc(dsem(dias[0])+' '+br(dias[0]))}`} · ${nC} carga${nC===1?'':'s'}`:`Caminhões de hoje (${esc(br(B.diaLive))}, com os que ficaram de ontem) · ${nC} caminh${nC===1?'ão':'ões'}`} · ${L.length} produto${L.length===1?'':'s'}${semIt?` · ${semIt} sem itens da carga`:''}</p></div>
        <div class="bd-rkf">${per}<div class="bd-rko" role="group" aria-label="Ordenar">${[['q','Quantidade'],['pal','Paletes']].map(([v,t])=>`<button type="button" data-act="bd-rkord" data-v="${v}" aria-pressed="${k===v}">${t}</button>`).join('')}</div>${rkBusca()}<button type="button" class="bd-rkx" data-act="bd-rkx" aria-label="Fechar">✕</button></div></header>
      ${L.length?`<ol class="bd-rkls">${L.map(linha).join('')}</ol>`:(ag?`<p class="bd-rkvz">Nenhuma carga agendada ${varios?'nesses dias':dias[0]===B.diaLive?'para hoje':'para '+esc(dsem(dias[0])+' '+br(dias[0]))} com os itens ainda.</p>`:'<p class="bd-rkvz">Nenhum caminhão de hoje com os itens da carga ainda.</p>')}
      ${k==='q'?'<p class="bd-rknt">Cada produto na sua unidade (sacos, fardos, baldes). Para comparar unidades diferentes, use Paletes.</p>':''}</div></div>`; }
  function totHtml(){ if(!B.tot) return ''; const h0=B.diaLive, dias=[h0,proxUtil(h0,1),proxUtil(h0,2)], pat=B.tot.src==='pat', d=pat?h0:(dias.includes(B.tot.dia)||B.tot.dia==='prox')?B.tot.dia:h0, ver=B.tot.ver||'falta', T=pat?totPatio(ver):totDia(d,ver), ls0=T.ls;
    /* 16/12 09h51 ("pode incluir filtros no o que falta carregar? pode deixar ele maior, está muito compacto"): filtro por empresa e por estoque.
       Empresa: a quantidade passa a ser só a daquela empresa (pe/pef). Estoque: "Precisa produzir" (sai > estoque somado) ou "Tem estoque". */
    const empsT=[...new Set(ls0.flatMap(i=>Object.keys(i.pe||{})))].filter(em=>em!=='Sem empresa').sort(), fE=empsT.includes(B.tot.fE)?B.tot.fE:'', fP=ver==='foi'||!estMapa()?'':(B.tot.fP||'');
    const nFat=i=>Object.values(i.pef||{}).reduce((a,v)=>a+v,0); /* 16/12 09h52 ("mesmo que esteja faturado ele não conta né?"): o faturado já baixou do estoque → só o não faturado precisa de saldo */
    let ls=fE?ls0.map(i=>{ const q=(i.pe||{})[fE]||0; if(!q) return null; const pf=(i.pef||{})[fE]||0; return Object.assign({},i,{q,pe:{[fE]:q},pef:pf?{[fE]:pf}:{}}); }).filter(Boolean):ls0;
    if(fP){ const S1=P.agSomaItens&&ls.length?P.agSomaItens(ls.map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))):null; ls=ls.filter(i=>{ const es=fE?[fE]:[...new Set(Object.keys(i.pef||{}).filter(em=>em!=='Sem empresa').concat(['Colafix','Fixcol']))], vs=es.map(em=>estDe(em,i.c)).filter(v=>v!=null); if(!vs.length) return false; const f=nFat(i)-vs.reduce((a,v)=>a+Math.max(0,v),0)>0; return fP==='prod'?f:!f; }); }
    const S_=P.agSomaItens&&ls.length?P.agSomaItens(ls.map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))):null; B.totPdf={ls,S_,ver,pat,dia:d,nC:T.nFal+T.nFoi,nFoi:T.nFoi,nFal:T.nFal}; const n=(x,dd)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:dd==null?2:dd});
    let pf=0, sol=0, sc=0; ls.forEach(i=>{ const u=String(i.un||'').toUpperCase(), pp=S_&&S_.porCod[String(i.c).toUpperCase()]; if(u==='SC') sc+=i.q; if(pp>0){ const z=palSc(i.q,i.q/pp,i.un); pf+=z.f; if(u==='SC') sol+=z.r; } else if(u==='SC') sol+=i.q; });
    /* 03/12 noite ("um total por empresas, ex.: o total restante de AC3 na Fixcol é 10 paletes e 9 na Colafix") */
    const emps=[...new Set(ls.flatMap(i=>Object.keys(i.pe||{})))].sort((a,b)=>(a==='Sem empresa')-(b==='Sem empresa')||a.localeCompare(b));
    const zE=(i,q)=>{ const pp=S_&&S_.porCod[String(i.c).toUpperCase()]; return pp>0?palSc(q,i.q/pp,i.un):null; };
    const celE=(i,em)=>{ const q=(i.pe||{})[em]||0; if(!q) return '<td class="mut">—</td>'; const z=zE(i,q); return `<td class="b">${z?(z.f?`${z.f} <small>pal.</small>${z.r?` <small>+ ${n(z.r)} ${esc(String(i.un||'').toLowerCase())}</small>`:''}`:`${n(z.r)} <small>${esc(String(i.un||'').toLowerCase())}</small>`):`${n(q)} <small>${esc(i.un)}</small>`}</td>`; };
    const resE=em=>{ let f=0,r=0; ls.forEach(i=>{ const q=(i.pe||{})[em]||0; if(!q) return; const z=zE(i,q); if(z){ f+=z.f; if(String(i.un||'').toUpperCase()==='SC') r+=z.r; } else if(String(i.un||'').toUpperCase()==='SC') r+=q; }); return `<span class="bd-tvemp ${/fixcol/i.test(em)?'fx':/colafix/i.test(em)?'cf':''}">${esc(em)}</span> <b>${f}</b> palete${f===1?'':'s'} fechado${f===1?'':'s'}${r?' + '+n(r,0)+' sc soltos':''}`; };
    /* 16/12 09h35 ("pode incluir o saldo em estoque? vou usar para saber o que vai precisar produzir no dia, então precisa ser visual"):
       por material, estoque do Focco (almox. expedição) somado das empresas × o que sai; produzir = sai − estoque (nunca < 0).
       Quadro "O que precisa produzir" no topo (só os que faltam, com barra estoque × sai) e a coluna Saldo logo depois da Quantidade. */
    const prd=i=>{ const es=Object.keys(i.pef||{}).filter(em=>em!=='Sem empresa'), ems=fE?[fE]:[...new Set(es.concat(['Colafix','Fixcol']))], vs=ems.map(em=>estDe(em,i.c)).filter(v=>v!=null);
      if(!vs.length) return null; const nq=nFat(i), fat=Math.max(0,i.q-nq), est=vs.reduce((a,v)=>a+Math.max(0,v),0), pr=Math.max(0,nq-est), pp=S_&&S_.porCod[String(i.c).toUpperCase()], per=pp>0?i.q/pp:0;
      const porE=es.map(em=>{ const nq=i.pef[em]||0, v=estDe(em,i.c); return v==null?null:{em,nq,v,f:Math.max(0,nq-v)}; }).filter(Boolean);
      const semL=fE?[]:['Colafix','Fixcol'].filter(em=>estDe(em,i.c)==null); /* 16/12 10h35 ("pode só informar que não tem leitura das duas"): o Focco só mostra o estoque de uma empresa se o item estiver numa carga dela */
      return {est,pr,nq,fat,semL,pc:nq?Math.min(1,est/nq):1,palP:per>0?pr/per:0,per,porE}; };
    const PR=ver==='foi'||!estMapa()?null:ls.map(i=>({i,r:prd(i)})).filter(x=>x.r), PF=PR?PR.filter(x=>x.r.pr>0).sort((a,b)=>(b.r.palP||0)-(a.r.palP||0)||b.r.pr-a.r.pr):[];
    const unL=u=>esc(String(u||'').toLowerCase());
    B.totPdf.prod=PR?PF.map(({i,r})=>({c:i.c,d:i.d,un:i.un,q:i.q,est:r.est,pr:r.pr,palP:r.palP,semL:r.semL})):null; B.totPdf.prodOk=PR?PR.length-PF.length:0;
    const barra=(r,q)=>`<span class="bd-prbar" title="estoque ${n(r.est)} de ${n(q)}"><i class="e" style="width:${(r.pc*100).toFixed(0)}%"></i><i class="f" style="width:${(100-r.pc*100).toFixed(0)}%"></i></span>`;
    const prodBloco=!PR?'':PF.length?`<section class="bd-prd"><div class="bd-prdh"><b>O que precisa produzir</b><span>${PF.length} materia${PF.length===1?'l':'is'} sem estoque para ${ver==='tudo'?'tudo do dia':'o que falta carregar'}${PR.length>PF.length?` · ✓ ${PR.length-PF.length} com estoque`:''}</span></div>
      <div class="bd-prdg">${PF.map(({i,r})=>`<div class="bd-prc"><div class="bd-prct"><b>${esc(i.c)}</b><small>${esc(String(i.d||'').slice(0,48))}</small></div>
        <div class="bd-prcn"><span class="num">${r.palP?n(Math.ceil(r.palP*10)/10,1)+' <em>pal.</em>':n(r.pr,0)+' <em>'+unL(i.un)+'</em>'}</span><small>produzir ${n(r.pr,0)} ${unL(i.un)}</small></div>
        ${barra(r,i.q)}<div class="bd-prcl"><span>estoque <b>${n(r.est,0)}</b></span><span>sai <b>${n(i.q,0)}</b> ${unL(i.un)}</span></div>
        ${r.porE.length>1||r.porE.some(z=>z.f>0)?`<div class="bd-prce">${r.porE.map(z=>`<span class="${z.f>0?'f':''}">${esc(z.em)}: ${n(z.v,0)} de ${n(z.nq,0)}${z.f>0?` (−${n(z.f,0)})`:' ✓'}</span>`).join('')}</div>`:''}</div>`).join('')}</div></section>`
      :`<p class="bd-prd ok">✓ O estoque cobre todos os ${PR.length} materiais ${ver==='tudo'?'do dia':'que faltam carregar'} — nada a produzir para estas cargas.</p>`;
    const chip=(v,r,c)=>`<div class="bd-tvchip${c?' '+c:''}"><b>${v}</b><span>${r}</span></div>`, nomeD=x=>x==='prox'?'Hoje até '+DSL[new Date(dias[2]+'T12:00:00').getDay()]+' '+br(dias[2])+' · falta produzir':(x===h0?'Hoje · ':'')+DSL[new Date(x+'T12:00:00').getDay()]+' '+br(x);
    return `<div class="bd-tvit bd-totg" role="dialog" aria-modal="true" aria-label="Totais do dia" data-act="bd-totx"><div class="bd-tvitb" data-act="bd-totin">
      <div class="bd-tvith"><div><span class="bd-tvitk">${pat?`Totais dos caminhões do diário · ${T.nFal+T.nFoi} caminh${T.nFal+T.nFoi===1?'ão':'ões'}`:`Totais do dia · ${T.nFal+T.nFoi} carga${T.nFal+T.nFoi===1?'':'s'} agendada${T.nFal+T.nFoi===1?'':'s'}`} · ${T.nFoi===1?'1 já carregou':T.nFoi+' já carregaram'}</span><b>${ver==='foi'?'O que já carregou':ver==='tudo'?'Quanto de cada material':'O que ainda falta carregar'}</b><span>${esc(nomeD(d))}</span></div><button type="button" class="bd-tvitc" data-act="bd-totx" aria-label="Fechar">✕ Fechar</button></div>
      ${pat?'':`<nav class="bd-totd" aria-label="Dia">`+dias.map(x=>`<button type="button" data-act="bd-tot" data-v="${x}" aria-pressed="${x===d}">${esc(nomeD(x))}</button>`).join('')+(estMapa()?`<button type="button" data-act="bd-tot" data-v="prox" aria-pressed="${d==='prox'}" title="Soma o que falta carregar de hoje até ${esc(br(dias[2]))} e compara com o estoque de cada empresa">Hoje até ${esc(DSL[new Date(dias[2]+'T12:00:00').getDay()])} · falta produzir</button>`:'')+'</nav>'}
      <nav class="bd-totd bd-totv" aria-label="Situação">${[['falta','Falta carregar',T.nFal],['foi','Já carregou',T.nFoi],['tudo','Tudo',T.nFal+T.nFoi]].map(([k,t,q])=>`<button type="button" data-act="bd-totver" data-v="${k}" aria-pressed="${ver===k}">${t} · ${q} ${pat?(q===1?'caminhão':'caminhões'):(q===1?'carga':'cargas')}</button>`).join('')}${ls.length?`<button type="button" class="bd-totpdf" data-act="bd-faltapdf" title="PDF por produto, com o motorista e a carga de cada um">${ver==='falta'?'PDF do que falta carregar':ver==='foi'?'PDF do que já carregou':'PDF por produto'}</button>`:''}</nav>
      ${empsT.length>1||(!pat&&estMapa()&&ver!=='foi')||fE||fP?`<div class="bd-totf"><span class="t">Filtrar</span>${empsT.length>1?`<div class="g" role="group" aria-label="Empresa">${[['','Todas as empresas']].concat(empsT.map(e=>[e,e])).map(([k,t])=>`<button type="button" data-act="bd-totf" data-k="fE" data-v="${esc(k)}" aria-pressed="${fE===k}">${esc(t)}</button>`).join('')}</div>`:''}${ver!=='foi'&&estMapa()?`<div class="g" role="group" aria-label="Estoque">${[['','Todos os materiais'],['prod','Precisa produzir'],['tem','Tem estoque']].map(([k,t])=>`<button type="button" data-act="bd-totf" data-k="fP" data-v="${k}" aria-pressed="${fP===k}" class="${k}">${t}</button>`).join('')}</div>`:''}${fE||fP?`<button type="button" class="lp" data-act="bd-totf" data-k="limpa">✕ Limpar filtros</button><span class="n">${ls.length} de ${ls0.length} materiais</span>`:''}</div>`:''}
      ${!ls.length&&ls0.length?`<p class="bd-totvz">Nenhum material com este filtro.</p>`:''}${ls.length?`<div class="bd-tvchips">${chip(S_&&S_.pal>0?String(pf):'—','paletes fechados','pal')}${chip(n(sol,0),'sacos soltos','sc')}${chip(n(sc,0),'sacos no total')}${S_&&S_.pal>0?chip(n(S_.pal),'paletes (com os soltos)'):''}${S_&&S_.kg?chip(n(S_.kg/1000,1)+' t','peso'):''}${chip(ls.length,ls.length===1?'material':'materiais')}</div>
      ${emps.length>1||(emps.length===1&&emps[0]!=='Sem empresa')?`<div class="bd-totemp">${emps.map(resE).join('<i></i>')}</div>`:''}
      ${(()=>{ /* 04/12 ("tirar um PDF do totais do dia com o quanto precisa enviar para a Fixcol"): Fixcol precisa − estoque Fixcol = falta;
          envia o que a Colafix tem sobrando depois das cargas dela; o resto é "falta produzir" */
        B.totTransf=null; if(!estMapa()||ver==='foi'||fE) return '';
        const rows=ls.map(i=>{ const nF=(i.pef||{}).Fixcol||0, nC=(i.pef||{}).Colafix||0, eF=estDe('Fixcol',i.c), eC=estDe('Colafix',i.c); if(!nF||eF==null) return null;
          const fF=Math.max(0,nF-eF); if(!(fF>0)) return null; const sC=Math.max(0,(eC||0)-nC), env=Math.min(fF,sC), pp=S_&&S_.porCod[String(i.c).toUpperCase()], per=pp>0?i.q/pp:0, z=per>0?palSc(env,per,i.un):null;
          return {c:i.c,d:i.d,un:i.un,nF,eF,nC,eC,sC,fF,env,prod:fF-env,pf:z?z.f:null,ps:z?z.r:null}; }).filter(Boolean);
        if(!rows.length) return '';
        const tEnv=rows.reduce((a,r)=>a+r.env,0), tPal=rows.reduce((a,r)=>a+(r.pf||0),0), tProd=rows.reduce((a,r)=>a+r.prod,0);
        B.totTransf={rows,tEnv,tPal,tProd,per:nomeD(d),lido:(B.ger&&B.ger.lido)||'',ver};
        const nE=rows.filter(r=>r.env>0).length;
        return `<div class="bd-transf"><div class="bd-trt"><b>Transferência Colafix → Fixcol</b><span>${nE} materia${nE===1?'l':'is'} para enviar</span></div>
          <div class="bd-trn"><small>Enviar</small><b>${esc(porUn(rows,'env')||'nada')}</b>${tPal?`<em>${tPal} palete${tPal===1?'':'s'} fechado${tPal===1?'':'s'}</em>`:''}</div>
          ${tProd>0?`<div class="bd-trn pr"><small>Falta produzir</small><b>${esc(porUn(rows,'prod'))}</b><em>a Colafix também não tem</em></div>`:''}
          <button type="button" class="bd-b1 sm" data-act="bd-transfpdf">PDF da transferência</button></div>`; })()}
      ${(()=>{ if(!estMapa()||ver==='foi') return ''; const its=ls.flatMap(i=>Object.entries(i.pef||{}).filter(([em])=>em!=='Sem empresa').map(([em,q])=>({c:i.c,emp:em,q,un:i.un}))), r=estFalta(its); if(!r.conhecidos) return '';
        const fs=r.falta.slice().sort((a,b)=>b.f-a.f);
        return r.falta.length?`<div class="bd-estres falta"><b>${r.falta.length} sem estoque suficiente${d==='prox'?' nos próximos dias':''}</b>${fs.slice(0,8).map(o=>`<span title="${esc(o.c+' '+(o.em||'')+': precisa '+nfE(o.q)+', estoque '+nfE(o.es))}">${esc(o.c)} <i>${esc(o.em||'')}</i> −${esc(nfE(o.f))}</span>`).join('')}${fs.length>8?`<span>+${fs.length-8}</span>`:''}</div>`:`<p class="bd-estres">✓ O estoque do Focco cobre todos os materiais${d==='prox'?' até '+esc(br(dias[2])):''}.</p>`; })()}
      ${T.nPern&&ver!=='foi'?`<p class="bd-tvitw">${T.nPern} caminh${T.nPern>1?'ões ficaram':'ão ficou'} para amanhã (pernoite) e não entra${T.nPern>1?'m':''} nesta conta nem no PDF.</p>`:''}${T.nFic&&d===h0?`<p class="bd-tvitw">${T.nFic} agendamento${T.nFic>1?'s':''} de dias anteriores que não ${T.nFic>1?'vieram':'veio'} entra${T.nFic>1?'m':''} aqui até ser${T.nFic>1?'em':''} reagendado${T.nFic>1?'s':''}.</p>`:''}
      ${T.semIt?(pat?`<p class="bd-tvitw">${T.semIt} caminh${T.semIt>1?'ões':'ão'} sem carga ou sem itens (sem carga do Focco, fora do Focco ou sem o PDF): não entra${T.semIt>1?'m':''} na soma.</p>`:`<p class="bd-tvitw">${T.semIt} carga${T.semIt>1?'s':''} sem itens (sem o PDF do pedido e sem a carga do Focco): não entra${T.semIt>1?'m':''} na soma.</p>`):''}
      <table class="bd-tvitt"><thead><tr><th>Código</th><th class="l">Material</th><th>Quantidade</th>${PR?'<th class="bd-prth">Saldo em estoque</th><th class="bd-prth">Produzir</th>':''}<th>Paletes fechados</th><th>Soltos</th>${emps.length>1?emps.map(em=>`<th>${esc(em)}</th>`).join(''):''}${estMapa()?`<th title="Estoque no Focco (almoxarifado da expedição), por empresa">${d==='prox'?'Estoque · falta produzir':'Estoque'}</th>`:''}<th>Cargas</th></tr></thead><tbody>${ls.map(i=>{ const pp=S_&&S_.porCod[String(i.c).toUpperCase()], z=pp>0?palSc(i.q,i.q/pp,i.un):null;
        const rr=PR?prd(i):null; return `<tr><td class="b cd">${esc(i.c)}</td><td class="l">${esc(i.d)}</td><td class="b">${n(i.q)} <small>${esc(i.un)}</small>${(()=>{ const ft=Math.max(0,i.q-nFat(i)); return ft>0?`<span class="bd-totfat" title="Já faturado: o estoque do Focco já foi baixado, não conta no saldo">${ft>=i.q?'tudo já faturado':'já faturado '+n(ft,0)}</span>`:''; })()}</td>${PR?(rr?`<td class="bd-prsal"><b>${n(rr.est,0)}</b> <small>${esc(i.un)}</small>${barra(rr,rr.nq)}${rr.semL.length?`<span class="bd-semlei" title="O robô só lê o estoque de uma empresa quando o item está numa carga dela. Este saldo é só da ${esc(['Colafix','Fixcol'].filter(e=>!rr.semL.includes(e)).join(' e '))}.">${esc(rr.semL.join(' e '))} sem leitura</span>`:''}</td><td class="bd-prpr ${rr.pr>0?'f':'ok'}">${!rr.nq?'✓ faturado':rr.pr>0?`<b>${n(rr.pr,0)}</b> <small>${esc(i.un)}</small>${rr.palP?`<small class="pl">${n(Math.ceil(rr.palP*10)/10,1)} pal.</small>`:''}`:'✓ tem'}</td>`:'<td class="mut">—</td><td class="mut">—</td>'):''}<td class="b">${z?(z.f||'—'):'—'}</td><td>${z?(z.r?n(z.r)+' <small>'+esc(i.un)+'</small>':'—'):'<small>sem palete</small>'}</td>${emps.length>1?emps.map(em=>celE(i,em)).join(''):''}${estMapa()?`<td class="bd-estc">${(()=>{ const es=Object.entries(i.pef||{}).filter(([em])=>em!=='Sem empresa'); const h=es.map(([em,q])=>estCel(em,i.c,q,i.un,true)).filter(Boolean).join('<br>'); if(!h) return ''; if(es.length!==1) return h; const [em,q]=es[0], v=estDe(em,i.c); return h+estOutra(em,i.c,v==null?0:Math.max(0,q-v)); })()||(i.pef?'—':'<span class="bd-est fat" title="Só itens já faturados: o estoque já foi baixado">faturado</span>')}</td>`:''}<td title="${esc([...i.cs].join(', '))}">${i.cs.size}</td></tr>`; }).join('')}</tbody></table>`
      :`<p class="bd-tvvz">${T.nC?'As cargas deste dia ainda não têm itens.':'Nenhuma carga agendada neste dia.'}</p>`}
      <p class="bd-tvitn">Fecha sozinha em 3 minutos · toque fora para fechar</p></div></div>`; }
  /* 02/12/2026: a mesma janela de itens em qualquer tela (Agendamentos, Do Focco, quadro): P.itensJanela({k,num,emp,cli,it:()=>[{ped,c,d,q,at,un}]}, subtítulo) */
  function itOv(){ let d=document.getElementById('bd-itov'); if(!d){ d=document.createElement('div'); d.id='bd-itov'; }
    /* janela modal aberta (<dialog>) fica na camada de cima: a de itens vai dentro dela para dar para tocar */
    const alvo=[...document.querySelectorAll('dialog[open]')].pop()||document.body; if(d.parentNode!==alvo) alvo.appendChild(d); d.innerHTML=B.itExt?itensCorpo(B.itExt.cg,B.itExt.sub,true):''; }
  P.itensJanela=(cg,sub)=>{ B.itExt=cg?{cg,sub:sub||'',em:Date.now()}:null; itOv(); clearTimeout(itOv._t); if(B.itExt) itOv._t=setTimeout(()=>{ B.itExt=null; itOv(); },120000); };
  /* 02/12/2026 ("pesquisar totais por item, por exemplo quanto de AC1 em quais cargas"): busca nos itens das cargas dos caminhões do dia */
  const cdN=c=>String(c||'').toUpperCase().replace(/\s+/g,'').replace(/^([A-Z]+)0*(\d+)$/,'$1$2');
  function itemBusca(q){ const t=String(q||'').trim(); if(t.length<2) return null; const qn=cdN(t), toks=norm(t).split(/\s+/).filter(Boolean);
    const bate=i=>{ const c=String(i.c||'').toUpperCase(); if(cdN(c)===qn||c===t.toUpperCase()||cdN(c).startsWith(qn)&&qn.length>=3) return true; const d=norm(i.d||''); return toks.every(w=>d.split(/[^a-z0-9]+/).includes(w)||d.includes(w)&&w.length>=4); };
    const it={}, vistos=new Set();
    /* 14/12 17h32 ("desistente e para amanhã podem sair do filtro Pendentes e também não podem contar no Buscar item"): quem desistiu ou fica para amanhã não entra */
    ordena(vivos(B.ent)).forEach(e=>{ if(e.des||emPern(e)) return; const cg=cargaDaEnt(e); if(!cg) return; const chave=(cg.k==='ag'?'a':'f')+cg.num+'|'+cg.id; if(vistos.has(chave)&&cg.num) return; vistos.add(chave); const st=estado(e);
      cg.it().filter(bate).forEach(i=>{ const k=String(i.c||i.d).toUpperCase(); const o=it[k]||(it[k]={c:i.c,d:i.d,un:i.un,q:0,cs:[]}); o.q+=i.q; let l=o.cs.find(x=>x.e===e._id); if(!l){ l={e:e._id,ord:e.ord,mot:e.mot,placa:e.placa,num:cg.num,q:0,st:st.k==='fim'?'Saiu':st.k==='pend'?ETN[st.etapa]:''}; o.cs.push(l); } l.q+=i.q; }); });
    const ls=Object.values(it).sort((a,b)=>b.q-a.q); if(P.agSomaItens) ls.forEach(o=>{ const r=P.agSomaItens([{c:o.c,d:o.d,un:o.un,q:o.q}]); o.pal=r&&r.porCod?r.porCod[String(o.c).toUpperCase()]:null; o.pp=o.pal&&o.q?o.q/o.pal:null; });
    return ls; }
  /* 07/12/2026 ("o buscar item do agendado está puxando os caminhões daqui"): aberto na aba Agendados, soma os itens das CARGAS AGENDADAS
     da lista da TV (hoje — inclusive as que ficaram de antes — e os 2 dias úteis seguintes), uma vez por carga (cargaDoAg junta os agendamentos
     da mesma carga). Mesma regra de "bate" do itemBusca. */
  function itemBuscaAg(q){ const t=String(q||'').trim(); if(t.length<2) return null; const qn=cdN(t), toks=norm(t).split(/\s+/).filter(Boolean);
    const bate=i=>{ const c=String(i.c||'').toUpperCase(); if(cdN(c)===qn||c===t.toUpperCase()||cdN(c).startsWith(qn)&&qn.length>=3) return true; const d=norm(i.d||''); return toks.every(w=>d.split(/[^a-z0-9]+/).includes(w)||d.includes(w)&&w.length>=4); };
    const h0=B.diaLive, dias=[h0,proxUtil(h0,1),proxUtil(h0,2)], vs=vivos(B.ent);
    const caminhao=x=>vs.find(e=>!e.des&&(agIdsDe(e).includes(x._id)||(e.peds||[]).some(p=>pedsDe(x).includes(p))||agsVivosEnt(e).some(a=>a._id===x._id)));
    const xs=(B.ag||[]).filter(ficouAg).map(x=>[x,h0]).concat(dias.flatMap(d=>(B.ag||[]).filter(x=>x.status==='agendado'&&x.data===d&&!ficouAg(x)).map(x=>[x,d])));
    const it={}, vistos=new Set();
    xs.forEach(([x,d])=>{ const cg=cargaDoAg(x); if(!cg) return; const chave=cg.num?'c'+String(cg.num).replace(/\D/g,'').replace(/^0+/,''):'a'+x._id; if(vistos.has(chave)) return; vistos.add(chave);
      const e=caminhao(x), st=e?estado(e):null; if(st&&(st.k==='fim'||st.k==='des')) return;
      const sit=e?'Nº '+e.ord+' · no pátio':d===h0?(x.data<h0?'Ficou de '+br(x.data):'Aguardando chegada'):'Agendado';
      cg.it().filter(bate).forEach(i=>{ if(i.fatd) return; const k=String(i.c||i.d).toUpperCase(); const o=it[k]||(it[k]={c:i.c,d:i.d,un:i.un,q:0,cs:[],dias:{}}); o.q+=i.q; o.dias[d]=(o.dias[d]||0)+i.q;
        let l=o.cs.find(z=>z.k===chave); if(!l){ l={k:chave,d,num:cg.num||'',emp:cg.emp||'',cli:cg.cli||x.cliente||'',q:0,sit}; o.cs.push(l); } l.q+=i.q; }); });
    const ls=Object.values(it).sort((a,b)=>b.q-a.q); if(P.agSomaItens) ls.forEach(o=>{ const r=P.agSomaItens([{c:o.c,d:o.d,un:o.un,q:o.q}]); o.pal=r&&r.porCod?r.porCod[String(o.c).toUpperCase()]:null; o.pp=o.pal&&o.q?o.q/o.pal:null; });
    ls.forEach(o=>o.cs.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:b.q-a.q)); return {ls,dias}; }
  function itemBuscaResAg(q){ const R=itemBuscaAg(q), n=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?2:d}), h0=B.diaLive;
    const dN=d=>d===h0?'Hoje':DSL[new Date(d+'T12:00:00').getDay()]+' '+br(d);
    if(!R) return '<p class="bd-ibh">Digite o código ou o nome do produto (ex.: AC1, AC0005, rejunte cinza).</p>';
    if(!R.ls.length) return '<p class="bd-ibh">Nenhum item com "'+esc(q)+'" nas cargas agendadas de hoje até '+esc(dN(R.dias[2]).toLowerCase())+'.</p>';
    return R.ls.map(o=>{ const u=esc((o.un||'').toLowerCase());
      return `<section class="bd-ibi"><div class="bd-ibt"><div><b>${esc(o.c)}</b><span>${esc(o.d)}</span></div><div class="bd-ibtot"><b>Agendado ${n(o.q,0)} ${u}</b>${o.pp?`<span>${esc(palSc(o.q,o.pp,o.un).t)}</span>`:''}<span class="bd-ibfoi">${R.dias.filter(d=>o.dias[d]).map(d=>esc(dN(d))+' '+n(o.dias[d],0)).join(' · ')}</span></div></div>
      <table class="bd-ibtab"><thead><tr><th class="l">Dia</th><th>Carga</th><th>Empresa</th><th class="l">Cliente</th><th>Quantidade</th>${o.pp?'<th>Paletes fechados</th><th>Sacos soltos</th>':''}<th class="l">Situação</th></tr></thead><tbody>${o.cs.map(l=>`<tr><td class="l b">${esc(dN(l.d))}</td><td class="b">${esc(String(l.num||'—').replace(/^0+(?=\d)/,''))}</td><td>${esc(l.emp||'—')}</td><td class="l">${esc(l.cli)}</td><td class="b">${n(l.q,0)} ${u}</td>${o.pp?(()=>{ const z=palSc(l.q,o.pp,o.un); return `<td class="b">${z.f||'—'}</td><td>${z.r?n(z.r)+' '+u:'—'}</td>`; })():''}<td class="l">${esc(l.sit)}</td></tr>`).join('')}</tbody></table></section>`; }).join(''); }
  /* ---------- separação antecipada (15/12) ---------- */
  /* 15/12: hora em que a carga apareceu no Focco (robô, vistaEm) */
  const vistaDe=n=>{ const C=(B.ger&&B.ger.cargas)||{}, k=String(n||'').replace(/\D/g,'').replace(/^0+/,''); const kk=Object.keys(C).find(x=>x.replace(/\D/g,'').replace(/^0+/,'')===k); if(!kk) return ''; const v=[C[kk]].concat(C[kk].outras||[]).map(c=>c.vistaEm).filter(Boolean).sort(); return v[0]||''; };
  const sepK=n=>String(n||'').replace(/\D/g,'').replace(/^0+/,'');
  const sepDe=n=>{ const k=sepK(n); return k&&B.sepA?B.sepA[k]||null:null; };
  B.sepSrc=B.sepSrc||{};
  function sepIts(ls){ const m={}; (ls||[]).forEach(i=>{ const c=String(i.c||i.d||'').toUpperCase(); if(!c||!(+i.q>0)) return; const o=m[c]||(m[c]={c:i.c||i.d,d:i.d||'',un:String(i.un||'').toUpperCase(),q:0,emp:new Set()}); o.q+=+i.q; if(i.emp) o.emp.add(i.emp); });
    return Object.values(m).map(o=>Object.assign(o,{emp:[...o.emp].join(' + ')})).sort((a,b)=>String(a.c).localeCompare(String(b.c),'pt-BR',{numeric:true,sensitivity:'base'})); }
  async function sepPdf(num,its,info){ const PP=await pdfPadrao(); if(!PP) return false; const nf=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
    const S1=P.agSomaItens?P.agSomaItens(its.map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))):null; let pf=0; const av={};
    const L=its.map(i=>{ const pl=S1&&S1.porCod?S1.porCod[String(i.c).toUpperCase()]:null, z=pl>0?palSc(i.q,i.q/pl,i.un):null; if(z){ pf+=z.f; if(z.r>0) av[i.un]=(av[i.un]||0)+z.r; } else av[i.un]=(av[i.un]||0)+i.q;
      return [i.c,i.d||'',nf(i.q)+' '+i.un.toLowerCase(),z?(z.f?z.f+' pal.':'0'):'—',z?(z.r?nf(z.r)+' '+i.un.toLowerCase():'—'):nf(i.q)+' '+i.un.toLowerCase(),'[   ]']; });
    const avT=Object.keys(av).map(u=>nf(av[u])+' '+u.toLowerCase()).join(' · ');
    try{ const img=await PP.imgs(), Q=PP.novo('Separação antecipada · Carga '+num,[info.dia?'Focco '+br(info.dia):'',info.transp||'',info.cli||''].filter(Boolean).join(' · ').slice(0,150),img); Q.capa();
      Q.kpis([{t:'Paletes fechados',v:String(pf),s:avT?'+ soltos: '+avT:'sem soltos',c:'pet'},{t:'Itens',v:String(its.length)},{t:'Separar em',v:br(hoje())+' '+hm(new Date().toISOString())},{t:'Por',v:eu()||'—'}],4);
      Q.secao('Itens para separar'); Q.tabela([{t:'Item',w:14},{t:'Descrição',w:56},{t:'Quantidade',w:20,al:'r'},{t:'Paletes',w:14,al:'r'},{t:'Soltos',w:18,al:'r'},{t:'Conf.',w:10}],L);
      if(info.peds&&info.peds.length){ Q.secao('Pedidos'); Q.tabela([{t:'Pedido',w:20},{t:'Empresa',w:24},{t:'Cliente',w:70}],info.peds.map(p=>[String(p.n),p.emp||'',p.cli||''])); }
      Q.vazio('Separado por: ____________________    Conferido por: ____________________    Local: ____________    Hora: ________');
      Q.fim('separacao-antecipada-'+sepK(num)+'.pdf'); return true; }catch(e){ console.warn('[bordo] pdf sep antecipada',e); P.toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); return false; } }
  async function sepMarca(num){ const src=B.sepSrc[sepK(num)]; if(!src) return P.toast('Não achei os itens desta carga.'); const its=sepIts(src.its()); if(!its.length) return P.toast('A carga ainda não tem itens lidos do Focco.');
    const ok=await sepPdf(num,its,src.info||{}); if(!ok) return;
    try{ await P.db().collection('sepantes').doc(sepK(num)).set({num:String(num),dia:hoje(),em:new Date().toISOString(),por:eu(),porUid:S.uid||'',its:its.map(i=>({c:String(i.c),d:String(i.d||'').slice(0,90),un:i.un,q:i.q,emp:i.emp||''})),cli:(src.info||{}).cli||'',fdia:(src.info||{}).dia||'',desfeito:false});
      P.toast('Carga '+num+' marcada como separada. PDF baixado.'); }catch(e){ console.warn('[bordo] sepantes',e); P.toast('PDF baixado, mas não consegui marcar como separada ('+((e&&e.code)||'erro')+').'); } }
  /* bloco no cartão: botão ou o aviso "Separada" */
  function sepBloco(num){ const k=sepK(num); if(!k) return ''; const d=sepDe(k);
    if(d) return `<div class="bd-sepa ok"><b>✓ Separada antecipadamente</b><span>${esc(br(String(d.em).slice(0,10)))} ${esc(hm(d.em))}${d.por?' · '+esc(d.por):''} · ${(d.its||[]).length} ite${(d.its||[]).length===1?'m':'ns'}</span>${pode()?`<span class="bd-sepab"><button type="button" class="bd-b0 sm" data-act="bd-sepapdf" data-v="${esc(k)}">PDF de novo</button><button type="button" class="bd-b0 sm" data-act="bd-sepax" data-v="${esc(k)}">Desfazer</button></span>`:''}</div>`;
    return pode()?`<button type="button" class="bd-b0 sm bd-sepbt" data-act="bd-sepa" data-v="${esc(k)}" title="Baixa o PDF de separação desta carga e deixa avisado (aqui, no Diário e na separação) que ela já está separada">📦 Separar antes</button>`:''; }
  P.sepAntes=n=>sepDe(n);
  /* 02/12/2026 ("separar paletes fechados e sacos"): 780 sc com 96 por palete = 8 paletes + 12 sc */
  function palSc(q,pp,un){ const u=String(un||'sc').toLowerCase(); if(!(pp>0)) return null; const f=Math.floor(q/pp+1e-9), r=Math.round((q-f*pp)*100)/100;
    return {f,r,t:(f?f+' palete'+(f>1?'s':''):'')+(f&&r?' + ':'')+(r?Number(r).toLocaleString('pt-BR')+' '+u:'')||'0'}; }
  function itemBuscaRes(q){ const ls=itemBusca(q), n=(x,d)=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:d==null?2:d});
    if(!ls) return '<p class="bd-ibh">Digite o código ou o nome do produto (ex.: AC1, AC0005, rejunte cinza).</p>';
    if(!ls.length) return '<p class="bd-ibh">Nenhum item com "'+esc(q)+'" nas cargas dos caminhões de hoje.</p>';
    return ls.map(o=>{ const u=esc((o.un||'').toLowerCase()), qF=o.cs.filter(l=>l.st!=='Saiu').reduce((a,l)=>a+l.q,0), qS=o.q-qF; o.cs=o.cs.slice().sort((a,b)=>(a.st==='Saiu')-(b.st==='Saiu')||a.ord-b.ord);
      return `<section class="bd-ibi"><div class="bd-ibt"><div><b>${esc(o.c)}</b><span>${esc(o.d)}</span></div><div class="bd-ibtot"><b>Falta sair ${n(qF,0)} ${u}</b>${o.pp&&qF?`<span>${esc(palSc(qF,o.pp,o.un).t)}</span>`:''}<span class="bd-ibfoi">${qS?'✓ já saiu '+n(qS,0)+' '+u+' · ':''}total ${n(o.q,0)} ${u}</span></div></div>
      <table class="bd-ibtab"><thead><tr><th>Nº</th><th class="l">Motorista</th><th>Placa</th><th>Carga</th><th>Quantidade</th>${o.pp?'<th>Paletes fechados</th><th>Sacos soltos</th>':''}<th class="l">Etapa</th></tr></thead><tbody>${o.cs.map(l=>`<tr><td class="b">${l.ord}</td><td class="l">${esc(l.mot)}</td><td class="b">${esc(l.placa)}</td><td>${esc(l.num||'—')}</td><td class="b">${n(l.q,0)} ${esc((o.un||'').toLowerCase())}</td>${o.pp?(()=>{ const z=palSc(l.q,o.pp,o.un); return `<td class="b">${z.f||'—'}</td><td>${z.r?n(z.r)+' '+esc((o.un||'').toLowerCase()):'—'}</td>`; })():''}<td class="l">${esc(l.st==='Saiu'?'✓ Saiu':!l.st?'':/^carregado$/i.test(l.st)?'Faturado · falta carregar':/^finalizado$/i.test(l.st)?'Carregado · falta finalizar':/^faturado$/i.test(l.st)?'Esperando faturado':'Esperando '+l.st.toLowerCase())}</td></tr>`.replace('<tr>',l.st==='Saiu'?'<tr class="foi">':'<tr>')).join('')}</tbody></table></section>`; }).join(''); }
  function itemBuscaHtml(){ const Q=B.ib; if(!Q) return '';
    return `<div class="bd-tvit bd-ibov" role="dialog" aria-modal="true" aria-label="Itens nas cargas de hoje" data-act="bd-ibx"><div class="bd-tvitb" data-act="bd-ibin">
      <div class="bd-tvith"><div><span class="bd-tvitk">${Q.src==='ag'?'Cargas agendadas de hoje até '+esc((DSL[new Date(proxUtil(B.diaLive,2)+'T12:00:00').getDay()]+' '+br(proxUtil(B.diaLive,2))).toLowerCase()):'Cargas dos caminhões de hoje'}</span><b>Quanto tem de cada item</b></div><button type="button" class="bd-tvitc" data-act="bd-ibx" aria-label="Fechar">✕ Fechar</button></div>
      <div class="bd-ibq"><input id="bd-ib-q" class="bd-in" autocomplete="off" placeholder="Código ou nome do produto: AC1, AC0005, rejunte cinza…" value="${esc(Q.q||'')}"></div>
      <div id="bd-ib-res" class="bd-ibres">${Q.src==='ag'?itemBuscaResAg(Q.q):itemBuscaRes(Q.q)}</div></div></div>`; }
  /* 10/12/2026 ("o horário da última atualização bem pequeno no canto de baixo da tv"): quando o painel recebeu dados pela última vez
     e quando o robô leu o Focco. Leitura do Focco com mais de 15 min fica em amarelo. */
  function tvAtu(){ const g=B.ger&&(B.ger.lido||B.ger.em), vg=g?new Date(g).getTime():0, velho=vg&&Date.now()-vg>15*60000;
    return `<div class="bd-tvat" title="Atualizado = última vez que chegaram dados no painel · Focco = última leitura do robô">Atualizado ${esc(hm(new Date(B.atu||Date.now()).toISOString()))}${g?` · <span class="${velho?'velho':''}">Focco ${esc(hm(g))}</span>`:''}</div>`; }
  function vTV(){ iniciar(); Promise.resolve().then(tvCabe); setTimeout(tvCabe,400); const so=tvSolo(); try{ document.body.classList.toggle('bd-tvon',so); }catch(e){}
    const ab=B.tv.aba, ag=new Date(), rel=String(ag.getHours()).padStart(2,'0')+':'+String(ag.getMinutes()).padStart(2,'0');
    B.tv.mobR=tvMob(); /* 14/12/2026: 3ª aba "Controle PCP" (js/99d), só a administradora */ const pcpOk=P.dono()&&!!P.tvPcp; if(ab==='pcp'&&!pcpOk) B.tv.aba='diario';
    const corpo=B.tv.aba==='agend'?tvAgend():B.tv.aba==='pcp'?P.tvPcp():tvDiario();
    return `<div class="bd-tv${so?' so':''}"><header class="bd-tvh"><div class="bd-tvlogo"><img src="icons/logo-colafix-escuro.png" alt="Colafix"></div>
      <nav class="bd-tvt" aria-label="Telas da TV"><button type="button" data-act="bd-tvaba" data-v="diario" aria-pressed="${ab==='diario'}">Diário de bordo</button><button type="button" data-act="bd-tvaba" data-v="agend" aria-pressed="${ab==='agend'}">Agendados</button>${pcpOk?`<button type="button" data-act="bd-tvaba" data-v="pcp" aria-pressed="${B.tv.aba==='pcp'}">Controle PCP</button>`:''}</nav>
      <span class="bd-tvd">${esc(br(B.diaLive))}</span><div class="bd-tvk">${corpo.k}</div><div class="bd-tvc" data-rtv-clk>${rel}</div>${document.fullscreenElement?'':`<button type="button" class="bd-tvfs" data-act="bd-tvcheia" title="Ocupa a tela toda (ou aperte F11). Esc para sair.">⛶ Tela cheia</button>`}</header>
      ${B.tv.qOn?`<div class="bd-tvqb"><span aria-hidden="true">🔎</span><input id="bd-tvq" type="search" autocomplete="off" placeholder="Pesquisar: motorista, cliente, placa, carga, pedido ou nº" value="${esc(B.tv.q||'')}"><span id="bd-tvqn"></span><button type="button" data-act="bd-tvqx">✕ Fechar pesquisa</button></div>`:''}
      <div class="bd-tvb">${corpo.h}</div>${tvItensHtml()}${tvCliHtml()}${B.ov&&(B.ov.dem||B.ov.f)?ovHtml():''}${itemBuscaHtml()}${totHtml()}${rkHtml()}<footer class="bd-tvf${B.tv.aba==='pcp'?' pcp':''}">${B.tv.aba==='pcp'?'':tvFiltros()}<span class="bd-tvmais" hidden></span><span class="r"><button type="button" class="bd-tvcong" data-act="bd-rk" title="Ranking dos produtos de hoje: no Diário, dos caminhões; nos Agendados, das cargas agendadas">Ranking</button><button type="button" class="bd-tvcong" data-act="bd-tot" title="Quanto de cada material nas cargas do dia">📦 Totais do dia</button><button type="button" class="bd-tvcong${B.tv.qOn?' on':''}" data-act="bd-tvq" title="Achar um caminhão ou uma carga na tela">🔎 Pesquisar</button><button type="button" class="bd-tvcong" data-act="bd-ib" title="Quanto de cada item nas cargas de hoje">🔍 Buscar item</button> <span class="tvtx" title="${B.tv.cong?'Parada nesta aba':'Troca de aba sozinha a cada '+segTV()+' s'} · atualiza sozinho">${B.tv.cong?'⏸ parada':'↻ '+segTV()+' s'}</span> <button type="button" class="bd-tvcong${rolOn()?' on':''}" data-act="bd-tvrola" title="${rolOn()?'Parar de rolar a lista sozinha':'Rolar a lista sozinha (para a TV da parede). Vale só neste aparelho'}">${rolOn()?'↕ Rolando sozinha':'↕ Rolar sozinha'}</button><button type="button" class="bd-tvcong tvcg${B.tv.cong?' on':''}" data-act="bd-tvcong" title="${B.tv.cong?'Voltar a trocar entre Diário e Agendados':'Deixar esta aba parada na tela'}">${B.tv.cong?'▶ Voltar a trocar':'⏸ Congelar nesta aba'}</button></span></footer>${tvAtu()}</div>`; }
  /* 27/11/2026 · TV dos motoristas ("uma tela para deixar lá com os freteiros"): só a fila de hoje, letra grande, sem cliente nem
     representante. Cada caminhão: nº, placa, primeiro nome, em que etapa está (Mix · Faturado · Carregado · Liberado) e há quanto tempo
     espera. Quem mudou de etapa nos últimos 3 minutos pisca em amarelo. Liberado fica 20 minutos com "pode sair" e some.
     Abre por ?tv=motoristas (login da TV do diário ou qualquer login com o diário). */
  const MTV=()=>S.view==='bordomot'||S.view==='bdmot';
  const MT_ST=[['mix','Aguardando o mix'],['fat','Aguardando o faturamento'],['carr','Aguardando o carregamento'],['fim','Carregado · aguarde a liberação']];
  function vMot(){ iniciar(); const so=/[?&]tv=motoristas\b/.test(location.search)||B.tv.cheia||((S.acs&&S.acs.doc||{}).perfil==='tvbordo'); try{ document.body.classList.toggle('bd-tvon',so); }catch(e){}
    Promise.resolve().then(mtCabe); setTimeout(mtCabe,400);
    const ag=Date.now(), rel=String(new Date().getHours()).padStart(2,'0')+':'+String(new Date().getMinutes()).padStart(2,'0');
    const xs=ordena(vivos(B.ent)).filter(e=>{ const st=estado(e); if(st.k==='des'||st.k==='rem') return false; if(st.k==='fim') return ag-new Date(e.et.fim).getTime()<20*60000; return true; });
    const nome=n=>{ const w=String(n||'').trim().split(/\s+/)[0]||''; return w.charAt(0)+w.slice(1).toLowerCase(); };
    const ult=e=>{ const ts=[e.cheg,(e.cham||{}).em,(e.entrou||{}).em].concat(ETAPAS.map(([k])=>(e.et||{})[k])).filter(Boolean).sort(); return ts[ts.length-1]; };
    /* 28/11/2026: AGUARDANDO → ENTRADA LIBERADA → CARREGANDO → SAÍDA LIBERADA; sem a hora, no lugar a situação do pedido */
    const PASSOS=[['ag','Aguardando'],['cham','Entrada liberada'],['carr','Carregando'],['fim','Saída liberada']], ORD={ag:0,cham:1,carr:2,fim:3};
    const linha=e=>{ const si=mtSit(e), pd=pedTxt(e), novo=ag-new Date(ult(e)).getTime()<180000&&ult(e)!==e.cheg;
      const passos=PASSOS.map(([k,n])=>`<span class="mt-p${ORD[k]<ORD[si.k]||si.k==='fim'?' ok':k===si.k?' ag':''}">${ORD[k]<ORD[si.k]||si.k==='fim'?'✓ ':''}${n}</span>`).join('');
      return `<tr class="${si.k==='fim'?'fim':si.k==='cham'?'chm':''}${novo&&si.k!=='fim'?' novo':''}"><td class="mt-n">${e.ord}</td><td class="mt-pl"><span class="mt-plc">${esc(plN(e.placa))}</span></td><td class="mt-nm">${esc(nome(e.mot))}</td>
        <td class="mt-st"><b class="mt-bd m-${si.k}${si.k==='fim'?' lib':''}">${si.k==='fim'?'✓ ':si.k==='cham'?'📣 ':''}${esc(si.t)}</b>${novo&&si.k!=='fim'?'<i class="mt-novo">AGORA</i>':''}<span class="mt-ps">${passos}</span></td><td class="mt-pd ${pd.k}">${esc(pd.t)}</td></tr>`; };
    const cham=xs.filter(e=>estado(e).k==='fim'&&ag-new Date(e.et.fim).getTime()<180000);
    const chamE=xs.filter(e=>mtSit(e).k==='cham'&&ag-new Date(e.cham.em).getTime()<180000); bipeChamado(chamE);
    const corpo=xs.length?`<table class="mt-tab"><colgroup><col style="width:5%"><col style="width:15%"><col style="width:14%"><col style="width:46%"><col style="width:20%"></colgroup><thead><tr><th>Nº</th><th>Placa</th><th>Motorista</th><th>Situação</th><th>Pedido</th></tr></thead><tbody>${xs.map(linha).join('')}</tbody></table><p class="bd-tvmais" hidden></p>`
      :'<p class="mt-vz">Nenhum caminhão na fila agora.</p>';
    return `<div class="bd-tv mt${so?' so':''}"><header class="bd-tvh"><div class="bd-tvlogo"><img src="icons/logo-colafix-escuro.png" alt="Colafix"></div><h1 class="mt-h">Fila de carregamento</h1>
      <span class="bd-tvd">${esc(br(B.diaLive))}</span><div class="bd-tvk"><span>Na fila <b>${xs.filter(e=>estado(e).k==='pend').length}</b></span></div><div class="bd-tvc">${rel}</div>${document.fullscreenElement?'':`<button type="button" class="bd-tvfs" data-act="bd-tvcheia">⛶ Tela cheia</button>`}</header>
      ${chamE.length?`<div class="mt-cham ent" role="status"><span class="mt-chi">📣</span>${chamE.map(e=>`<span class="mt-chx"><span class="mt-plc">${esc(plN(e.placa))}</span> ${esc(nome(e.mot))} · <b>ENTRADA LIBERADA</b></span>`).join('')}</div>`:''}
      ${cham.length?`<div class="mt-cham" role="status"><span class="mt-chi">✓</span>${cham.map(e=>`<span class="mt-chx"><span class="mt-plc">${esc(plN(e.placa))}</span> ${esc(nome(e.mot))} · <b>SAÍDA LIBERADA</b></span>`).join('')}</div>`:''}
      <div class="bd-tvb">${corpo}</div><footer class="bd-tvf"><span>Acompanhe pela sua placa. Quando aparecer <b>ENTRADA LIBERADA</b>, venha para o carregamento. Quando aparecer <b>SAÍDA LIBERADA</b>, pode sair.</span><span class="r">Atualiza sozinho</span></footer></div>`; }
  P.bordoMot=vMot; P.bordoSol=vSol;
  /* bipe quando alguém é chamado (o navegador só deixa tocar som depois de um clique/tecla na TV, ex.: o botão Tela cheia) */
  let _ac=null; const _bip=new Set(); const abreSom=()=>{ try{ if(!_ac){ const C=window.AudioContext||window.webkitAudioContext; if(C) _ac=new C(); } if(_ac&&_ac.state==='suspended') _ac.resume(); }catch(e){} };
  document.addEventListener('click',abreSom,true); document.addEventListener('keydown',abreSom,true);
  function bipeChamado(xs){ const novos=xs.filter(e=>!_bip.has(e._id+e.cham.em)); xs.forEach(e=>_bip.add(e._id+e.cham.em)); if(!novos.length||!_ac||_ac.state!=='running') return;
    try{ let t=_ac.currentTime+.05; for(let i=0;i<3;i++){ const o=_ac.createOscillator(), g=_ac.createGain(); o.type='square'; o.frequency.value=i%2?660:880; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.35,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+.28); o.connect(g); g.connect(_ac.destination); o.start(t); o.stop(t+.3); t+=.36; } }catch(e){ console.warn('[bordo] bipe',e); } }
  window.__bdBip=_bip;
  function mtCabe(){ try{ if(!MTV()) return; tvCabeTopo(); const tb=document.querySelector('.bd-tvb .mt-tab'); if(!tb) return; const ft=document.querySelector('.bd-tvf');
      const alt=()=>window.innerHeight-tb.getBoundingClientRect().top-(ft?ft.offsetHeight:0)-14; tb.querySelectorAll('tbody tr.tvx').forEach(r=>{ r.classList.remove('tvx'); r.hidden=false; });
      let fs=1.9; tb.style.fontSize=fs+'em'; semCorte(tb); while(tb.offsetHeight>alt()&&fs>0.45){ fs=Math.round((fs-0.05)*100)/100; tb.style.fontSize=fs+'em'; } semCorte(tb);
      const cand=[...tb.querySelectorAll('tbody tr.fim')]; while(tb.offsetHeight>alt()&&cand.length){ const r=cand.shift(); r.hidden=true; r.classList.add('tvx'); } }catch(e){ console.warn('[bordo] tv motoristas',e); } }

  setInterval(()=>{ if(MTV()) P.rerender(); },30000);
  /* 27/11/2026 · "tem que sempre caber na tela": na TV a tabela diminui a letra até caber na altura (largura fixa, texto longo vira "…");
     se nem com a letra mínima couber, esconde os finalizados mais antigos e avisa quantos. */
  function tvCabeTopo(){ const hd=document.querySelector('.bd-tvh'), k=document.querySelector('.bd-tvh .bd-tvk'); if(!hd||!k) return; [...k.children].forEach(c=>c.hidden=false);
    let f=1.15; k.style.fontSize=f+'em'; while((k.scrollWidth>k.clientWidth+1||hd.scrollWidth>hd.clientWidth+1)&&f>0.8){ f=Math.round((f-0.05)*100)/100; k.style.fontSize=f+'em'; }
    const cs=[...k.children]; while((k.scrollWidth>k.clientWidth+1||hd.scrollWidth>hd.clientWidth+1)&&cs.length>1){ cs.pop().hidden=true; } }
  /* 28/11/2026 ("pode abreviar ou diminuir, mas não deixe cortado"): na TV nada fica com "…".
     Nomes de empresa são abreviados (texto inteiro no title); célula que não cabe diminui a letra só dela (até 65%) e, se ainda não couber, quebra em 2 linhas. */
  const ABR=[[/\brepresenta(ç|c)(õ|o)es\b/gi,'Repr.'],[/\brepresentante(s)?\b/gi,'Repr.'],[/\bcom(é|e)rcio\b/gi,'Com.'],[/\bdistribuidora\b/gi,'Distr.'],[/\bmateriais\b/gi,'Mat.'],[/\bconstru(ç|c)(ã|a)o\b/gi,'Constr.'],[/\btransportadora\b/gi,'Transp.'],[/\btransportes?\b/gi,'Transp.'],[/\bind(ú|u)stria\b/gi,'Ind.'],[/\bengenharia\b/gi,'Eng.'],[/\bservi(ç|c)os\b/gi,'Serv.'],[/\s*\b(ltda|eireli|epp)\.?(?=\s|$)/gi,''],[/\s*\b(s\/a|s\.a\.)(?=\s|$)/gi,''],[/\s+-\s*me$/i,'']];
  const abrev=t=>{ let x=String(t||''); ABR.forEach(([r,v])=>{ x=x.replace(r,v); }); return x.replace(/\s{2,}/g,' ').trim()||String(t||''); };
  function semCorte(tb){ /* 03/12: na TV do diário (pad) as letras são padronizadas: só o cabeçalho ainda diminui para caber */ const cs=[...tb.querySelectorAll(tb.classList.contains('pad')?'th':'th,td')]; cs.forEach(c=>{ c.style.fontSize=''; c.classList.remove('qb'); });
    const sobra=c=>c.scrollWidth>c.clientWidth+1; cs.forEach(c=>{ if(!c.offsetParent||!sobra(c)) return; let f=1; while(sobra(c)&&f>0.65){ f=Math.round((f-0.05)*100)/100; c.style.fontSize=f+'em'; } if(sobra(c)) c.classList.add('qb'); }); }
  /* 03/12/2026 ("tem como colocar uma pesquisa?"): filtra as linhas da TV (Diário e Agendados) sem redesenhar */
  function tvQAplica(){ const tb=document.querySelector('.bd-tvb .bd-tvtab')||document.querySelector('.bd-tvb .bd-mcs'); if(!tb) return; const ws=B.tv.qOn?norm(B.tv.q||'').trim().split(/\s+/).filter(Boolean):[]; let n=0, t=0;
    const pe=!!B.tv.pend; /* 10/12 ("inclua o filtro de pendentes no pesquisar"): só quem ainda está no pátio */
    const em=B.tv.emp||''; /* 07/12/2026 ("no pesquisar conseguimos colocar um filtro por empresa?"): Todas / Colafix / Fixcol */
    tb.querySelectorAll('tbody tr[data-q], .bd-mc[data-q]').forEach(r=>{ const q=r.dataset.q||'', ok=ws.every(w=>q.includes(w))&&(!em||r.dataset.emp===em)&&(!pe||r.dataset.pend!=='0'); t++; r.classList.toggle('tvq',!ok); if(ok) n++; });
    tb.querySelectorAll('tbody tr.dia').forEach(r=>{ let x=r.nextElementSibling, tem=false; while(x&&!x.classList.contains('dia')){ if(x.dataset.q!=null&&!x.classList.contains('tvq')) tem=true; x=x.nextElementSibling; } r.classList.toggle('tvq',(ws.length>0||!!em||pe)&&!tem); });
    const c=document.getElementById('bd-tvqn'); if(c) c.textContent=ws.length||em||pe?(n?n+' de '+t:'Nada encontrado'):'';
    const c2=document.getElementById('bd-tvfn'); if(c2) c2.textContent=(em||pe)&&!ws.length?(n?n+' de '+t:'nenhum'):''; }
  /* 07/12/2026 ("posso arrastar essa aba para o lado para ver atrás?"): as janelas da TV (Buscar item, itens da carga, clientes, Totais do dia)
     se arrastam pela barra do título; arrastada, o fundo deixa de escurecer e de fechar no clique, para ver a tabela de trás.
     Dois cliques no título voltam para o meio. A posição vale enquanto a janela está aberta (fechou, a próxima abre no meio). */
  B.tvPos=B.tvPos||{};
  const tvJan=ov=>ov&&ov.getAttribute('aria-label')||'';
  /* arrastada, a janela fica presa pelo canto de cima (left/top), para não pular quando o conteúdo muda de altura */
  function tvPosAplica(){ const ovs=[...document.querySelectorAll('.bd-tvit[role="dialog"]')], vivas=new Set(ovs.map(tvJan));
    Object.keys(B.tvPos).forEach(k=>{ if(!vivas.has(k)) delete B.tvPos[k]; });
    ovs.forEach(ov=>{ const p=B.tvPos[tvJan(ov)], bx=ov.querySelector('.bd-tvitb'); if(!bx) return; ov.classList.toggle('arr',!!p); bx.style.left=p?p.l+'px':''; bx.style.top=p?p.t+'px':''; }); }
  { let D=null; const prende=(l,t,w)=>({l:Math.max(80-w,Math.min(innerWidth-80,l)),t:Math.max(0,Math.min(innerHeight-60,t))}); /* a barra do título nunca sai da tela */
    document.addEventListener('pointerdown',ev=>{ const hd=ev.target.closest&&ev.target.closest('.bd-tvit .bd-tvith'); if(!hd||ev.target.closest('button,input,select,a')) return; const ov=hd.closest('.bd-tvit'), bx=hd.closest('.bd-tvitb'); if(!ov||!bx) return;
      const r=bx.getBoundingClientRect(); D={ov,bx,k:tvJan(ov),x0:ev.clientX,y0:ev.clientY,l0:r.left,t0:r.top,w:r.width,mov:false}; try{ hd.setPointerCapture(ev.pointerId); }catch(e){} });
    document.addEventListener('pointermove',ev=>{ if(!D) return; const dx=ev.clientX-D.x0, dy=ev.clientY-D.y0; if(!D.mov&&Math.abs(dx)+Math.abs(dy)<6) return; D.mov=true;
      B.tvPos[D.k]=prende(D.l0+dx,D.t0+dy,D.w); B.tv.fixo=Date.now(); tvPosAplica(); });
    const fim=()=>{ D=null; }; document.addEventListener('pointerup',fim); document.addEventListener('pointercancel',fim);
    document.addEventListener('dblclick',ev=>{ const hd=ev.target.closest&&ev.target.closest('.bd-tvit .bd-tvith'); if(!hd||ev.target.closest('button,input')) return; delete B.tvPos[tvJan(hd.closest('.bd-tvit'))]; tvPosAplica(); }); }
  function tvCabe(){ try{ if(S.view!=='bordotv') return; tvPosAplica(); tvCabeTopo(); tvQAplica(); if(B.tv.qOn&&B.tv.qFoco){ const i=document.getElementById('bd-tvq'); if(i&&document.activeElement!==i){ i.focus(); const n=i.value.length; try{ i.setSelectionRange(n,n); }catch(e){} } } const tb=document.querySelector('.bd-tvb .bd-tvtab'); if(!tb) return; const box=document.querySelector('.bd-tv'); const ft=document.querySelector('.bd-tvf');
      const so=box&&box.classList.contains('so'); const alt=()=>{ const top=tb.getBoundingClientRect().top; const fh=ft?ft.offsetHeight:0; return (so?window.innerHeight:Math.max(window.innerHeight,600))-top-fh-14; };
      tb.querySelectorAll('tbody tr.tvx').forEach(r=>{ r.classList.remove('tvx'); r.hidden=false; }); const note=document.querySelector('.bd-tvf .bd-tvmais'); if(note){ note.hidden=true; note.textContent=''; }
      if(tvMob()){ tb.style.fontSize=''; return; }
      /* 11/12/2026 ("o tamanho das letras da TV está muito pequeno para enxergar de longe; padronize tudo maiúsculo e deixe maior, nem que
         seja necessário fazer um scroll"): letra fixa e grande (não diminui mais para caber, não esconde finalizados); a tabela rola dentro
         da TV com o cabeçalho preso, e a TV rola sozinha (tvRola). Antes: a letra diminuía até caber na altura. */
      const agT=tb.classList.contains('ag'); tb.style.fontSize=(agT?TVG.ag:TVG.di)+'em'; const bx=document.querySelector('.bd-tvb'); if(bx) bx.classList.add('rola'); semCorte(tb); tvEncolhe(tb);
      if(bx){ const fh=ft?ft.offsetHeight:0, h=Math.max(220,(so?innerHeight:Math.max(innerHeight,600))-bx.getBoundingClientRect().top-fh-4);
        bx.style.height=h+'px'; bx.classList.add('rola'); const k=B.tv.aba||'diario'; if(B.tv.rolK===k&&B.tv.rolY) bx.scrollTop=B.tv.rolY; else { B.tv.rolK=k; B.tv.rolY=0; B.tv.rolT0=Date.now(); } } }catch(e){ console.warn('[bordo] tv',e); } }
  /* 11/12 15h43 ("está muito cortado as informações", foto com carga, agenda, representante e separação cortados): com a letra grande,
     a célula cujo conteúdo não cabe diminui só ela (até 55%), sem cortar palavra no meio; o resto da tabela continua grande. */
  function tvEncolhe(tb){ const sobra=td=>{ if(td.scrollWidth>td.clientWidth+1) return 1.02*td.scrollWidth/td.clientWidth; let r=0;
      for(const el of td.querySelectorAll('*')){ if(!el.offsetParent) continue; const cs=getComputedStyle(el); if(cs.overflow!=='visible'||cs.overflowX!=='visible'){ if(el.scrollWidth>el.clientWidth+1) r=Math.max(r,1.02*el.scrollWidth/el.clientWidth); if(el.scrollHeight>el.clientHeight+2) r=Math.max(r,1.08); } }
      return r; };
    tb.querySelectorAll('tbody td').forEach(td=>{ td.style.fontSize=''; if(!td.offsetParent||!td.textContent.trim()) return; let f=1, k=0, r=sobra(td);
      while(r>1&&f>0.55&&k<6){ f=Math.max(0.55,Math.floor(f/Math.max(1.06,Math.min(r,1.6))*100)/100); td.style.fontSize=f+'em'; r=sobra(td); k++; } }); }
    /* tamanho da letra da tabela na TV (em, sobre a letra da TV) */
  const TVG={di:1.5,ag:1.4};
  /* 17/12 9h24 ("a informação está aparecendo cortada"): na janela de itens, se a tabela passar da largura da janela, a letra da tabela
     diminui aos poucos até caber (até 65%); se mesmo assim não couber, a janela rola para o lado em vez de cortar. */
  /* 17/12 12h ("tá cortando", janela Quanto tem de cada item): vale também para as tabelas de cada item (.bd-ibi > .bd-ibtab) */
  function itFit(){ [...document.querySelectorAll('.bd-tvit .bd-tvitb')].map(bx=>[bx,bx.querySelector('.bd-tvitt')]).concat([...document.querySelectorAll('.bd-ibi')].map(bx=>[bx,bx.querySelector('.bd-ibtab')])).forEach(([bx,t])=>{ if(!t||t.dataset.fit) return; t.dataset.fit='1'; let f=100;
    const cabe=()=>t.scrollWidth<=bx.clientWidth-parseFloat(getComputedStyle(t).marginLeft||0)-parseFloat(getComputedStyle(t).marginRight||0)+1&&t.getBoundingClientRect().right<=bx.getBoundingClientRect().right+1;
    while(!cabe()&&f>65){ f-=5; t.style.fontSize=f+'%'; } }); }
  setInterval(()=>{ try{ itFit(); }catch(e){} },400);
  function rolOn(){ try{ return localStorage.getItem('bdTvRola')==='1'; }catch(e){ return false; } }
  /* rolagem sozinha: espera 5 s no alto, desce devagar até o fim, espera 6 s e volta ao alto. Para 60 s quando alguém rola/toca.
     Com a troca de aba ligada, a velocidade é calculada para chegar ao fim antes de trocar. */
  { let ult=0, fase='alto', fT=Date.now();
    const parado=()=>Date.now()-(B.tv.mexeu||0)<60000||!!(B.ib||B.tot||B.rk||B.tv.itens||B.tv.cli||B.tv.qOn||(B.ov&&(B.ov.dem||B.ov.f)));
    const passo=t=>{ requestAnimationFrame(passo); const dt=Math.min(100,t-(ult||t)); ult=t; if(S.view!=='bordotv'||tvMob()||!rolOn()) return; /* 16/12 10h35 ("pode tirar a rolagem automática"): só rola sozinha se ligar o botão "Rolar sozinha" (por aparelho) */ const bx=document.querySelector('.bd-tvb.rola'); if(!bx) return;
      const max=bx.scrollHeight-bx.clientHeight; if(max<4){ fase='alto'; fT=Date.now(); return; } if(parado()){ fT=Date.now(); return; }
      if(B.tv.rolK!==(B.tv.aba||'diario')){ B.tv.rolK=B.tv.aba||'diario'; B.tv.rolY=0; bx.scrollTop=0; fase='alto'; fT=Date.now(); return; }
      const ag=Date.now();
      if(fase==='alto'){ if(ag-fT>5000){ fase='desce'; fT=ag; } return; }
      if(fase==='desce'){ const roda=!B.tv.cong, resta=Math.max(4000,segTV()*1000-(ag-(B.tv.troca||ag))-3000); const v=roda?Math.max(30,(max-bx.scrollTop)/(resta/1000)):40;
        const y=Math.min(max,(B.tv.rolY||bx.scrollTop)+v*dt/1000); bx.scrollTop=y; B.tv.rolY=y; if(y>=max-1){ fase='fim'; fT=ag; } return; }
      if(fase==='fim'&&ag-fT>6000){ bx.scrollTo({top:0,behavior:'smooth'}); B.tv.rolY=0; fase='alto'; fT=ag; } };
    requestAnimationFrame(passo);
    const mexe=ev=>{ if(ev.target&&ev.target.closest&&ev.target.closest('.bd-tvb.rola')){ B.tv.mexeu=Date.now(); fase='alto'; setTimeout(()=>{ const bx=document.querySelector('.bd-tvb.rola'); if(bx) B.tv.rolY=bx.scrollTop; },50); } };
    ['wheel','touchmove','pointerdown'].forEach(e=>document.addEventListener(e,mexe,{passive:true,capture:true})); }
  /* 27/11 21h ("fica se tremendo"): o ajuste roda antes da tela ser pintada (microtarefa) e só refaz no resize se o tamanho mudou de verdade */
  let _tvTam='', _tvMob=null; window.addEventListener('resize',()=>{ const t=innerWidth+'x'+innerHeight; if(t===_tvTam) return; _tvTam=t; if(S.view==='bordotv'&&B.tv.mobR!=null&&tvMob()!==B.tv.mobR) P.rerender(); clearTimeout(tvCabe._t); tvCabe._t=setTimeout(()=>{ tvCabe(); mtCabe(); },150); });
  document.addEventListener('fullscreenchange',()=>setTimeout(tvCabe,200));
  const tvMob=()=>innerWidth<760;
  /* 03/12 noite ("essa legenda ocupa espaço necessário para a tela"): legenda curta (o texto completo no title) e rodapé numa linha só */
  /* 11/12/2026 ("deixe o filtro de pendente, Fixcol e Colafix fora do pesquisar, direto lá embaixo, e pode tirar a legenda"): os filtros ficam no
     rodapé da TV no lugar da legenda, valem sem abrir a pesquisa e ficam guardados no aparelho (localStorage bdTvFil). */
  function tvFiltros(){ return `<span class="bd-tvfl" role="group" aria-label="Filtros">${[['','Todas'],['Colafix','Colafix'],['Fixcol','Fixcol']].map(([v,n])=>`<button type="button" class="bd-tvcong" data-act="bd-tvemp" data-v="${v}" aria-pressed="${(B.tv.emp||'')===v}">${n}</button>`).join('')}<button type="button" class="bd-tvcong bd-tvqp" data-act="bd-tvpend" aria-pressed="${!!B.tv.pend}" title="Só os caminhões que ainda não finalizaram">⏳ Pendentes</button><span id="bd-tvfn" class="tvtx"></span></span>`; }
  const tvFilGuarda=()=>{ try{ localStorage.setItem('bdTvFil',JSON.stringify({emp:B.tv.emp||'',pend:!!B.tv.pend})); }catch(e){} };
  const lg=(c,t,ti)=>`<span class="lg"${ti?` title="${ti}"`:''}><i style="background:${c}"></i>${t}</span>`;
  function tvDiario(){ if(!B.lido.dia) return {k:'',h:'<p class="bd-tvvz">Carregando…</p>',f:''};
    const K=kpis(B.ent), vs=ordena(vivos(B.ent)), MAX=999; let rows=vs, esc_=0;
    if(vs.length>MAX){ const pat=vs.filter(e=>estado(e).k==='pend'), out=vs.filter(e=>estado(e).k!=='pend'); const cabe=Math.max(0,MAX-pat.length); rows=ordena(pat.concat(out.slice(-cabe))); esc_=vs.length-rows.length; }
    const k=`<span>No pátio <b>${K.pat.length}</b></span><span>Finalizados <b>${K.fim.length}</b></span>${(()=>{ const C=kgCarregado(vivos(B.ent).filter(e=>!e.des&&((e.et||{}).fim||(e.et||{}).carr))); return C.kg>0?`<span title="Peso dos caminhões já carregados hoje${C.sem?` · ${C.sem} sem peso no sistema`:''}">Carregado <b>${esc((C.kg/1000).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1}))} t</b>${C.sem?`<small class="bd-tvks"> +${C.sem} s/ peso</small>`:''}</span>`:''; })()}<span>Desistentes <b>${K.des.length}</b></span><span>Média no pátio <b>${esc(dur(K.med))}</b></span>`;
    if(!vs.length) return {k,h:'<p class="bd-tvvz">Nenhum caminhão chegou ainda hoje.</p>',f:''};
    /* 02/12/2026: quem pode marcar (faturamento) marca as etapas tocando na própria TV; login só da TV continua só vendo */
    const mk=(e,kk,h,tt)=>pode()&&!e.des?`<button type="button" class="bd-tvet" data-act="bd-et" data-v="${esc(e._id)}|${kk}" title="${esc(tt)}">${h}</button>`:h;
    /* 11/12 15h45 ("pode tirar a coluna Mix"): a TV não tem mais a coluna Mix (ETV); o caminhão esperando o Mix mostra a espera na coluna
       Faturado (é o que vem antes de faturar) e o toque ali marca o Mix, como antes. */
    const ETV=ETAPAS.filter(([k])=>k!=='mix');
    const cel=(e,k0,st)=>{ const kk=(k0==='fat'&&st.k==='pend'&&st.etapa==='mix'&&!(e.et||{}).fat)?'mix':k0; const t=(e.et||{})[k0]; if(e.des) return '<td class="tet"></td>'; if(ehDesc(e)&&kk!=='fim') return '<td class="tet na">—</td>'; if(t) return `<td class="tet">${mk(e,k0,esc(hm(t)),'Desmarcar '+ETN[k0])}</td>`; if(st.k==='pend'&&st.etapa===kk) return st.pern?`<td class="tet pern">${mk(e,kk,'🌙 '+esc(pernTxt(e)),'Marcar '+ETN[kk]+' agora')}</td>`:`<td class="tet ${st.atr?'atr':'pend'}">${mk(e,kk,(st.atr?'⚠ ':'')+esc(dur(st.min)),'Marcar '+ETN[kk]+' agora')}</td>`; return `<td class="tet nx">${mk(e,k0,'','Marcar '+ETN[k0]+' agora')}</td>`; };
    /* 14/12 16h52 ("os faturados não estão se destacando dos outros"): caminhão já faturado (e ainda no pátio) ganha a linha azul */
    const linha=e=>{ const st=estado(e), cls=(st.k==='fim'?'fim':st.k==='des'?'des':st.pern?'bd-pn':st.atr?'al':'')+(st.k==='pend'&&(e.et||{}).fat?' fat':'');
      const cgQ=e.fora?null:cargaDaEnt(e), q=norm(['nº'+e.ord,e.mot,e.cli,e.placa,e.repNome,(e.peds||[]).join(' '),cgQ&&cgQ.num,e.carga,e.fora,fjTxt(e)].filter(Boolean).join(' '));
      return `<tr class="${cls}" data-q="${esc(q)}" data-emp="${esc(empCurta(cgQ&&cgQ.emp))}" data-pend="${st.k==='pend'&&!st.pern?1:0}"><td class="b">${e.ord}</td><td class="l b mo" title="${esc(e.mot)}"><span class="cl2">${entPrio(e)&&st.k==='pend'?'<span class="bd-prt tv">★</span>':''}${esc(e.mot)}</span></td><td class="fre">${freteSelo(freteDe(e,cgQ))}</td>${(()=>{ /* 03/12 ("o nome do cliente ocupa muito espaço"): só o primeiro cliente e um +N que abre a lista */ /* 17/12: com a carga ligada, o cliente é o do Focco (a portaria às vezes digita o representante ou "freteiro" no cliente) */ const clF=cgQ&&cgQ.cli?String(cgQ.cli):'', cl=String(clF||e.cli||'').split(/\s*\/\s*/).filter(Boolean), tl=cl.join(' / ')+(clF&&e.cli&&norm(e.cli)!==norm(clF)?' · portaria digitou: '+e.cli:'');
        return cl.length?`<td class="l bd-cl1 tx" title="${esc(tl)}"><div><span>${esc(abrev(cl[0]))}</span>${cl.length>1?`<button type="button" class="bd-clm" data-act="bd-tvcli" data-v="${esc(e._id)}" aria-label="Ver os ${cl.length} clientes">+${cl.length-1}</button>`:''}</div></td>`:'<td class="nx"></td>'; })()}${ehDesc(e)?'<td class="cg"><span class="bd-tvds">descarga</span></td>':e.fora?(()=>{ const ps=e.peds||[], h=`<span class="bd-tvfo">${esc(e.fora)}</span>${ps.length?`<small class="bd-tvfp">${esc(ps.slice(0,2).join(' · '))}${ps.length>2?' +'+(ps.length-2):''}</small>`:''}`;
          return `<td class="cg" title="${esc(e.fora+' (fora do Focco)'+(ps.length?' · pedidos '+ps.join(', '):''))}">${pode()&&!e.des?`<button type="button" class="bd-tvadd bd-tvfob" data-act="bd-ed" data-v="${esc(e._id)}">${h}</button>`:h}</td>`; })():(()=>{ const cg=cargaDaEnt(e), cgOk=(()=>{ try{ const et=e.et||{}; if(et.carr||et.fim||e.des||!estMapa()) return false; const r=estFalta(cg?cg.it():[]); return r.conhecidos>0&&!r.falta.length&&r.conhecidos===r.total; }catch(er){ return false; } })(); return cg?`<td class="cg"><button type="button" class="bd-tvcgb${cgOk?' estok':''}"${cgOk?' title="Todos os itens com estoque no Focco"':''} data-act="bd-tvit" data-v="${esc(e._id)}" title="Ver os itens da carga">${esc(String(cgNumEnt(e,cg)||'itens').replace(/^0+(?=\d)/,''))}</button>${cpBt(cgNumEnt(e,cg))}${(()=>{ const et=e.et||{}, r=!et.carr&&!et.fim&&!e.des&&estMapa()?estFalta(cg.it()):null, sem=r&&r.falta.length, tr=r&&r.transf;
            return cg.emp||sem?`<small class="bd-tvemp ${/fixcol/i.test(cg.emp)?'fx':'cf'}"${sem?` title="${esc((tr?'Transferir da '+r.falta[0].ou+': ':'Sem estoque no Focco: ')+estTxt(r))}"`:''}>${esc(cg.emp||'')}${sem?`${cg.emp?' · ':''}<b class="${tr?'bd-tvtr':'bd-tvsem'}">${tr?'transferir':'sem estoque'}</b>`:''}</small>`:''; })()}${fjSel(e)}</td>`:(()=>{ /* 03/12 ("possibilidade de incluir os pedidos"): sem carga, quem pode marcar inclui pedidos/carga pela TV */
          const ps=e.peds||[], bt=(h,t)=>pode()&&!e.des?`<button type="button" class="bd-tvadd" data-act="bd-ed" data-v="${esc(e._id)}" title="${t}">${h}</button>`:h;
          return ps.length?`<td class="cg" title="${esc('Pedido'+(ps.length>1?'s ':' ')+ps.join(', ')+': nenhuma carga do Focco com '+(ps.length>1?'eles':'ele')+' ainda')}">${bt('<span class="bd-tvpd">sem carga</span>','Pedido sem carga no Focco: corrigir ou colocar o nº da carga')}${fjSel(e)}</td>`:`<td class="cg">${pode()&&!e.des?bt('+ pedido','Incluir os pedidos ou o nº da carga'):''}${fjSel(e)}</td>`; })(); })()}${(()=>{ const r=repDaEnt(e); return `<td class="l tx" title="${esc(r+(r!==(e.repNome||'')&&e.repNome?' · portaria marcou: '+e.repNome:''))}"><span class="cl2">${esc(abrev(r))}</span></td>`; })()}<td class="b pl" title="${esc(e.placa)}"><span class="cl2">${esc(e.placa)}</span></td><td class="ch2">${diaDe(e.cheg)!==B.diaLive?`<b>${esc(hm(e.cheg))}</b><small>${esc(br(diaDe(e.cheg)))}</small>`:esc(hm(e.cheg))}</td>${ehDesc(e)?'<td class="ag ag2l desc" title="Descarregamento de material"><b>Descarga</b><small>sem agenda</small></td>':(()=>{ const A=agEf(e), k=A.k, fe=k==='sem'?'':agEmDe(e), fd=fe?br(diaDe(fe)):'', se=solEmDe(e), sd=se?br(diaDe(se)):'', l=k==='antecipado'?['Veio antes','agenda '+br(A.d)]:k==='atrasado'?['Atrasado','era p/ '+br(A.d)]:k==='agendado'?(A.ant?['⏩ Antecipado','p/ hoje · era '+br(A.ant.de)]:['✓ Agendado','p/ hoje']):['Sem','agenda'];
        const ds=sd?'sol. '+sd:''; /* 03/12: "não precisa do ag, só o sol" */
        return `<td class="ag ag2l ${k}${A.ant?' ant':''}" title="${esc((k==='sem'?'Sem agenda':l.join(' '))+(sd?' · solicitado em '+sd:'')+(fd?' · agendado em '+fd:''))}"><b>${esc(l[0])}</b><small>${esc(l[1])}</small>${ds?`<small class="agfe">${esc(ds)}</small>`:''}</td>`; })()}<td class="b tvtp"${e.des?` title="${esc('Desistente · '+e.des.motivo)}"`:''}>${e.des?'<span class="cl2">Desist. · '+esc(e.des.motivo)+'</span>':tipoN(e)}</td>${ETV.map(([kk])=>cel(e,kk,st)).join('')}<td class="l tx vc" title="${esc(veicN(e.veic))}"><span class="cl2">${esc(veicTv(e.veic))}</span></td>${demCel(e,st)}${sepCol?P.sepCelula(e):''}</tr>`; };
    /* 28/11/2026 ("o motivo da demora tem que aparecer aqui"): coluna Motivo da demora na TV; atrasado sem motivo marcado aparece em vermelho */
    /* 03/12 ("no login do faturamento colocar o motivo aqui também"): quem pode marcar toca na célula e escolhe o motivo */
    const demBt=(e,h)=>pode()&&!e.des?`<button type="button" class="bd-tvdm" data-act="bd-dem" data-v="${esc(e._id)}" title="${e.dem?'Mudar o motivo da demora':'Colocar o motivo da demora'}">${h}</button>`:h;
    const demCel=(e,st)=>{ if(e.dem&&e.dem.motivo){ const t=e.dem.motivo+(e.dem.obs?' · '+e.dem.obs:''); return `<td class="l dem tx" title="${esc(t)}">${demBt(e,`<span class="cl2">${esc(t)}</span>`)}</td>`; } if(st.k==='pend'&&st.atr&&!ehDesc(e)) return `<td class="l demsem tx">${demBt(e,'⚠ Sem motivo')}</td>`; /* 17/12: descarga não cobra motivo em vermelho */ return `<td class="l tx">${st.k==='pend'&&pode()?demBt(e,'<span class="dmadd">+ motivo</span>'):''}</td>`; };
    /* 03/12 ("ajustar a TV do diário para no login do Marcelo ficar adequado ao celular"): no celular, um cartão por caminhão */
    if(tvMob()){ const cards=rows.map(e=>{ const st=estado(e), cls=st.k==='fim'?'fim':st.k==='des'?'des':st.pern?'pn':st.atr?'al':'', cl=String(e.cli||'').split(/\s*\/\s*/).filter(Boolean), cg=cargaDaEnt(e), A=agEf(e), se=solEmDe(e);
        const sit=st.k==='fim'?`<span class="mcs ok">✓ Saiu ${esc(hm(e.et.fim))}</span>`:st.k==='des'?`<span class="mcs mut">Desistiu</span>`:st.pern?`<span class="mcs pn">🌙 ${esc(pernTxt(e))}</span>`:`<span class="mcs ${st.atr?'atr':'pend'}">${esc(ETN[st.etapa]||'')} · ${st.atr?'⚠ ':''}${esc(dur(st.min))}</span>`;
        const ag=A.k==='antecipado'?'Agendado p/ '+br(A.d):A.k==='atrasado'?'Atrasado · era p/ '+br(A.d):A.k==='agendado'?(A.ant?'⏩ Antecipado p/ hoje · era '+br(A.ant.de):'✓ Agendado p/ hoje'):'Sem agenda';
        const q=norm(['nº'+e.ord,e.mot,e.cli,e.placa,e.repNome,(e.peds||[]).join(' '),cg&&cg.num,e.carga,fjTxt(e)].filter(Boolean).join(' '));
        return `<article class="bd-mc ${cls}${entPrio(e)&&st.k==='pend'?' prio':''}" data-q="${esc(q)}" data-emp="${esc(empCurta(cg&&cg.emp))}" data-pend="${st.k==='pend'&&!st.pern?1:0}"><header><span class="mcn">${e.ord}</span><div class="mch"><b>${entPrio(e)&&st.k==='pend'?'★ ':''}${esc(e.mot)}</b><small>${esc(e.placa)}${e.veic?' · '+esc(veicN(e.veic)):''} · ${tipoN(e)}${freteDe(e,cg)?' · ':''}${freteSelo(freteDe(e,cg))}</small></div>${sit}</header>
          <div class="mcl">${cl.length?`<span>${esc(abrev(cl[0]))}</span>${cl.length>1?`<button type="button" class="bd-clm" data-act="bd-tvcli" data-v="${esc(e._id)}">+${cl.length-1}</button>`:''}`:'<span class="mut">sem cliente</span>'}${cg?`<button type="button" class="bd-tvcgb" data-act="bd-tvit" data-v="${esc(e._id)}">${esc(String(cg.num||'itens').replace(/^0+(?=\d)/,''))}</button>${fjSel(e)}`:pode()&&!e.des?`<button type="button" class="bd-tvadd" data-act="bd-ed" data-v="${esc(e._id)}" style="margin-left:auto">${e.fora?esc(e.fora):(e.peds||[]).length?'sem carga':'+ pedido'}</button>`:''}</div>
          <div class="mci"><span>Chegou <b>${esc(hm(e.cheg))}</b>${diaDe(e.cheg)!==B.diaLive?' '+esc(br(diaDe(e.cheg))):''}</span>${e.entrou&&e.entrou.em?`<span>Entrou <b>${esc(hm(e.entrou.em))}</b></span>`:''}<span class="ag ${A.k}">${esc(ag)}${se?' · sol. '+esc(br(diaDe(se))):''}</span></div>
          ${e.des?'':`<div class="mce">${ETAPAS.filter(([kk])=>!ehDesc(e)||kk==='fim').map(([kk,nm])=>{ const t=(e.et||{})[kk], at=st.k==='pend'&&st.etapa===kk; return `<div class="${t?'ok':at?(st.atr?'atr':'pend'):''}"><small>${esc(nm)}</small>${mk(e,kk,t?esc(hm(t)):at?(st.pern?'🌙':esc(dur(st.min))):'—','Marcar '+nm)}</div>`; }).join('')}</div>`}
          ${(()=>{ const t=e.dem&&e.dem.motivo?e.dem.motivo+(e.dem.obs?' · '+e.dem.obs:''):''; if(t) return `<div class="mcd">${demBt(e,'Demora: '+esc(t))}</div>`; if(st.k==='pend'&&st.atr) return `<div class="mcd sem">${demBt(e,'⚠ Sem motivo da demora')}</div>`; return st.k==='pend'&&pode()?`<div class="mcd add">${demBt(e,'+ motivo da demora')}</div>`:''; })()}</article>`; }).join('');
      return {k,h:`<div class="bd-mcs">${cards}</div>`,f:''}; }
    /* 11/12 16h43 ("o login da Roberta não pode ter a coluna separação, essa coluna é só para o faturamento"): só o cargo Faturamento e a administradora */
    const sepCol=!!P.sepCelula&&pode()&&ehFatCargo(); /* 10/12 ("cadê? estou no login do faturamento"): o faturamento abre a TV pelo link ↗ (?tv=bordo); quem não grava (TV do pátio, cargo tvbordo) não vê */ /* 10/12: coluna Separação só no diário do faturamento, não na TV do pátio */
    /* 11/12 (letra maior na TV): larguras refeitas para Nº, Placa, Tipo e as horas com alerta caberem */
    /* 11/12: sem a coluna Mix (15 ou 16 colunas) */
    /* 11/12: sem as colunas Mix e Entrada (14 colunas, 15 com Separ.) */
    /* 14/12: + coluna Frete (3%, "pequeno") depois do Motorista */ const cg=sepCol?'<colgroup><col style="width:3.5%"><col style="width:9.5%"><col style="width:3%"><col style="width:9.5%"><col style="width:7%"><col style="width:5%"><col style="width:7.5%"><col style="width:5%"><col style="width:7%"><col style="width:6.5%"><col style="width:6%"><col style="width:6%"><col style="width:5.5%"><col style="width:5.5%"><col style="width:7.5%"><col style="width:6%"></colgroup>':'<colgroup><col style="width:3.5%"><col style="width:10.5%"><col style="width:3%"><col style="width:11%"><col style="width:7%"><col style="width:5.5%"><col style="width:7.5%"><col style="width:5%"><col style="width:7%"><col style="width:6.5%"><col style="width:6%"><col style="width:6%"><col style="width:5.5%"><col style="width:6%"><col style="width:10%"></colgroup>';
    const h=`<table class="bd-tvtab fixa pad">${cg}<thead><tr><th>Nº</th><th class="l">Motorista</th><th class="frh" title="Tipo de frete da carga no Focco (CIF: a Colafix paga · FOB: o cliente paga)">Frete</th><th class="l">Cliente</th><th>Carga</th><th class="l" title="Representante">Repres.</th><th>Placa</th><th>Chegada</th><th>Agenda</th><th>Tipo</th>${ETV.map(([,n])=>`<th>${n}</th>`).join('')}<th class="l">Veículo</th><th class="l">Motivo da demora</th>${sepCol?'<th class="psep-th" title="O que vai para o tablet da separação (picados) e conversa com ela">Separ.</th>':''}</tr></thead><tbody>${rows.map(linha).join('')}</tbody></table>`;
    return {k,h,f:lg('#c9ecd6','Finalizado')+lg('#e64640','Esperando','Etapa pendente (tempo esperando)')+lg('#8f1d19','Atrasado','Atrasado: passou do tempo combinado')+lg('#d5dadd','Desistente')+lg('#e3e6e9','🌙 Outro dia','Fica para outro dia (relógio parado)')}; }
  function tvAgend(){ if(!B.lido.ag) return {k:'',h:'<p class="bd-tvvz">Carregando os agendamentos…</p>',f:''};
    const h0=B.diaLive, dias=[h0,proxUtil(h0,1),proxUtil(h0,2)], vs=vivos(B.ent), agora=new Date();
    /* 07/12: também o caminhão ligado só pelo nº da carga (agsVivosEnt), calculado uma vez por tela */
    const vivoIdx=new Map(); vs.forEach(e=>{ try{ agsVivosEnt(e).forEach(a=>{ if(!vivoIdx.has(a._id)) vivoIdx.set(a._id,e); }); }catch(er){} });
    const entDoAg=x=>vs.find(e=>agIdsDe(e).includes(x._id)||(e.peds||[]).some(p=>pedsDe(x).includes(p)))||vivoIdx.get(x._id);
    const repDoAg=x=>{ const s=B.sol.find(s=>(s.lib||{}).agId===x._id)||solDosPeds(pedsDe(x)), a=(s&&s.repNome)||'', b=x.rep||''; return a&&!repEmpresa(a)?a:b&&!repEmpresa(b)?b:a||b; };
    /* 03/12 ("no agendamento marcar qual o número no diário de bordo"): a situação começa com o nº do caminhão no Diário */
    const sit=(x,d)=>{ if(d===h0&&x.data&&x.data<h0&&ficouAg(x)) return ['Ficou de '+dsem(x.data)+' '+br(x.data)+' · reagendar','atr',''];
      const e=entDoAg(x); if(e){ const st=estado(e), n=e.ord?'Nº '+e.ord+' · ':''; if(st.k==='fim') return [n+'finalizado '+hm(e.et.fim),'ok','fim']; if(st.k==='des') return [n+'desistiu '+hm(e.des.em),'mut','des']; return [n+(x.fat||(e.et||{}).fat?'no pátio · faturado':'no pátio '+hm(e.cheg)),x.fat||(e.et||{}).fat?'fat':'ok',x.fat||(e.et||{}).fat?'fatr':'fim']; }
      if(x.chegou) return ['No pátio · chegou '+hm(x.chegou),'ok','fim'];
      if(d===h0){ const m=String(x.hora||'').match(/^(\d{1,2}):(\d{2})/); if(m){ const t=new Date(h0+'T'+m[1].padStart(2,'0')+':'+m[2]+':00'); if(agora>t) return ['Não chegou · '+dur(minDe(t.toISOString()))+' atrasado','atr','']; } return ['Aguardando chegada','mut','']; }
      return ['Agendado','mut','']; };
    let n=0, hoje_=0, cheg=0, kg=0, esc_=0, prox=0; const blocos=[];
    const fic=B.ag.filter(ficouAg).sort((a,b)=>String(a.data).localeCompare(String(b.data))), nFic=fic.length;
    dias.forEach((d,i)=>{ let xs=B.ag.filter(x=>x.status==='agendado'&&x.data===d).sort((a,b)=>(agPrio(b)-agPrio(a))||String(a.hora||'99').localeCompare(String(b.hora||'99'))||(+a.ordemDia||0)-(+b.ordemDia||0));
      if(i===0) xs=fic.concat(xs);
      if(i===0){ hoje_=xs.length-nFic; kg+=kgTvSoma(xs.slice(nFic)); xs.slice(nFic).forEach(x=>{ if(entDoAg(x)||x.chegou) cheg++; }); const fins=vs.filter(e=>(e.et||{}).fim&&(agIdsDe(e).length||[...vivoIdx.values()].includes(e))), fimHj=fins.length; esc_=fimHj; hoje_+=fimHj; cheg+=fimHj;
        /* 07/12 ("Peso do dia" não somava as cargas que já saíram): soma o peso dos agendamentos dos caminhões finalizados hoje */
        { const vz=new Set(), as=[]; fins.forEach(e=>agsVivosEnt(e).forEach(a=>{ if(!vz.has(a._id)){ vz.add(a._id); as.push(a); } })); kg+=kgTvSoma(as); } }
      else prox+=xs.length;
      blocos.push({d,i,xs}); n+=xs.length; });
    const nAnt=new Set(agPool().filter(x=>(x.status==='agendado'||x.status==='carregado')&&x.data===h0&&antDe(x)).map(x=>x.carga?'c'+String(x.carga).replace(/\D/g,'').replace(/^0+/,''):'a'+x._id)).size;
    const nRg=new Set(agPool().concat(B.ag||[]).filter(x=>x.status!=='cancelado'&&(x.reag||[]).some(a=>!a.ant&&String(a.em||'').slice(0,10)===h0)).map(x=>x.carga?'c'+String(x.carga).replace(/\D/g,'').replace(/^0+/,''):'a'+x._id)).size; /* cargas que mudaram de dia hoje */
    /* 18/12 14h08 ("o hoje, amanhã e outros dias ficam parecendo o mesmo; falta a informação de quantos faltam chegar"): Faltam chegar logo depois de Agendados hoje (o topo corta o que não cabe no fim) */
    const falt=Math.max(0,hoje_-cheg);
    const k=`<span>Agendados hoje <b>${hoje_}</b></span><span class="${falt?'fc':''}">Faltam chegar <b>${falt}</b></span><span>Já chegaram <b>${cheg}</b></span><span>Peso do dia <b>${esc(fT(kg))}</b></span>${nAnt?`<span>Antecipados hoje <b>${nAnt}</b></span>`:''}${nRg?`<span title="Cargas que mudaram para outro dia hoje">Reagendados hoje <b>${nRg}</b></span>`:''}<span>Próximos dias <b>${prox}</b></span>`;
    /* 28/11/2026: coluna Material ("falta X itens") saiu da TV a pedido */
    /* 02/12/2026 ("melhorar o visual e incluir a possibilidade de ver os itens"): carga vira botão com a empresa (abre os itens),
       vários clientes = o 1º + "+N", pedidos até 3 + "+N", paletes embaixo do peso, horário e veículo juntos, situação em selo,
       e a faixa do dia com o total de cargas e de peso */
    const palDe=x=>{ try{ const r=P.agSomaItens&&(x.itens||[]).length?P.agSomaItens((x.itens||[]).map(i=>({c:i.cod||i.c||'',d:i.desc||i.d||'',un:i.un||i.um||'',q:+(i.qtd!=null?i.qtd:i.q)||0}))):null; return r&&r.pal>0?r.pal:0; }catch(e){ return 0; } };
    const fN1=v=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
    const linha=(x,d)=>{ const s=sit(x,d), pT=pesoTvDe(x), peso=pT.kg, pal=pT.pal!=null?pT.pal:palDe(x), cg=cargaDoAg(x), emp=cg&&cg.emp||'';
      const clis=String(x.cliente||'').split(/\s+\/\s+/).filter(Boolean), ps=pedsDe(x), vc=veicN(x.veiculo)||'';
      const cli=clis.length?`<span class="agc1">${esc(clis[0])}</span>${clis.length>1?`<span class="agmais">+${clis.length-1} cliente${clis.length>2?'s':''}</span>`:''}`:'<span class="mut">—</span>';
      const ped=ps.slice(0,3).map(esc).join(' · ')+(ps.length>3?` <span class="agmais">+${ps.length-3}</span>`:'');
      /* 17/12 18h09 ("o número de carga está como itens"): sem carga no agendamento, usa a carga do Focco achada pelos pedidos; sem nenhuma, "sem carga" */
      const cgN0=x.carga||(()=>{ try{ const c=cargaDoAg(x); return c&&c.num?String(c.num).replace(/^0+(?=\d)/,''):''; }catch(er){ return ''; } })();
      const cgB=(cgN0?`<button type="button" class="bd-tvcgb ag" data-act="bd-tvit" data-v="ag:${esc(x._id)}" title="Ver os itens da carga">${esc(cgN0)}</button>${cpBt(cgN0)}`:`<button type="button" class="bd-tvcgb ag sem" data-act="bd-tvit" data-v="ag:${esc(x._id)}" title="Ainda não há carga no Focco para ${esc(pedsDe(x).join(', ')||'este pedido')}. Toque para ver os itens do pedido.">sem carga</button>`)+`${emp?`<small class="bd-tvemp ${/fixcol/i.test(emp)?'fx':'cf'}">${esc(emp)}</small>`:''}`;
      const pr=agPrio(x), prB=antSelo(x,'bd-antb')+reagSelo(x,'bd-antb rg')+(x.status!=='carregado'?fatSelo(x)+sepSelo(x):'')+(pode()?`<button type="button" class="bd-prb${pr?' on':''}" data-act="bd-prio" data-v="${esc(x._id)}" aria-pressed="${pr}" title="${pr?'Tirar a prioridade':'Marcar como prioridade'}">${pr?'★ Prioridade':'☆'}</button>`:pr?'<span class="bd-prb on">★ Prioridade</span>':'');
      const eQ=entDoAg(x), dn=eQ&&eQ.ord?String(eQ.ord):(x.diario?String(x.diario):''), q=norm([dn?'nº'+dn:'',x.carga,x.cliente,repDoAg(x),ps.join(' '),x.placa,x.transp].filter(Boolean).join(' '));
      return `<tr class="${s[2]}${pr?' prio':''}" data-q="${esc(q)}" data-emp="${esc(empCurta(emp))}"><td class="cg">${cgB}</td><td class="l b agcli" title="${esc(x.cliente||'')}">${cli.includes('class="agc1"')?cli.replace('<span class="agc1">','<span class="agc1">'+prB):prB+cli}</td><td class="l" title="${esc(repDoAg(x))}">${esc(abrev(repDoAg(x)))}</td><td class="l agped" title="${esc(ps.join(' · '))}">${ped}</td><td class="agpeso"><b>${peso?esc(fT(peso)):'—'}</b>${pal?`<small>${fN1(pal)} pal.</small>`:''}</td>${B._tvHr?`<td class="aghr">${x.hora?`<b>${esc(x.hora)}</b>`:'<span class="mut">—</span>'}${vc?`<small>${esc(vc)}</small>`:''}</td>`:''}<td class="st"><span class="agst ${s[1]}">${esc(s[0])}</span></td></tr>`; };
    const amanha=addD(h0,1), nomeDia=(d,i)=>(i===0?'Hoje · ':d===amanha?'Amanhã · ':i===1?'Próximo dia · ':'')+DSL[new Date(d+'T12:00:00').getDay()]+', '+br(d);
    const resDia=(xs,i)=>{ if(!xs.length) return ''; const kgD=kgTvSoma(xs);
      if(i===0){         return `<span class="agdr">${xs.length} carga${xs.length>1?'s':''}${kgD?' · '+esc(fT(kgD)):''}</span><span class="agdk">${/* 18/12 14h19 ("lá em cima se repete as informações"): Faltam chegar / Já chegaram ficam só no topo; aqui só o que explica a lista */''}${esc_?`<span>Finalizados <b>${esc_}</b> (escondidos)</span>`:''}${nFic?`<span class="fic">${nFic} ficou de antes (reagendar)</span>`.replace('ficou',nFic>1?'ficaram':'ficou'):''}</span>`; }
      return `<span class="agdr">${xs.length} carga${xs.length>1?'s':''}${kgD?' · '+esc(fT(kgD)):''}</span>`; };
    /* 07/12/2026 ("por enquanto não estamos marcando horário"): a coluna Horário só aparece se alguma carga da lista tiver hora ou veículo; sem ela, o espaço vai para Cliente */
    const hr=B._tvHr=blocos.some(b=>b.xs.some(x=>x.hora||veicN(x.veiculo))), nc=hr?7:6;
    const cgr=hr?'<col style="width:13%"><col style="width:25%"><col style="width:12%"><col style="width:14%"><col style="width:9%"><col style="width:8%"><col style="width:19%">':'<col style="width:13%"><col style="width:31%"><col style="width:13%"><col style="width:15%"><col style="width:9%"><col style="width:19%">';
    const h=`<table class="bd-tvtab ag ag2 fixa"><colgroup>${cgr}</colgroup><thead><tr><th>Carga <small>(toque: itens)</small></th><th class="l">Cliente</th><th class="l">Representante</th><th class="l">Pedidos</th><th>Peso</th>${hr?'<th>Horário</th>':''}<th>Situação</th></tr></thead><tbody>${blocos.map(b=>`<tr class="dia ${b.i===0?'d0':b.i===1?'d1':'dn'}"><td colspan="${nc}" class="l"><span>${esc(nomeDia(b.d,b.i))}</span>${resDia(b.xs,b.i)}</td></tr>`+(b.xs.length?b.xs.map(x=>linha(x,b.d)).join(''):`<tr class="vz"><td colspan="${nc}" class="l mut">Nenhuma carga agendada.</td></tr>`)).join('')}</tbody></table>`;
    return {k,h,f:lg('#c9ecd6','Já chegou')+lg('#fdecd6','Faturado','Faturado, falta carregar')+lg('#8f1d19','Atrasado','Passou do horário e não chegou')}; }

  /* ---------- tela: Solicitações (faturamento) ---------- */
  function vSol(){ iniciar(); const ab=B.solAba;
    const tabs=`<nav class="bd-tabs" aria-label="Solicitações">${[['quadro','Quadro'],['reps','Representantes'],['ajustes','Ajustes']].filter(([k])=>k==='quadro'||adm()).map(([k,n])=>`<button type="button" data-act="bd-saba" data-v="${k}" aria-pressed="${ab===k}">${n}</button>`).join('')}${ab==='quadro'?`<input type="search" id="bd-sq" class="bd-sq" placeholder="Pesquisar cliente, pedido, carga, representante ou produto" aria-label="Pesquisar solicitações (também por produto: código ou nome)" autocomplete="off" value="${esc(B.sq||'')}">`:''}</nav>`;
    if(ab==='quadro') Promise.resolve().then(sqAplica); /* 07/12: antes de pintar (com setTimeout a tela mostrava tudo por um instante) */
    if(!B.lido.cfg||!B.lido.sol) return '<section class="card"><div class="empty">Carregando…</div></section>';
    const corpo=ab==='reps'&&adm()?vReps():ab==='ajustes'&&adm()?vAjustes():vQuadro();
    return corpo.replace('<!--tabs-->',tabs)+ovHtml()+(B.tv.itens&&(B.tv.itens.sol||B.tv.itens.quadro)?tvItensHtml():''); }
  /* 03/12 (noite, "melhorar o layout dessas abas para o mais útil possível · o nome de quem agendou · a data que está no Focco") */
  const pedsCurto=ps=>{ ps=ps||[]; return ps.length>4?ps.slice(0,3).join(' · ')+` <span class="bd-pmais" title="${esc(ps.join(', '))}">+${ps.length-3}</span>`:ps.map(esc).join(' · '); };
  const focDiaDe=peds=>{ const f=focCargas(peds||[]).filter(o=>!o.naoEnc&&o.c.dia); return f.length?f.map(o=>o.c.dia).sort()[0]:''; };
  /* nº da carga do Focco sem zeros → chave em B.ger.cargas (uma vez por desenho) */
  const gerIdx=()=>memo('gix','',()=>{ const C=(B.ger&&B.ger.cargas)||{}, m=new Map(); Object.keys(C).forEach(x=>{ const z=x.replace(/^0+/,''); if(!m.has(z)) m.set(z,x); }); return m; });
  /* 14/12/2026 ("tem como puxar o tipo de frete da carga e colocar uma coluna pequena do lado do motorista?"): o "Tipo de frete" que o robô
     lê no Gerenciar cargas do Focco (cargasfocco/gerenciar → cargas[nº].frete), da(s) carga(s) do caminhão. CIF = a Colafix paga o frete;
     FOB = o cliente paga/retira. Sem carga do Focco ou sem o campo: fica vazio. */
  const freteN=t=>/fob/i.test(t||'')?'FOB':/cif/i.test(t||'')?'CIF':String(t||'').trim();
  function freteDe(e,cg){ try{ if(!e||e.fora||ehDesc(e)) return ''; cg=cg===undefined?cargaDaEnt(e):cg; if(!cg||!cg.num) return ''; const C=(B.ger&&B.ger.cargas)||{}, s0=new Set();
      String(cg.num).split(/\s*\+\s*/).forEach(n=>{ const k=gerIdx().get(String(n).replace(/\D/g,'').replace(/^0+/,'')), c=k&&C[k]; if(!c) return; const f=c.frete||((c.outras||[]).find(x=>x&&x.frete)||{}).frete; if(f) s0.add(freteN(f)); });
      return [...s0].join('/'); }catch(er){ return ''; } }
  const freteTit=f=>f==='CIF'?'CIF: a Colafix paga o frete':f==='FOB'?'FOB: o cliente paga o frete':f?'Frete: '+f:'Sem o tipo de frete no Focco';
  const freteSelo=f=>f?`<span class="bd-fre ${f==='FOB'?'fob':f==='CIF'?'cif':'out'}" title="${esc(freteTit(f))}">${esc(f)}</span>`:'';
  const focDiaCarga=num=>{ const C=(B.ger&&B.ger.cargas)||{}, z=String(num||'').replace(/\D/g,'').replace(/^0+/,''); if(!z) return ''; const k=gerIdx().get(z); return k&&!C[k].naoEnc?C[k].dia||'':''; };
  const focChip=(fd,agd)=>fd?`<span class="bd-pi ${agd&&fd!==agd?'warn':''}" title="Data da carga no Focco${agd&&fd!==agd?': diferente do dia agendado':''}">Focco ${esc(dsem(fd)+' '+br(fd))}${agd&&fd!==agd?' ≠ agendado':''}</span>`:'';
  const quemAg=(por,em)=>por?`<div class="bd-cdq">Agendado por <b>${esc(por)}</b>${em?' · '+esc(br(diaDe(em))+' '+hm(em)):''}</div>`:'';
  /* 16/12 14h50 ("gostaria de poder verificar os agendamentos por produto também; tem cargas que não estão agendadas que têm autonivelante"):
     a pesquisa do quadro também acha pelo código ou nome do produto das cargas; o cartão mostra quanto daquele produto tem e a coluna soma. */
  function itBusca(its){ try{ its=(typeof its==='function'?its():its)||[]; }catch(er){ its=[]; } const m=new Map();
    its.forEach(i=>{ const q=+(i.q!=null?i.q:i.qtd)||0, c=String(i.c||i.cod||'').trim(), d=String(i.d||i.desc||'').trim(); if(!c&&!d) return; const k=(c||d).toUpperCase(), o=m.get(k)||{c,d,un:String(i.un||i.um||'').toUpperCase(),q:0}; o.q+=q; m.set(k,o); });
    const L=[...m.values()]; return {b:norm(L.map(o=>o.c+' '+o.d).join(' ')), a:L.length?` data-i="${esc(L.map(o=>[o.c,o.d,o.q,o.un].map(x=>String(x).replace(/[|;]/g,' ')).join('|')).join(';'))}"`:''}; }
  function cartaoCarr(s){ const IB=itBusca(()=>{ const fo=focObj(s.peds); return fo?fo.it():[]; }), bb=norm([s.cli,s.repNome,(s.peds||[]).join(' '),s.obs,s.diario].join(' '))+' '+IB.b;
    return `<article class="bd-cd carr" data-b="${esc(bb)}"${IB.a} id="bd-cd-${esc(s._id)}"><div class="bd-cdh"><b>${esc(s.cli||'Cliente não informado')}</b><small>${esc(s.repNome||'sem representante')}</small>${emChip({sol:s._id,peds:s.peds})}</div>
      <div class="bd-cdp">${pedsCurto(s.peds)}</div><div class="bd-pis"><span class="bd-pi ok">✓ Carregado ${esc(dsem(diaDe(s.carregado))+' '+br(diaDe(s.carregado))+' · '+hm(s.carregado))}</span>${s.diario?`<span class="bd-pi">Diário nº ${esc(s.diario)}</span>`:''}</div>${s.lib?quemAg(s.lib.por,s.lib.em):''}</article>`; }
  /* 02/12/2026 ("deixe possível alterar o número dos pedidos"): editar os pedidos da solicitação no próprio cartão */
  function pedLinha(s){ const E=B.edPed&&B.edPed[s._id];
    if(E) return `<div class="bd-cdpe"><label class="bd-lb">Pedidos <small>(separe por vírgula ou espaço)</small><input id="bd-pe-${esc(s._id)}" class="bd-in" inputmode="numeric" autocomplete="off" value="${esc(E.txt)}"${E.err?' aria-invalid="true"':''}></label>${E.err?`<p class="bd-err" role="alert">${esc(E.err)}</p>`:''}<div><button type="button" class="bd-b1 sm" data-act="bd-s-pok" data-v="${esc(s._id)}">Salvar pedidos</button><button type="button" class="bd-lk" data-act="bd-s-px" data-v="${esc(s._id)}">Cancelar</button></div></div>`;
    return `<div class="bd-cdp">${pedsCurto(s.peds)}${pode()&&!s.carregado?` <button type="button" class="bd-lk bd-pedit" data-act="bd-s-ped" data-v="${esc(s._id)}" title="Corrigir os números dos pedidos">editar</button>`:''}</div>`; }
  async function salvaPeds(id){ const s=solDe(id), E=B.edPed&&B.edPed[id]; if(!s||!E) return; const t=document.getElementById('bd-pe-'+id); if(t) E.txt=t.value;
    const ps=[...new Set(String(E.txt||'').split(/[^0-9]+/).filter(x=>x.length>=3))];
    if(!ps.length){ E.err='Digite pelo menos um número de pedido.'; P.render(); return; } if(ps.length>20){ E.err='No máximo 20 pedidos.'; P.render(); return; }
    const antes=(s.peds||[]).join(', '); if(ps.join(',')===(s.peds||[]).join(',')){ delete B.edPed[id]; P.render(); return; }
    try{ await solMuda(id,{peds:ps},'Pedidos alterados: '+antes+' → '+ps.join(', ')); s.peds=ps; delete B.edPed[id]; P.toast('Pedidos alterados: '+ps.join(', ')+(s.st==='liberado'?'. O agendamento já liberado não foi mudado: confira nos Agendamentos.':'.')); }catch(e){ P.erro(e); } P.render(); }
  function cartao(s){ const cl=solCol(s), ag=Date.now(), conf=s.prazoConf?new Date(s.prazoConf).getTime():0, h=hoje(), lib=s.st==='liberado', pend=!lib;
    const atr=pend&&conf&&ag>conf, vh=pend&&conf&&!atr&&diaDe(s.prazoConf)===h;
    const p1=lib?`<span class="bd-pi ok">${esc(dsem(s.lib.dia)+' '+br(s.lib.dia)+(s.lib.hora?' · '+s.lib.hora:''))}</span>`:atr?`<span class="bd-pi crit">Atrasado · era até ${esc(hm(s.prazoConf))} de ${esc(br(diaDe(s.prazoConf)))}</span>`:vh?`<span class="bd-pi warn">Confirmar em ${esc(dur(minDe(new Date().toISOString(),s.prazoConf)))}</span>`:`<span class="bd-pi">Confirmar até ${esc(dsem(diaDe(s.prazoConf))+' '+br(diaDe(s.prazoConf)))} 12:00</span>`;
    const p2=lib?(s.carregado?`<span class="bd-pi ok">Carregado ${esc(hm(s.carregado))}</span>`:s.chegou?`<span class="bd-pi info">Chegou ${esc(hm(s.chegou))}</span>`:s.lib.noPrazo===false?'<span class="bd-pi">Confirmado fora do prazo</span>':'<span class="bd-pi">Confirmado no prazo</span>'):`<span class="bd-pi">Carregar até ${esc(dsem(s.prazoCarr)+' '+br(s.prazoCarr))}</span>`;
    const F=B.libF[s._id], ac=s.acao&&!s.acao.feito?s.acao:null;
    if(cl==='carr') return cartaoCarr(s);
    const acts=!pode()?'':F?formLib(s,F):cl==='rec'?`${avalHtml(s)}<button type="button" class="bd-b1 sm" data-act="bd-s-mont" data-v="${esc(s._id)}" title="Ou arraste o cartão para Carga montada">Carga montada →</button><button type="button" class="bd-lk" data-act="bd-s-canc" data-v="${esc(s._id)}">Cancelar</button>`
      :cl==='carga'?`${avalHtml(s)}${s.montada&&!agsLocal(s.peds).length?`<button type="button" class="bd-lk" data-act="bd-s-desm" data-v="${esc(s._id)}">← Voltar para recebidas</button>`:''}<button type="button" class="bd-lk" data-act="bd-s-canc" data-v="${esc(s._id)}">Cancelar</button>`
      :s.st==='avaliacao'?`${avalHtml(s)}<button type="button" class="bd-lk" data-act="bd-s-volta" data-v="${esc(s._id)}">Voltar</button><button type="button" class="bd-lk" data-act="bd-s-canc" data-v="${esc(s._id)}">Cancelar</button>`
      :`<button type="button" class="bd-b0 sm" data-act="bd-s-copia" data-v="${esc(s._id)}">Copiar resposta</button>${s.lib&&s.lib.dia&&s.lib.dia>hoje()?`<button type="button" class="bd-b1 sm bd-antbt" data-act="bd-s-ant" data-v="${esc(s._id)}">⏩ Antecipar para hoje</button>`:''}<button type="button" class="bd-lk" data-act="bd-s-lib" data-v="${esc(s._id)}">Mudar dia</button><button type="button" class="bd-lk" data-act="bd-s-canc" data-v="${esc(s._id)}">Cancelar</button><button type="button" class="bd-lk ok" data-act="bd-s-atend" data-v="${esc(s._id)}" title="Já carregou (sem passar pelo diário): marca como atendida e tira da TV">✓ Atendido</button>`;
    const IB=itBusca(()=>{ const fo=focObj(s.peds); return fo?fo.it():[]; }), bb=norm([s.cli,s.repNome,(s.peds||[]).join(' '),s.obs,s.veic,agsLocal(s.peds).map(x=>x.carga||'').join(' '),focCargas(s.peds).map(o=>o.num).join(' ')].join(' '))+' '+IB.b;
    return `<article class="bd-cd${atr?' atr':vh?' hoje':''}" data-b="${esc(bb)}"${IB.a} id="bd-cd-${esc(s._id)}"${pode()&&cl!=='conf'&&!(B.edPed&&B.edPed[s._id])?` draggable="true" data-bd-drag="${esc(s._id)}"`:''}><div class="bd-cdh"><b>${esc(s.cli||'Cliente não informado')}</b><small>${esc(s.repNome||'sem representante')}</small>${emChip({sol:s._id,peds:s.peds})}</div>
      ${pedLinha(s)}${solCgResumo(s)}<div class="bd-cdi">${s.origem==='link'?'Pelo link do representante':s.origem==='email'?'Email':s.origem==='focco'?'Pedido pelo faturamento (carga do Focco)':s.origem==='login'?'Pelo login do representante':'Pelo painel'} · ${esc(br(diaDe(s.recebido))+' '+hm(s.recebido))}${s.quer&&s.quer.dia?' · pediu '+esc(dsem(s.quer.dia)+' '+br(s.quer.dia))+(s.quer.turno?' '+esc(s.quer.turno):''):''}${s.veic?' · '+esc(veicN(s.veic)):''}</div>
      ${s.obs?`<div class="bd-cdo">“${esc(s.obs)}”</div>`:''}<div class="bd-pis">${p1}${p2}${focChip(focDiaDe(s.peds),lib?s.lib.dia:'')}${(()=>{ if(s.carregado) return ''; const fo=focObj(s.peds||[]); if(!fo) return ''; const fc=focCargas(s.peds||[]).find(o=>!o.naoEnc&&o.num), ax=agsLocal(s.peds).find(x=>x.carga), k=ax?cgKey(ax):fc?'c'+String(fc.num).replace(/\D/g,'').replace(/^0+/,''):'s'+s._id;
        return estPill(estFalta(fo.it(),'',{key:k,ord:lib&&s.lib.dia?(s.lib.dia<h?h:s.lib.dia)+' '+(s.lib.hora||'99:99'):''})); })()}</div>${lib?quemAg(s.lib.por,s.lib.em):''}
      ${ac?`<div class="bd-acao"><b>${ac.tipo==='cancelar'?'O representante pediu para cancelar':'O representante pediu para reagendar'+(ac.dia?' para '+esc(dsem(ac.dia)+' '+br(ac.dia))+(ac.turno?' ('+esc(ac.turno)+')':''):'')}</b>${ac.motivo?`<span>${esc(ac.motivo)}</span>`:''}${pode()?`<div><button type="button" class="bd-b1 sm" data-act="bd-s-aok" data-v="${esc(s._id)}">${ac.tipo==='cancelar'?'Cancelar o agendamento':'Mudar o dia'}</button><button type="button" class="bd-lk" data-act="bd-s-ano" data-v="${esc(s._id)}">Recusar</button></div>`:''}</div>`:''}
      <div class="bd-cda">${acts}</div>${(()=>{ /* 16/12 16h01 ("não está dando o PDF do separar antes"): o cartão da solicitação (Carga montada / Carga confirmada) não tinha o botão */
        if(s.carregado||cl==='rec') return ''; const fc=focCargas(s.peds||[]).filter(o=>!o.naoEnc&&o.num), num=(fc[0]&&fc[0].num)||((agsLocal(s.peds).find(x=>x.carga)||{}).carga)||''; if(!sepK(num)) return '';
        B.sepSrc[sepK(num)]={its:()=>{ const fo=focObj(s.peds||[]); return fo?fo.it()||[]:[]; },info:{dia:fo0dia(s),transp:'',cli:s.cli||'',peds:(s.peds||[]).map(p=>({n:p,cli:s.cli||'',emp:''}))}};
        return sepBloco(num); })()}</article>`; }
  const fo0dia=s=>{ try{ return focDiaDe(s.peds)||''; }catch(er){ return ''; } };
  /* 27/11/2026 (faturamento): a solicitação fica dentro do módulo Agendamentos. Avaliar leva ao Agendamentos para importar o PDF
     do pedido e escolher o dia lá; com o dia escolhido, volta aqui (ou na faixa do Agendamentos) para Confirmar ao representante. */
  /* 07/12/2026 ("a tela anda travando"): resultado guardado só durante UM desenho da tela (zera na microtarefa seguinte).
     O quadro chamava cargaDoAg/focCargas/agsLocal/fatCarga centenas de vezes por desenho, cada vez varrendo tudo (metade do tempo). */
  const tick={m:null};
  const memo=(nome,k,fn)=>{ if(!tick.m){ tick.m=new Map(); Promise.resolve().then(()=>{ tick.m=null; }); } const kk=nome+'\u0001'+k; if(tick.m.has(kk)) return tick.m.get(kk); const v=fn(); tick.m.set(kk,v); return v; };
  const agsLocal=peds=>memo('agl',(peds||[]).join(','),()=>agsLocal0(peds));
  const agsLocal0=peds=>{ const ps=(peds||[]).map(p=>String(p).replace(/\D/g,'')).filter(Boolean); return (B.ag||[]).filter(x=>x.status!=='cancelado'&&pedsDe(x).some(p=>ps.includes(p))); };
  /* 02/12/2026 ("é possível marcar quem desses é prioridade?"): agendamento.prio={em,por}; marca a carga inteira (todos os agendamentos
     com o mesmo nº de carga). Aparece na TV Agendados (sobe no dia), no diário, na TV do diário e na Expedição (sobe na fila). */
  const agPrio=x=>!!(x&&x.prio&&x.prio.em);
  /* 07/12/2026 ("uma métrica, um botão no agendamento com antecipado para hoje"): antecip[{de,em,por}] no agendamento.
     antDe(x) = o último, só enquanto ainda vale (a data de agora é anterior à de antes). */
  const antDe=x=>{ const a=x&&x.antecip&&x.antecip.length?x.antecip[x.antecip.length-1]:null; return a&&x.data&&a.de>x.data?a:null; };
  /* 07/12/2026 ("métrica para os reagendados também"): último reagendamento (não antecipação) que trouxe a data atual */
  const reagUlt=x=>{ const r=(x&&x.reag||[]).filter(a=>!a.ant); const u=r[r.length-1]; return u&&u.para===x.data&&!antDe(x)?u:null; };
  const reagSelo=(x,cls)=>{ const a=reagUlt(x); return a?`<span class="${cls||'bd-pi rg'}" title="Reagendado${a.por?' por '+esc(a.por):''} em ${esc(br(String(a.em).slice(0,10)))}${a.motivo?' · '+esc(a.motivo):''}">↻ Reagendado · era ${esc(dsem(a.de))} ${esc(br(a.de))}</span>`:''; };
  const antSelo=(x,cls)=>{ const a=antDe(x); return a?`<span class="${cls||'bd-pi ant'}" title="Antecipado${a.por?' por '+esc(a.por):''} em ${esc(br(String(a.em).slice(0,10)))} ${esc(hm(a.em))}">⏩ Antecipado · era ${esc(dsem(a.de))} ${esc(br(a.de))}</span>`:''; };
  /* 07/12/2026 ("tudo tem que se conectar: uma de amanhã já carregou"): carregou antes do dia agendado = antecipado, sozinho */
  const antCarregou=(x,em,dia)=>{ const d=dia||hoje(); if(!(x&&x.data&&x.data>d)) return null; return {data:d,antecip:(x.antecip||[]).concat([{de:x.data,em,por:eu(),auto:true}]).slice(-10),reag:(x.reag||[]).concat([{de:x.data,para:d,motivo:'',em,ant:true}]).slice(-20)}; };
  /* as que já carregaram antes do dia sem o registro (ex.: antes desta versão): acerta uma vez, quando aparecem nos agendamentos fechados de hoje a 2 dias */
  const antVistos=new Set();
  async function antVigia(){ if(!pode()||!S.uid) return; const xs=(B.agD||[]).filter(x=>{ const cd=x.carregadoDia||String(x.carregadoEm||'').slice(0,10); return x.status==='carregado'&&cd&&x.data&&x.data>cd&&!(x.antecip||[]).some(a=>a.de===x.data)&&!antVistos.has(x._id); });
    for(const x of xs){ antVistos.add(x._id); const cd=x.carregadoDia||String(x.carregadoEm||'').slice(0,10), era=x.data; try{ await gravaAg(x,antCarregou(x,x.carregadoEm||new Date().toISOString(),cd),'Carregou antes do dia: antecipado de '+br(era)+' para '+br(cd)+' (automático)'); }catch(e){ console.warn('[bordo] antecipado automático',e&&e.code); } }
    if(xs.length) P.rerender(); }
  async function anteciparHoje(ids,sol){ const h=hoje(), zN=v=>String(v||'').replace(/\D/g,'').replace(/^0+/,'');
    let xs=ids.map(id=>agDe(id)||((P.agLista&&P.agLista().ab)||[]).find(y=>y._id===id)).filter(Boolean);
    const cgs=new Set(xs.map(x=>zN(x.carga)).filter(Boolean)); /* a carga inteira vai junto */
    if(cgs.size) xs=xs.concat((B.ag||[]).filter(y=>y.carga&&cgs.has(zN(y.carga))));
    xs=[...new Map(xs.map(x=>[x._id,x])).values()].filter(x=>x.aberto!==false&&x.status==='agendado'&&x.data&&x.data>h);
    if(!xs.length&&!(sol&&sol.lib&&sol.lib.dia>h)) return P.toast('Nada para antecipar: já está para hoje.');
    const era=(xs[0]&&xs[0].data)||(sol&&sol.lib&&sol.lib.dia), cl=[...new Set(xs.map(x=>x.cliente).concat(sol?[sol.cli]:[]).filter(Boolean))].join(' / ');
    if(!confirm('Antecipar para HOJE ('+dsem(h)+' '+br(h)+')?\n\n'+(cl||'')+(cgs.size?' · carga '+[...cgs].join(', '):'')+'\nEstava para '+dsem(era)+' '+br(era)+'.\n\nSai do dia '+br(era)+' e entra em Hoje (Agendamentos e TV). Conta como antecipado nos Indicadores.')) return;
    try{ const em=new Date().toISOString();
      for(const x of xs){ const reag=(x.reag||[]).concat([{de:x.data,para:h,motivo:'',em,ant:true}]).slice(-20);
        await gravaAg(x,{data:h,reag,antecip:(x.antecip||[]).concat([{de:x.data,em,por:eu()}]).slice(-10)},'Antecipado para hoje (era '+br(x.data)+')'); }
      const ss=sol?[sol]:B.sol.filter(s=>s.st==='liberado'&&s.lib&&(xs.some(x=>x._id===s.lib.agId)||(s.peds||[]).some(p=>xs.some(x=>pedsDe(x).includes(String(p))))));
      for(const s of ss){ if(!(s.lib&&s.lib.dia&&s.lib.dia>h)) continue; const era0=s.lib.dia; await solMuda(s._id,{lib:Object.assign({},s.lib,{dia:h})},'Antecipado para hoje (era '+br(s.lib.dia)+')');
        emailRep(s,'reag','Agendamento antecipado para hoje','O carregamento do seu pedido foi antecipado para hoje:',[['Pedido(s)',(s.peds||[]).join(', ')],['Cliente',s.cli||''],['Novo dia',diaTx(h)+' (hoje)'],['Antes era',diaTx(era0)]]);
        avisaRep(s.repId,'Agendamento antecipado','Pedido '+(s.peds||[]).join(', ')+(s.cli?' · '+s.cli:'')+': antecipado para hoje, '+DSL[new Date(h+'T12:00:00').getDay()]+' '+br(h)+'.'); }
      P.toast((xs.length||ss.length)+' antecipado'+((xs.length||ss.length)>1?'s':'')+' para hoje.'); }
    catch(e){ P.erro(e); } P.render(); }
  const entPrioAg=e=>{ try{ return agIdsDe(e).map(agDe).filter(Boolean).concat(agsLocal(e.peds||[])).some(agPrio); }catch(er){ return false; } };
  /* a portaria não lê os agendamentos: o escritório copia a marca para o caminhão (bordo.prio) */
  const entPrio=e=>B.lido.ag?entPrioAg(e):!!e.prio;
  async function prioToggle(id){ const x=agDe(id)||(B.ag||[]).find(y=>y._id===id); if(!x) return; if(!pode()) return P.toast('Seu acesso é só para ver.');
    const nv=!agPrio(x), xs=x.carga?B.ag.filter(y=>y.carga===x.carga&&y.status!=='cancelado'&&y.status!=='devolvido'):[x];
    try{ for(const y of xs) await gravaAg(y,{prio:nv?{em:new Date().toISOString(),por:eu()}:null},nv?'Marcado como prioridade':'Prioridade tirada'); for(const e of vivos(B.ent).filter(e=>!e.des&&!(e.et||{}).fim&&!!e.prio!==entPrioAg(e))){ try{ await P.db().collection('bordo').doc(e._id).update({prio:entPrioAg(e)}); e.prio=entPrioAg(e); }catch(er){} } P.toast(nv?'★ '+(x.carga?'Carga '+x.carga:x.cliente||'Agendamento')+' é prioridade.':'Prioridade tirada.'); }catch(er){ P.erro(er); } P.render(); }
  const nPed=p=>String(p).replace(/\D/g,'');
  /* cargas do Focco (robô, tela Gerenciar cargas) com algum pedido da solicitação */
  function focCargas(peds){ return memo('foc',(peds||[]).join(','),()=>focCargas0(peds)); }
  /* 17/12 ("o diário anda travando"): índice pedido → cargas, refeito só quando chega um Gerenciar novo (antes varria todas as cargas a cada pedido) */
  function focIdx(){ const G=B.ger; if(B._focI&&B._focI.g===G) return B._focI; const C=(G&&G.cargas)||{}, todas=[], porPed=new Map();
    Object.keys(C).forEach(k=>[C[k]].concat(C[k].outras||[]).forEach(c=>{ const o={num:k.replace(/\D/g,''),c,i:todas.length}; todas.push(o); (c.peds||[]).forEach(p=>{ const n=nPed(p.n); if(!n) return; const l=porPed.get(n)||porPed.set(n,[]).get(n); if(!l.includes(o)) l.push(o); }); }));
    return (B._focI={g:G,todas,porPed}); }
  function focCargas0(peds){ const ps=(peds||[]).map(nPed).filter(Boolean); if(!ps.length) return []; const I=focIdx(), vis=new Set(), ach=[];
    /* 02/12: a mesma carga (nº) nas duas empresas vem em C[nº].outras (robô de 02/12) */
    ps.forEach(n=>(I.porPed.get(n)||[]).forEach(o=>{ if(!vis.has(o)){ vis.add(o); ach.push(o); } })); ach.sort((a,b)=>a.i-b.i);
    return ach
      .map(o=>({num:o.num,c:o.c,emp:o.c.emp||'',vistaEm:o.c.vistaEm||'',peds:(o.c.peds||[]).map(p=>nPed(p.n)),naoEnc:!!o.c.naoEnc,sit:o.c.sit||'',fat:o.c.fat||'',faturada:/fatur/i.test(o.c.fat||'')&&!/n[ãa]o|parcial/i.test(o.c.fat||'')})); }
  const empCurta=e=>{ const t=String(e||''); return /fixcol/i.test(t)?'Fixcol':/colafix/i.test(t)?'Colafix':/^\s*empresa\s*0*9\s*$/i.test(t)?'Fixcol':/^\s*empresa\s*0*1\s*$/i.test(t)?'Colafix':t.replace(/^Empresa\s*\d+\s*-\s*/i,''); };
  const fcLbl=(o,todas)=>o.num+((todas||[]).filter(x=>x.num===o.num).length>1||(B.ger&&((B.ger.cargas||{})[o.num]||{}).outras&&((B.ger.cargas||{})[o.num].outras||[]).length)?' ('+empCurta(o.emp)+')':'');
  /* 02/12/2026 ("um atalho no diário de bordo para a carga"): a carga do caminhão pelo agendamento ligado, pelo pedido ou pela carga do Focco */
  function cargaDaEnt(e){ const cg=cargaDaEnt0(e); if(cg&&e&&(e.et||{}).fat&&typeof cg.it==='function'){ const f0=cg.it; return Object.assign({},cg,{it:()=>f0().map(i=>Object.assign({},i,{fatd:true}))}); } return cg; }
  /* 10/12/2026 ("não está simultâneo: mesmo que a carga tenha 0 massa lisa está aparecendo massa lisa"): os itens do agendamento vêm do
     PDF do pedido; quando o robô já leu a carga no Focco com itens, valem os itens e quantidades da carga do Focco (o que vai mesmo no caminhão). */
  function focPrefere(cg){ try{ if(!cg||cg.k!=='ag'||!(cg.peds||[]).length) return cg; const f=focObj(cg.peds); if(!f) return cg;
      /* agendamento ainda sem nº de carga: só os pedidos dele, não a carga inteira do Focco */ const ps=new Set(cg.peds.map(nPed)), so=i=>cg.num||ps.has(nPed(i.ped)), fi=f.it().filter(so); if(!fi.length) return cg;
      return Object.assign({},f,{emp:f.emp||cg.emp,cli:f.cli||cg.cli,it:()=>f.it().filter(so).map(i=>Object.assign(i,{emp:i.emp||cg.emp}))}); }catch(er){ return cg; } }
  function cargaDaEnt0(e){ return focPrefere(cargaDaEnt00(e)); }
  function cargaDaEnt00(e){ if(e&&e.fora) return null; try{ const vz=new Set(); let ags=agIdsDe(e).map(agDe).filter(Boolean).concat(agsLocal(e.peds||[])).filter(x=>x&&x.status!=='cancelado'&&x.status!=='devolvido'&&!vz.has(x._id)&&vz.add(x._id));
      /* 04/12 tarde ("tá puxando errado a carga dele: no Focco está uma e no diário duas"): o pedido muda de carga no Focco e os agendamentos
         antigos com o mesmo pedido continuavam entrando. Quando o Focco sabe em que carga os pedidos do caminhão estão AGORA, só valem os
         agendamentos dessa(s) carga(s); se nenhum bate, a carga é a do Focco. */
      const zN=x=>String(x||'').replace(/\D/g,'').replace(/^0+/,''), fset=new Set(focAtuais(e.peds||[]).map(o=>zN(o.num)));
      if(fset.size&&ags.length){ const bate=ags.filter(y=>y.carga&&fset.has(zN(y.carga))); if(bate.length) ags=bate; else { const f=focObj(e.peds||[]); if(f) return f; } }
      const a=ags.find(x=>x.carga)||ags[0];
      if(a){ const v2=new Set(), xs=ags.flatMap(y=>y.carga?(B.ag||[]).filter(x=>x.carga===y.carga&&x.status!=='cancelado'&&x.status!=='devolvido'):[y]).filter(y=>!v2.has(y._id)&&v2.add(y._id));
        const its=xs.flatMap(y=>(y.itens||[]).map(i=>({ped:pedsDe(y).join(', '),c:i.cod||i.c||'',d:i.desc||i.d||'',q:+(i.qtd!=null?i.qtd:i.q)||0,un:i.un||i.um||'',emp:empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||''),fatd:fatCarga(y.carga,empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||''))})));
        const pAll=[...new Set(xs.flatMap(pedsDe).concat(e.peds||[]))];
        if(!its.length){ const f=focObj(pAll); if(f) return f; }
        const nums=[...new Set(xs.map(y=>y.carga).filter(Boolean))], emps=[...new Set(xs.map(y=>empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||'')).filter(Boolean))];
        return {k:'ag',peds:pAll,id:a._id,num:nums.join(' + '),emp:emps.join(' + '),emps,t:nums.length?'carga '+nums.join(' + '):'agendamento do pedido '+pedsDe(a).join(', '),cli:[...new Set(xs.map(x=>x.cliente).filter(Boolean))].join(' / '),it:()=>its}; }
      const f=focObj(e.peds||[]); if(f) return f;
      /* 03/12 ("quando clico na carga não puxa os itens"): só o nº da carga gravado → procura a carga no Focco (com ou sem o 0); sem ela, lista vazia em vez de erro */
      if(e.carga){ const num=String(e.carga).replace(/\D/g,''), C=(B.ger&&B.ger.cargas)||{}, z=num.replace(/^0+/,''), k=Object.keys(C).find(x=>x.replace(/^0+/,'')===z), c=k&&C[k];
        if(c&&!c.naoEnc) return focJunta([c].concat(c.outras||[]).filter(x=>!x.naoEnc).map(x=>({num:k,c:x})));
        return {k:'foc',num,t:'carga '+z,it:()=>[]}; } }catch(er){ console.warn('[bordo] carga do caminhão',er); } return null; }
  /* 03/12 noite ("foi colocado dois pedidos no motorista e puxou só de um pedido por que são duas cargas em empresas diferentes"):
     junta as cargas de todas as empresas dos pedidos (uma por empresa: a que tem mais pedidos do caminhão), cada item com a empresa */
  /* 04/12/2026 ("se clicar ali no almox aparece o estoque"): o robô pede o "Gerenciar cargas" com o almoxarifado 3 (Expedição) e cada item
     traz "es" = estoque da empresa da carga. estMapa(): {empresa: {código: estoque}} da última leitura; null se o robô ainda não manda. */
  function estMapa(){ const G=B.ger; if(!G||!G.cargas) return null; if(B._estM&&B._estM.g===G) return B._estM.m; const m={}; let tem=false;
    Object.values(G.cargas).forEach(c=>[c].concat(c.outras||[]).forEach(x=>{ const em=empCurta(x.emp); (x.peds||[]).forEach(p=>(p.it||[]).forEach(i=>{ if(i.es==null||!i.c) return; tem=true; (m[em]||(m[em]={}))[String(i.c).toUpperCase()]=+i.es; })); }));
    B._estM={g:G,m:tem?m:null}; return B._estM.m; }
  const estDe=(em,c)=>{ const m=estMapa(); if(!m||!em||!m[em]) return null; const v=m[em][String(c||'').toUpperCase()]; return v==null?null:v; };
  const estCel=(em,c,q,un,comEmp)=>{ const v=estDe(em,c); if(v==null) return comEmp?'':'—'; const f=q-v, nf=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
    return `<span class="bd-est${f>0?' falta':''}" title="Estoque no Focco (almox. expedição)${em?' · '+esc(em):''}${f>0?' · faltam '+nf(f):''}">${comEmp?`<i>${esc(em)}</i> `:''}${nf(v)}${f>0?` <em>−${nf(f)}</em>`:''}</span>`; };
  /* 04/12/2026 ("aproveitar essa informação de estoque · pode fazer tudo"): estFalta(itens, empresa padrão) = itens cujo pendente
     (quantidade − atendida) passa do estoque da empresa no Focco. {falta:[{c,em,q,es,f,un}], conhecidos, total}. */
  /* 16/12 16h37 ("quando vou agendar fica difícil pois não sei quanto do material já está comprometido"): comprometido = o que falta carregar
     das cargas JÁ CONFIRMADAS (agendado, de hoje em diante, e as de dias anteriores que não vieram), por empresa e código, sem o já faturado
     (o faturado já baixou do estoque do Focco). Cada carga entra uma vez. ord = dia + hora, para "o que foi agendado antes desta". */
  const cgKey=x=>x&&x.carga?'c'+String(x.carga).replace(/\D/g,'').replace(/^0+/,''):x?'a'+x._id:'';
  function compMapa(){ return memo('comp','',()=>{ const h=hoje(), vis=new Set(), L=[];
    (B.ag||[]).forEach(x=>{ if(!(x.status==='agendado'&&x.aberto!==false&&x.data&&(x.data>=h||ficouAg(x)))) return; const k=cgKey(x); if(vis.has(k)) return; vis.add(k);
      let its=[]; try{ const cg=cargaDoAg(x); its=cg&&typeof cg.it==='function'?cg.it()||[]:[]; }catch(er){} const emp=(x.empresa&&x.empresa.nome)||'';
      its.forEach(i=>{ if(i.fatd) return; const em=empCurta(i.emp||emp||''), c=String(i.c||i.cod||'').toUpperCase(); if(!c) return; const q=i.q!=null?(+i.q||0)-(+i.at||0):(i.pend!=null?+i.pend:(+i.qtd||0)-(+i.atend||0)); if(q>0) L.push({k,ord:(x.data<h?h:x.data)+' '+(x.hora||'99:99'),em,c,q,cli:x.cliente||'',dia:x.data}); }); });
    const ix=new Map(); L.forEach(o=>{ const kk=o.em+'|'+o.c; let g=ix.get(kk); if(!g){ g={por:new Map()}; ix.set(kk,g); } const e=g.por.get(o.k); if(e){ e.q+=o.q; if(o.ord<e.ord) e.ord=o.ord; } else g.por.set(o.k,{k:o.k,ord:o.ord,q:o.q}); });
    ix.forEach(g=>{ g.a=[...g.por.values()].sort((x,y)=>x.ord<y.ord?-1:x.ord>y.ord?1:0); let acc=0; g.pre=g.a.map(e=>acc+=e.q); }); L.ix=ix; return L; }); }
  /* 17/12 ("o diário anda travando muito"): índice por empresa|código, senão cada item varria a lista toda (lento com muitas cargas) */
  function compDe(em,c,cx){ const g=compMapa().ix.get(em+'|'+c); if(!g) return {q:0,n:0}; let n=g.a.length;
    if(cx.ord){ let lo=0, hi=g.a.length; while(lo<hi){ const m=(lo+hi)>>1; if(g.a[m].ord<cx.ord) lo=m+1; else hi=m; } n=lo; }
    let q=n?g.pre[n-1]:0; const own=g.por.get(cx.key); if(own&&(!cx.ord||own.ord<cx.ord)){ q-=own.q; n--; } return {q,n}; }
  function estFalta(its,empPad,cx){ const m={}; (its||[]).forEach(i=>{ if(i.fatd) return; const em=empCurta(i.emp||empPad||''), c=String(i.c||i.cod||'').toUpperCase(); if(!c) return;
      const q=i.q!=null?(+i.q||0)-(+i.at||0):(i.pend!=null?+i.pend:(+i.qtd||0)-(+i.atend||0)); const k=em+'|'+c, o=m[k]||(m[k]={c,em,q:0,un:i.un||i.um||''}); o.q+=Math.max(0,q); });
    const out=[], todos=[]; let conhecidos=0; Object.values(m).forEach(o=>{ const es0=estDe(o.em,o.c); if(es0==null) return; conhecidos++;
      const cp=cx?compDe(o.em,o.c,cx):{q:0,n:0}, es=es0-cp.q; Object.assign(o,{est:es0,comp:cp.q,nComp:cp.n,livre:es}); todos.push(o);
      if(o.q>es+0.0001){ const f=o.q-Math.max(0,es), ou=o.em==='Fixcol'?'Colafix':o.em==='Colafix'?'Fixcol':'', eo0=ou?estDe(ou,o.c):null, eo=eo0!=null&&cx?eo0-compDe(ou,o.c,{key:cx.key}).q:eo0; out.push(Object.assign(o,{es:Math.max(0,es),f,ou,eo,tr:eo!=null&&eo>=f-0.0001})); } });
    /* 04/12 ("o estoque fica inteiro na Colafix, temos que transferir para a Fixcol"): transf = tudo o que falta a outra empresa tem */
    return {falta:out,todos,comp:!!cx,conhecidos,total:Object.keys(m).length,transf:out.length>0&&out.every(o=>o.tr)}; }
  const nfE=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
  const estTxt=r=>r.falta.map(o=>o.c+(o.em?' ('+o.em+')':'')+': precisa '+nfE(o.q)+(o.comp?', estoque '+nfE(o.est)+', já agendado '+nfE(o.comp)+' ('+o.nComp+' carga'+(o.nComp===1?'':'s')+') → livre '+nfE(Math.max(0,o.livre)):', estoque '+nfE(o.es))+' → faltam '+nfE(o.f)+' '+String(o.un||'').toLowerCase()).join(' · ');
  const estPill=r=>!r||!r.conhecidos?'':r.transf?`<span class="bd-pi warn" title="${esc('Falta na empresa da carga, mas tem na '+r.falta[0].ou+': '+estTxt(r))}">Transferir da ${esc(r.falta[0].ou)}: ${esc(r.falta.slice(0,3).map(o=>o.c).join(', '))}${r.falta.length>3?' +'+(r.falta.length-3):''}</span>`:r.falta.length?`<span class="bd-pi crit" title="${esc((r.falta.some(o=>o.comp>0&&o.est>=o.q)?'O estoque do Focco (almox. expedição), tirando o que já está agendado, não cobre: ':'Sem estoque no Focco (almox. expedição): ')+estTxt(r))}">${r.falta.every(o=>o.comp>0&&o.est>=o.q-0.0001)?'Sem estoque livre':'Sem estoque'}: ${esc(r.falta.slice(0,3).map(o=>o.c).join(', '))}${r.falta.length>3?' +'+(r.falta.length-3):''}</span>`:`<span class="bd-pi ok" title="${r.comp?'Estoque no Focco (almox. expedição) cobre todos os itens, já descontando o que está agendado':'Estoque no Focco (almox. expedição) cobre todos os itens'}">✓ Estoque ok</span>`;
  P.estFalta=(its,emp,cx)=>{ try{ return estMapa()?estFalta(its,emp,cx):null; }catch(e){ return null; } };
  P.estComp=()=>{ try{ return estMapa()?compMapa():[]; }catch(e){ return []; } };
  P.estTxt=r=>estTxt(r); P.estLido=()=>(B.ger&&B.ger.lido)||'';
  /* 07/12: estoque do Focco de um código, somando as empresas (Análise PCP › Agendado × pronto, só informação) */
  P.estCod=c=>{ try{ const m=estMapa(); if(!m) return null; let t=null; Object.values(m).forEach(x=>{ const v=x[String(c||'').toUpperCase()]; if(v!=null) t=(t||0)+v; }); return t; }catch(e){ return null; } };
  /* 04/12 tarde ("se já foi faturado não precisa mais contar estoque"): o faturamento já baixou o estoque no Focco; item de carga faturada
     (Focco "Faturada total") ou de caminhão com Faturado no diário leva fatd:true e fica fora de toda conta de estoque/transferência */
  const fatTot=c=>!!c&&/fatur/i.test(c.fat||'')&&!/n[ãa]o|parcial|pendente/i.test(c.fat||'');
  /* 17/12 11h32 ("tem agendados que a gente fatura antecipado e que separa também o material, tem como deixar informado aqui?"):
     selos na TV Agendados — Faturado (Focco "Faturada total", ou o Faturado marcado no diário), Faturado parcial, e Separado (Separar antes) */
  function fatEst(x){ if(x&&x.fat) return 'tot'; const C=(B.ger&&B.ger.cargas)||{}, z=String((x&&x.carga)||'').replace(/\D/g,'').replace(/^0+/,''); if(!z) return ''; const k=Object.keys(C).find(y=>y.replace(/^0+/,'')===z); if(!k) return '';
    const cs=[C[k]].concat(C[k].outras||[]); if(cs.every(fatTot)) return 'tot'; if(cs.some(c=>fatTot(c)||/fatur/i.test(c.fat||'')&&/parcial/i.test(c.fat||''))) return 'par'; return ''; }
  const fatSelo=x=>{ const f=fatEst(x); return f==='tot'?'<span class="bd-antb ft" title="Carga faturada (Focco ou diário)">✓ Faturado</span>':f==='par'?'<span class="bd-antb ft par" title="Parte da carga já faturada no Focco">Faturado parcial</span>':''; };
  const sepSelo=x=>{ const d=x&&x.carga?sepDe(x.carga):null; return d?`<span class="bd-antb bd-sepsel" title="Separada antecipadamente${d.por?' por '+esc(d.por):''} em ${esc(br(String(d.em||'').slice(0,10)))}">📦 Separado</span>`:''; };
  function fatCarga(num,em){ return memo('fc',num+'|'+em,()=>fatCarga0(num,em)); }
  function fatCarga0(num,em){ const C=(B.ger&&B.ger.cargas)||{}, z=String(num||'').replace(/\D/g,'').replace(/^0+/,''); if(!z) return false; const k=Object.keys(C).find(x=>x.replace(/^0+/,'')===z); if(!k) return false;
    const cs=[C[k]].concat(C[k].outras||[]), e=em?cs.find(x=>empCurta(x.emp)===empCurta(em)):cs[0]; return fatTot(e||cs[0]); }
  /* 04/12 tarde ("os da Fixcol podem mostrar o saldo da Colafix também"): segunda linha com o estoque da outra empresa (e se dá para transferir) */
  const estOutra=(em,c,f)=>{ const ou=em==='Fixcol'?'Colafix':em==='Colafix'?'Fixcol':''; if(!ou) return ''; const v=estDe(ou,c); if(v==null) return '';
    return `<small class="bd-esto${f>0&&v>=f?' tr':''}" title="Estoque da ${esc(ou)} no Focco${f>0?(v>=f?': dá para transferir o que falta':': não cobre tudo o que falta'):''}"><i>${esc(ou)}</i> ${nfE(v)}${f>0&&v>=f?' · transferir':''}</small>`; };
  const focIt=c=>(c.peds||[]).flatMap(p=>(p.it||[]).map(i=>({ped:p.n,cli:p.cli||'',c:i.c||'',d:i.d||'',q:Math.max(0,(+i.q||0)-(+i.ca||0)),at:+i.at||0,un:i.um||'',emp:empCurta(c.emp),fatd:fatTot(c)}))).filter(i=>i.q>0||i.at>0); /* 10/12: item com 0 na carga ("a carga tem 0 massa lisa") não entra */
  const focJunta=cs=>{ cs=cs.filter(Boolean); if(!cs.length) return null; const nums=[...new Set(cs.map(o=>String(o.num)))], nV=[...new Set(nums.map(x=>x.replace(/^0+(?=\d)/,'')))], emps=[...new Set(cs.map(o=>empCurta(o.c.emp)).filter(Boolean))];
    return {k:'foc',num:nums.join(' + '),t:'carga '+nV.join(' + ')+(emps.length?' ('+emps.join(' + ')+')':'')+' (Do Focco)',emp:emps.join(' + '),emps,cli:[...new Set(cs.flatMap(o=>(o.c.peds||[]).map(p=>p.cli)).filter(Boolean))].join(' / '),it:()=>cs.flatMap(o=>focIt(o.c))}; };
  /* 04/12 tarde ("sempre considerar o do Focco"): por empresa, a carga do Focco com mais pedidos do caminhão/solicitação; empatando, a mais nova (dia e nº) */
  function focAtuais(peds){ const ps=(peds||[]).map(nPed), f=focCargas(peds||[]).filter(o=>!o.naoEnc), por={};
    f.forEach(o=>{ const k=empCurta(o.emp)||o.emp||'?', n=o.peds.filter(x=>ps.includes(x)).length, dia=(o.c&&o.c.dia)||'', sq=+String(o.num).replace(/\D/g,'').slice(-2)||0, b=por[k];
      if(!b||n>b.n||(n===b.n&&(dia>b.dia||(dia===b.dia&&sq>b.sq)))) por[k]={o,n,dia,sq}; });
    return Object.values(por).map(z=>z.o); }
  function focObj(peds){ const at=focAtuais(peds); if(!at.length) return null; return focJunta(at.map(o=>({num:o.num,c:o.c}))); }
  /* 02/12/2026 (TV Agendados, "incluir a possibilidade de ver os itens"): os itens do agendamento (PDF do pedido); sem itens, os da carga do Focco */
  function cargaDoAg(x){ if(!x) return null; if(!x._id) return cargaDoAg0(x); return memo('cda',x._id+'|'+(x.carga||'')+'|'+(x.status||''),()=>cargaDoAg0(x)); }
  /* agendamentos (abertos + fechados de hoje a 2 dias) por nº de carga, montado uma vez por desenho */
  const agPorCarga=()=>memo('apc','',()=>{ const vz=new Set(), m=new Map(); (B.ag||[]).concat(B.agD||[]).forEach(y=>{ if(vz.has(y._id)) return; vz.add(y._id); if(!y.carga) return; const l=m.get(y.carga); if(l) l.push(y); else m.set(y.carga,[y]); }); return m; });
  function cargaDoAg0(x){ return focPrefere(cargaDoAg00(x)); }
  function cargaDoAg00(x){ let xs=x.carga?(agPorCarga().get(x.carga)||[]).filter(y=>y.status!=='cancelado'&&y.status!=='devolvido'):[x]; if(!xs.length) xs=[x];
    const its=xs.flatMap(y=>(y.itens||[]).map(i=>({ped:pedsDe(y).join(', '),c:i.cod||i.c||'',d:i.desc||i.d||'',q:+(i.qtd!=null?i.qtd:i.q)||0,un:i.un||i.um||'',emp:empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||''),fatd:fatCarga(y.carga,empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||''))})));
    const emp=empCurta((x.empresa&&(x.empresa.nome||x.empresa.cod&&('Empresa '+x.empresa.cod)))||'');
    if(its.length) return {k:'ag',peds:[...new Set(xs.flatMap(pedsDe))],id:x._id,num:x.carga||'',emp,t:x.carga?'carga '+x.carga:'pedido '+pedsDe(x).join(', '),cli:[...new Set(xs.map(y=>y.cliente).filter(Boolean))].join(' / '),it:()=>its};
    const f=focObj([...new Set(xs.flatMap(pedsDe))]); if(f){ if(!f.emp){ f.emp=emp; const it0=f.it; f.it=()=>it0().map(i=>Object.assign(i,{emp:i.emp||emp})); } return f; }
    return {k:'ag',id:x._id,num:x.carga||'',emp,t:x.carga?'carga '+x.carga:'pedido '+pedsDe(x).join(', '),cli:x.cliente||'',it:()=>[]}; }
  /* 02/12/2026 ("ver os itens da carga direto aqui", Solicitações): itens dos agendamentos dos pedidos; sem itens, os da carga do Focco */
  function cargaDoSol(s){ return focPrefere(cargaDoSol0(s)); }
  function cargaDoSol0(s){ if(!s) return null; let ags=agsLocal(s.peds).filter(x=>x.status!=='devolvido'&&x.status!=='cancelado');
    /* 04/12 tarde ("sempre considerar o do Focco"): com a leitura do robô, valem só os agendamentos da carga em que os pedidos estão agora */
    { const zN=x=>String(x||'').replace(/\D/g,'').replace(/^0+/,''), fset=new Set(focAtuais(s.peds||[]).map(o=>zN(o.num)));
      if(fset.size&&ags.length){ const bate=ags.filter(y=>y.carga&&fset.has(zN(y.carga))); if(bate.length) ags=bate; else { const f=focObj(s.peds||[]); if(f) return f; } } }
    const its=ags.flatMap(y=>(y.itens||[]).map(i=>({ped:pedsDe(y).join(', '),c:i.cod||i.c||'',d:i.desc||i.d||'',q:+(i.qtd!=null?i.qtd:i.q)||0,un:i.un||i.um||'',emp:empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||''),fatd:fatCarga(y.carga,empCurta((y.empresa&&(y.empresa.nome||y.empresa.cod&&('Empresa '+y.empresa.cod)))||''))})));
    const nums=[...new Set(ags.map(x=>x.carga).filter(Boolean))], e0=ags.find(x=>x.empresa);
    if(its.length) return {k:'ag',peds:[...new Set(ags.flatMap(pedsDe).concat(s.peds||[]))],num:nums.join(' + '),emp:e0?empCurta(e0.empresa.nome||('Empresa '+e0.empresa.cod)):'',t:nums.length?'carga '+nums.join(' + '):'pedidos '+(s.peds||[]).join(', '),cli:s.cli||'',it:()=>its};
    return focObj(s.peds); }
  function solCgResumo(s){ const cg=cargaDoSol(s); if(!cg) return ''; const its=cg.it(); if(!its.length) return '';
    let kg=0, pal=0; try{ const r=P.agSomaItens&&P.agSomaItens(its.map(i=>({c:i.c,d:i.d,un:i.un,q:i.q}))); if(r){ kg=r.kg||0; pal=r.pal||0; } }catch(e){}
    const fN1=v=>Number(v||0).toLocaleString('pt-BR',{maximumFractionDigits:1});
    return `<div class="bd-cdcg"><div><b>${cg.num?'Carga '+esc(String(cg.num).replace(/^0+(?=\d)/,'')):'Itens dos pedidos'}</b>${cg.emp?` <span class="bd-tvemp ${/fixcol/i.test(cg.emp)?'fx':'cf'}">${esc(cg.emp)}</span>`:''}<small>${[its.length+' ite'+(its.length>1?'ns':'m'),kg?fN1(kg/1000)+' t':'',pal?fN1(pal)+' pal.':''].filter(Boolean).join(' · ')}${cg.k==='foc'?' · do Focco':''}</small></div><button type="button" class="bd-b0 sm" data-act="bd-solit" data-v="${esc(s._id)}">Ver itens</button></div>`; }
  const hmB=iso=>{ try{ const d=new Date(iso); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }catch(e){ return ''; } };
  /* 02/12/2026 ("o que ele faz quando o agendamento tem duas cargas, tem como ele considerar"): a solicitação olha pedido por pedido.
     Cada pedido pode estar num agendamento com dia, num agendamento sem dia, numa carga do Focco ainda sem agendamento ou em lugar nenhum.
     Só fica "pronta para confirmar" quando TODOS os pedidos têm dia; com parte agendada mostra o que falta e deixa confirmar só a parte. */
  function avalCob(s){ const ps=(s.peds||[]).map(nPed).filter(Boolean), ags=agsLocal(s.peds), fc=focCargas(s.peds).filter(o=>!o.naoEnc);
    const por=ps.map(p=>{ const a=ags.find(x=>pedsDe(x).includes(p)); if(a) return {p,k:a.data&&a.status==='agendado'?'ag':'semdia',carga:a.carga||'',ag:a};
      const f=fc.find(o=>o.peds.includes(p)); if(f) return {p,k:'foc',carga:f.num,lbl:fcLbl(f,fc),faturada:f.faturada}; return {p,k:'nada',carga:''}; });
    const grp={}; por.forEach(o=>{ const key=o.k+'|'+(o.lbl||o.carga||(o.ag?o.ag._id:''))+'|'+(o.ag&&o.ag.data||''); (grp[key]=grp[key]||Object.assign({},o,{peds:[]})).peds.push(o.p); });
    return {ps,ags,fc,por,grp:Object.values(grp)}; }
  const cgTx=o=>o.carga?'carga '+(o.lbl||o.carga):'pedido'+(o.peds.length>1?'s ':' ')+o.peds.join(', ');
  /* abre o quadro dos agendamentos (agsol) e, já nele, roda fn (abrir a janela); q = texto da busca do quadro (opcional) */
  /* 04/12 tarde ("ele filtra a carga, não pode isso"): não filtra mais o quadro; q só serve para achar o cartão, rolar até ele e destacar.
     Se a busca ainda tem um filtro posto por esta função (versão anterior), ele é limpo. */
  function irQuadro(fn,q){ if(B.sqAuto&&B.sq===B.sqAuto){ B.sq=''; } B.sqAuto=''; const inp=document.getElementById('bd-sq'); if(inp&&!B.sq) inp.value='';
    if(S.view!=='agsol') P.go('agsol'); let n=0; const tenta=()=>{ n++; if(S.view==='agsol'&&document.querySelector('#view .bd-cols')){ setTimeout(()=>{ try{ if(typeof sqAplica==='function') sqAplica(); }catch(er){}
        try{ if(q){ const z=String(q).replace(/^0+/,''), c=[...document.querySelectorAll('#view .bd-cols .bd-cd')].find(x=>(x.innerText||'').replace(/\b0+(?=\d)/g,'').includes(z)); if(c){ c.scrollIntoView({block:'center',behavior:'smooth'}); c.classList.add('bd-cdluz'); setTimeout(()=>c.classList.remove('bd-cdluz'),2600); } } }catch(er){}
        try{ fn&&fn(); }catch(er){ console.warn('[bordo] quadro',er); } },120); return; } if(n<40) setTimeout(tenta,150); }; setTimeout(tenta,100); }
  P.agQuadro=irQuadro;
  function avalInfo(s){ const C=avalCob(s), G=C.grp, ag=G.filter(o=>o.k==='ag'), resto=G.filter(o=>o.k!=='ag');
    const dTx=o=>dsem(o.ag.data)+' '+br(o.ag.data)+(o.ag.hora?' às '+o.ag.hora:'');
    const faltaTx=resto.map(o=>o.k==='semdia'?cgTx(o)+' sem dia no Agendamentos':o.k==='foc'?'carga '+(o.lbl||o.carga)+' montada no Focco'+(o.faturada?' (já faturada)':'')+', falta agendar':'pedido'+(o.peds.length>1?'s ':' ')+o.peds.join(', ')+' ainda não está em carga no Focco').join(' · ');
    const cargas=ag.map(o=>({carga:o.carga||'',dia:o.ag.data,hora:o.ag.hora||'',peds:o.peds,agId:o.ag._id})).sort((a,b)=>(a.dia+a.hora).localeCompare(b.dia+b.hora));
    if(C.ps.length&&ag.length&&!resto.length){ const p0=cargas[0], dif=new Set(cargas.map(c=>c.dia+' '+c.hora)).size>1;
      return {k:'ok',t:cargas.length>1?(dif?cargas.length+' cargas em horários diferentes: ':cargas.length+' cargas, mesmo dia: ')+ag.map(o=>cgTx(o)+' '+dTx(o)).join(' · '):'Dia escolhido no Agendamentos: '+dTx(ag[0]),dia:p0.dia,hora:p0.hora,veic:(ag[0].ag.veiculo)||'',cargas}; }
    if(ag.length) return {k:'parc',t:'Agendado: '+ag.map(o=>cgTx(o)+' '+dTx(o)).join(' · ')+'. Falta: '+faltaTx,dia:cargas[0].dia,hora:cargas[0].hora,veic:(ag[0].ag.veiculo)||'',cargas,falta:resto.flatMap(o=>o.peds),foc:(resto.find(o=>o.k==='foc')||{}).carga};
    if(!C.ags.length&&C.fc.length) return {k:'dia',foc:C.fc[0].num,t:'Carga '+C.fc.map(o=>fcLbl(o,C.fc)+(o.faturada?' (já faturada)':'')).join(', ')+' montada no Focco'+(()=>{ /* 15/12: hora em que a carga apareceu no Focco (robô) */ const v=C.fc.map(o=>o.vistaEm).filter(Boolean).sort().pop(); if(!v) return B.ger&&B.ger.lido?' (robô leu às '+hmB(B.ger.lido)+')':''; const dl=P.hojeStr(new Date(v)), d=dl===hoje()?'hoje':br(dl); return ' '+d+' às '+hmB(v); })()+'. Avalie e agende no Agendamentos'+(resto.some(o=>o.k==='nada')?' · carga parcial: '+resto.filter(o=>o.k==='nada').map(o=>'faltam os pedidos '+o.peds.join(', ')).join(' · '):'')};
    if(!C.ags.length) return s.montada?{k:'dia',t:'Carga montada no Focco. Esperando ela chegar no Agendamentos para avaliar'}:{k:'imp',t:'Falta montar a carga no Focco: copie os pedidos'};
    return {k:'dia',t:G.filter(o=>o.k==='semdia').map(o=>(o.carga?'Carga '+o.carga:'O pedido')+' chegou do Focco').join(' · ')+'. Avalie e marque o dia no Agendamentos'+(resto.some(o=>o.k!=='semdia')?' · falta: '+resto.filter(o=>o.k!=='semdia').map(o=>o.k==='foc'?'carga '+(o.lbl||o.carga)+' montada no Focco':'pedidos '+o.peds.join(', ')+' sem carga').join(' · '):'')}; }
  /* para o Agendamentos mostrar, na carga do Focco, quem pediu e para quando (29/11/2026) */
  /* 02/12/2026: o Agendamentos pergunta se as solicitações já foram lidas (liga a leitura se ainda não ligou) */
  P.bordoSolPronto=()=>{ try{ iniciar(); }catch(e){} return !!B.lido.sol; };
  P.bordoSolInfo=peds=>{ try{ const ps=(peds||[]).map(p=>String(p).replace(/\D/g,'')).filter(Boolean); if(!ps.length||!B.sol) return null; const x=B.sol.find(s=>s.aberto!==false&&s.st!=='cancelado'&&(s.peds||[]).some(p=>ps.includes(String(p).replace(/\D/g,'')))); return x?{rep:x.repNome||'',dia:(x.quer&&x.quer.dia)||'',turno:(x.quer&&x.quer.turno)||'',cli:x.cli||'',origem:x.origem||'',st:x.st,recebido:x.recebido||'',carrAte:x.prazoCarr||'',peds:(x.peds||[]).map(p=>String(p).replace(/\D/g,'')).filter(Boolean)}:null; }catch(e){ return null; } };
  /* 30/11/2026 · "incluir poder pesquisar": filtra os cartões das 3 colunas sem redesenhar */
  function sqAplica(){ const ps=norm(B.sq||'').split(/\s+/).filter(Boolean), nf=x=>Number(x||0).toLocaleString('pt-BR',{maximumFractionDigits:1}); document.querySelectorAll('.bd-col').forEach(c=>{ let n=0, t=0; const soma={}; c.querySelectorAll('.bd-cd').forEach(a=>{ t++; const ok=ps.every(p=>(a.dataset.b||'').includes(p)), dv=ok?'':'none'; if(a.style.display!==dv) a.style.display=dv; if(ok) n++;
        /* produto: os itens do cartão que batem com o que foi digitado (todas as palavras no código + nome do item) */
        const its=ps.length&&ok&&a.dataset.i?a.dataset.i.split(';').map(x=>{ const [cc,d,q,un]=x.split('|'); return {c:cc,d,q:+q||0,un}; }).filter(o=>{ const b=norm(o.c+' '+o.d); return ps.every(p=>b.includes(p)); }):[];
        its.forEach(o=>{ const k=o.un||'un'; soma[k]=(soma[k]||0)+o.q; });
        let pl=a.querySelector('.bd-sqit'); const ht=its.length?its.map(o=>`<span><b>${esc(o.c)}</b> ${esc(o.d)} · <b>${nf(o.q)}</b> ${esc(o.un.toLowerCase())}</span>`).join(''):'';
        if(ht){ if(!pl){ pl=document.createElement('div'); pl.className='bd-sqit'; const h=a.querySelector('.bd-cdh'); h?h.insertAdjacentElement('afterend',pl):a.prepend(pl); } if(pl.innerHTML!==ht) pl.innerHTML=ht; } else if(pl) pl.remove(); });
      const sk=Object.keys(soma), st=sk.length?' · '+sk.map(k=>nf(soma[k])+' '+k.toLowerCase()).join(' + '):'';
      const sp=c.querySelector('.bd-colh span'), tx=ps.length?n+' de '+t+st:String(t); if(sp&&sp.textContent!==tx) sp.textContent=tx; /* 07/12: só mexe se mudou */ let vz=c.querySelector('.bd-sqvz'); if(ps.length&&t&&!n){ if(!vz){ vz=document.createElement('p'); vz.className='bd-colvz bd-sqvz'; c.appendChild(vz); } const vt='Nada com "'+(B.sq||'').trim()+'" (cliente, pedido, carga, representante ou produto).'; if(vz.textContent!==vt) vz.textContent=vt; } else if(vz) vz.remove(); });
    /* 17/12: pesquisou um número de carga e nada apareceu em nenhuma coluna → diz por quê (P.agFocPorque) */
    const q=(B.sq||'').trim(), tudoVazio=ps.length&&![...document.querySelectorAll('.bd-cols .bd-cd')].some(a=>a.style.display!=='none'), cols=document.querySelector('.bd-cols'); let wy=document.getElementById('bd-sqwhy');
    const r=tudoVazio&&/^\d{6,}$/.test(q.replace(/\D/g,''))&&q.replace(/[\d\s]/g,'')===''&&P.agFocPorque?P.agFocPorque(q):null;
    if(r&&cols){ if(!wy){ wy=document.createElement('p'); wy.id='bd-sqwhy'; wy.className='bd-sqwhy'; wy.setAttribute('role','status'); cols.insertAdjacentElement('beforebegin',wy); } if(wy.textContent!==r.t) wy.textContent=r.t; } else if(wy) wy.remove(); }
  if(!window.__bdSq){ window.__bdSq=1; document.addEventListener('input',e=>{ if(e.target&&e.target.id==='bd-sq'){ B.sq=e.target.value; sqAplica(); } }); }
  /* 04/12 ("um botão no quadro do Focco para o faturamento pedir agendamento; vai para Solicitações recebidas, ele avalia e confirma"):
     solicitação feita pelo cartão do Focco (focRec) fica em Recebidas até alguém passar para "Carga montada" */
  const solCol=s=>s.carregado?'carr':s.st==='liberado'?'conf':(s.focRec&&!s.montada&&s.st==='recebido')?'rec':(s.montada||agsLocal(s.peds).length||focCargas(s.peds).some(o=>!o.naoEnc))?'carga':'rec';
  const SOL_COL=[['rec','Solicitações recebidas','Copie os pedidos e monte a carga no Focco. Arraste para "Carga montada" quando montar.'],['carga','Carga montada','O robô achou a carga no Focco (ou foi arrastada). Avalie e marque o dia no Agendamentos.'],['conf','Carga confirmada','Dia e horário confirmados: já está nos Agendamentos e na TV.'],['carr','Carregada','Saiu da fábrica (Finalizado no diário de bordo). Fica aqui por 3 dias.']];
  if(!window.__bdDrag){ window.__bdDrag=1;
    document.addEventListener('dragstart',ev=>{ const c=ev.target.closest&&ev.target.closest('[data-bd-drag]'); if(!c) return; ev.dataTransfer.setData('text/plain','bdsol:'+c.dataset.bdDrag); ev.dataTransfer.effectAllowed='move'; c.classList.add('bd-arr'); });
    document.addEventListener('dragend',ev=>{ document.querySelectorAll('.bd-arr,.bd-alvo').forEach(x=>x.classList.remove('bd-arr','bd-alvo')); });
    document.addEventListener('dragover',ev=>{ const z=ev.target.closest&&ev.target.closest('[data-bd-drop]'); if(!z||z.dataset.bdDrop==='conf') return; ev.preventDefault(); document.querySelectorAll('.bd-alvo').forEach(x=>x!==z&&x.classList.remove('bd-alvo')); z.classList.add('bd-alvo'); });
    document.addEventListener('drop',async ev=>{ const z=ev.target.closest&&ev.target.closest('[data-bd-drop]'); if(!z) return; const t=(ev.dataTransfer.getData('text/plain')||''); if(!t.startsWith('bdsol:')) return; ev.preventDefault(); z.classList.remove('bd-alvo');
      const id=t.slice(6), x=solDe(id); if(!x||!pode()) return; const de=solCol(x), para=z.dataset.bdDrop; if(de===para||para==='conf') return;
      try{ if(para==='carga') await solMuda(id,{montada:true,st:'avaliacao'},'Carga montada no Focco (arrastada)'); else if(para==='rec'){ if(agsLocal(x.peds).length){ P.toast('A carga destes pedidos já chegou do Focco.'); return; } await solMuda(id,{montada:false,st:'recebido'},'Voltou para recebidas'); } }catch(e){ P.erro(e); } P.render(); }); }
  function semCargaPeds(){ return [...new Set((B.sol||[]).filter(s=>s.aberto!==false&&s.st!=='cancelado'&&solCol(s)==='rec').flatMap(s=>(s.peds||[]).map(p=>String(p).replace(/\D/g,'')).filter(Boolean)))]; }
  function avalHtml(s,curto){ const I=avalInfo(s), ir=P.viewOk('agendamentos')||P.viewOk('agsol');
    return `<div class="bd-avl ${I.k}"><span>${I.k==='ok'?'✓ ':''}${esc(I.t)}</span><div>${I.k==='ok'&&pode()?`<button type="button" class="bd-b1 sm ok" data-act="bd-s-conf" data-v="${esc(s._id)}">Confirmar ao representante</button>`:''}${I.k==='parc'&&pode()?`<button type="button" class="bd-b0 sm" data-act="bd-s-conf" data-v="${esc(s._id)}" data-p="1" title="Avisa o representante do que já tem dia; o resto fica para depois">Confirmar só o que já tem dia</button>`:''}${I.k==='imp'&&pode()?`<button type="button" class="bd-b0 sm" data-act="bd-s-cpp" data-v="${esc(s._id)}">Copiar pedidos</button>`:''}${ir&&I.k!=='imp'?`<button type="button" class="bd-b0 sm" data-act="bd-s-irag" data-v="${esc(s._id)}">${I.k==='dia'||I.k==='parc'?'Agendar a carga':'Abrir o agendamento'}</button>`:''}</div></div>`; }
  /* faixa no alto do Agendamentos com as solicitações em avaliação */
  function faixaAval(){ try{ if(!B.lido.sol) return ''; const xs=(B.sol||[]).filter(s=>s.aberto!==false&&s.st!=='cancelado'&&solCol(s)==='carga'); if(!xs.length) return '';
      return `<section class="card bd-fx"><div class="bd-fxh"><b>Cargas montadas para avaliar · ${xs.length}</b><button type="button" class="bd-lk" data-go="agsol">Ver todas as solicitações</button></div>${xs.map(s=>`<div class="bd-fxi${B.avalFoco===s._id?' foco':''}"><div><b>${esc(s.cli||'Cliente não informado')}</b> · pedido${(s.peds||[]).length>1?'s':''} ${esc((s.peds||[]).join(', '))}<small>${esc(s.repNome||'sem representante')}${s.quer&&s.quer.dia?' · pediu '+esc(dsem(s.quer.dia)+' '+br(s.quer.dia))+(s.quer.turno?' '+esc(s.quer.turno):''):''}${s.prazoConf?' · confirmar até '+esc(hm(s.prazoConf))+' de '+esc(br(diaDe(s.prazoConf))):''}</small></div>${avalHtml(s,true)}</div>`).join('')}</section>`; }catch(e){ return ''; } }
  { const t=setInterval(()=>{ try{ const f=S.extViews&&S.extViews.agendamentos; if(typeof f!=='function') return; clearInterval(t); if(f._bdfx) return;
      const w=function(){ const h=f.apply(this,arguments); try{ if(P.viewOk('agsol')){ iniciar(); const fx=faixaAval(); if(!fx) return h; const i=h.indexOf('ag-head'), j=i>=0?h.indexOf('<section',i):-1; return j>=0?h.slice(0,j)+fx+h.slice(j):fx+h; } }catch(e){} return h; }; w._bdfx=1; S.extViews.agendamentos=w; }catch(e){ clearInterval(t); } },500); }
  function formLib(s,F){ const d0=F.dia||'';
    return `<div class="bd-lib"><label class="bd-lb">Dia<input type="date" id="bd-l-dia-${esc(s._id)}" class="bd-in" value="${esc(d0)}"${diaLivre()?'':` min="${esc(hoje())}"`}></label><label class="bd-lb">Horário<input type="time" id="bd-l-hora-${esc(s._id)}" class="bd-in" value="${esc(F.hora||'')}"></label>
      <label class="bd-lb">Veículo<select id="bd-l-veic-${esc(s._id)}" class="bd-in"><option value="">—</option>${VEICS.map(([k,n])=>`<option value="${k}"${(F.veic||s.veic)===k?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
      ${F.err?`<p class="bd-err" role="alert">${esc(F.err)}</p>`:''}<div class="bd-libb"><button type="button" class="bd-b1 sm ok" data-act="bd-s-libok" data-v="${esc(s._id)}">Confirmar</button><button type="button" class="bd-lk" data-act="bd-s-libx" data-v="${esc(s._id)}">Cancelar</button></div></div>`; }
  function vQuadro(){ const h=hoje(), ag=Date.now(), N=B.nova||(B.nova={peds:[],cli:'',repId:'',rec:'',origem:'painel'});
    const abertas=B.sol.filter(s=>s.st!=='cancelado'&&s.aberto!==false);
    const pend=abertas.filter(s=>s.st!=='liberado'), atr=pend.filter(s=>s.prazoConf&&ag>new Date(s.prazoConf).getTime()), vh=pend.filter(s=>s.prazoConf&&ag<=new Date(s.prazoConf).getTime()&&diaDe(s.prazoConf)===h);
    const recIso=N.rec?new Date(N.rec).toISOString():new Date().toISOString(), pz=prazos(recIso);
    /* 03/12 ("ao invés de abrir ali em cima, abrir que nem o porteiro coloca a placa"): janela por cima da tela */
    const nova=pode()&&B.novaAb?`<div class="bd-ov bd-novao" role="dialog" aria-modal="true" aria-label="Nova solicitação"><div class="bd-ovb bd-novab"><div class="bd-ovh"><h2>Nova solicitação</h2><button type="button" class="bd-x" data-act="bd-n-fecha" aria-label="Fechar">×</button></div>
      <p class="bd-novae"><button type="button" class="bd-lk" data-act="bd-email">Colar email do Outlook</button></p>
      <div class="bd-ng"><div class="bd-lb">Pedidos ou nº da carga<div class="bd-chips" id="bd-n-chips">${N.peds.map((p,i)=>`<span class="bd-chip">${esc(p)}<button type="button" data-act="bd-n-px" data-v="${i}" aria-label="Tirar ${esc(p)}">×</button></span>`).join('')}<input id="bd-n-ped" inputmode="numeric" autocomplete="off" placeholder="${N.peds.length?'mais…':'Pedidos do email ou nº da carga'}"></div>${N.info?`<small class="bd-ninfo">${esc(N.info)}</small>`:''}${N.cgEsc?`<div class="bd-cgesc"><b>A carga ${esc(N.cgEsc.num)} existe nas duas empresas. Qual é?</b>${N.cgEsc.cs.map((c,i)=>`<button type="button" class="bd-b0 sm" data-act="bd-n-cgesc" data-v="${i}">${esc(c.emp||'Empresa '+(i+1))} · ${esc(c.peds.join(', '))}${c.cli?' · '+esc(c.cli):''}</button>`).join('')}</div>`:''}</div>
        <label class="bd-lb">Cliente<input id="bd-n-cli" class="bd-in" maxlength="80" value="${esc(N.cli)}" placeholder="Nome do cliente"></label>
        <label class="bd-lb">Representante<select id="bd-n-rep" class="bd-in"><option value="">Escolha…</option>${repsAt().map(r=>`<option value="${esc(r.id)}"${N.repId===r.id?' selected':''}>${esc(r.nome)}${r.reg?' · '+esc(r.reg):''}</option>`).join('')}</select></label>
        <label class="bd-lb">Precisa para o dia<input id="bd-n-dia" type="date" class="bd-in" value="${esc(N.dia||'')}" min="${esc(h)}"></label>
        <label class="bd-lb">Turno<select id="bd-n-tur" class="bd-in"><option value="">Qualquer</option>${['manhã','tarde'].map(x=>`<option value="${x}"${N.turno===x?' selected':''}>${x[0].toUpperCase()+x.slice(1)}</option>`).join('')}</select></label>
        <label class="bd-lb">Veículo<select id="bd-n-veic" class="bd-in"><option value="">—</option>${VEICS.map(([k,n])=>`<option value="${k}"${N.veic===k?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
        <label class="bd-lb bd-lbw">Observação<input id="bd-n-obs" class="bd-in" maxlength="200" value="${esc(N.obs||'')}" placeholder="Opcional"></label>
        <label class="bd-lb">Recebido às<input id="bd-n-rec" type="datetime-local" class="bd-in" value="${esc(N.rec||'')}"></label>
        <div class="bd-lb">Prazos<span class="bd-pz">Confirmar até <b>${esc(diaDe(pz.conf)===h?'hoje':dsem(diaDe(pz.conf))+' '+br(diaDe(pz.conf)))} 12:00</b><br>Carregar até <b>${esc(dsem(pz.carr)+' '+br(pz.carr))}</b></span></div>
        <div class="bd-novaf">${N.err?`<p class="bd-err" role="alert">${esc(N.err)}</p>`:''}<button type="button" class="bd-b0" data-act="bd-n-fecha">Cancelar</button><button type="button" class="bd-b1" data-act="bd-n-ok">Adicionar</button></div></div></div></div>`:'';
    const fs=B.falta.filter(f=>!f.acao).sort((a,b)=>String(a.dia).localeCompare(String(b.dia)));
    const nFalta=cli=>B.falta.filter(f=>norm(f.cli)===norm(cli)&&String(f.dia).slice(0,7)===h.slice(0,7)&&f.acao!=='veio'&&f.acao!=='resolvido').length;
    const faltas=fs.length?`<section class="card bd-falta" aria-label="Não compareceram"><div class="bd-nh"><h2>Não compareceram · ${fs.length}</h2><span class="bd-sub">Passou o dia agendado e o caminhão não chegou. Reagende ou cancele.</span></div>
      ${fs.map(f=>{ const n=nFalta(f.cli), F=B.libF['f:'+f._id]||{}; return `<div class="bd-fl"><span><b>${esc(f.cli||'Cliente?')}</b><small>${f.carga?'Carga '+esc(f.carga)+' · ':''}${esc((f.peds||[]).join(', '))}${f.rep?' · '+esc(f.rep):''}</small></span>
        <span>Era <b>${esc(dsem(f.dia)+' '+br(f.dia))}${f.hora?' · '+esc(f.hora):''}</b></span><span class="${n>=2?'bd-crit':'bd-sub'}">${n}ª falta do cliente no mês</span>
        ${pode()?`<span class="bd-flf"><input type="date" id="bd-fd-${esc(f._id)}" class="bd-in sm" value="${esc(F.dia||proxUtil(h,1))}" min="${esc(h)}" aria-label="Novo dia"><input type="time" id="bd-fh-${esc(f._id)}" class="bd-in sm" value="${esc(F.hora||f.hora||'')}" aria-label="Novo horário"></span>
        <span class="bd-fla"><button type="button" class="bd-b1 sm" data-act="bd-f-reag" data-v="${esc(f._id)}">Reagendar</button><button type="button" class="bd-b0 sm" data-act="bd-f-canc" data-v="${esc(f._id)}">Cancelar</button></span>`:''}</div>`; }).join('')}</section>`:'';
    const carrs=(()=>{ const m=new Map(); (B.solC||[]).concat(abertas).filter(s=>s.carregado&&s.st!=='cancelado').forEach(s=>m.set(s._id,s)); return [...m.values()].sort((a,b)=>String(b.carregado).localeCompare(String(a.carregado))); })();
    /* 03/12 (Agendamentos num quadro só): cargas do Focco sem agendamento na 1ª coluna; agendamentos feitos direto (sem solicitação)
       entram em Carga montada (sem dia), Carga confirmada (com dia) e Carregada (últimos 3 dias), como cartões "Agendamento" */
    /* 17/12 15h47 ("não aparece", carga 1712202610 agendada para 18/12): o agendamento ficava escondido porque um pedido dele estava numa solicitação já carregada (ou fechada), cujo cartão é de outra carga. Só esconde o agendamento quando a solicitação aberta (não carregada) aparece no quadro, ou quando ela aponta para ele (lib.agId). */
    const AL=P.agLista?P.agLista():{ab:[],fe:[]}, solIds=new Set(), solPs=new Set(); abertas.concat(carrs).forEach(s=>{ if(s.lib&&s.lib.agId) solIds.add(s.lib.agId); if(!s.carregado) (s.peds||[]).forEach(p=>solPs.add(nPed(p))); }); /* pedido de uma solicitação JÁ CARREGADA (ex.: parte do pedido saiu ontem noutra carga) não esconde o agendamento novo do mesmo pedido */
    const semSol=x=>!solIds.has(x._id)&&!pedsDe(x).some(p=>solPs.has(nPed(p)));
    const agrupa=xs=>{ const m=new Map(); xs.forEach(x=>{ const k=x.carga?'c'+String(x.carga).replace(/\D/g,'').replace(/^0+/,''):'a'+x._id; if(!m.has(k)) m.set(k,[]); m.get(k).push(x); }); return [...m.values()]; };
    const d3=addD(h,-4);
    const agCol={ carga:agrupa(AL.ab.filter(x=>x.status==='aguardando'&&semSol(x))), conf:agrupa(AL.ab.filter(x=>x.status==='agendado'&&semSol(x))),
      carr:agrupa(AL.fe.filter(x=>x.status==='carregado'&&semSol(x)&&String(x.fechadoEm||x.data||'').slice(0,10)>=d3)) };
    const agCard=g=>{ const x=g[0], cg=cargaDoAg(x), ps=[...new Set(g.flatMap(pedsDe))], cl=[...new Set(g.map(y=>y.cliente).filter(Boolean))].join(' / '), e=vivos(B.ent||[]).find(z=>(z.agIds||[]).some(i=>g.some(y=>y._id===i))||(z.peds||[]).some(p=>ps.includes(p)));
      const IB=itBusca(()=>{ const c2=cargaDoAg(x); return c2&&typeof c2.it==='function'&&c2.it().length?c2.it():g.flatMap(y=>y.itens||[]); }), busca=norm([cl,ps.join(' '),x.carga,x.rep,x.transp].filter(Boolean).join(' '))+' '+IB.b;
      if(x.carga&&x.status!=='carregado') B.sepSrc[sepK(x.carga)]={its:()=>{ const c2=cargaDoAg(x); return c2&&typeof c2.it==='function'?c2.it()||[]:g.flatMap(y=>(y.itens||[]).map(i=>({c:i.cod,d:i.desc,un:i.un,q:+(i.qtd!=null?i.qtd:i.q)||0}))); },info:{dia:x.data,transp:x.transp,cli:cl,peds:g.map(y=>({n:pedsDe(y).join(', '),cli:y.cliente||'',emp:(y.empresa&&y.empresa.nome)||''}))}};
      return `<article class="bd-cd bd-cdag" data-b="${esc(busca)}"${IB.a}><div class="bd-cdh"><b>${esc(cl||'Sem cliente')}</b><span class="bd-cdtag">Agendamento</span>${emChip({peds:ps,carga:x.carga})}</div>${x.rep?`<small class="bd-cdr">${esc(x.rep)}</small>`:''}
        <div class="bd-cdp">${ps.length?pedsCurto(ps):'sem pedido'}</div>
        ${cg&&(cg.num||cg.it().length)?`<div class="bd-cdcg"><div><b>Carga ${esc(String(cg.num||'').replace(/^0+(?=\d)/,''))}</b>${cpBt(cg.num)}${cg.emp?` <small class="bd-tvemp ${/fixcol/i.test(cg.emp)?'fx':'cf'}">${esc(cg.emp)}</small>`:''}</div><button type="button" class="bd-b0 sm" data-act="bd-agit" data-v="${esc(x._id)}">Ver itens</button></div>`:''}
        <div class="bd-pis">${x.data?`<span class="bd-pi ok">${esc(dsem(x.data))} ${esc(br(x.data))}${x.hora?' · '+esc(x.hora):''}</span>`:'<span class="bd-pi warn">sem dia marcado</span>'}${x.status==='carregado'?`<span class="bd-pi ok">✓ Carregado</span>`:''}${e?`<span class="bd-pi">Diário nº ${e.ord}</span>`:''}${antSelo(x)}${reagSelo(x)}${focChip(focDiaCarga(x.carga)||focDiaDe(ps),x.data||'')}${x.status==='carregado'?'':(()=>{ const cg=cargaDoAg(x); return cg?estPill(estFalta(cg.it(),'',{key:cgKey(x),ord:x.status==='agendado'&&x.data?(x.data<h?h:x.data)+' '+(x.hora||'99:99'):''})):''; })()}</div>${(()=>{ const hh=(x.hist||[]).filter(z=>/^(re)?agendad/i.test(String(z.t||''))).pop(); return quemAg((hh&&hh.por)||x.agPor||'',(hh&&hh.em)||''); })()}
        ${pode()?`<div class="bd-cda"><button type="button" class="bd-b0 sm" data-act="bd-agab" data-v="${esc(x._id)}">${x.status==='aguardando'?'Marcar o dia':x.status==='agendado'?'Abrir / mudar dia':'Abrir'}</button>${x.status==='agendado'&&x.data&&x.data>h?`<button type="button" class="bd-b1 sm bd-antbt" data-act="bd-agant" data-v="${esc(x._id)}" title="Carregar hoje em vez de ${esc(dsem(x.data))} ${esc(br(x.data))}">⏩ Antecipar para hoje</button>`:''}${x.status==='agendado'||x.status==='aguardando'?`<button type="button" class="bd-lk ok" data-act="bd-agatend" data-v="${esc(x._id)}" title="Já carregou (sem passar pelo diário): marca como atendida e tira da TV">✓ Atendido</button>`:''}</div>`:''}${x.carga&&x.status!=='carregado'?sepBloco(x.carga):''}</article>`; };
    /* cargas do Focco sem agendamento: a mesma carga nas duas empresas vira um cartão só, com as duas */
    if(P.agVigia&&pode()) setTimeout(()=>P.agVigia(),1500);
    /* 04/12: carga do Focco cujos pedidos já estão todos numa solicitação aberta (ex.: "Pedir agendamento") não repete na coluna do Focco */
    const pSol=new Set((B.sol||[]).filter(x=>x.aberto!==false&&x.st!=='cancelado').flatMap(x=>(x.peds||[]).map(p=>String(p).replace(/\D/g,''))));
    const fsa=(P.agFocSemAg?P.agFocSemAg():[]).filter(o=>{ const ps=(o.peds||[]).map(p=>String(p.n).replace(/\D/g,'')).filter(Boolean); return !(ps.length&&ps.every(p=>pSol.has(p))); }), fg=new Map(); fsa.forEach(o=>{ const k=String(o.num).replace(/^0+/,''); if(!fg.has(k)) fg.set(k,[]); fg.get(k).push(o); });
    const focCard=([num,os])=>{ const ps=os.flatMap(o=>o.peds), cl=[...new Set(ps.map(p=>p.cli).filter(Boolean))].join(' / '), busca=norm([num,cl,ps.map(p=>p.n).join(' ')].join(' '));
      B.sepSrc[sepK(num)]={its:()=>os.flatMap(o=>{ const fo=focObj(o.peds.map(p=>p.n)); return fo?(fo.it()||[]).map(i=>Object.assign({},i,{emp:empCurta(o.emp)||''})):[]; }),info:{dia:os[0].dia,transp:os[0].transp,cli:cl,peds:ps.map(p=>({n:p.n,cli:p.cli,emp:empCurta((os.find(o=>o.peds.includes(p))||{}).emp)||''}))}};
      const IB=itBusca(B.sepSrc[sepK(num)].its);
      return `<article class="bd-cd bd-cdfoc" data-b="${esc(busca+' '+IB.b)}"${IB.a}><div class="bd-cdh"><b>Carga ${esc(num)}</b>${cpBt(num)}<span class="bd-cdtag">${esc(os.map(o=>empCurta(o.emp)||'—').join(' + '))}</span></div>
        <div class="bd-pis">${os[0].dia?`<span class="bd-pi ${os[0].dia<h?'crit':os[0].dia===h?'warn':''}" title="Data da carga no Focco">Focco ${esc(dsem(os[0].dia))} ${esc(br(os[0].dia))}${os[0].dia<h?' · já passou':os[0].dia===h?' · hoje':''}</span>`:''}${os[0].transp?`<span class="bd-pi">${esc(os[0].transp)}</span>`:''}${(()=>{ const v=vistaDe(num); if(!v) return ''; const dl=P.hojeStr(new Date(v)); return `<span class="bd-pi" title="Primeira vez que o robô viu a carga no Focco">montada ${dl===h?'hoje':esc(br(dl))} às ${esc(hm(v))}</span>`; })()}</div>
        ${os.map(o=>`<div class="bd-fe"><small class="bd-tvemp ${/fixcol/i.test(o.emp)?'fx':'cf'}">${esc(empCurta(o.emp)||'Empresa')}</small>${(()=>{ const fo=focObj(o.peds.map(p=>p.n)); return fo?estPill(estFalta(fo.it(),'',{key:'c'+String(num).replace(/\D/g,'').replace(/^0+/,'')})):''; })()}${o.peds.slice(0,3).map(p=>`<p><b>${esc(p.n)}</b> ${esc(p.cli)}</p>`).join('')}${o.peds.length>3?`<p class="bd-pmais" title="${esc(o.peds.slice(3).map(p=>p.n+' '+p.cli).join(' · '))}">+${o.peds.length-3} pedidos</p>`:''}${pode()?`<button type="button" class="bd-b1 sm" data-act="bd-focag" data-v="${esc(o.fid)}">Agendar${os.length>1?' '+esc(empCurta(o.emp)):''}</button><button type="button" class="bd-b0 sm" data-act="bd-focsol" data-v="${esc(o.fid)}" title="Cria uma solicitação em Solicitações recebidas com os pedidos desta carga, para avaliar e confirmar como as dos representantes">Pedir agendamento</button>`:''}</div>`).join('')}${sepBloco(num)}
        </article>`; };
    const focCol=`<section class="bd-col focco" data-bd-drop="foc"><div class="bd-colh"><i aria-hidden="true"></i><h2>Do Focco, sem agendamento</h2><span>${fg.size}</span></div><p class="bd-sub">Cargas montadas no Focco que ainda não têm dia marcado. Agende aqui.</p>${[...fg.entries()].sort((a,b)=>String(a[1][0].dia).localeCompare(String(b[1][0].dia))).map(focCard).join('')||'<p class="bd-colvz">Nada aqui.</p>'}</section>`;
    const col=([k,n,dd])=>{ const xs=k==='carr'?carrs:abertas.filter(s=>solCol(s)===k).sort((a,b)=>k==='liberado'?String(a.lib&&a.lib.dia).localeCompare(String(b.lib&&b.lib.dia))||String(a.lib&&a.lib.hora).localeCompare(String(b.lib&&b.lib.hora)):String(a.prazoConf).localeCompare(String(b.prazoConf)));
      const ag=(agCol[k]||[]); return `<section class="bd-col ${({rec:'recebido',carga:'avaliacao',conf:'liberado',carr:'carregada'})[k]||k}" data-bd-drop="${k}"><div class="bd-colh"><i aria-hidden="true"></i><h2>${n}</h2><span>${xs.length+ag.length}</span></div><p class="bd-sub">${dd}</p>${xs.map(cartao).join('')+ag.map(agCard).join('')||'<p class="bd-colvz">Nada aqui.</p>'}</section>`; };
    return `<header class="bd-top"><div><p class="bd-eb">${esc(DSL[new Date().getDay()])}, ${esc(br(h))} · confirmar o dia até 12:00 · carregar em até 2 dias úteis</p><h1>Agendamentos</h1></div>
      <div class="bd-ta">${pode()?`<button type="button" class="bd-b1 sm bd-mais" data-act="bd-n-abre" aria-expanded="${!!B.novaAb}">+ Nova solicitação</button>`:''}${(()=>{ const ps=semCargaPeds(); return ps.length&&pode()?`<button type="button" class="bd-b0 sm" data-act="bd-s-cpall" title="Para colar no filtro do Focco e montar a carga">Copiar pedidos sem carga (${ps.length})</button>`:''; })()}<span class="bd-kp crit"><b>${atr.length}</b> atrasada${atr.length===1?'':'s'}</span><span class="bd-kp warn"><b>${vh.length}</b> vence${vh.length===1?'':'m'} hoje às 12:00</span></div></header><!--tabs-->${nova}${faltas}<div class="bd-cols c5">${focCol}${SOL_COL.map(col).join('')}</div>`; }
  /* 27/11/2026 · colar a lista do comercial (Região / REPRESENTANTE ou VENDEDOR / Contato / Telefone / E-mail).
     O mesmo nome em duas regiões vira um cadastro só, com as regiões juntas. Quem já está cadastrado (mesmo nome) é atualizado. */
  function lerLista(txt){ const ls=String(txt||'').split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()); const out=[]; let cur=null, cab='', pend=null;
    const LB=[[/^regi[aã]o\s*:?\s*(.*)$/i,'reg'],[/^(representante|vendedora?)\s*:?\s*(.*)$/i,'nome'],[/^contato\s*:?\s*(.*)$/i,'ct'],[/^telefone\s*:?\s*(.*)$/i,'tel'],[/^e-?mail\s*:?\s*(.*)$/i,'em']];
    const fecha=()=>{ if(cur&&cur.nome) out.push(cur); cur=null; };
    for(const l of ls){ if(!l) continue; let hit=null, val='';
      for(const [re,k] of LB){ const m=l.match(re); if(m){ hit=k; val=(k==='nome'?m[2]:m[1])||''; if(k==='nome') cur&&(cur.tipo=/^vend/i.test(m[1])?'vendedor':'representante'); break; } }
      if(hit){ if(hit==='reg'){ fecha(); cur={reg:'',nome:'',ct:'',tel:'',em:''}; }
        if(hit==='nome'){ if(cur&&cur.nome) fecha(); if(!cur) cur={reg:'',nome:'',ct:'',tel:'',em:''}; if(!cur.reg&&cab) cur.reg=cab; cur.tipo=/^vend/i.test(l)?'vendedor':'representante'; }
        pend=null; if(val) cur[hit]=val; else pend=hit; continue; }
      if(pend&&cur){ cur[pend]=l; pend=null; continue; }
      cab=l; }
    fecha();
    const tit=x=>x&&x===x.toUpperCase()&&/[A-Z]/.test(x)&&x.length>4?x.toLowerCase().replace(/(^|\s|-|\/)(\p{L})/gu,(a,b,c)=>b+c.toUpperCase()).replace(/\b(Ltda|Rs|Sc)\b/gi,w=>w.toUpperCase()).replace(/ (D[aeo]s?|E) /g,w=>w.toLowerCase()):x;
    const lst=[]; out.forEach(o=>{ o.nome=tit(o.nome.replace(/\s+/g,' ').trim()).slice(0,60); o.reg=tit(o.reg).slice(0,120); o.ct=tit(o.ct).slice(0,60); o.em=(o.em.match(/[^\s@]+@[^\s@]+\.[^\s@]+/)||[''])[0].toLowerCase(); o.tel=o.tel.replace(/[–—]/g,'-').slice(0,40);
      const j=lst.find(x=>norm(x.nome)===norm(o.nome)); if(j){ if(o.reg&&!norm(j.reg).includes(norm(o.reg))) j.reg=(j.reg?j.reg+' · ':'')+o.reg; ['ct','tel','em'].forEach(k=>{ if(!j[k]&&o[k]) j[k]=o[k]; }); } else lst.push(o); });
    return lst.filter(o=>o.nome.length>=3); }
  function colarHtml(){ const C=B.colar, L=C.lst;
    return `<section class="card bd-nova"><h2>Colar lista de representantes</h2><p class="bd-sub">Cole a lista do comercial do jeito que está (Região, Representante ou Vendedor, Contato, Telefone, E-mail). Confira antes de cadastrar.</p>
      <textarea id="bd-r-txt" class="bd-in" rows="8" style="width:100%;font:inherit" placeholder="Região: Serra Gaúcha&#10;REPRESENTANTE: ...&#10;Contato: ...&#10;Telefone: ...&#10;E-mail: ...">${esc(C.txt||'')}</textarea>
      <div class="bd-libb"><button type="button" class="bd-b0" data-act="bd-r-colver">Conferir</button><button type="button" class="bd-lk" data-act="bd-r-colx">Cancelar</button></div>
      ${L?(L.length?`<p class="bd-sub"><b>${L.length} cadastro${L.length>1?'s':''}</b>${L.filter(o=>reps().some(r=>norm(r.nome)===norm(o.nome))).length?' · os que já existem serão atualizados':''}</p>
        <div class="bd-tw"><table class="bd-tab"><thead><tr><th>Nome</th><th>Região</th><th>Contato</th><th>Telefone</th><th>E-mail</th></tr></thead><tbody>${L.map(o=>`<tr><td><b>${esc(o.nome)}</b>${reps().some(r=>norm(r.nome)===norm(o.nome))?' <small>(já existe)</small>':''}</td><td>${esc(o.reg)}</td><td>${esc(o.ct)}</td><td>${esc(o.tel)}</td><td>${esc(o.em)}</td></tr>`).join('')}</tbody></table></div>
        <div class="bd-libb"><button type="button" class="bd-b1" data-act="bd-r-colok">Cadastrar ${L.length}</button></div>`:'<p class="bd-err" role="alert">Não achei nenhum representante. Confira se a lista tem "Região:" e "REPRESENTANTE:" (ou "VENDEDOR:").</p>'):''}</section>`; }
  async function importaReps(){ const L=B.colar&&B.colar.lst; if(!L||!L.length) return; if(!pode()) return P.toast('Seu acesso é só para ver.');
    const lst=(B.cfg.reps||[]).slice(); const mexe=[];
    L.forEach(o=>{ let r=lst.find(x=>!x.removido&&norm(x.nome)===norm(o.nome));
      if(r) Object.assign(r,{reg:o.reg||r.reg||'',ct:o.ct||r.ct||'',tel:o.tel||r.tel||'',em:o.em||r.em||'',tipo:o.tipo||r.tipo||''});
      else { r={id:novoId('r'),nome:o.nome,reg:o.reg,tel:o.tel,ct:o.ct,em:o.em,tipo:o.tipo||'representante',tok:novoTok(),topico:'colafix-rep-'+Math.random().toString(36).slice(2,10),ativo:true,criado:new Date().toISOString()}; lst.push(r); }
      mexe.push(r); });
    try{ await P.db().doc('config/bordo').set({reps:lst},{merge:true});
      for(const r of mexe) await P.db().collection('bordorep').doc(r.tok).set({repId:r.id,nome:r.nome,reg:r.reg||'',ativo:r.ativo!==false,topico:r.topico||''});
      B.cfg.reps=lst; B.colar=null; P.toast(mexe.length+' representantes cadastrados. Agora é só mandar o link de cada um.'); }catch(e){ P.erro(e); } P.render(); }
  function vReps(){ const E=B.edRep, rs=reps();
    const form=E?`<section class="card bd-nova"><h2>${E.id?'Editar representante':'Novo representante'}</h2><div class="bd-ng r"><label class="bd-lb">Nome<input id="bd-r-no" class="bd-in" maxlength="60" value="${esc(E.nome||'')}"></label><label class="bd-lb">Região<input id="bd-r-rg" class="bd-in" maxlength="120" value="${esc(E.reg||'')}" placeholder="Ex.: Serra Gaúcha"></label><label class="bd-lb">Contato<input id="bd-r-ct" class="bd-in" maxlength="60" value="${esc(E.ct||'')}" placeholder="Quem atende"></label><label class="bd-lb">E-mail<input id="bd-r-em" class="bd-in" type="email" maxlength="80" value="${esc(E.em||'')}"></label><label class="bd-lb">Telefone (WhatsApp)<input id="bd-r-tel" class="bd-in" inputmode="tel" maxlength="20" value="${esc(E.tel||'')}" placeholder="(51) 99999-0000"></label>
      <div class="bd-libb"><button type="button" class="bd-b1" data-act="bd-r-salva">Salvar</button><button type="button" class="bd-lk" data-act="bd-r-x">Cancelar</button></div></div>${E.err?`<p class="bd-err" role="alert">${esc(E.err)}</p>`:''}</section>`:B.colar?colarHtml():`<div class="bd-libb"><button type="button" class="btn" data-act="bd-r-novo">+ Novo representante</button><button type="button" class="btn sec" data-act="bd-r-colar">Colar lista de representantes</button></div>`;
    const linha=r=>`<li class="bd-rl${r.ativo===false?' off':''}"><span class="bd-av" aria-hidden="true">${esc(ini(r.nome))}</span><span class="bd-rlt"><b>${esc(r.nome)}</b><small>${esc([r.reg,r.ct&&r.ct!==r.nome?'Contato: '+r.ct:'',r.tel,r.em].filter(Boolean).join(' · '))}${r.ativo===false?' · link desligado':''}</small><small class="bd-tp2">Avisos: app ntfy, tópico <button type="button" class="bd-lk" data-act="bd-r-tp" data-v="${esc(r.topico||'')}">${esc(r.topico||'')}</button></small></span>
      <span class="bd-rla">${r.ativo!==false?`<button type="button" class="bd-b0 sm" data-act="bd-r-link" data-v="${esc(r.id)}">Copiar link</button><a class="bd-b0 sm" target="_blank" rel="noopener" href="https://wa.me/${esc(String(r.tel||'').split('/')[0].replace(/\D/g,'').replace(/^(?!55)(\d{10,11})$/,'55$1'))}?text=${encodeURIComponent('Olá '+r.nome.split(' ')[0]+'! Este é o seu link para pedir agendamento de carregamento na Colafix: '+linkRep(r)+' (salve na tela inicial do celular).')}">WhatsApp</a>`:''}
        <button type="button" class="bd-lk" data-act="bd-r-ed" data-v="${esc(r.id)}">Editar</button><button type="button" class="bd-lk" data-act="bd-r-at" data-v="${esc(r.id)}">${r.ativo===false?'Ligar link':'Desligar link'}</button><button type="button" class="bd-lk" data-act="bd-r-novolink" data-v="${esc(r.id)}">Trocar link</button></span></li>`;
    return `<header class="bd-top"><div><p class="bd-eb">Solicitações</p><h1>Representantes</h1></div></header><!--tabs-->
      <p class="bd-sub" style="margin:0 0 12px">Cada representante recebe um link só dele (sem senha) para pedir agendamento, acompanhar, reagendar e cancelar. Desligar o link bloqueia na hora; "Trocar link" invalida o antigo. Quem tem login de motorista no painel pede pelo menu "Pedir agendamento" (veja "Logins do painel" abaixo).</p>${form}
      <section class="card"><ul class="bd-rls">${rs.map(linha).join('')||'<li class="bd-sub">Nenhum representante ainda.</li>'}</ul></section>${vLogins(rs)}`; }
  /* 03/12/2026 ("os vendedores vão usar o login da frota"): logins do painel (perfil motorista) ligados a um representante (bordorepuid/<uid>) */
  function vLogins(rs){ const L=(B.repUid||[]).slice().sort((a,b)=>(a.ok===true)-(b.ok===true)||String(a.nomeUser||a.login).localeCompare(String(b.nomeUser||b.login)));
    const op=v=>`<option value="">Escolha o representante…</option>${rs.filter(r=>r.ativo!==false).map(r=>`<option value="${esc(r.id)}" ${v===r.id?'selected':''}>${esc(r.nome)}</option>`).join('')}`;
    return `<section class="card bd-logins"><h2>Logins do painel</h2><p class="bd-sub">Vendedores que entram com o login de motorista e pedem agendamento pelo painel. Ligue cada login ao representante dele: os pedidos saem no nome do representante e ele só vê os próprios.</p>
      ${L.length?`<ul class="bd-rls">${L.map(u=>`<li class="bd-rl${u.ok===true?'':' pend'}"><span class="bd-av" aria-hidden="true">${esc(ini(u.nomeUser||u.login||'?'))}</span><span class="bd-rlt"><b>${esc(u.nomeUser||u.login||'Login')}</b><small>${esc(u.login?'login '+u.login:'')}${u.ok===true?' · ligado a '+esc(u.nome||''):' · <b>pediu para liberar</b>'}</small></span>
        <span class="bd-rla"><select class="bd-in" data-ru="${esc(u._id)}" aria-label="Representante de ${esc(u.nomeUser||u.login||'')}">${op(u.repId)}</select><button type="button" class="bd-b1 sm" data-act="bd-ru-ok" data-v="${esc(u._id)}">${u.ok===true?'Salvar':'Liberar'}</button><button type="button" class="bd-lk" data-act="bd-ru-x" data-v="${esc(u._id)}">${u.ok===true?'Desligar':'Recusar'}</button></span></li>`).join('')}</ul>`:'<p class="bd-sub">Nenhum login pediu ainda. Quando o vendedor abrir "Pedir agendamento" no painel, ele aparece aqui para você liberar.</p>'}</section>`; }
  function vAjustes(){ const L=B.cfg.lim||{}, T=B.cfg.tops||{};
    return `<header class="bd-top"><div><p class="bd-eb">Solicitações · diário de bordo</p><h1>Ajustes</h1></div></header><!--tabs-->
      <section class="card"><h2>Tempo máximo de cada etapa</h2><p class="bd-sub">Passou desse tempo esperando a etapa, a linha fica vermelha na TV e no diário, e quem cuida da etapa recebe o aviso (se tiver tópico).</p>
      <div class="bd-ajg">${ETAPAS.map(([k,n])=>`<label class="bd-lb">${n} (minutos)<input id="bd-a-l-${k}" class="bd-in" type="number" min="5" max="600" value="${esc(String(L[k]||LIM_PAD[k]))}"></label><label class="bd-lb">Aviso do ${n.toLowerCase()} (tópico do ntfy)<input id="bd-a-t-${k}" class="bd-in" maxlength="60" value="${esc(T[k]||'')}" placeholder="ex.: colafix-${k}"></label>`).join('')}</div>
      <label class="bd-ck" style="display:flex;gap:8px;align-items:center;margin:0 0 12px"><input type="checkbox" id="bd-a-jt" ${juntos()?'checked':''}> Marcar Faturado preenche o Mix vazio, e Finalizado preenche o Carregado vazio</label>
      <label class="bd-lb" style="max-width:260px">TV: trocar de aba a cada (segundos)<input id="bd-a-tv" class="bd-in" type="number" min="10" max="600" value="${esc(String(B.cfg.tvSeg||30))}"></label>
      ${pode()?'<div class="bd-libb"><button type="button" class="bd-b1" data-act="bd-a-salva">Salvar ajustes</button></div>':''}<p class="bd-hint">Para receber o aviso: instale o app ntfy no celular, toque em + e assine o tópico escrito aqui.</p></section>`+emailAjHtml(); }
  /* 15/12: Ajustes › E-mails automáticos */
  function emailAjHtml(){ const C=emCfg(), O=window.OneDrive&&window.OneDrive.envio, ok=O&&O.ativo(), con=ok&&O.conectado(), rs=reps().filter(r=>r.ativo!==false), sem=rs.filter(r=>!/@/.test(r.em||''));
    const R=(B.emRec||[]).slice().sort((a,b)=>String(b.em).localeCompare(String(a.em))).slice(0,12), pend=(B.emFila||[]).filter(x=>x.st==='pend').length;
    const stT={pend:['warn','na fila'],enviando:['warn','enviando'],ok:['ok','enviado'],erro:['crit','erro'],sem:['crit','sem destino']};
    return `<section class="card bd-emaj"><h2>E-mails automáticos para os representantes</h2>
      <p class="bd-sub">Quando o faturamento <b>confirma a carga</b> (dia e horário) ou <b>reagenda</b> (mudou o dia, antecipou ou o caminhão não compareceu), o painel manda sozinho um e-mail saindo da caixa do Outlook conectada aqui. Se chegou e-mail sobre o pedido ou a carga (de qualquer pessoa que citou o nº), a resposta vai <b>na mesma conversa</b>, para quem escreveu, com o representante em cópia; senão vai para o e-mail do representante (cadastro em Representantes).</p>
      ${!ok?`<p class="bd-err">O login da Microsoft ainda não está configurado no painel (RH › Fichas › OneDrive: ID do aplicativo). Sem ele não dá para conectar o Outlook.</p>`:`<div class="bd-emcon ${con?'ok':''}">${con?`<span>✓ Conectado: <b>${esc(O.conta()||'conta Microsoft')}</b> · os e-mails saem deste computador (deixe o painel aberto nele)</span>${O.leitura&&O.leitura()?`<span>✓ Lendo a caixa de entrada: ${(B.emRecv||[]).length} e-mail${(B.emRecv||[]).length===1?'':'s'} ligados a pedidos/cargas (30 dias)</span>`:(pode()?'<span class="bd-err" style="margin:0">Para ler os e-mails recebidos e responder na conversa, conecte de novo:</span><button type="button" class="bd-b1 sm" data-act="bd-em-con">Reconectar</button>':'')}${pode()?'<button type="button" class="bd-b0 sm" data-act="bd-em-teste">Mandar e-mail de teste para mim</button><button type="button" class="bd-lk" data-act="bd-em-sair">Desconectar</button>':''}`:`<span>Nenhuma caixa conectada neste computador.</span>${pode()?'<button type="button" class="bd-b1 sm" data-act="bd-em-con">Conectar o Outlook do faturamento</button>':''}`}</div>`}
      <div class="bd-emop"><label class="bd-ck"><input type="checkbox" id="bd-em-at" ${C.ativo?'checked':''}> Ligar os e-mails automáticos</label>
        <label class="bd-ck"><input type="checkbox" id="bd-em-conf" ${C.conf!==false?'checked':''}> Carga confirmada (dia e horário)</label>
        <label class="bd-ck"><input type="checkbox" id="bd-em-reag" ${C.reag!==false?'checked':''}> Reagendado / antecipado / não compareceu</label>
        <label class="bd-lb" style="max-width:420px">Cópia para (opcional)<input id="bd-em-cc" class="bd-in" maxlength="200" value="${esc(C.cc||'')}" placeholder="faturamento@colafix.com.br"></label></div>
      ${pode()?'<div class="bd-libb"><button type="button" class="bd-b1" data-act="bd-em-salva">Salvar e-mails</button></div>':''}
      ${sem.length?`<p class="bd-hint">Sem e-mail no cadastro (não recebem): ${esc(sem.map(r=>r.nome).join(', '))}.</p>`:''}
      <h3 style="margin:14px 0 6px">Últimos 7 dias${pend?` · <span class="bd-pi warn">${pend} na fila</span>`:''}</h3>
      ${R.length?`<ul class="bd-emls">${R.map(x=>{ const t=stT[x.st]||['','']; return `<li><span class="bd-pi ${t[0]}">${t[1]}</span> <b>${esc(x.rep||x.para)}</b> · ${esc(x.assunto.replace(/^Colafix · /,''))} <small>${esc(br(P.hojeStr(new Date(x.em))))} ${esc(hm(x.em))}${x.erro?' · '+esc(x.erro):''}</small>${x.st==='erro'&&pode()?` <button type="button" class="bd-lk" data-act="bd-em-reenv" data-v="${esc(x._id)}">Tentar de novo</button>`:''}</li>`; }).join('')}</ul>`:'<p class="bd-sub">Nenhum e-mail ainda.</p>'}</section>`; }

  /* ---------- solicitações: ações ---------- */
  function lerEmail(tx){ const o={peds:[],rep:'',cli:'',rec:''}; tx=String(tx||'');
    const corpo=tx.replace(/(?:Enviado|Data|Date|Sent)\s*:[^\n]*/gi,' ').replace(/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g,' ').replace(/\(?\d{2}\)?\s?\d{4,5}-?\d{4}/g,' ');
    o.peds=[...new Set((corpo.match(/\b\d{6}\b/g)||[]))].slice(0,20);
    const n=norm(tx); const r=repsAt().map(r=>({r,s:norm(r.nome).split(/\s+/)})).find(({s})=>s.length&&n.includes(s.join(' ')))||repsAt().map(r=>({r,s:norm(r.nome).split(/\s+/)})).find(({s})=>s.length>1&&n.includes(s[0])&&n.includes(s[s.length-1]));
    if(r) o.rep=r.r.id;
    const mc=tx.match(/cliente\s*[:\-]\s*([^\n\r]{2,80})/i); if(mc) o.cli=mc[1].trim().replace(/\s+/g,' ');
    const MS={janeiro:1,fevereiro:2,'março':3,marco:3,abril:4,maio:5,junho:6,julho:7,agosto:8,setembro:9,outubro:10,novembro:11,dezembro:12};
    let m=tx.match(/(?:Enviado|Data|Date|Sent)\s*:[^\n]*?(\d{1,2})\s+de\s+([a-zç]+)\s+de\s+(\d{4})[^\d]{1,6}(\d{1,2}):(\d{2})/i);
    if(m&&MS[norm(m[2])]) o.rec=m[3]+'-'+String(MS[norm(m[2])]).padStart(2,'0')+'-'+m[1].padStart(2,'0')+'T'+m[4].padStart(2,'0')+':'+m[5];
    else { m=tx.match(/(?:Enviado|Data|Date|Sent)\s*:[^\n]*?(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/i); if(m) o.rec=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')+'T'+m[4].padStart(2,'0')+':'+m[5]; }
    return o; }
  async function novaSol(){ const N=B.nova; if(!N) return; const inp=document.getElementById('bd-n-ped'); if(inp&&inp.value.trim()){ addPedsN(inp.value); inp.value=''; }
    N.cli=String((document.getElementById('bd-n-cli')||{}).value||N.cli||'').trim(); N.repId=(document.getElementById('bd-n-rep')||{}).value||N.repId; N.rec=(document.getElementById('bd-n-rec')||{}).value||N.rec; N.dia=(document.getElementById('bd-n-dia')||{}).value||N.dia||''; N.turno=(document.getElementById('bd-n-tur')||{}).value||''; N.veic=(document.getElementById('bd-n-veic')||{}).value||''; N.obs=String((document.getElementById('bd-n-obs')||{}).value||'').trim();
    const cliRep=c=>{ const n=norm(c); if(!n) return false; return /representa|\brepres\b/.test(n)||reps().some(r=>norm(r.nome)&&(n===norm(r.nome)||n.includes(norm(r.nome)))); };
    N.err=!N.peds.length?'Coloque pelo menos um pedido.':!N.repId?'Escolha o representante.':cliRep(N.cli)?'O cliente não pode ser o representante. Escreva o nome do cliente (quem compra) e escolha o representante na lista.':''; if(N.err){ P.render(); return; }
    const dup=B.sol.find(s=>s.st!=='cancelado'&&(s.peds||[]).some(p=>N.peds.includes(p))); if(dup&&!confirm('O pedido '+(dup.peds||[]).filter(p=>N.peds.includes(p)).join(', ')+' já está numa solicitação ('+(SOL_ST.find(x=>x[0]===dup.st)||[])[1]+'). Adicionar mesmo assim?')) return;
    const r=repDe(N.repId), rec=N.rec?new Date(N.rec).toISOString():new Date().toISOString(), pz=prazos(rec), id=novoId('s');
    const d={peds:N.peds,carga:N.carga||'',cli:N.cli,repId:N.repId,repNome:r?r.nome:'',tok:(r&&r.tok)||'',origem:N.origem||'painel',...(N.origem==='focco'?{focRec:true}:{}),recebido:rec,prazoConf:pz.conf,prazoCarr:pz.carr,quer:N.dia?{dia:N.dia,turno:N.turno||''}:null,veic:N.veic||'',obs:N.obs||'',st:'recebido',aberto:true,acao:null,hist:[{em:new Date().toISOString(),por:eu(),t:'Solicitação registrada ('+(N.origem==='email'?'email':'painel')+')'}],criadoPor:eu()};
    try{ await P.db().collection('bordosol').doc(id).set(d); B.sol=B.sol.filter(s=>s._id!==id).concat([Object.assign({_id:id},d)]); B.nova=null; B.novaAb=false; P.toast('Solicitação adicionada em Solicitações recebidas.'); }catch(e){ P.erro(e); } P.render(); }
  async function solMuda(id,o,t){ const s=solDe(id); if(!s) return; const em=new Date().toISOString(); o=Object.assign({},o,{alterado:em}); if(t) o.hist=(s.hist||[]).concat([{em,por:eu(),t}]).slice(-40);
    await P.db().collection('bordosol').doc(id).update(o); Object.assign(s,o); }
  /* 17/12 17h51 ("libera para escolher o dia de agendamento só no meu login" · "confirmar agendamento"): o dono do painel pode confirmar com dia que já passou (os outros, só de hoje em diante) */
  const diaLivre=()=>!!(S.acs&&S.acs.dono);
  /* 19/12: confirmar o 1º dia só o dono (ou quem ele liberar) — P.agConfirma do agendamentos.js; reagendar continua livre */
  const confirma=()=>!!(S.acs&&S.acs.dono)||!!(P.agConfirma&&P.agConfirma())||!!(S.uid&&(B.confirmam||[]).includes(S.uid)), confMsg=()=>P.agConfirmaMsg||'Só o dono do painel confirma o primeiro dia.';
  async function liberar(id,pre){ const s=solDe(id); if(pre) B.libF[id]=Object.assign({},pre); const F=B.libF[id]; if(!s||!F) return; const v=x=>(document.getElementById('bd-l-'+x+'-'+id)||{}).value||'';
    if(!pre){ F.dia=v('dia'); F.hora=v('hora'); F.veic=v('veic'); } if(!F.dia){ F.err='Escolha o dia.'; P.render(); return; } if(F.dia<hoje()&&!diaLivre()){ F.err='O dia já passou.'; P.render(); return; }
    try{ const agora=new Date().toISOString(), ags=await agsDosPeds(s.peds||[]); let agId;
      if(!confirma()&&!(ags.length&&(F.manter||ags.every(x=>x.status==='agendado'&&x.data)))){ F.err=confMsg(); P.render(); return 'nao'; }
      if(ags.length&&F.manter){ for(const x of ags){ if(s.repNome&&x.rep!==s.repNome) await gravaAg(x,{rep:s.repNome},'Representante da solicitação: '+s.repNome); } agId=(F.cargas&&F.cargas[0]&&F.cargas[0].agId)||ags[0]._id; }
      else if(ags.length){ for(const x of ags){ const o={data:F.dia,status:'agendado',aberto:true}; if(F.hora) o.hora=F.hora; if(F.veic&&!x.veiculo) o.veiculo=F.veic; if(s.repNome) o.rep=s.repNome;
          if(x.data&&x.data!==F.dia){ const an=F.dia<x.data; o.reag=(x.reag||[]).concat([Object.assign({de:x.data,para:F.dia,motivo:an?'':'Solicitação do representante',em:agora,por:eu()},an?{ant:true}:{})]).slice(-20); if(an) o.antecip=(x.antecip||[]).concat([{de:x.data,em:agora,por:eu()}]).slice(-10); } /* 07/12: para antes = antecipado */
          await gravaAg(x,o,'Agendado pela solicitação para '+br(F.dia)+(F.hora?' às '+F.hora:'')+(s.repNome?' ('+s.repNome+')':'')); } agId=ags[0]._id; }
      else { let aid='p'+(s.peds||[]).join('_'); const g=await P.db().collection('agendamentos').doc(aid).get(); if(g.exists) aid+='-s'+Date.now().toString(36).slice(-4);
        const ps=(s.peds||[]).map(String), d={pedido:ps[0],status:'agendado',aberto:true,data:F.dia,hora:F.hora||'',veiculo:F.veic||'',cliente:s.cli||'',rep:s.repNome||'',itens:[],total:0,origem:'solicitacao',solId:id,
          criadoEm:agora,criadoPor:S.uid,criadoPorNome:eu(),alteradoEm:agora,alteradoPor:S.uid,alteradoPorNome:eu(),hist:[{em:agora,por:eu(),t:'Criado pela solicitação de agendamento'+(s.repNome?' ('+s.repNome+')':'')+' para '+br(F.dia)+(F.hora?' às '+F.hora:'')+'. Sem itens: importe o Mapa de Itens do Focco para ter o saldo.'}]};
        if(ps.length>1) d.pedidos=ps; await P.db().collection('agendamentos').doc(aid).set(d); B.ag=B.ag.concat([Object.assign({_id:aid},d)]); agId=aid; }
      const noPrazo=!s.prazoConf||agora<=s.prazoConf, era=s.lib&&s.lib.dia;
      await solMuda(id,{st:'liberado',lib:Object.assign({dia:F.dia,hora:F.hora||'',veic:F.veic||'',agId,em:agora,por:eu(),noPrazo:era?(s.lib.noPrazo!==false):noPrazo},F.cargas&&F.cargas.length>1?{cargas:F.cargas.map(c=>({carga:c.carga,dia:c.dia,hora:c.hora,peds:c.peds}))}:{},F.falta&&F.falta.length?{falta:F.falta}:{})},(era?'Dia mudado de '+br(era)+' para ':'Liberado para ')+br(F.dia)+(F.hora?' às '+F.hora:''));
      delete B.libF[id];
      const cgs=F.cargas&&F.cargas.length>1?F.cargas.map(c=>(c.carga?'carga '+c.carga:'pedidos '+c.peds.join(', '))+' '+DSL[new Date(c.dia+'T12:00:00').getDay()]+', '+br(c.dia)+(c.hora?' às '+c.hora:'')).join('; '):'';
      emailRep(s,era?'reag':'conf',era?'Agendamento alterado':'Carga confirmada',era?'O agendamento do seu pedido mudou. Novo dia e horário:':'O carregamento do seu pedido está confirmado:',
        [['Pedido(s)',(s.peds||[]).join(', ')],['Cliente',s.cli||''],['Dia',diaTx(F.dia)],['Horário',F.hora||'a combinar'],['Veículo',F.veic?veicN(F.veic):''],['Cargas',cgs],['Ainda sem dia',F.falta&&F.falta.length?F.falta.join(', '):''],era?['Antes era',diaTx(era)]:null]);
      avisaRep(s.repId,era?'Agendamento mudou':'Agendamento liberado','Pedido '+(s.peds||[]).join(', ')+(s.cli?' · '+s.cli:'')+': '+(cgs||DSL[new Date(F.dia+'T12:00:00').getDay()]+', '+br(F.dia)+(F.hora?' às '+F.hora:''))+(F.falta&&F.falta.length?'. Ainda sem dia: '+F.falta.join(', '):'')+'.');
      P.toast('Liberado para '+br(F.dia)+(F.hora?' às '+F.hora:'')+'. Já está nos Agendamentos.'); }
    catch(e){ P.erro(e); } P.render(); }
  async function cancelarSol(id,motivo,doRep){ const s=solDe(id); if(!s) return;
    try{ const agora=new Date().toISOString();
      if(s.st==='liberado'&&s.lib&&s.lib.agId){ const x=agDe(s.lib.agId); if(x&&x.aberto&&x.origem==='solicitacao'&&x.solId===id) await gravaAg(x,{status:'cancelado',aberto:false,fechadoEm:agora},'Cancelado pela solicitação'+(motivo?': '+motivo:''));
        else if(x&&x.aberto) P.toast('O agendamento do pedido continua nos Agendamentos: cancele lá se precisar.'); }
      await solMuda(id,{st:'cancelado',aberto:false,acao:s.acao?Object.assign({},s.acao,{feito:'aceito',em2:agora}):null},'Cancelado'+(doRep?' a pedido do representante':'')+(motivo?': '+motivo:''));
      avisaRep(s.repId,'Agendamento cancelado','Pedido '+(s.peds||[]).join(', ')+(s.cli?' · '+s.cli:'')+' cancelado'+(motivo?': '+motivo:'')+'.'); P.toast('Solicitação cancelada.'); }
    catch(e){ P.erro(e); } P.render(); }
  async function reagFalta(fid,cancela){ const f=B.falta.find(x=>x._id===fid); if(!f) return; const x=agDe(f.agId); const agora=new Date().toISOString();
    try{ if(cancela){ if(!confirm('Cancelar o agendamento de '+(f.cli||'')+' ('+(f.peds||[]).join(', ')+')?')) return; if(x) await gravaAg(x,{status:'cancelado',aberto:false,fechadoEm:agora},'Cancelado: não compareceu em '+br(f.dia));
        await P.db().collection('bordofalta').doc(fid).update({acao:'cancelado',acaoEm:agora,acaoPor:eu()}); f.acao='cancelado'; P.toast('Agendamento cancelado.'); P.render(); return; }
      const d=(document.getElementById('bd-fd-'+fid)||{}).value, hh=(document.getElementById('bd-fh-'+fid)||{}).value||'';
      if(!d||d<hoje()) return P.toast('Escolha um dia de hoje em diante.');
      if(x) await gravaAg(x,{data:d,hora:hh||x.hora||'',reag:(x.reag||[]).concat([{de:f.dia,para:d,motivo:'Não compareceu',em:agora,por:eu()}]).slice(-20),atrasos:(x.atrasos||[]).concat([{de:f.dia,para:d,motivo:'Não compareceu',em:agora}]).slice(-20)},'Reagendado para '+br(d)+(hh?' às '+hh:'')+': não compareceu em '+br(f.dia));
      await P.db().collection('bordofalta').doc(fid).update({acao:'reagendado',para:d,acaoEm:agora,acaoPor:eu()}); f.acao='reagendado';
      const s=B.sol.find(s=>(s.lib||{}).agId===f.agId); if(s){ await solMuda(s._id,{lib:Object.assign({},s.lib,{dia:d,hora:hh||s.lib.hora})},'Reagendado para '+br(d)+': não compareceu'); emailRep(s,'reag','Reagendado: o caminhão não compareceu','O caminhão não compareceu no dia agendado. Reagendamos para:',[['Pedido(s)',(s.peds||[]).join(', ')],['Cliente',s.cli||''],['Estava agendado',diaTx(f.dia)],['Novo dia',diaTx(d)],['Horário',hh||s.lib.hora||'a combinar']]); avisaRep(s.repId,'Reagendado','Pedido '+(s.peds||[]).join(', ')+': o caminhão não veio em '+br(f.dia)+'. Novo dia: '+br(d)+(hh?' às '+hh:'')+'.'); }
      P.toast('Reagendado para '+br(d)+'.'); }
    catch(e){ P.erro(e); } P.render(); }
  function respostaEmail(s){ const L=s.lib||{}; return 'Olá '+String(s.repNome||'').split(' ')[0]+',\n\nO pedido '+(s.peds||[]).join(', ')+(s.cli?' ('+s.cli+')':'')+' está agendado para '+DSL[new Date(L.dia+'T12:00:00').getDay()]+', '+br(L.dia)+(L.hora?' às '+L.hora:'')+(L.veic?' · '+veicN(L.veic):'')+'.\n\nColafix · Faturamento'; }
  async function copiar(t){ try{ await navigator.clipboard.writeText(t); }catch(e){ const a=document.createElement('textarea'); a.value=t; document.body.appendChild(a); a.select(); try{ document.execCommand('copy'); }catch(x){} a.remove(); } window.__bdCopiado=t; }
  async function salvaRep(){ const E=B.edRep; if(!E) return; const v=id=>String((document.getElementById(id)||{}).value||'').trim(); E.nome=v('bd-r-no').replace(/\s+/g,' '); E.reg=v('bd-r-rg'); E.tel=v('bd-r-tel'); E.ct=v('bd-r-ct'); E.em=v('bd-r-em');
    if(E.nome.length<3){ E.err='Escreva o nome.'; P.render(); return; } if(reps().some(r=>r.id!==E.id&&norm(r.nome)===norm(E.nome))){ E.err='Já existe um representante com esse nome.'; P.render(); return; }
    const lst=(B.cfg.reps||[]).slice(); let r=E.id?lst.find(x=>x.id===E.id):null;
    if(r) Object.assign(r,{nome:E.nome,reg:E.reg,tel:E.tel,ct:E.ct||'',em:E.em||''}); else { r={id:novoId('r'),nome:E.nome,reg:E.reg,tel:E.tel,ct:E.ct||'',em:E.em||'',tok:novoTok(),topico:'colafix-rep-'+Math.random().toString(36).slice(2,10),ativo:true,criado:new Date().toISOString()}; lst.push(r); }
    try{ await P.db().doc('config/bordo').set({reps:lst},{merge:true}); await P.db().collection('bordorep').doc(r.tok).set({repId:r.id,nome:r.nome,reg:r.reg||'',ativo:r.ativo!==false,topico:r.topico||''});
      B.cfg.reps=lst; B.edRep=null; P.toast(E.id?'Salvo.':'Representante cadastrado. Copie o link e mande para ele.'); }catch(e){ P.erro(e); } P.render(); }
  const novoTok=()=>{ const a=new Uint8Array(18); (window.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256|0); return Array.from(a,b=>('0'+b.toString(16)).slice(-2)).join(''); };
  async function repAtiva(id,novoLink){ const lst=(B.cfg.reps||[]).slice(), r=lst.find(x=>x.id===id); if(!r) return;
    try{ if(novoLink){ if(!confirm('Trocar o link de '+r.nome+'? O link antigo para de funcionar.')) return; try{ await P.db().collection('bordorep').doc(r.tok).delete(); }catch(e){} r.tok=novoTok(); }
      else r.ativo=r.ativo===false;
      await P.db().doc('config/bordo').set({reps:lst},{merge:true}); await P.db().collection('bordorep').doc(r.tok).set({repId:r.id,nome:r.nome,reg:r.reg||'',ativo:r.ativo!==false,topico:r.topico||''});
      B.cfg.reps=lst; P.toast(novoLink?'Link novo criado. Mande para '+r.nome+'.':r.ativo===false?'Link de '+r.nome+' desligado.':'Link de '+r.nome+' ligado.'); }catch(e){ P.erro(e); } P.render(); }
  async function salvaAjustes(){ const lim_={}, tops={}; ETAPAS.forEach(([k])=>{ const n=+((document.getElementById('bd-a-l-'+k)||{}).value); lim_[k]=n>=5?Math.round(n):LIM_PAD[k]; tops[k]=String((document.getElementById('bd-a-t-'+k)||{}).value||'').trim().replace(/[^A-Za-z0-9_-]/g,''); });
    const tv=Math.max(10,+((document.getElementById('bd-a-tv')||{}).value)||30);
    const jt=!!(document.getElementById('bd-a-jt')||{checked:true}).checked;
    try{ await P.db().doc('config/bordo').set({lim:lim_,tops,tvSeg:tv,juntos:jt},{merge:true}); Object.assign(B.cfg,{lim:lim_,tops,tvSeg:tv,juntos:jt}); P.toast('Ajustes salvos.'); }catch(e){ P.erro(e); } P.render(); }

  /* ---------- tela: Relatório do mês ---------- */
  async function lerMes(m){ B.rel.lendo=true; B.rel.d=null; P.render(); const a=m+'-01', z=m+'-31';
    try{ const [q1,q2,q3]=await Promise.all([P.db().collection('bordo').where('dia','>=',a).where('dia','<=',z).limit(3000).get(),P.db().collection('bordofalta').where('dia','>=',a).where('dia','<=',z).limit(1000).get(),P.db().collection('bordosol').where('recebido','>=',a).where('recebido','<=',z+'T23:59').limit(2000).get()]);
      if(B.rel.mes===m) B.rel.d={ent:vivos(docs(q1)),falta:docs(q2),sol:docs(q3)}; }catch(e){ P.erro(e); } B.rel.lendo=false; P.render(); }
  function relDados(R){ const xs=R.ent, fim=xs.filter(e=>(e.et||{}).fim&&!e.des), des=xs.filter(e=>e.des), media=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null;
    const et={}; ETAPAS.forEach(([k])=>et[k]=[]); xs.forEach(e=>{ let prev=e.cheg; ETAPAS.forEach(([k])=>{ const t=(e.et||{})[k]; if(t&&prev){ et[k].push(Math.max(0,minDe(prev,t)-pausaMin(e,prev,t))); prev=t; } }); });
    const mot={}; des.forEach(e=>mot[e.des.motivo]=(mot[e.des.motivo]||0)+1);
    const hrs={}; for(let h=5;h<=19;h++) hrs[h]=0; const dias=new Set(xs.map(e=>e.dia)); xs.forEach(e=>{ const h=new Date(e.cheg).getHours(); if(hrs[h]!=null) hrs[h]++; });
    const grp=(f)=>{ const m={}; xs.forEach(e=>{ const k=f(e)||'—'; const o=m[k]||(m[k]={n:'',c:0,t:[],d:0,f:0}); o.n=k; o.c++; if(e.des) o.d++; else if((e.et||{}).fim) o.t.push(patioMin(e)); }); return m; };
    const rp=grp(e=>e.repNome), cl=grp(e=>e.cli); R.falta.filter(f=>f.acao!=='veio'&&f.acao!=='resolvido').forEach(f=>{ const k=f.cli||'—'; (cl[k]||(cl[k]={n:k,c:0,t:[],d:0,f:0})).f++; });
    const agk={agendado:0,antecipado:0,atrasado:0,sem:0}; xs.forEach(e=>agk[e.agKind||'sem']=(agk[e.agKind||'sem']||0)+1);
    const sl=R.sol.filter(s=>s.st==='liberado'||s.lib), noPz=sl.filter(s=>s.lib&&s.lib.noPrazo!==false).length;
    return {n:xs.length,fim:fim.length,des:des.length,med:media(fim.map(patioMin).filter(n=>n!=null)),et:ETAPAS.map(([k,n])=>({k,n,m:media(et[k])})),mot,hrs,nd:Math.max(1,[...dias].filter(util).length||dias.size),
      reps:Object.values(rp).map(o=>Object.assign(o,{m:media(o.t)})).sort((a,b)=>b.c-a.c),clis:Object.values(cl).map(o=>Object.assign(o,{m:media(o.t)})).sort((a,b)=>(b.f-a.f)||((b.m||0)-(a.m||0))).slice(0,12),
      faltas:R.falta.filter(f=>f.acao!=='veio'&&f.acao!=='resolvido').length,reag:R.falta.filter(f=>f.acao==='reagendado').length,agk,sol:R.sol.length,lib:sl.length,noPz,atrasos:xs.filter(e=>Object.keys(e.al||{}).length).length}; }
  function vRel(){ iniciar(); const m=B.rel.mes||(B.rel.mes=hoje().slice(0,7)); if(!B.rel.d&&!B.rel.lendo){ lerMes(m); }
    const [y,mm]=m.split('-').map(Number), nome=MESES[mm-1]+' de '+y;
    const topo=`<header class="bd-top bd-np"><div><p class="bd-eb">Diário de bordo · relatório</p><h1>${esc(nome[0].toUpperCase()+nome.slice(1))}</h1></div><div class="bd-ta"><button type="button" class="btn sec" data-act="bd-rmes" data-v="-1">‹ Mês anterior</button>${m<hoje().slice(0,7)?'<button type="button" class="btn sec" data-act="bd-rmes" data-v="1">Próximo ›</button>':''}<button type="button" class="btn sec" data-act="bd-rcsv">Planilha</button><button type="button" class="btn" data-act="bd-rprint">Imprimir / PDF</button></div></header>`;
    if(!B.rel.d) return topo+'<section class="card"><div class="empty">Lendo o mês…</div></section>';
    const D=relDados(B.rel.d); if(!D.n&&!D.sol) return topo+'<section class="card"><div class="empty">Nenhum registro no diário de bordo neste mês.</div></section>';
    const mx=Math.max(1,...D.et.map(o=>o.m||0)), mxm=Math.max(1,...Object.values(D.mot)), mxh=Math.max(1,...Object.values(D.hrs)), lenta=D.et.filter(o=>o.m!=null).sort((a,b)=>b.m-a.m)[0], tot=D.et.reduce((s,o)=>s+(o.m||0),0);
    const kp=(l,v,s,c)=>`<div><span>${l}</span><b>${v}</b><small class="${c||''}">${s}</small></div>`;
    const bar=(n,w,t,c)=>`<div class="bd-rb"><span>${esc(n)}</span><span class="bd-rbt"><i style="width:${Math.max(2,w)}%;${c?'background:'+c:''}"></i></span><b>${t}</b></div>`;
    const tab=(tit,rows,cab)=>`<section class="card"><h2>${tit}</h2><table class="bd-rt"><thead><tr>${cab.map((c,i)=>`<th${i?' class="r"':''}>${c}</th>`).join('')}</tr></thead><tbody>${rows||'<tr><td colspan="5" class="bd-sub">—</td></tr>'}</tbody></table></section>`;
    return topo+`<section class="bd-kpis">${kp('Chegadas',D.n,(D.n/D.nd).toLocaleString('pt-BR',{maximumFractionDigits:1})+' por dia útil')}${kp('Finalizados',D.fim,D.n?Math.round(D.fim/D.n*100)+'% das chegadas':'','ok')}${kp('Desistentes',D.des,D.n?(D.des/D.n*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'% das chegadas':'')}${kp('Tempo médio no pátio',esc(dur(D.med)),'da chegada ao finalizado')}${kp('Não compareceram',D.faltas,D.reag+' reagendado'+(D.reag===1?'':'s'))}</section>
      <section class="bd-kpis">${kp('Vieram no dia agendado',D.agk.agendado,D.agk.antecipado+' antecipado'+(D.agk.antecipado===1?'':'s')+' · '+D.agk.atrasado+' depois do dia')}${kp('Sem agenda',D.agk.sem,'chegaram sem agendamento')}${kp('Alertas de atraso',D.atrasos,'caminhões que passaram do tempo')}${kp('Solicitações',D.sol,D.lib+' liberada'+(D.lib===1?'':'s'))}${kp('Confirmadas no prazo',D.lib?Math.round(D.noPz/D.lib*100)+'%':'—','até 12:00 do dia certo')}</section>
      <div class="bd-r2"><section class="card"><h2>Onde o caminhão espera</h2><p class="bd-sub">Tempo médio entre uma etapa e a seguinte</p>${D.et.map(o=>bar(o.k==='mix'?'Chegada → Mix':o.k==='fat'?'Mix → Faturado':o.k==='carr'?'Faturado → Carregado':'Carregado → Finalizado',(o.m||0)/mx*100,esc(dur(o.m)),lenta&&o.k===lenta.k?'#e9a24a':'')).join('')}
        ${lenta&&tot?`<p class="bd-nota">A espera ${lenta.k==='mix'?'pelo mix':'pelo '+esc(lenta.n.toLowerCase())} é ${Math.round(lenta.m/tot*100)}% do tempo no pátio.</p>`:''}</section>
        <section class="card"><h2>Por que desistiram</h2><p class="bd-sub">${D.des} desistência${D.des===1?'':'s'} no mês</p>${Object.entries(D.mot).sort((a,b)=>b[1]-a[1]).map(([k,n])=>bar(k,n/mxm*100,n,'#6b7a83')).join('')||'<p class="bd-sub">Nenhuma.</p>'}</section></div>
      ${(()=>{ const dm={}; (B.rel.d.ent||[]).forEach(e=>{ if(e.dem&&e.dem.motivo) dm[e.dem.motivo]=(dm[e.dem.motivo]||0)+1; }); const es=Object.entries(dm).sort((a,b)=>b[1]-a[1]); const mx=es.length?es[0][1]:1;
        return `<section class="card"><h2>Motivos de demora</h2><p class="bd-sub">${es.reduce((t,x)=>t+x[1],0)} caminhão(ões) com motivo marcado pela expedição</p>${es.map(([k,n])=>bar(k,n/mx*100,n,'#93413f')).join('')||'<p class="bd-sub">Nenhum motivo marcado neste mês.</p>'}</section>`; })()}
      <section class="card"><h2>Horário das chegadas</h2><p class="bd-sub">Média de caminhões chegando por hora, nos dias com movimento</p><div class="bd-hrs">${Object.entries(D.hrs).map(([h,n])=>`<div><b>${(n/D.nd).toLocaleString('pt-BR',{maximumFractionDigits:1})}</b><i style="height:${n/mxh*100}%"${n/mxh>=.7?' class="pk"':''}></i><span>${String(h).padStart(2,'0')}h</span></div>`).join('')}</div></section>
      <div class="bd-r2">${tab('Por representante',D.reps.map(o=>`<tr><td><b>${esc(o.n)}</b></td><td class="r">${o.c}</td><td class="r">${esc(dur(o.m))}</td><td class="r">${o.d}</td></tr>`).join(''),['Representante','Cargas','Tempo médio','Desistências'])}
        ${tab('Clientes: espera e faltas',D.clis.map(o=>`<tr><td><b>${esc(o.n)}</b></td><td class="r">${o.c}</td><td class="r">${esc(dur(o.m))}</td><td class="r">${o.d}</td><td class="r${o.f>=2?' bd-crit':''}">${o.f}</td></tr>`).join(''),['Cliente','Cargas','Tempo médio','Desistências','Faltas'])}</div>`; }

  /* ---------- portaria (celular): Caminhões ---------- */
  const portSolo=()=>{ try{ const A=S.acs; if(!A||!A.pronto||S.view!=='bdport') return false; if(A.dono) return /[?&]portaria=1/.test(location.search); return (A.doc||{}).perfil==='portaria'; }catch(e){ return false; } };
  function vPort(){ iniciarBase(); const so=portSolo(); try{ document.body.classList.toggle('cv-solo',so); }catch(e){}
    const corpo=portCorpo(); if(!so) return corpo;
    const bar=P.cvBar?P.cvBar('Portaria'):''; return `<div class="cv-app">${bar}<main class="cv-appc">${corpo}</main></div>`; }
  /* 28/11/2026 (layout B escolhido): no computador (tela larga) o formulário de chegada fica sempre aberto à esquerda e a lista à direita,
     com "Chamados para entrar" em destaque; no celular continua a lista com o botão "Registrar chegada". */
  const portLarga=()=>false; /* 28/11/2026: a usuária preferiu o layout C também no computador (o B fica no código, desligado) */
  let _pLarga=portLarga(); window.addEventListener('resize',()=>{ const l=portLarga(); if(l===_pLarga) return; _pLarga=l; if(S.view==='bdport'){ if(!l&&B.f&&!B.f.edit&&!B.f.placa&&!B.f.mot) B.f=null; P.render(); } });
  function portCorpo(){ if(!B.lido.dia||!B.lido.cfg) return '<section class="card"><div class="empty">Carregando…</div></section>';
    const Fd=B.port.feito, larga=portLarga();
    if(Fd&&!larga) return `<section class="bd-pf" role="status"><span class="bd-pfok" aria-hidden="true">✓</span><h1>Chegada registrada</h1><p class="bd-pfn">Nº <b>${Fd.ord}</b> no diário de bordo</p>${placaMini(Fd.placa)}<dl><div><dt>Motorista</dt><dd>${esc(Fd.mot)}</dd></div><div><dt>Hora</dt><dd>${esc(hm(Fd.cheg))}</dd></div><div><dt>Agenda</dt><dd>${esc(agTxt(Fd))}</dd></div>${Fd.cli?`<div><dt>Cliente</dt><dd>${esc(Fd.cli)}</dd></div>`:''}</dl><button type="button" class="bd-b1" data-act="bd-p-ok">Voltar</button><p class="bd-hint">Volta sozinho em alguns segundos</p></section>`;
    if(B.f&&!larga) return `<section class="bd-pcard"><div class="bd-ph"><button type="button" class="bd-lk" data-act="bd-p-x">‹ Voltar</button><h1>${B.f.edit?'Corrigir registro':'Registrar chegada'}</h1></div>${formChegada(true)}</section>`;
    if(B.ov&&B.ov.des&&!larga){ const e=entDe(B.ov.des.id); if(e) return `<section class="bd-pcard">${desHtml(e)}</section>`; }
    /* 28/11/2026 (layout C aprovado): lista com um botão grande por caminhão; quem tem ação sobe (chamados, carregando, aguardando).
       No computador vira tabela; no celular cada linha vira um cartão. Busca filtra sem redesenhar. */
    const vs=ordena(vivos(B.ent)), pat0=vs.filter(e=>estado(e).k==='pend'), out=vs.filter(e=>estado(e).k!=='pend');
    const pr=e=>{ const k=mtSit(e).k; return k==='cham'?0:k==='carr'?1:2; };
    const pat=pat0.slice().sort((a,b)=>pr(a)-pr(b)||(entPrio(b)-entPrio(a))||(+a.ord||0)-(+b.ord||0)), chs=pat.filter(e=>pr(e)===0);
    const bus=e=>esc(norm([e.placa,e.mot,e.cli].join(' ')));
    const sit=e=>{ const st=estado(e), si=mtSit(e);
      if(si.k==='cham') return `<span class="bd-st3 cham">ENTRADA LIBERADA ${esc(hm(e.cham.em))}</span><small class="bd-pchm">📣 Chamado às ${esc(hm(e.cham.em))} · entrada liberada</small>`;
      if(si.k==='carr') return `<span class="bd-st3 carr">CARREGANDO${e.entrou?' · '+esc(dur(minDe(e.entrou.em))):''}</span>${e.entrou?`<small>Entrou às ${esc(hm(e.entrou.em))}</small>`:''}`;
      if(st.pern){ const pp=pernDe(e); return `<span class="bd-st3 pern">🌙 FICA PARA ${esc(pernTxt(e).toUpperCase())}</span><small>${pp.auto?'Agendado para '+esc(dsem(e.agData)+' '+br(e.agData)):'Marcado às '+esc(hm(pp.em))} · o tempo volta a contar às ${esc(hm(pp.ate))}</small>`; }
      return `<span class="bd-st3${st.atr?' atr':''}">AGUARDANDO · ${esc(dur(patioMin(e)))}</span><small>Chegou ${esc(hm(e.cheg))} · esperando ${esc(ETN[st.etapa].toLowerCase())}</small>`; };
    const acao=e=>{ if(!pode()) return ''; const id=esc(e._id), k=mtSit(e).k;
      if(k==='cham') return `<button type="button" class="bd-ab1" data-act="bd-entrou" data-v="${id}">Entrou</button>`;
      if(k==='carr') return `<button type="button" class="bd-ab1 ok" data-act="bd-et" data-v="${id}|fim">Saiu</button>`;
      return `<button type="button" class="bd-ab0" data-act="bd-entrou" data-v="${id}">Entrou</button><button type="button" class="bd-ab0 sm${emPern(e)?' on':''}" data-act="bd-pern" data-v="${id}" title="${emPern(e)?(e.pern?'Desfazer':'Ele veio antes do dia agendado: toque se vai carregar hoje'):'O relógio para até amanhã cedo'}">${emPern(e)?(e.pern?'🌙 Desfazer':'Carregar hoje'):'🌙 Outro dia'}</button><button type="button" class="bd-ab0 sm" data-act="bd-des" data-v="${id}">Desistiu</button>`; };
    const linha=e=>`<li class="bd-r3 ${mtSit(e).k}${estado(e).atr?' atr':''}" data-b="${bus(e)}"><span class="bd-po">${e.ord}</span>${placaMini(e.placa)}
      <span class="bd-r3m"><b>${esc(e.mot)}${entPrio(e)?' <span class="bd-prt">★ Prioridade</span>':''}</b><small>${esc([e.cli,veicN(e.veic)].filter(Boolean).join(' · '))}</small>${ficou(e)?`<small class="bd-ficou">Ficou de ${esc(br(ficou(e)))}</small>`:''}${e.obs?`<small class="bd-obs">Obs.: ${esc(e.obs)}</small>`:''}</span>
      <span class="bd-r3s">${sit(e)}</span><span class="bd-r3a">${acao(e)}${pode()?`<button type="button" class="bd-lk" data-act="bd-ed" data-v="${esc(e._id)}">Corrigir</button>`:''}</span></li>`;
    const saiu=e=>`<li class="bd-r3 sai${e.des?' des':''}" data-b="${bus(e)}"><span class="bd-po">${e.ord}</span>${placaMini(e.placa)}<span class="bd-r3m"><b>${esc(e.mot)}</b><small>${esc(e.cli||'')}</small></span>
      <span class="bd-r3s"><small>${e.des?'Desistiu '+esc(hm(e.des.em))+' · '+esc(e.des.motivo):'Saiu '+esc(hm(e.et.fim))+' · '+esc(dur(patioMin(e)))+' no pátio'}</small></span><span class="bd-r3a">${pode()?`<button type="button" class="bd-lk" data-act="bd-ed" data-v="${esc(e._id)}">Corrigir</button>`:''}</span></li>`;
    if(larga){ let novo=false; if(!B.f&&pode()){ B.f=novoForm(); novo=true; }
      if(novo) setTimeout(()=>{ const a=document.activeElement; if(!a||a===document.body){ const i=document.getElementById('bd-f-placa'); if(i) i.focus(); } },80);
      const desE=B.ov&&B.ov.des?entDe(B.ov.des.id):null, resto=pat.filter(e=>pr(e)!==0);
      const esq=desE?`<section class="bd-pcard">${desHtml(desE)}</section>`:!pode()?'<p class="bd-hint">Seu acesso é só para ver.</p>'
        :`${Fd?`<div class="bd-pok" role="status"><span aria-hidden="true">✓</span><div><b>Chegada registrada · nº ${Fd.ord}</b><small>${esc(Fd.placa)} · ${esc(Fd.mot)} · ${esc(hm(Fd.cheg))} · ${esc(agTxt(Fd))}</small></div></div>`:''}
          <section class="bd-pcard bd-pform"><div class="bd-ph">${B.f.edit?'<button type="button" class="bd-lk" data-act="bd-p-x">‹ Cancelar</button>':''}<h1>${B.f.edit?'Corrigir registro':'Registrar chegada'}</h1></div>${formChegada(true)}</section>`;
      return `<div class="bd-pwide"><aside class="bd-pwl">${esq}</aside><div class="bd-pwr">
        <div class="bd-pwh"><div><p class="bd-eb">${esc(DSL[new Date().getDay()])}, ${esc(br(hoje()))}</p><h1>Caminhões</h1></div><div class="bd-pcnt"><div><b>${pat0.length}</b><span>no pátio</span></div><div><b>${out.filter(e=>!e.des).length}</b><span>saíram</span></div></div>
          <label class="bd-pbus"><span class="sr">Buscar</span><input id="bd-pq" type="search" placeholder="Buscar placa ou motorista" autocomplete="off"></label></div>
        ${chs.length?`<div class="bd-psec chm"><h2>Chamados para entrar <span>${chs.length}</span></h2><ul class="bd-pl3">${chs.map(linha).join('')}</ul></div>`:''}
        <div class="bd-psec"><h2>No pátio <span>${resto.length}</span></h2>${resto.length?`<ul class="bd-pl3">${resto.map(linha).join('')}</ul>`:'<p class="bd-hint">Nenhum outro caminhão no pátio.</p>'}</div>
        ${out.length?`<div class="bd-psec"><h2>Já saíram hoje <span>${out.length}</span></h2><ul class="bd-pl3">${out.slice().reverse().map(saiu).join('')}</ul></div>`:''}</div></div>`; }
    return `<div class="bd-ptl"><section class="bd-phero"><div><p class="bd-eb">${esc(DSL[new Date().getDay()])}, ${esc(br(hoje()))}</p><h1>Carregamento da expedição</h1></div><div class="bd-pcnt"><div><b>${pat0.length}</b><span>no pátio</span></div><div><b>${out.filter(e=>!e.des).length}</b><span>saíram</span></div></div>
      ${pode()?'<button type="button" class="bd-pbig" data-act="bd-nova"><span aria-hidden="true">+</span>Registrar chegada</button>':''}</section>
      <label class="bd-pbus"><span class="sr">Buscar</span><input id="bd-pq" type="search" placeholder="Buscar placa ou motorista" autocomplete="off"></label>
      <div class="bd-psec"><h2>No pátio <span>${pat0.length}</span></h2>${chs.length?`<p class="bd-pgr">Chamados para entrar · ${chs.length}</p>`:''}${pat.length?`<ul class="bd-pl3">${pat.map(linha).join('')}</ul>`:'<p class="bd-hint">Nenhum caminhão no pátio.</p>'}</div>
      ${out.length?`<div class="bd-psec"><h2>Já saíram hoje <span>${out.length}</span></h2><ul class="bd-pl3">${out.slice().reverse().map(saiu).join('')}</ul></div>`:''}</div>`; }
  P.bordoPort=vPort;
  /* 10/12/2026 · separação de picados (modulos/separacao.js): usa as mesmas cargas do diário sem mudar nada no faturamento */
  /* 21/12 16h ("supervisor de produção com tablet: ver o que vai sair no dia, layout parecido com o ranking, e o que precisa sair para cada
     motorista do diário — as informações do PDF do que falta carregar, só que fácil de ver"): dados para a tela do supervisor (js/99f).
     Só lê (não sincroniza: o supervisor não é escritório). */
  P.bordoSup={ iniciar:()=>{ try{ iniciar(); }catch(e){} }, pronto:()=>!!(B.lido&&B.lido.dia),
    patio:()=>{ const h=B.diaLive||hoje(); const xs=vivos(B.ent||[]).filter(e=>!e.des&&!ehDesc(e)&&e.cheg&&(e.dia===h||diaDe(e.cheg)===h)&&!(e.et||{}).fim&&!emPern(e)); /* 22/12 14h10: o de pedido de fora do Focco (Nop Cimento) também aparece, com a origem */
      return xs.map(e=>{ let cg=null, its=[]; try{ cg=cargaDaEnt(e); its=cg&&typeof cg.it==='function'?(cg.it()||[]).filter(i=>+i.q>0):[]; }catch(er){}
        /* 23/12 08h05 ("estava aparecendo o produto por pedido mas tem que ser uma somatória"): a carga traz uma linha por pedido; soma por código */
        { const g={}; its.forEach(i=>{ const k=String(i.c||i.d||'').toUpperCase(); if(!g[k]) g[k]=Object.assign({},i,{q:0,fatd:true,_n:0}); g[k].q+=+i.q||0; g[k].fatd=g[k].fatd&&!!i.fatd; g[k]._n++; }); its=Object.values(g); }
        const emp=cg&&cg.emp||'', S1=P.agSomaItens?P.agSomaItens(its.map(i=>({c:i.c,d:i.d,un:i.un,q:+i.q}))):null;
        const it=its.map(i=>{ const em=empCurta(i.emp||emp), es=estDe(em,i.c), pl=S1&&S1.porCod[String(i.c).toUpperCase()], q=+i.q||0; /* porCod = paletes do código na carga */
          return {c:i.c||'',d:i.d||'',un:i.un||'',q,pal:pl>0?pl:null,peds:i._n||1,em,est:es,falta:es==null?null:Math.max(0,q-Math.max(0,es)),fat:!!i.fatd}; });
        const et=e.et||{}, A=(()=>{ try{ return agEf(e); }catch(er){ return null; } })();
        return {id:e._id,ord:e.ord,mot:e.mot||'',placa:e.placa||'',cli:(cg&&cg.cli)||e.cli||'',carga:String((cg&&cg.num)||e.carga||'').replace(/^0+(?=\d)/,''),emp:empCurta(emp),cheg:e.cheg,veic:e.veic||'',
          et:{sep:!!(cg&&cg.num&&(()=>{ try{ return sepDe(cg.num); }catch(er){ return null; } })()),fat:!!et.fat,carr:!!et.carr,mix:!!et.mix},ag:A&&A.k||'',agData:A&&A.d||'',pal:S1&&S1.pal||0,itens:it,semItens:!it.length,fora:e.fora||'',foraPeds:(e.peds||[]).slice(),fj:fjTxt(e)}; })
        .sort((a,b)=>String(a.cheg).localeCompare(String(b.cheg))); },
    sai:per=>{ const sal=B.rk; try{ B.rk={src:'ag',per:per||'hoje',ord:'q'}; /* 22/12 14h10: as cargas da Fixcol voltam (só a linha Fixcol fica fora do tablet) */ const R=rkDados(), dias=rkDias(per||'hoje');
        const arr=R.L||[];
        return {dias,nC:R.nC||0,semIt:R.semIt||0,ls:arr.map(o=>{ const c=String(o.c||'').toUpperCase(), es=['Colafix','Fixcol'].map(em=>estDe(em,c)).filter(v=>v!=null), est=es.length?es.reduce((a,b)=>a+b,0):null;
          const S1=P.agSomaItens?P.agSomaItens([{c:o.c,d:o.d,un:o.un,q:o.q}]):null;
          const S2=o.ja&&P.agSomaItens?P.agSomaItens([{c:o.c,d:o.d,un:o.un,q:o.ja}]):null;
          return {c:o.c,d:o.d,un:o.un,q:o.q,pal:S1&&S1.pal||0,ja:o.ja||0,jaPal:S2&&S2.pal||0,cam:o.cam?o.cam.size:(o.cs?o.cs.size:0),pd:o.pd||{},est,produzir:est==null?null:Math.max(0,o.q-Math.max(0,est))}; }).sort((a,b)=>b.q-a.q)}; }
      catch(e){ console.warn('[bordo] sai',e); return {dias:[],nC:0,semIt:0,ls:[]}; } finally{ B.rk=sal; } } };
  /* 29/12: hora da última leitura do robô das cargas (cargasfocco/gerenciar), para o Início do gestor comercial dizer se está em dia */
  P.bordoSup.lido=()=>{ const g=B.ger||{}; return g.lido||g.em||''; };
  P.bordoSep={B,iniciar:()=>iniciar(),ouvir:(k,mk,cb)=>ouvir(k,mk,cb),cargaDe:e=>cargaDaEnt0(e),palSc:(q,pp,un)=>palSc(q,pp,un),vivos:xs=>vivos(xs),hm:x=>hm(x),eu:()=>eu(),pode:()=>pode()};
  /* 28/11/2026: o Agendamentos confirma a data e libera a solicitação do representante pelos mesmos passos do "Liberar" daqui */
  P.bordoSolDe=peds=>{ const ps=(peds||[]).map(String); return (B.sol||[]).filter(s=>s.aberto!==false&&s.st!=='cancelado'&&(s.peds||[]).some(p=>ps.includes(String(p)))); };
  P.bordoLibera=(id,pre)=>liberar(id,pre);
  /* 21/12 09h: diagnóstico da agenda de um caminhão do diário de hoje — no console: Painel.bordoDiag(6) (copia o resultado) */
  P.bordoDiag=ord=>{ const e=(B.ent||[]).concat(B.antes||[]).find(x=>+x.ord===+ord&&x.dia===hoje())||(B.ent||[]).find(x=>+x.ord===+ord); if(!e) return 'Nº '+ord+' não achado hoje';
    const ag=a=>({id:a._id,data:a.data,st:a.status,aberto:a.aberto,carga:a.carga||'',peds:pedsDe(a),cli:a.cliente,porQue:[(e.agIds||[]).includes(a._id)?'agIds':'',agsLocal(e.peds||[]).some(y=>y._id===a._id)?'pedidos':'',a.carga&&String(a.carga).replace(/\D/g,'').replace(/^0+/,'')===String(e.carga||'').replace(/\D/g,'').replace(/^0+/,'')?'carga':''].filter(Boolean).join('+')||'carga do Focco'});
    let cg=null; try{ const c=cargaDaEnt0(e); cg=c&&{k:c.k,num:c.num,emp:c.emp}; }catch(er){ cg='erro '+er.message; }
    const s=solDaEnt(e), out={ent:{ord:e.ord,dia:e.dia,mot:e.mot,cli:e.cli,peds:e.peds,carga:e.carga,agIds:e.agIds,agKind:e.agKind,agData:e.agData,solEm:e.solEm,agAuto:e.agAuto,agAutoAg:e.agAutoAg},
      agenda:agEf(e), cargaDaEnt:cg, ags:agsVivosEnt(e).map(ag), sol:s&&{id:s._id,st:s.st,peds:s.peds,cli:s.cli,recebido:s.recebido,lib:s.lib,diario:s.diario}, versao:(document.querySelector('script[src*="sw"]')||{}).src||''};
    const t=JSON.stringify(out,null,1); try{ navigator.clipboard.writeText(t).catch(()=>{}); }catch(er){} console.log(t); return 'Copiado. Cole na conversa com o Claude.'; };

  /* ---------- redesenhar sem perder o campo em que a pessoa está digitando ---------- */
  function rr(){ const a=document.activeElement, id=a&&a.id, s=a&&a.selectionStart; P.render(); if(id){ const n=document.getElementById(id); if(n){ n.focus(); try{ if(s!=null) n.setSelectionRange(s,s); }catch(e){} } } }

  /* ---------- avisos no Meu dia ---------- */
  P.registrarAviso(()=>{ if(!iniEsc||!P.viewOk('bordo')) return []; const xs=[], ag=Date.now();
    const atr=vivos(B.ent).filter(e=>{ const s=estado(e); return s.k==='pend'&&s.atr; }); if(atr.length) xs.push({nivel:'warn',rotulo:'Diário de bordo',titulo:atr.length+(atr.length>1?' caminhões passaram do tempo combinado':' caminhão passou do tempo combinado'),texto:atr.slice(0,3).map(e=>'nº '+e.ord+' '+e.mot+' ('+ETN[estado(e).etapa].toLowerCase()+')').join(', '),go:'bordo'});
    const pend=B.sol.filter(s=>s.aberto!==false&&s.st!=='liberado'&&s.st!=='cancelado'&&s.prazoConf), at=pend.filter(s=>ag>new Date(s.prazoConf).getTime()), vh=pend.filter(s=>ag<=new Date(s.prazoConf).getTime()&&diaDe(s.prazoConf)===hoje());
    if(at.length) xs.push({nivel:'crit',rotulo:'Solicitações',titulo:at.length+(at.length>1?' solicitações passaram do prazo de confirmação':' solicitação passou do prazo de confirmação'),texto:at.slice(0,3).map(s=>(s.cli||(s.peds||[]).join(','))+' ('+s.repNome+')').join(', '),go:(P.viewOk('agsol')?'agsol':'bordosol')});
    if(vh.length) xs.push({nivel:'warn',rotulo:'Solicitações',titulo:vh.length+(vh.length>1?' solicitações vencem hoje às 12:00':' solicitação vence hoje às 12:00'),texto:vh.slice(0,3).map(s=>(s.cli||(s.peds||[]).join(','))).join(', '),go:(P.viewOk('agsol')?'agsol':'bordosol')});
    const ac=B.sol.filter(s=>s.acao&&!s.acao.feito); if(ac.length) xs.push({nivel:'warn',rotulo:'Solicitações',titulo:ac.length+(ac.length>1?' pedidos de representantes para reagendar ou cancelar':' pedido de representante para reagendar ou cancelar'),texto:ac.slice(0,3).map(s=>s.repNome+': '+(s.acao.tipo==='cancelar'?'cancelar':'reagendar')).join(', '),go:(P.viewOk('agsol')?'agsol':'bordosol')});
    /* 04/12/2026: estoque do Focco · cargas agendadas para hoje/amanhã sem estoque e caminhão no pátio com item sem estoque */
    try{ if(estMapa()){ const h0=hoje(), d1=proxUtil(h0,1), vz=new Set(), ags=(B.ag||[]).concat(B.agD||[]).filter(x=>!vz.has(x._id)&&vz.add(x._id)&&x.status==='agendado'&&(x.data===h0||x.data===d1)), vc=new Set(), sem={};
        ags.forEach(x=>{ const k=x.carga?'c'+x.carga:'a'+x._id; if(vc.has(k)) return; vc.add(k); const cg=cargaDoAg(x); if(!cg) return; const r=estFalta(cg.it()); if(r.falta.length) (sem[x.data]||(sem[x.data]=[])).push((x.carga?'carga '+String(x.carga).replace(/^0+(?=\d)/,''):(x.cliente||'pedido'))+' ('+r.falta.slice(0,2).map(o=>o.c).join(', ')+')'); });
        [[h0,'crit','hoje'],[d1,'warn','amanhã']].forEach(([dd,nv,nm])=>{ const l=sem[dd]||[]; if(l.length) xs.push({nivel:nv,rotulo:'Estoque',titulo:l.length+(l.length>1?' cargas agendadas para '+nm+' sem estoque':' carga agendada para '+nm+' sem estoque'),texto:l.slice(0,3).join(', ')+(l.length>3?' e mais '+(l.length-3):''),go:(P.viewOk('agsol')?'agsol':'bordo')}); });
        const pt=vivos(B.ent).filter(e=>!e.des&&!ehDesc(e)&&!(e.et||{}).carr&&!(e.et||{}).fim).map(e=>{ const cg=cargaDaEnt(e); if(!cg) return null; const r=estFalta(cg.it()); return r.falta.length?'nº '+e.ord+' '+e.mot+' ('+r.falta.slice(0,2).map(o=>o.c).join(', ')+')':null; }).filter(Boolean);
        if(pt.length) xs.push({nivel:'warn',rotulo:'Estoque',titulo:pt.length+(pt.length>1?' caminhões no pátio esperando item sem estoque':' caminhão no pátio esperando item sem estoque'),texto:pt.slice(0,3).join(', '),go:'bordo'}); } }catch(er){ console.warn('[bordo] aviso estoque',er); }
    const fs=B.falta.filter(f=>!f.acao); if(fs.length) xs.push({nivel:'warn',rotulo:'Agendamentos',titulo:fs.length+(fs.length>1?' cargas não compareceram':' carga não compareceu'),texto:fs.slice(0,3).map(f=>f.cli+' ('+br(f.dia)+')').join(', '),go:(P.viewOk('agsol')?'agsol':'bordosol')});
    return xs; });

  /* ---------- eventos ---------- */
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t||!t.id) return; const F=B.f;
    if(F&&t.id==='bd-f-placa'){ const v=t.value.toUpperCase().replace(/[^A-Z0-9-]/g,''); if(t.value!==v) t.value=v; F.placa=v; if(F.err&&F.err.id==='bd-f-placa'){ F.err=null; } clearTimeout(olhaPlaca._t); olhaPlaca._t=setTimeout(olhaPlaca,450); return; }
    if(F&&t.id==='bd-f-mot'){ F.mot=t.value; return; }
    if(F&&t.id==='bd-f-cli'){ F.cli=t.value; return; }
    if(F&&t.id==='bd-f-obs'){ F.obs=t.value; return; }
    const etK=Object.keys(ETID).find(k=>ETID[k]===t.id);
    if(F&&(t.id==='bd-f-hora'||etK)){ let dg=t.value.replace(/\D/g,'').slice(0,4); if(dg.length>=3) dg=dg.slice(0,dg.length-2)+':'+dg.slice(-2); if(t.value!==dg) t.value=dg; if(etK){ F.ets=F.ets||{}; F.ets[etK]=dg; } else F.hora=dg; if(F.err&&(F.err.id===t.id)) F.err=null;
      if(t.id==='bd-f-hora'){ const b=document.querySelector('[data-act="bd-f-ok"]'); if(b&&!F.edit&&!F.salvando) b.textContent='Registrar chegada · '+(hmOk(dg)?dg.padStart(5,'0'):hm(new Date().toISOString())); } return; }
    if(F&&t.id==='bd-f-fora-tx'){ F.fora=t.value||' '; return; }
    if(F&&t.id==='bd-f-fj'){ F.fjPeds=t.value; return; }
    if(F&&t.id==='bd-f-ped'){ if(/[\s,;]/.test(t.value)&&pedLimpo(t.value).length){ if(addPeds(t.value)){ t.value=''; rr(); } } return; }
    if(t.id==='bd-f-repq'){ const q=norm(t.value); document.querySelectorAll('.bd-reps .bd-rep').forEach(b=>{ b.hidden=!!q&&!b.dataset.b.includes(q); }); return; }
    if(t.id==='bd-dobs'&&B.ov&&B.ov.des){ B.ov.des.obs=t.value; return; }
    if(t.id==='bd-q'){ B.q=t.value; const q=norm(t.value); document.querySelectorAll('.bd-tab tbody tr[data-b]').forEach(r=>{ r.hidden=!!q&&!r.dataset.b.includes(q); }); return; }
    if(t.id==='bd-n-ped'&&B.nova){ if(/[\s,;]/.test(t.value)&&pedLimpo(t.value).length){ addPedsN(t.value); t.value=''; rr(); } return; }
    if(t.id==='bd-n-cli'&&B.nova){ B.nova.cli=t.value; return; }
    if(t.id==='bd-n-rec'&&B.nova){ B.nova.rec=t.value; return; } });
  document.addEventListener('change',ev=>{ const t=ev.target; if(!t||!t.id) return;
    if(t.id==='bd-n-rep'&&B.nova){ B.nova.repId=t.value; return; } if(t.id==='bd-n-dia'&&B.nova){ B.nova.dia=t.value; return; } if(t.id==='bd-n-rec'&&B.nova){ B.nova.rec=t.value; rr(); return; }
    if(t.id==='bd-f-ped'&&B.f){ if(addPeds(t.value)){ t.value=''; rr(); } return; }
    if(t.id==='bd-n-ped'&&B.nova){ if(pedLimpo(t.value).length){ addPedsN(t.value); t.value=''; rr(); } return; } });
  document.addEventListener('paste',ev=>{ const t=ev.target; if(!t||(t.id!=='bd-f-ped'&&t.id!=='bd-n-ped')) return; const tx=(ev.clipboardData||window.clipboardData).getData('text'); if(!pedLimpo(tx).length) return; ev.preventDefault();
    if(t.id==='bd-f-ped'){ addPeds(tx); } else { addPedsN(tx); } rr(); });
  document.addEventListener('input',ev=>{ const t=ev.target; if(!t||t.id!=='bd-pq') return; const q=norm(t.value).trim().split(/\s+/).filter(Boolean);
    document.querySelectorAll('.bd-pl3 li[data-b]').forEach(li=>{ li.hidden=q.length&&!q.every(w=>li.dataset.b.includes(w)); }); });
  document.addEventListener('focusin',ev=>{ if(ev.target&&ev.target.id==='bd-tvq') B.tv.qFoco=true; }); document.addEventListener('focusout',ev=>{ if(ev.target&&ev.target.id==='bd-tvq'&&ev.relatedTarget) B.tv.qFoco=false; });
  document.addEventListener('input',ev=>{ const t=ev.target; if(t&&t.id==='bd-tvq'){ B.tv.q=t.value; B.tv.qEm=Date.now(); tvQAplica(); clearTimeout(tvQAplica._t); tvQAplica._t=setTimeout(tvCabe,250); } });
  document.addEventListener('input',ev=>{ const t=ev.target; if(t&&t.id==='bd-ib-q'&&B.ib){ B.ib.q=t.value; B.ib.em=Date.now(); const r=document.getElementById('bd-ib-res'); if(r) r.innerHTML=B.ib.src==='ag'?itemBuscaResAg(t.value):itemBuscaRes(t.value); } });
  document.addEventListener('input',ev=>{ const t=ev.target; if(t&&t.id&&t.id.startsWith('bd-pe-')&&B.edPed){ const E=B.edPed[t.id.slice(6)]; if(E){ E.txt=t.value; E.err=null; } } });
  function cargaDigitada(v){ const F=B.f; if(!F) return; const k=String(v||'').replace(/\D/g,''); if(!k){ F.carga=''; F.cgEsc=null; rr(); return; } if(k===F.carga&&!F.cgEsc) return;
    const cs=cargaCands(k); if(cs.length===1){ poeCargaF(k,cs[0]); olhaAg(); } else if(cs.length>1){ F.carga=k; F.cgEsc={num:k,cs}; } else { F.carga=k; F.info={t:'warn',x:'Carga '+k+' não encontrada no Focco nem nos agendamentos: digite os pedidos.'}; } rr(); }
  document.addEventListener('keydown',ev=>{ const t=ev.target; if(t&&t.id==='bd-f-cg'&&ev.key==='Enter'){ ev.preventDefault(); cargaDigitada(t.value); } });
  document.addEventListener('change',ev=>{ const t=ev.target; if(t&&t.id==='bd-f-cg') cargaDigitada(t.value); });
  document.addEventListener('change',ev=>{ const t=ev.target; if(t&&t.id==='bd-rk-dia'&&B.rk){ if(t.value){ B.rk.per='dia'; B.rk.dia=t.value; } else { B.rk.per='hoje'; B.rk.dia=''; } B.rk.em=Date.now(); P.render(); } });
  document.addEventListener('change',ev=>{ const t=ev.target, I=B.tv&&B.tv.itens; if(!t||!I) return; if(t.id==='bd-itd-dia'){ I.dia=t.value; I.err=''; P.render(); } else if(t.id==='bd-itd-hora'){ I.hora=t.value; P.render(); } else if(t.id==='bd-itd-veic'){ I.veic=t.value; } });
  document.addEventListener('keydown',ev=>{ const t=ev.target; if(t&&t.id&&t.id.startsWith('bd-pe-')&&ev.key==='Enter'){ ev.preventDefault(); salvaPeds(t.id.slice(6)); return; } });
  document.addEventListener('keydown',ev=>{ const t=ev.target; if(!t||!t.id) return;
    if(ev.key==='Enter'&&(t.id==='bd-f-ped'||t.id==='bd-n-ped')){ ev.preventDefault(); if(t.value.trim()){ if(t.id==='bd-f-ped') addPeds(t.value); else addPedsN(t.value); t.value=''; rr(); } return; }
    if(ev.key==='Backspace'&&!t.value&&t.id==='bd-f-ped'&&B.f&&B.f.peds.length){ B.f.peds.pop(); olhaAg(); rr(); return; }
    if(ev.key==='Escape'&&B.novaAb&&!B.ov){ B.novaAb=false; P.render(); return; }
    if(ev.key==='Escape'&&B.ov){ B.ov=null; if(S.view!=='bdport') B.f=null; P.render(); } });
  document.addEventListener('click',ev=>{ if(B.menu&&!(ev.target.closest&&ev.target.closest('.bd-mn'))){ B.menu=null; P.render(); } },true);
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&B.menu){ B.menu=null; P.render(); } });
  document.addEventListener('click',async ev=>{ /* 17/12 13h34 ("o ícone do calendário tem que funcionar"): clique em campo (data, hora, lista) dentro de uma janela com data-act não pode cair no preventDefault, que bloqueava o calendário */ if(ev.target.closest&&ev.target.closest('input,select,textarea,label')&&!ev.target.closest('button')) return;
    const b=ev.target.closest&&ev.target.closest('[data-act^="bd-"]'); if(!b) return; const a=b.dataset.act, v=b.dataset.v; if(b.tagName!=='A') ev.preventDefault();
    if(a==='bd-nova'){ if(!pode()) return P.toast('Seu acesso é só para ver.'); B.f=novoForm(); B.port.feito=null; if(S.view!=='bdport') B.ov={f:1}; P.render(); setTimeout(()=>{ const i=document.getElementById('bd-f-placa'); i&&i.focus(); },60); return; }
    if(a==='bd-ed'){ const e=entDe(v); if(!e) return; B.f=novoForm({placa:e.placa,mot:e.mot,peds:(e.peds||[]).slice(),repId:e.repId||'',veic:e.veic||'',tipo:e.tipo||'carrega',cli:e.cli||'',edit:e._id,fora:e.fora||'',fjOrig:(e.foraJ&&e.foraJ.orig)||'Nop Cimento',fjPeds:e.foraJ&&e.foraJ.peds?e.foraJ.peds.join(', '):'',obs:e.obs||'',carga:e.carga||'',hora:hm(e.cheg),ets:Object.fromEntries(ETAPAS.map(([k])=>[k,hm((e.et||{})[k])]))}); B.ov={f:1}; P.render(); if(S.view==='bordotv'){ B.tv.fixo=Date.now(); setTimeout(()=>{ const i=document.getElementById('bd-f-ped'); if(i) i.focus(); },80); } return; }
    if(a==='bd-mais'){ B.menu=B.menu===v?null:v; P.render(); return; }
    if(B.menu&&(a==='bd-dem'||a==='bd-des'||a==='bd-ed')) B.menu=null;
    if(a==='bd-cham') return chamar(v);
    if(a==='bd-entrou') return entrou(v);
    if(a==='bd-ped'){ const [id,k]=String(v).split('|'); return pedSt(id,k); }
    if(a==='bd-dem'){ const e=entDe(v); if(!e) return; B.ov={dem:{id:v,motivo:(e.dem||{}).motivo||'',obs:(e.dem||{}).obs||''}}; P.render(); return; }
    if(a==='bd-demm'&&B.ov&&B.ov.dem){ const t=document.getElementById('bd-dem-obs'); if(t) B.ov.dem.obs=t.value; B.ov.dem.motivo=v; B.ov.dem.err=null; P.render(); return; }
    if((a==='bd-demok'||a==='bd-demx')&&B.ov&&B.ov.dem){ const e=entDe(v); if(!e) return; const D=B.ov.dem, t=document.getElementById('bd-dem-obs'); if(t) D.obs=t.value;
      if(a==='bd-demok'&&!D.motivo){ D.err='Escolha o motivo.'; P.render(); return; }
      const st=estado(e), dem=a==='bd-demx'?null:{motivo:D.motivo,obs:String(D.obs||'').trim().slice(0,600),etapa:st.k==='pend'?(st.etapa||''):'',por:eu(),em:new Date().toISOString()};
      try{ await P.db().collection('bordo').doc(v).update({dem}); e.dem=dem; B.ov=null; P.toast(dem?'Motivo da demora salvo: '+dem.motivo+'.':'Motivo apagado.'); }catch(er){ P.erro(er); } P.render(); return; }
    if(a==='bd-ovx'||a==='bd-p-x'){ B.ov=null; B.f=null; P.render(); return; }
    if(a==='bd-n-cgesc'&&B.nova&&B.nova.cgEsc){ const c=B.nova.cgEsc.cs[+v]; if(c) poeCargaN(B.nova.cgEsc.num,c); rr(); return; }
    if(a==='bd-f-cgesc'&&B.f&&B.f.cgEsc){ const c=B.f.cgEsc.cs[+v]; if(c){ poeCargaF(B.f.cgEsc.num,c); olhaAg(); } rr(); return; }
    if(a==='bd-f-cgx'&&B.f){ B.f.carga=''; rr(); return; }
    if(a==='bd-f-px'&&B.f){ B.f.peds.splice(+v,1); olhaAg(); rr(); return; }
    if(a==='bd-f-rep'&&B.f){ B.f.repId=B.f.repId===v?'':v; B.f.repAbre=false; rr(); return; }
    if(a==='bd-f-reptroca'&&B.f){ B.f.repAbre=true; rr(); setTimeout(()=>{ const q=document.getElementById('bd-f-repq'); if(q) q.focus(); const on=document.querySelector('.bd-rep[aria-checked="true"]'); if(on) on.scrollIntoView({block:'nearest'}); },30); return; }
    if(a==='bd-f-veic'&&B.f){ B.f.veic=v; if(B.f.err&&B.f.err.id==='bd-f-veic') B.f.err=null; rr(); return; }
    if(a==='bd-f-tipo'&&B.f){ B.f.tipo=v; rr(); return; }
    if(a==='bd-f-fora'&&B.f){ const F=B.f; if(v==='*'){ const fo=foraDe(F); F.fora=fo&&!FORA_ORIG.includes(fo)?fo:' '; rr(); setTimeout(()=>{ const i=document.getElementById('bd-f-fora-tx'); if(i) i.focus(); },30); return; }
      F.fora=v; if(v){ F.carga=''; F.cgEsc=null; } olhaAg(); rr(); return; }
    if(a==='bd-f-ok') return salvarChegada();
    if(a==='bd-apaga') return apagarEnt(v);
    if(a==='bd-p-ok'){ B.port.feito=null; P.render(); return; }
    if(a==='bd-et'){ const [id,k]=String(v).split('|'); return marcar(id,k); }
    if(a==='bd-foccar'){ const e=entDe(v), f=e&&focDaEnt(e); if(f&&f.okEm) return marcar(v,'carr',f.okEm); return; }
    if(a==='bd-des'){ if(!pode()) return; B.ov={des:{id:v,motivo:'',obs:''}}; P.render(); return; }
    if(a==='bd-dmot'&&B.ov&&B.ov.des){ B.ov.des.motivo=v; B.ov.des.err=''; rr(); return; }
    if(a==='bd-dok') return desistir(v);
    if(a==='bd-filt'){ B.filt=v; P.render(); return; }
    if(a==='bd-dia'){ const n=+v; B.dia=n===0?B.diaLive:addD(B.dia,n); if(B.dia>B.diaLive) B.dia=B.diaLive; if(B.dia!==B.diaLive) lerOutro(B.dia); else B.outro=null; P.render(); return; }
    if(a==='bd-csv') return csvDia();
    if(a==='bd-transfpdf'){ transfPdf(); return; }
    if(a==='bd-faltapdf'){ faltaPdf(); return; }
    if(a==='bd-tot'){ const o=v&&B.tot?B.tot:null; B.tot={dia:v||B.diaLive,em:Date.now(),src:o?o.src:(B.tv.aba==='agend'?'ag':'pat'),fE:o?o.fE:'',fP:o?o.fP:''}; B.tv.fixo=Date.now(); P.render(); return; }
    if(a==='bd-totx'){ B.tot=null; P.render(); return; }
    if(a==='bd-rk'){ const src=B.tv.aba==='agend'?'ag':'pat', p0=(B.rk&&B.rk.per)||'hoje'; B.rk={em:Date.now(),ord:(B.rk&&B.rk.ord)||'q',per:src==='pat'&&(p0==='amanha'||p0==='prox'||p0==='dia')?'hoje':p0,dia:(B.rk&&B.rk.dia)||'',src}; B.tv.fixo=Date.now(); P.render(); return; }
    if(a==='bd-rkin') return;
    if(a==='bd-rkx'){ B.rk=null; P.render(); return; }
    if(a==='bd-rkord'&&B.rk){ B.rk.ord=v; B.rk.em=Date.now(); P.render(); return; }
    if(a==='bd-rkper'&&B.rk){ B.rk.per=v; B.rk.em=Date.now(); if(v==='mes') B.rkMes=B.rkMes&&!B.rkMes.erro&&B.rkMes.mes===B.diaLive.slice(0,7)&&Date.now()-(B.rkMes.lidoEm||0)<6e5?B.rkMes:null; P.render(); return; }
    if(a==='bd-totin') return;
    if(a==='bd-ib'){ B.ib={q:'',em:Date.now(),src:S.view==='bordotv'&&B.tv.aba==='agend'?'ag':'pat'}; B.tv.fixo=Date.now(); P.render(); setTimeout(()=>{ const i=document.getElementById('bd-ib-q'); if(i) i.focus(); },60); return; }
    if(a==='bd-ibx'){ B.ib=null; P.render(); return; }
    if(a==='bd-ru-ok'||a==='bd-ru-x'){ const u=(B.repUid||[]).find(x=>x._id===v); if(!u) return; const ref=P.db().collection('bordorepuid').doc(v);
      try{ if(a==='bd-ru-x'){ if(!confirm((u.ok===true?'Desligar':'Recusar')+' o login '+(u.nomeUser||u.login||'')+'? Ele deixa de pedir agendamento pelo painel.')) return; await ref.delete(); P.toast('Login desligado.'); return; }
        const sel=document.querySelector(`[data-ru="${v}"]`), r=reps().find(x=>x.id===(sel&&sel.value)); if(!r){ P.toast('Escolha o representante.'); return; }
        await ref.set({ok:true,repId:r.id,nome:r.nome,reg:r.reg||'',login:u.login||'',nomeUser:u.nomeUser||'',em:u.em||new Date().toISOString(),por:P.nomeDe?P.nomeDe(P.S.uid)||'':'',lib:new Date().toISOString()}); P.toast('Login de '+(u.nomeUser||u.login||'')+' ligado a '+r.nome+'.'); }catch(er){ P.erro?P.erro(er):alert('Não deu.'); } return; }
    if(a==='bd-focag'){ if(P.agFocAgendar) P.agFocAgendar(v); return; }
    /* 04/12: "Pedir agendamento" no cartão do Focco → abre a Nova solicitação já com os pedidos, o cliente e a carga (origem focco) */
    if(a==='bd-sepa'){ sepMarca(v); return; }
    if(a==='bd-sepapdf'){ const d=sepDe(v); if(d) sepPdf(d.num,(d.its||[]).map(i=>Object.assign({},i)),{dia:d.fdia,cli:d.cli}); return; }
    if(a==='bd-sepax'){ const d=sepDe(v); if(!d) return; if(!confirm('Desfazer a separação antecipada da carga '+d.num+'?')) return; P.db().collection('sepantes').doc(sepK(v)).update({desfeito:true,desfeitoEm:new Date().toISOString(),desfeitoPor:eu()}).then(()=>P.toast('Separação antecipada desfeita.')).catch(e=>P.toast('Não deu ('+((e&&e.code)||'erro')+').')); return; }
    if(a==='bd-focsol'){ const o=(P.agFocSemAg?P.agFocSemAg():[]).find(x=>String(x.fid)===String(v)); if(!o) return P.toast('Carga não encontrada.');
      const ps=(o.peds||[]).map(p=>String(p.n)).filter(Boolean), cli=[...new Set((o.peds||[]).map(p=>p.cli).filter(Boolean))].join(' / ');
      B.nova={peds:ps,cli,repId:'',rec:'',origem:'focco',carga:String(o.num||'').replace(/^0+(?=\d)/,''),info:'Carga '+String(o.num||'').replace(/^0+(?=\d)/,'')+(o.emp?' ('+empCurta(o.emp)+')':'')+' do Focco: escolha o representante e o dia que o cliente quer. Vai para Solicitações recebidas.'};
      B.novaAb=true; P.render(); setTimeout(()=>{ const r=document.getElementById('bd-n-rep'); r&&r.focus(); },60); return; }
    if(a==='bd-agab'){ if(P.agAbrir) P.agAbrir(v); return; }
    if(a==='bd-agant'){ if(pode()) await anteciparHoje([v]); return; }
    if(a==='bd-s-ant'){ const s=solDe(v); if(s&&pode()) await anteciparHoje([s.lib&&s.lib.agId].concat(agsLocal(s.peds).map(x=>x._id)).filter(Boolean),s); return; }
    if(a==='bd-agit'&&S.view==='agsol'&&agDe(v)){ B.tv.itens={id:v,ag:true,quadro:true,em:Date.now()}; P.render(); return; }
    if(a==='bd-agit'){ const x=(B.ag||[]).concat(B.agD||[]).find(y=>y._id===v)||((P.agLista&&P.agLista().fe)||[]).find(y=>y._id===v); const cg=x&&cargaDoAg(x); if(cg&&P.itensJanela) P.itensJanela(cg,[x.cliente||'',x.data?dsem(x.data)+' '+br(x.data):''].filter(Boolean).join(' · ')); return; }
    if(a==='bd-totver'&&B.tot){ B.tot.ver=v; B.tot.em=Date.now(); P.render(); return; }
    if(a==='bd-totf'&&B.tot){ const k=b.dataset.k; if(k==='limpa'){ B.tot.fE=''; B.tot.fP=''; } else B.tot[k]=B.tot[k]===v&&v?'':v; B.tot.em=Date.now(); const bx0=document.querySelector('.bd-totg .bd-tvitb'), y0=bx0?bx0.scrollTop:0; P.render(); requestAnimationFrame(()=>{ const bx=document.querySelector('.bd-totg .bd-tvitb'); if(bx) bx.scrollTop=y0; }); return; }
    if(a==='bd-solit'){ B.tv.itens={id:v,sol:true,quadro:S.view==='agsol',em:Date.now()}; P.render(); return; }
    if(a==='bd-prio'){ await prioToggle(v); return; }
    if(a==='bd-pern'){ B.menu=null; await pernoite(v); return; }
    if(a==='bd-tvq'){ B.tv.qOn=!B.tv.qOn; if(!B.tv.qOn){ B.tv.q=''; } B.tv.qEm=Date.now(); P.render(); if(B.tv.qOn) setTimeout(()=>{ const i=document.getElementById('bd-tvq'); if(i){ i.focus(); i.select(); } },60); return; }
    if(a==='bd-tvqx'){ B.tv.qOn=false; B.tv.q=''; P.render(); return; }
    if(a==='bd-tvpend'){ B.tv.pend=!B.tv.pend; B.tv.qEm=Date.now(); tvFilGuarda(); document.querySelectorAll('[data-act="bd-tvpend"]').forEach(b=>b.setAttribute('aria-pressed',String(!!B.tv.pend))); tvQAplica(); return; }
    if(a==='bd-tvemp'){ B.tv.emp=v||''; B.tv.qEm=Date.now(); tvFilGuarda(); document.querySelectorAll('[data-act="bd-tvemp"]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.v||'')===B.tv.emp))); tvQAplica(); return; }
    if(a==='bd-tvcli'){ B.tv.cli={id:v,em:Date.now()}; B.tv.fixo=Date.now(); P.render(); return; }
    if(a==='bd-tvit'){ B.tv.cli=null; const ag=/^ag:/.test(v); B.tv.itens={id:ag?v.slice(3):v,ag,em:Date.now()}; B.tv.fixo=Date.now(); P.render(); return; }
    if(a==='bd-cp'){ ev&&ev.stopPropagation&&ev.stopPropagation(); copiaTx(v).then(ok=>P.toast(ok?'Carga '+v+' copiada.':'Não deu para copiar. Carga '+v+'.')); return; }
    if(a==='bd-itdok'){ itdOk(); return; }
    if(a==='bd-tvitx'){ if(B.itExt){ B.itExt=null; itOv(); return; } B.tv.itens=null; B.tv.cli=null; P.render(); return; }
    if(a==='bd-tvrola'){ try{ if(rolOn()) localStorage.removeItem('bdTvRola'); else localStorage.setItem('bdTvRola','1'); }catch(er){} B.tv.rolY=0; P.render(); return; }
    if(a==='bd-tvcong'){ B.tv.cong=!B.tv.cong; B.tv.troca=Date.now(); try{ if(B.tv.cong) localStorage.setItem('bdTvCong',B.tv.aba); else localStorage.removeItem('bdTvCong'); }catch(er){} P.render(); return; }
    if(a==='bd-tvaba'){ B.tv.aba=v; B.tv.troca=Date.now(); B.tv.fixo=Date.now(); if(B.tv.cong){ try{ localStorage.setItem('bdTvCong',v); }catch(er){} } P.render(); return; }
    if(a==='bd-tvcheia'){ B.tv.cheia=true; try{ document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().then(()=>P.render()).catch(()=>{}); }catch(e){} P.render(); return; }
    if(a==='bd-saba'){ B.solAba=v; P.render(); return; }
    if(a==='bd-email'){ B.novaAb=true; B.ov={email:1}; P.render(); setTimeout(()=>{ const t=document.getElementById('bd-em-tx'); t&&t.focus(); },60); return; }
    if(a==='bd-em-ok'){ const o=lerEmail((document.getElementById('bd-em-tx')||{}).value); const N=B.nova||(B.nova={peds:[],cli:'',repId:'',rec:'',origem:'painel'}); N.peds=[...new Set(N.peds.concat(o.peds))]; if(o.cli) N.cli=o.cli; if(o.rep) N.repId=o.rep; if(o.rec) N.rec=o.rec; N.origem='email'; B.ov=null;
      P.toast(o.peds.length?'Achei '+o.peds.length+' pedido'+(o.peds.length>1?'s':'')+(o.rep?', o representante':'')+(o.rec?' e a hora do email':'')+'. Confira e clique em Adicionar.':'Não achei número de pedido no texto.'); P.render(); return; }
    if(a==='bd-n-px'&&B.nova){ B.nova.peds.splice(+v,1); rr(); return; }
    if(a==='bd-n-ok') return novaSol();
    if(!pode()&&/^bd-(s-|f-reag|f-canc|r-|a-)/.test(a)&&a!=='bd-r-tp'){ P.toast('Seu acesso é só para ver.'); return; }
    if(a==='bd-s-av'){ try{ await solMuda(v,{st:'avaliacao'},'Em avaliação'); }catch(e){ P.erro(e); } B.avalFoco=v; P.toast(agsLocal((solDe(v)||{}).peds).length?'A carga já chegou do Focco: marque o dia no Agendamentos.':'Copie os pedidos e monte a carga no Focco. Quando a carga chegar, ela aparece no Agendamentos para marcar o dia.'); P.render(); return; }
    /* 04/12/2026 ("não pode vir nessa tela, tem que abrir no quadro direto; essa tela é muito bagunçada"): "avalie e agende", "abrir a carga" do diário
       e o dia do calendário abrem o quadro (tela agsol) e a janela de agendar/abrir em cima dele, nunca a Lista de agendamentos */
    if(a==='bd-s-irag'){ B.avalFoco=v; const so=(B.sol||[]).find(x=>x._id===v), I=so?avalInfo(so):null, ag0=I&&(I.cargas||[]).map(c=>c.agId).find(Boolean);
      irQuadro(()=>{ if(I&&I.foc&&P.agFocAgendar) P.agFocAgendar(I.foc); else if(ag0&&P.agAbrir) P.agAbrir(ag0); }, I&&I.foc?String(I.foc).replace(/^0+(?=\d)/,''):''); return; }
    if(a==='bd-n-abre'){ B.novaAb=!B.novaAb; P.render(); setTimeout(()=>{ const i=document.getElementById('bd-n-ped'); i&&B.novaAb&&i.focus(); },60); return; }
    if(a==='bd-n-fecha'){ B.novaAb=false; P.render(); return; }
    if(a==='bd-s-mont'){ try{ await solMuda(v,{montada:true,st:'avaliacao'},'Carga montada no Focco'); P.toast('Na Carga montada. Quando a carga chegar do Focco, avalie e marque o dia no Agendamentos.'); }catch(e){ P.erro(e); } P.render(); return; }
    if(a==='bd-s-desm'){ try{ await solMuda(v,{montada:false,st:'recebido'},'Voltou para recebidas'); }catch(e){ P.erro(e); } P.render(); return; }
    if(a==='bd-s-cpp'){ const x=solDe(v); const ps=((x&&x.peds)||[]).map(p=>String(p).replace(/\D/g,'')).filter(Boolean); if(!ps.length) return; await copiar(ps.join(',')); P.toast('Copiado: '+ps.join(',')+'. Cole no Focco e monte a carga.'); return; }
    if(a==='bd-s-cpall'){ const ps=semCargaPeds(); if(!ps.length) return; await copiar(ps.join(',')); P.toast(ps.length+' pedido'+(ps.length>1?'s':'')+' copiado'+(ps.length>1?'s':'')+'. Cole no Focco e monte a carga.'); return; }
    if(a==='bd-cg'){ const e=entDe(v), cg=e&&cargaDaEnt(e); B.menu=null; if(!cg) return P.toast('Não achei a carga deste caminhão.');
      if(cg.k==='ag'){ irQuadro(()=>{ if(P.agAbrir) P.agAbrir(cg.id); }); return; }
      irQuadro(()=>{ if(P.agFocAgendar) P.agFocAgendar(String(cg.num).split(' + ')[0]); }, String(cg.num).split(' + ')[0].replace(/^0+(?=\d)/,'')); return; }
    if(a==='bd-s-ped'){ const s=solDe(v); if(!s) return; B.edPed=B.edPed||{}; B.edPed[v]={txt:(s.peds||[]).join(', ')}; P.render(); setTimeout(()=>{ const t=document.getElementById('bd-pe-'+v); if(t){ t.focus(); t.select(); } },40); return; }
    if(a==='bd-s-px'){ if(B.edPed) delete B.edPed[v]; P.render(); return; }
    if(a==='bd-s-pok') return salvaPeds(v);
    if(a==='bd-s-conf'){ const s=solDe(v); if(!s) return; const I=avalInfo(s); if(I.k==='parc'&&b.dataset.p){ if(!confirm('Confirmar ao representante só o que já tem dia?\n\n'+I.t)) return; return liberar(v,{dia:I.dia,hora:I.hora,veic:I.veic,manter:true,cargas:I.cargas,falta:I.falta}); }
      if(I.k!=='ok') return P.toast(I.t); return liberar(v,{dia:I.dia,hora:I.hora,veic:I.veic,manter:true,cargas:I.cargas}); }
    if(a==='bd-s-volta'){ try{ await solMuda(v,{st:'recebido'},'Voltou para Recebido'); }catch(e){ P.erro(e); } P.render(); return; }
    if(a==='bd-s-lib'){ const s=solDe(v); if(!s) return; B.libF[v]={dia:(s.lib&&s.lib.dia)||(s.quer&&s.quer.dia&&s.quer.dia>=hoje()?s.quer.dia:'')||s.prazoCarr||'',hora:(s.lib&&s.lib.hora)||(s.quer&&s.quer.turno==='tarde'?'13:30':s.quer&&s.quer.turno==='manhã'?'08:00':''),veic:(s.lib&&s.lib.veic)||s.veic||''}; P.render(); return; }
    if(a==='bd-s-libx'){ delete B.libF[v]; P.render(); return; }
    if(a==='bd-s-libok') return liberar(v);
    if(a==='bd-s-atend'||a==='bd-agatend'){ /* 17/12 11h32 ("tem cargas aparecendo que já foram carregadas; tem como colocar um botão que nem o cancelado escrito atendido?") */
      const so=a==='bd-s-atend'?solDe(v):null, xs=so?[...new Map(agsLocal(so.peds||[]).concat(so.lib&&so.lib.agId&&agDe(so.lib.agId)?[agDe(so.lib.agId)]:[]).filter(x=>x&&x.status!=='carregado'&&x.status!=='cancelado').map(x=>[x._id,x])).values()]:[agDe(v)].filter(Boolean);
      const nome=so?(so.cli||(so.peds||[]).join(', ')):(xs[0]&&(xs[0].cliente||xs[0].pedido))||''; if(!xs.length&&!so) return;
      if(!confirm('Marcar como ATENDIDA (já carregou) a carga de '+nome+'?\n\nSai do quadro e da TV, como se tivesse finalizado.')) return;
      (async()=>{ const agora=new Date().toISOString(); try{ for(const x of xs){ const ac=antCarregou(x,agora); await gravaAg(x,Object.assign({status:'carregado',aberto:false,fechadoEm:agora,carregadoEm:agora,carregadoDia:hoje(),atendidoManual:{em:agora,por:eu()}},ac||{}),'Marcado como atendido (já carregou) por '+eu()); }
        if(so) await P.db().collection('bordosol').doc(so._id).update({carregado:agora,aberto:false,atendidoManual:{em:agora,por:eu()},hist:(so.hist||[]).concat([{em:agora,por:eu(),t:'Marcada como atendida (já carregou)'}]).slice(-60)});
        P.toast('Marcada como atendida: '+nome+'.'); if(escritorio()) sincroniza(); }catch(er){ P.erro(er); } P.render(); })(); return; }
    if(a==='bd-s-canc'){ const s=solDe(v); if(!s) return; const m=prompt('Cancelar a solicitação de '+(s.cli||(s.peds||[]).join(', '))+'? Motivo (opcional):',''); if(m===null) return; return cancelarSol(v,m.trim()); }
    if(a==='bd-s-copia'){ const s=solDe(v); if(!s) return; await copiar(respostaEmail(s)); P.toast('Resposta copiada: cole no email para o representante.'); return; }
    if(a==='bd-s-aok'){ const s=solDe(v); if(!s||!s.acao) return; if(s.acao.tipo==='cancelar') return cancelarSol(v,s.acao.motivo||'',true);
      if(s.st==='liberado'){ B.libF[v]={dia:s.acao.dia||'',hora:s.acao.turno==='tarde'?'13:30':s.acao.turno==='manhã'?'08:00':(s.lib&&s.lib.hora)||'',veic:(s.lib&&s.lib.veic)||''}; await solMuda(v,{acao:Object.assign({},s.acao,{feito:'aceito',em2:new Date().toISOString()})},'Pedido de reagendamento aceito'); P.render(); return; }
      try{ await solMuda(v,{quer:{dia:s.acao.dia||'',turno:s.acao.turno||''},acao:Object.assign({},s.acao,{feito:'aceito',em2:new Date().toISOString()})},'Novo dia pedido pelo representante: '+br(s.acao.dia)); }catch(e){ P.erro(e); } P.render(); return; }
    if(a==='bd-s-ano'){ const s=solDe(v); if(!s||!s.acao) return; try{ await solMuda(v,{acao:Object.assign({},s.acao,{feito:'recusado',em2:new Date().toISOString()})},'Pedido do representante recusado'); avisaRep(s.repId,'Pedido não aceito','O faturamento não conseguiu '+(s.acao.tipo==='cancelar'?'cancelar':'mudar o dia d')+'o pedido '+(s.peds||[]).join(', ')+'. Fale com o faturamento.'); }catch(e){ P.erro(e); } P.render(); return; }
    if(a==='bd-f-reag') return reagFalta(v,false); if(a==='bd-f-canc') return reagFalta(v,true);
    if(a==='bd-imp'){ B.imp={txt:'',lst:null}; P.render(); setTimeout(()=>{ const t=document.getElementById('bd-imp-txt'); if(t) t.focus(); },50); return; }
    if(a==='bd-impx'){ B.imp=null; P.render(); return; }
    if(a==='bd-impver'){ const t=document.getElementById('bd-imp-txt'); B.imp={txt:t?t.value:'',lst:impLer(t?t.value:'')}; P.render(); return; }
    if(a==='bd-impok') return impGrava();
    if(a==='bd-r-novo'){ B.edRep={}; P.render(); return; } if(a==='bd-r-x'){ B.edRep=null; P.render(); return; }
    if(a==='bd-r-ed'){ const r=repDe(v); if(r){ B.edRep={id:r.id,nome:r.nome,reg:r.reg,tel:r.tel,ct:r.ct||'',em:r.em||''}; B.colar=null; P.render(); } return; }
    if(a==='bd-r-colar'){ B.colar={txt:'',lst:null}; B.edRep=null; P.render(); setTimeout(()=>{ const t=document.getElementById('bd-r-txt'); if(t) t.focus(); },50); return; }
    if(a==='bd-r-colx'){ B.colar=null; P.render(); return; }
    if(a==='bd-r-colver'){ const t=document.getElementById('bd-r-txt'); B.colar={txt:t?t.value:'',lst:lerLista(t?t.value:'')}; P.render(); return; }
    if(a==='bd-r-colok') return importaReps();
    if(a==='bd-r-salva') return salvaRep();
    if(a==='bd-r-at') return repAtiva(v,false); if(a==='bd-r-novolink') return repAtiva(v,true);
    if(a==='bd-r-link'){ const r=repDe(v); if(!r) return; await copiar(linkRep(r)); P.toast('Link de '+r.nome+' copiado.'); return; }
    if(a==='bd-r-tp'){ await copiar(v); P.toast('Tópico copiado: '+v+'. No celular do representante: app ntfy › + › cole.'); return; }
    if(a==='bd-a-salva') return salvaAjustes();
    if(a==='bd-emv'){ try{ emJanela(JSON.parse(v)); }catch(e){} return; }
    if(a==='bd-em-con'){ const O=window.OneDrive&&window.OneDrive.envio; if(!O) return; O.conectar().then(()=>{ P.toast('Outlook conectado: '+(O.conta()||'')+'.'); P.render(); emLer(); emProcessa(); }).catch(e=>P.toast(e.message||'Não conectou.')); return; }
    if(a==='bd-em-sair'){ const O=window.OneDrive&&window.OneDrive.envio; if(O) O.sair(); P.render(); return; }
    if(a==='bd-em-teste'){ const O=window.OneDrive&&window.OneDrive.envio; if(!O||!O.conectado()) return; O.enviar({para:O.conta(),assunto:'Colafix · teste dos e-mails automáticos',html:emailHtml({nome:eu()||'faturamento'},'Teste','Este é um teste dos e-mails automáticos dos Agendamentos. Um e-mail de carga confirmada sai assim:',[['Pedido(s)','170724, 170725'],['Cliente','CLIENTE EXEMPLO'],['Dia',diaTx(hoje())],['Horário','14:00']])}).then(()=>P.toast('E-mail de teste enviado para '+O.conta()+'.')).catch(e=>P.toast('Não enviou: '+(e.message||e))); return; }
    if(a==='bd-em-salva'){ if(!pode()) return; const v=id=>document.getElementById(id); const em={ativo:!!(v('bd-em-at')||{}).checked,conf:!!(v('bd-em-conf')||{}).checked,reag:!!(v('bd-em-reag')||{}).checked,cc:((v('bd-em-cc')||{}).value||'').trim()};
      P.db().doc('config/bordo').set({email:em},{merge:true}).then(()=>{ B.cfg.email=em; P.toast(em.ativo?'E-mails automáticos ligados.':'E-mails automáticos desligados.'); P.render(); emProcessa(); }).catch(e=>P.erro(e)); return; }
    if(a==='bd-em-reenv'){ P.db().collection('emailfila').doc(v).update({st:'pend',erro:null}).catch(e=>P.erro(e)); return; }
    if(a==='bd-rmes'){ const [y,m]=B.rel.mes.split('-').map(Number), d=new Date(y,m-1+(+v),1); B.rel.mes=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); B.rel.d=null; P.render(); return; }
    if(a==='bd-rprint'){ window.print(); return; }
    if(a==='bd-rcsv'){ const R=B.rel.d; if(!R) return; baixar('diario-de-bordo-'+B.rel.mes+'.csv',[['Dia','Ordem','Motorista','Cliente','Representante','Pedidos','Placa','Veículo','Chegada','Agenda','Tipo','Mix','Faturado','Carregado','Finalizado','No pátio (min)','Desistente','Motivo','Observação','Motivo da demora','Obs. da demora']].concat(ordena(R.ent).sort((a,b)=>String(a.dia).localeCompare(String(b.dia))).map(e=>[br(e.dia),e.ord,e.mot,e.cli,e.repNome,(e.peds||[]).join(' ')+(e.fora?' ('+e.fora+')':'')+(fjTxt(e)?' + '+fjTxt(e):''),e.placa,veicN(e.veic),hm(e.cheg),agTxt(e),tipoN(e)].concat(ETAPAS.map(([k])=>hm((e.et||{})[k]))).concat([patioMin(e),e.des?hm(e.des.em):'',e.des?e.des.motivo:'',e.obs||'',(e.dem||{}).motivo||'',(e.dem||{}).obs||''])))); return; } });
  /* TV: troca de aba sozinha (tocar numa aba segura ela por 2 min) */
  setInterval(()=>{ if(MTV()) return; if(S.view!=='bordotv'){ if(document.body.classList.contains('bd-tvon')) document.body.classList.remove('bd-tvon'); B.tv.cheia=false; return; }
    const ag=Date.now(); /* 07/12/2026 ("tirar o fecha sozinha em 1 min da carga, tem momentos que precisa deixar aberto"): a janela dos itens da carga só fecha no X; enquanto aberta, a TV não troca de aba */ if(B.tv.cli&&ag-B.tv.cli.em>60000){ B.tv.cli=null; P.render(); } if(B.tv.qOn&&ag-(B.tv.qEm||0)>180000){ B.tv.qOn=false; B.tv.q=''; P.render(); } if(B.ib&&ag-B.ib.em>180000){ B.ib=null; P.render(); } if(B.tot&&ag-B.tot.em>180000){ B.tot=null; P.render(); } if(B.rk&&ag-B.rk.em>300000){ B.rk=null; P.render(); } if(tvMob()||B.ib||B.tot||B.rk||B.tv.itens||B.tv.cli||B.tv.qOn||(B.ov&&(B.ov.dem||B.ov.f))||B.tv.cong||ag-B.tv.fixo<120000) return; if(B.tv.aba==='pcp') return; /* 14/12: o Controle PCP não troca sozinho */ if(ag-B.tv.troca>=segTV()*1000){ B.tv.aba=B.tv.aba==='diario'?'agend':'diario'; B.tv.troca=ag; P.render(); } },1000);
  /* 27/11/2026: o navegador só deixa ocupar a tela toda depois de um clique: na TV sozinha, o primeiro clique em qualquer lugar já põe em tela cheia */
  document.addEventListener('click',ev=>{ try{ if((S.view!=='bordotv'&&!MTV())||document.fullscreenElement||!document.body.classList.contains('bd-tvon')) return; if(ev.target.closest&&ev.target.closest('[data-act]')) return;
    document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().then(()=>P.render()).catch(()=>{}); }catch(e){} },true);
  document.addEventListener('fullscreenchange',()=>{ try{ if(S.view==='bordotv') P.render(); }catch(e){} });
  document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&B.tv.cheia){ B.tv.cheia=false; P.render(); } });

  /* 27/11/2026 (pedido do faturamento): as telas do diário ficam na lateral, embaixo de "Diário de bordo" (como o RH),
     e a TV abre numa aba nova (?tv=bordo) para levar ao monitor. No celular continuam as abas de baixo. */
  const comSide=f=>function(){ const h=f.apply(this,arguments); try{ window.__bdSide&&window.__bdSide(); }catch(e){} return h; };
  function tvUrl(){ return location.pathname+'?tv=bordo'; }
  const BD_SIDE=[['bordo','Diário de bordo'],['bordotv','TV do diário'],['bordomot','TV dos motoristas'],['bordorel','Relatório do mês']];
  /* 27/11 21h ("o diário fica se tremendo"): não tira e põe de novo a lista quando nada mudou, e não desliga a classe que esconde
     as abas de cima enquanto o painel ainda está redesenhando a lateral (era isso que fazia as abas aparecerem e sumirem a cada atualização). */
  function bdSide(){ try{ const nl=document.getElementById('navlist'); if(!nl) return; const old=nl.querySelector('.bd-side');
      const b=nl.querySelector('[data-mod="bordo"]')||nl.querySelector('.navbtn[data-go="bordo"]'); const vs=BD_SIDE.filter(([v])=>P.viewOk(v));
      const tv=document.body.classList.contains('bd-tvon'), quer=!!b&&vs.length>1&&!tv;
      if(quer){ if(!document.body.classList.contains('bd-side-on')) document.body.classList.add('bd-side-on'); }
      else if((tv||nl.children.length>0)&&document.body.classList.contains('bd-side-on')) document.body.classList.remove('bd-side-on');
      if(!b||vs.length<2){ if(old) old.remove(); return; }
      const h=vs.map(([v,n])=>v==='bordomot'?`<a class="navbtn gxg-si" href="${esc(location.pathname+'?tv=motoristas')}" target="_blank" rel="noopener" title="Abre numa aba nova: para a tela da sala dos motoristas"><span>${esc(n)} ↗</span></a>`:v==='bordotv'?`<a class="navbtn gxg-si" href="${esc(tvUrl())}" target="_blank" rel="noopener" title="Abre numa aba nova"><span>${esc(n)} ↗</span></a>`
        :`<button class="navbtn gxg-si" data-go="${v}"${S.view===v?' aria-current="page"':''}><span>${esc(n)}</span></button>`).join('');
      if(old&&old.previousElementSibling===b&&old.__h===h) return; if(old) old.remove();
      b.insertAdjacentHTML('afterend',`<div class="gxg-sub bd-side">${h}</div>`); const nv=b.nextElementSibling; if(nv) nv.__h=h; }catch(e){ console.warn('[bordo] lateral',e); } }
  /* a lateral é refeita pelo painel a cada desenho: observa o #navlist e põe as telas de novo (sem laço: só quando falta) */
  { let _bs=0; const bsAgenda=()=>{ if(_bs) return; _bs=setTimeout(()=>{ _bs=0; const nl=document.getElementById('navlist'); if(!nl) return; const sub=nl.querySelector('.bd-side');
      const ok=sub&&[...sub.querySelectorAll('[data-go]')].every(x=>(x.getAttribute('aria-current')==='page')===(x.dataset.go===S.view)); if(!ok||!nl.querySelector('[data-mod="bordo"]')!==!sub) bdSide(); },0); };
    const liga=()=>{ const nl=document.getElementById('navlist'); if(!nl||!window.MutationObserver){ setTimeout(liga,500); return; } new MutationObserver(bsAgenda).observe(nl,{childList:true}); bsAgenda(); };
    liga(); window.__bdSide=bsAgenda; }
  P.registrarModulo({ id:'bordo', nome:'Diário de bordo', ic:'caminhao', telas:{ bordo:{nome:'Diário de bordo',mob:'Diário',render:comSide(vDiario)}, bordosol:{nome:'Solicitações de agendamento',mob:'Solicitações',render:comSide(vSol),menu:false}, bordotv:{nome:'TV do diário',mob:'TV',render:comSide(vTV)}, bordorel:{nome:'Relatório do mês',mob:'Relatório',render:comSide(vRel)}, bordomot:{nome:'TV dos motoristas',mob:'Motoristas',render:comSide(vMot),menu:false} }, iniciar });
  P.registrarPerfil('faturamento',{ nome:'Faturamento e expedição', mods:['bordo','agend'], pos:5, desc:'Para o pessoal do faturamento/expedição: diário de bordo (registrar chegada, marcar Mix/Faturado e Carregado/Finalizado, desistentes), solicitações dos representantes, agendamentos, TV e relatório do mês.' });
  P.registrarPerfil('tvbordo',{ nome:'TV do diário de bordo', mods:['bordo'], soVer:true, pos:5, desc:'Para a TV ou o monitor da expedição: mostra o diário de bordo e os agendados em tela inteira, trocando de aba sozinho. Só acompanha, não grava nada.' });
  { let foi=false; const t=setInterval(()=>{ try{ const A=S.acs; if(!A||!A.pronto) return; clearInterval(t); const d=A.doc||{};
      if(!foi&&/[?&]tv=motoristas\b/.test(location.search)){ const v=P.viewOk('bordomot')?'bordomot':P.viewOk('bdmot')?'bdmot':''; if(v){ foi=true; P.go(v); return; } }
      if(!foi&&((!A.dono&&d.perfil==='tvbordo')||/[?&]tv=bordo\b/.test(location.search))&&P.viewOk('bordotv')){ foi=true; P.go('bordotv'); } }catch(e){ clearInterval(t); } },400); }

  document.head.insertAdjacentHTML('beforeend',`<style id="bd-css">
  .bd-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:16px}.bd-top h1{margin:2px 0 0;font-size:clamp(24px,3vw,32px);line-height:1.1}
  .bd-eb{margin:0;font-size:14px;color:var(--muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap}.bd-dn{width:30px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--surface);font:inherit;font-size:18px;line-height:1;cursor:pointer;color:inherit}.bd-dn:disabled{opacity:.35;cursor:default}
  .bd-ta{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .bd-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 14px}.bd-kpis>div{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px 14px;min-width:0}
  .bd-kpis span{display:block;font-size:13px;color:var(--muted)}.bd-kpis b{display:block;font-size:28px;line-height:1.15;font-variant-numeric:tabular-nums}.bd-kpis b.ok{color:var(--ok)}.bd-kpis b.mut{color:var(--muted)}.bd-kpis b.warn{color:#a0560f}.bd-kpis small{display:block;font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bd-card{padding:14px 16px 8px}.bd-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.bd-bar h2{margin:0 10px 0 0;font-size:18px}
  .bd-fc{font:inherit;font-size:13.5px;min-height:36px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:inherit;cursor:pointer}.bd-fc[aria-pressed=true]{background:var(--teal-strong,#163c52);border-color:transparent;color:#fff;font-weight:700}
  .bd-busca{margin-left:auto}.bd-busca input{font:inherit;font-size:14px;min-height:38px;width:min(280px,60vw);padding:0 12px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:inherit}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .bd-tw{overflow-x:auto}.bd-tab{width:100%;min-width:1080px;border-collapse:collapse;font-size:14px}.bd-tab th{text-align:left;font-size:12px;color:var(--muted);padding:8px;font-weight:700;white-space:nowrap}.bd-tab th.r{text-align:right}
  .bd-tab td{padding:9px 8px;border-top:1px solid var(--line);vertical-align:middle}.bd-tab td small{display:block;font-size:12px;color:var(--muted);margin-top:2px}.bd-nm{display:block}
  .bd-tab tr.fim td{background:color-mix(in srgb,var(--ok) 9%,transparent)}.bd-tab tr.des td{opacity:.55}.bd-tab tr.atr td:first-child{box-shadow:inset 4px 0 0 #c0392b}
  .bd-ord{font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums}.bd-num{font-variant-numeric:tabular-nums;white-space:nowrap}.bd-pt{text-align:right;font-weight:700}.bd-pt.atr{color:#b0391f}
  .bd-pl{display:inline-block;border:1.5px solid #111;border-top:5px solid #1f3d99;border-radius:5px;font-weight:700;font-size:13px;letter-spacing:.5px;padding:1px 6px;background:#fff;color:#111;white-space:nowrap}
  .bd-ag{font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap;background:color-mix(in srgb,var(--teal) 14%,transparent);color:var(--teal-strong,#163c52)}.bd-ag.antecipado{background:#efe7fb;color:#5b3a99}.bd-ag.sem{background:#fff4e5;color:#8a4a08}.bd-ag.atrasado{background:#fbe9e8;color:#8f1d19}
  .bd-tp{font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:#e3ecf1;color:#163c52;white-space:nowrap}.bd-tp.pit{background:#efe7fb;color:#5b3a99}.bd-tp.des{background:#eceff1;color:#6b7a83}
  .bd-et button{font:inherit;font-size:13px;min-width:64px;min-height:32px;padding:0 8px;border-radius:8px;cursor:pointer;font-variant-numeric:tabular-nums}
  .bd-ok{border:0;background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok);font-weight:700}.bd-esp{border:1.5px solid #e9a24a;background:#fdecd6;color:#8a4a08;font-weight:700}.bd-atr{border:0;background:#c0392b;color:#fff;font-weight:700}.bd-nx{border:1.5px dashed var(--line);background:transparent;color:var(--muted)}.bd-ex{color:var(--muted)}
  .bd-acts{text-align:right;width:1%}.bd-acts .bd-lk{display:block;margin-left:auto;padding:2px 4px;white-space:nowrap}.bd-lk{font:inherit;font-size:13px;background:none;border:0;color:var(--teal-strong,#163c52);text-decoration:underline;text-underline-offset:2px;cursor:pointer;padding:4px 6px}
  .bd-leg{font-size:12.5px;color:var(--muted);margin:10px 0 6px}.bd-vz{text-align:center;color:var(--muted);padding:18px}.bd-vz2{display:flex;flex-direction:column;align-items:center;gap:4px;padding:32px 10px;color:var(--muted)}.bd-vz2 b{color:inherit;font-size:16px}
  .bd-ov{position:fixed;inset:0;z-index:300;background:rgba(15,43,59,.5);display:flex;align-items:flex-start;justify-content:center;padding:5vh 12px;overflow:auto}.bd-ovb{background:var(--surface);color:inherit;border-radius:18px;padding:18px 20px;width:min(640px,100%);box-shadow:0 20px 50px rgba(0,0,0,.25)}.bd-ovb.sm{width:min(460px,100%)}
  .bd-ovh{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px}.bd-ovh h2{margin:0;font-size:20px}.bd-x{font:inherit;font-size:24px;line-height:1;width:38px;height:38px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}
  .bd-sub{font-size:13px;color:var(--muted);margin:2px 0 0}.bd-hint{font-size:12.5px;color:var(--muted);margin:4px 0 0}.bd-err{color:#b0391f;font-size:13.5px;font-weight:700;margin:4px 0 0}
  .bd-form{display:flex;flex-direction:column;gap:12px}.bd-f2{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:10px}.bd-lb{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:700;color:var(--muted)}.bd-lb small{font-weight:400}
  .bd-in{font:inherit;font-size:16px;font-weight:500;color:inherit;min-height:46px;padding:0 12px;border-radius:10px;border:1.5px solid var(--line);background:var(--surface);box-sizing:border-box;min-width:0;width:100%}.bd-in[aria-invalid=true]{border-color:#c0392b}.bd-in.sm{min-height:38px;font-size:14px}
  .bd-plin{text-transform:uppercase;letter-spacing:1.5px;font-weight:700;border:2px solid #111;border-top:8px solid #1f3d99;background:#fff;color:#111;text-align:center;font-size:20px}
  .bd-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:46px;border:1.5px solid var(--teal-strong,#163c52);border-radius:12px;padding:6px 8px;background:var(--surface);box-sizing:border-box}.bd-chips input{flex:1;min-width:120px;font:inherit;font-size:15px;border:0;outline:0;height:32px;background:transparent;color:inherit}
  .bd-chip{display:inline-flex;align-items:center;gap:6px;background:#e3ecf1;color:#163c52;font-weight:700;font-size:15px;padding:4px 4px 4px 10px;border-radius:8px}.bd-chip button{width:24px;height:24px;border-radius:50%;border:0;background:#c4d4dd;color:#163c52;font-size:15px;line-height:1;cursor:pointer}
  .bd-info{font-size:13px;font-weight:500;margin:2px 0 0}.bd-info.ok{color:var(--ok)}.bd-info.warn{color:#8a4a08}.bd-info.info{color:#5b3a99}
  .bd-prev{margin:0;background:#fff7e6;border:1px solid #f0d28f;border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.35;color:#5a4208}
  .bd-replst{border:1.5px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface)}.bd-repq{font:inherit;font-size:15px;width:100%;box-sizing:border-box;border:0;border-bottom:1px solid var(--line);padding:0 12px;height:42px;background:transparent;color:inherit;outline:0}
  .bd-reps{max-height:220px;overflow:auto}.bd-rep{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px;border:0;border-bottom:1px solid color-mix(in srgb,var(--line) 60%,transparent);background:transparent;font:inherit;font-size:15px;color:inherit;text-align:left;cursor:pointer}
  .bd-rep[hidden]{display:none}.bd-rep .bd-rn{flex:1}.bd-rep small{font-size:12px;color:var(--muted)}.bd-rdot{width:16px;height:16px;border-radius:50%;border:1.5px solid #9fb1bb;box-sizing:border-box;flex-shrink:0}
  .bd-rep[aria-checked=true]{background:#e3ecf1;color:#163c52;font-weight:700}.bd-rep[aria-checked=true] .bd-rdot{border:5px solid #163c52}
  .bd-mots{display:flex;flex-direction:column;gap:8px}.bd-mots .bd-rep{border:1.5px solid var(--line);border-radius:12px;min-height:48px}.bd-mots .bd-rep[aria-checked=true]{border-color:#163c52}
  .bd-fs{border:0;padding:0;margin:0}.bd-fs legend{font-size:13px;font-weight:700;color:var(--muted);margin-bottom:6px;padding:0}
  .bd-seg{display:flex;flex-wrap:wrap;gap:6px}.bd-seg button{font:inherit;font-size:14px;min-height:40px;padding:0 13px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:inherit;cursor:pointer}.bd-seg button[aria-pressed=true]{background:#163c52;border-color:#163c52;color:#fff;font-weight:700}
  .bd-seg.two{display:grid;grid-template-columns:1fr 1fr}.bd-seg.two.three{grid-template-columns:1fr 1fr 1fr}
  .bd-tvds{display:inline-block;font-size:.8em;font-weight:700;color:#5b4a8a;background:#efeaf8;border-radius:.4em;padding:.1em .5em}.bd-tvtab td.ag.desc b{color:#5b4a8a}.bd-tvtab td.tet.na{color:#b8c2c8}
  .bd-tp.desc{background:#efeaf8;color:#5b4a8a}
  .bd-fre{display:inline-block;font-weight:700;font-size:.62em;letter-spacing:.03em;padding:.08em .32em;border-radius:.3em;line-height:1.2;white-space:nowrap;vertical-align:middle}.bd-fre.cif{background:#e3eefb;color:#1d4f91}.bd-fre.fob{background:#fdecd8;color:#9a4a0b}.bd-fre.out{background:#eceff1;color:#46545c}
  .bd-tvtab th.frh{font-size:.75em}.bd-tvtab td.fre{text-align:center;padding-left:2px!important;padding-right:2px!important}.bd-tab td.bd-frt{text-align:center;white-space:nowrap}.bd-esc .bd-fre.cif,body.bd-esc .bd-fre.cif{background:#1d3a5c;color:#cfe3ff}.bd-esc .bd-fre.fob,body.bd-esc .bd-fre.fob{background:#4a2a10;color:#ffd6ad}
  .bd-tvfo{display:block;font-size:.85em;font-weight:800;color:#33434c;line-height:1.1}.bd-tvfp{display:block;font-size:.68em;color:#6b7a82;line-height:1.15}.bd-tvadd.bd-tvfob{border:0;background:transparent;padding:0}
  .bd-fo{display:block;color:#55656e;font-weight:700}
  body .bd-tvcgb.estok{background:#e3f4e9;border-color:#9fd3b2}.bd-tvtr{color:#8a5a00;font-weight:800}
  .bd-prd{margin:14px 0;padding:14px 16px;border-radius:14px;background:#fff4f2;border:1px solid #f2c4bb}.bd-prd.ok{background:#e3f4e9;border-color:#9bd3b0;color:#14532d;font-weight:700;font-size:1.05em}
.bd-prdh{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;margin-bottom:10px}.bd-prdh b{font-size:1.35em;color:#a3341f}.bd-prdh span{color:#6b4a44}
.bd-prdg{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}.bd-prc{background:#fff;border-radius:12px;padding:10px 12px;border-left:6px solid #d9534f;display:flex;flex-direction:column;gap:5px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.bd-prct b{display:block;font-size:1.15em}.bd-prct small{display:block;color:#5d6d78;font-size:.82em;line-height:1.25}.bd-prcn span{font-size:2em;font-weight:800;color:#c0392b;line-height:1}.bd-prcn em{font-style:normal;font-size:.5em;font-weight:700}.bd-prcn small{display:block;color:#7a5a55;font-weight:600}
/* 17/12: era .bd-prb, o mesmo nome do botão ☆/★ Prioridade → o botão virou uma barrinha vazia na TV Agendados */.bd-prbar{display:flex;height:10px;border-radius:6px;overflow:hidden;background:#eee;min-width:80px}.bd-prbar i{display:block;height:100%}.bd-prbar .e{background:#2e9d5b}.bd-prbar .f{background:#d9534f}
.bd-prcl{display:flex;justify-content:space-between;font-size:.85em;color:#5d6d78}.bd-prcl b{color:#1c2830}.bd-prce{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:.78em;color:#5d6d78}.bd-prce .f{color:#c0392b;font-weight:700}
.bd-tvitt td.bd-prsal{min-width:120px}.bd-tvitt td.bd-prsal .bd-prbar{margin-top:4px;height:7px}.bd-tvitt td.bd-prpr.f{color:#c0392b}.bd-tvitt td.bd-prpr.f b{font-size:1.15em}.bd-tvitt td.bd-prpr.ok{color:#1d8a4f;font-weight:700}.bd-tvitt td.bd-prpr .pl{display:block}
.bd-totf{display:flex;flex-wrap:wrap;align-items:center;gap:.5em .9em;margin:.7em 1.3em 0;padding:.55em .8em;background:#f2f5f7;border-radius:.6em}.bd-totf .t{font-weight:800;color:#163c52;font-size:.85em;text-transform:uppercase;letter-spacing:.04em}.bd-totf .g{display:flex;gap:.3em;flex-wrap:wrap}.bd-totf button{font:inherit;font-size:.85em;font-weight:700;border:1px solid #c8d2d8;background:#fff;color:#163c52;border-radius:2em;padding:.3em 1em;cursor:pointer}.bd-totf button[aria-pressed=true]{background:#163c52;color:#fff;border-color:#163c52}.bd-totf button.prod[aria-pressed=true]{background:#c0392b;border-color:#c0392b}.bd-totf button.tem[aria-pressed=true]{background:#1d8a4f;border-color:#1d8a4f}.bd-totf .lp{border-style:dashed;color:#8a3b2f}.bd-totf .n{color:#5d6e77;font-weight:600;font-size:.85em}.bd-semlei{display:block;margin:.25em auto 0;font-size:.7em;font-weight:700;color:#8a5a00;background:#fff3d6;border-radius:.3em;padding:.05em .45em;width:max-content}body.bd-esc .bd-semlei{background:#3d3218;color:#f2cf7a}.bd-totfat{display:block;margin:.2em auto 0;font-size:.72em;font-weight:700;color:#1f5f99;background:#e8f0f8;border-radius:.3em;padding:.05em .45em;width:max-content}body.bd-esc .bd-totfat{background:#1c3448;color:#9cc8ec}.bd-totvz{margin:1.2em 1.3em;padding:1em;background:#f7f9fa;border-radius:.6em;color:#5d6e77;font-weight:600;text-align:center}
.bd-tvit.bd-totg{font-size:1.4vw}.bd-tvit.bd-totg .bd-tvitb{width:97vw!important;max-width:97vw!important;max-height:95vh!important}.bd-totg .bd-tvitt{table-layout:auto;margin-right:1.3em}.bd-totg .bd-tvitt th{font-size:.8em;padding:.6em .5em}.bd-totg .bd-tvitt td{padding:.7em .5em;font-size:1em}.bd-totg .bd-tvitt td.l:not(.ps){font-size:.95em;line-height:1.3;min-width:9em}.bd-totg .bd-tvchip{padding:.7em 1.3em}.bd-totg .bd-tvchip b{font-size:2.2em}.bd-totg .bd-totd button{font-size:.95em;padding:.35em 1.1em}.bd-totg .bd-tvitt td.bd-prsal .bd-prbar{height:9px}
body.bd-esc .bd-totf{background:#1e2a33}body.bd-esc .bd-totf .t{color:#cfe1ec}body.bd-esc .bd-totf button{background:#16222b;color:#e8f2f8;border-color:#3a4c58}body.bd-esc .bd-totf button[aria-pressed=true]{background:#2b5d7c}body.bd-esc .bd-totvz{background:#1e2a33;color:#a9bccb}
.bd-tvitt tr.bd-prfalta td{background:#fff4f2}.bd-tvitt th.bd-prth{background:#fdeae6}
body.bd-esc .bd-prd{background:#3a1f1c;border-color:#6b3a33}body.bd-esc .bd-prd.ok{background:#14382a;border-color:#2c6a4c;color:#9be3b9}body.bd-esc .bd-prdh b{color:#ff9d86}body.bd-esc .bd-prdh span{color:#e6c4bd}body.bd-esc .bd-prc{background:#1e2a33}body.bd-esc .bd-prct small,body.bd-esc .bd-prcl,body.bd-esc .bd-prce{color:#a9bccb}body.bd-esc .bd-prcl b{color:#e8f2f8}body.bd-esc .bd-prcn span{color:#ff8f7a}body.bd-esc .bd-tvitt tr.bd-prfalta td{background:#3a1f1c}body.bd-esc .bd-tvitt th.bd-prth{background:#4a2a26}
.bd-transf{display:flex;align-items:stretch;gap:.4em 1.4em;flex-wrap:wrap;margin:.4em 1.3em .5em;padding:.55em .9em;border:1px solid #f0d9a8;border-radius:.6em;background:#fffaf0;color:#4a3a1a;font-size:.9em}
  .bd-transf .bd-trt{display:flex;flex-direction:column;justify-content:center;gap:.1em;min-width:11em}.bd-transf .bd-trt b{font-size:1.05em;color:#6b4500}.bd-transf .bd-trt span{font-size:.85em;color:#8a6a2a}
  .bd-transf .bd-trn{display:flex;flex-direction:column;justify-content:center;padding-left:1.1em;border-left:1px solid #f0d9a8}.bd-transf .bd-trn small{font-size:.75em;color:#8a6a2a;font-weight:700}.bd-transf .bd-trn b{font-size:1.15em;color:#3a2a08}.bd-transf .bd-trn em{font-style:normal;font-size:.8em;color:#6b5a3a}
  .bd-transf .bd-trn.pr b{color:#8f1d19}.bd-transf button{margin-left:auto;align-self:center}
  .bd-estres.falta{display:flex;flex-wrap:wrap;align-items:center;gap:.3em .4em}.bd-estres.falta b{margin-right:.3em}.bd-estres.falta span{font-size:.85em;background:#fbe9e8;border-radius:.35em;padding:.05em .45em;color:#7d1d18;white-space:nowrap}.bd-estres.falta span i{font-style:normal;color:#9a5a55;font-size:.9em}
  .bd-est.fat{color:#66757d;font-style:italic}
  .bd-esto{display:block;font-size:.78em;color:#66757d;white-space:nowrap}.bd-esto i{font-style:normal}.bd-esto.tr{color:#8a5a00;font-weight:700}
  .bd-tvith b:has(.bd-tvitemp){display:flex!important;align-items:center;gap:.35em;flex-wrap:nowrap}.bd-tvitemp{display:inline-flex;gap:.3em;margin-left:.2em}.bd-tvitemp em{font-style:normal;font-size:.38em;font-weight:800;letter-spacing:.02em;background:rgba(255,255,255,.16);color:#fff;border-radius:.35em;padding:.15em .55em}
  .bd-est{font-size:.9em}.bd-est i{font-style:normal;color:#66757d;font-size:.85em}.bd-est.falta i{color:#9a5a55}.bd-est em{font-size:.85em}
  .bd-totd .bd-totpdf{margin-left:auto;background:#163c52;color:#fff;border-color:#163c52}
  .bd-tvit .bd-tvitt td.l:not(.ps){font-size:.88em;line-height:1.2}
  .bd-estres{margin:.2em 1.3em .5em;font-size:.95em;color:#1f5c3a}.bd-estres.falta{color:#8f1d19}.bd-tvsem{color:#b3261e;font-weight:800}
  .bd-est{white-space:nowrap;color:#33434c}.bd-est.falta{color:#8f1d19;font-weight:700}.bd-est em{font-style:normal;font-size:.85em;background:#fbe9e8;border-radius:.3em;padding:0 .3em}.bd-estc{line-height:1.35}
  /* 04/12/2026 ("pode melhorar o layout do diário tirando o azul e roxo"): carga, +N clientes, + pedido, agendado antes e descarga em cinza/grafite;
       a cor fica só para o que pede atenção (vermelho: esperando/atrasado · laranja: sem agenda/sem carga · verde: agendado/finalizado) */
  body .bd-tvcgb{color:#1d2b33;background:#fff;border-color:#c3ced4}body .bd-tvcgb:hover{background:#eef2f4}
  body .bd-tvemp.cf,body .bd-tvemp.fx{color:#66757d}
  body .bd-clm{color:#33434c;background:#eef1f3;border-color:#c9d3d8}body .bd-clm:hover{background:#e1e7ea}
  body .bd-tvadd{color:#33434c;border-color:#b8c4ca}body .bd-tvadd:hover{background:#eef2f4}
  body .bd-tvtab td.ag.antecipado{background:transparent;color:#1d2b33}body .bd-ag.antecipado{background:#eef1f3;color:#33434c}
  body .bd-tvds{color:#55656e;background:#eef1f3}body .bd-tvtab td.ag.desc b{color:#33434c}body .bd-tp.desc{background:#eef1f3;color:#33434c}
  body .bd-tvdm:hover .dmadd{color:#33434c}body .bd-mc .mcd.add .bd-tvdm{color:#55656e}body .bd-mc .mci .ag.antecipado{color:#33434c}.bd-seg.bd-fora{margin-top:4px}body .bd-tvfj{display:block;font-size:.62em;font-weight:800;color:#7a4b00;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}.bd-seg.two button{border-radius:12px;min-height:46px;font-weight:700}
  .bd-facts{display:flex;gap:10px;justify-content:flex-end;align-items:center;margin-top:4px;flex-wrap:wrap}
  .bd-b1{font:inherit;font-weight:700;font-size:16px;min-height:50px;padding:0 20px;border-radius:12px;border:0;background:#163c52;color:#fff;cursor:pointer}.bd-b1.ok{background:#17694a}.bd-b1.mut{background:#6b7a83}.bd-b1:disabled{opacity:.6}
  .bd-b0{font:inherit;font-weight:700;font-size:15px;min-height:46px;padding:0 16px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:inherit;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
  .bd-b1.sm,.bd-b0.sm{min-height:36px;font-size:13.5px;padding:0 12px;border-radius:9px}
  .bd-ta2{font:inherit;font-size:14px;width:100%;box-sizing:border-box;border:1.5px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface);color:inherit;margin:8px 0}
  /* solicitações */
  .bd-tabs{display:flex;gap:6px;margin:0 0 14px;flex-wrap:wrap}.bd-tabs{align-items:center}.bd-sq{margin-left:auto;flex:0 1 380px;min-width:220px;height:38px;padding:0 14px 0 36px;border-radius:999px;border:1px solid var(--line);background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23667' stroke-width='2'%3E%3Ccircle cx='7' cy='7' r='5'/%3E%3Cpath d='m11 11 4 4'/%3E%3C/svg%3E") no-repeat 13px 50%;font:inherit;font-size:14px;color:inherit}.bd-sq:focus{outline:2px solid var(--teal);outline-offset:1px}@media (max-width:640px){.bd-sq{margin-left:0;flex:1 1 100%}}.bd-tabs button{font:inherit;font-size:14px;min-height:38px;padding:0 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:inherit;cursor:pointer}.bd-tabs button[aria-pressed=true]{background:#163c52;border-color:#163c52;color:#fff;font-weight:700}
  .bd-kp{border-radius:12px;padding:8px 14px;font-size:14px}.bd-kp b{font-size:20px;margin-right:2px}.bd-kp.crit{background:#fbe9e8;color:#8f1d19}.bd-kp.warn{background:#fff4e5;color:#7a4a06}
  .bd-novab{max-width:720px}.bd-novae{margin:-4px 0 10px;font-size:14px}
  .bd-novab .bd-ng{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}.bd-novab .bd-ng>.bd-lb:first-child,.bd-novab .bd-ng>.bd-lbw,.bd-novab .bd-ng>.bd-novaf{grid-column:1/-1}
  .bd-novab .bd-ng>.bd-lb:first-child .bd-chips{min-height:52px}.bd-novaf{display:flex;justify-content:flex-end;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px}.bd-novaf .bd-err{margin:0 auto 0 0}
  @media (max-width:560px){.bd-novab .bd-ng{grid-template-columns:1fr}.bd-novaf>button{flex:1}}
  .bd-nova{padding:14px 16px}.bd-nova h2{margin:0;font-size:17px}.bd-nh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:10px}
  .bd-ng{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,1.25fr) minmax(0,1fr) auto;gap:12px;align-items:end}.bd-ng.r{grid-template-columns:repeat(3,minmax(0,1fr)) auto;margin-top:10px}
  .bd-pz{font-size:13.5px;font-weight:500;color:inherit;line-height:1.35}
  .bd-falta{border:1.5px solid #c0392b;padding:14px 16px}.bd-falta h2{margin:0;font-size:17px;color:#8f1d19}
  .bd-fl{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) auto auto;gap:12px;align-items:center;font-size:14px;padding:10px 12px;background:#fbf3f2;border-radius:12px;margin-top:8px;color:#1d2b33}.bd-fl small{display:block;font-size:12.5px;color:#5d6e77}
  .bd-flf,.bd-fla{display:flex;gap:6px;align-items:center}.bd-crit{color:#8f1d19;font-weight:700;font-size:12.5px}
  .bd-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;align-items:start}
  /* cartões mais enxutos (03/12 noite) */
  .bd-cols .bd-cd{padding:10px 12px;gap:5px}.bd-cols .bd-cdh b{font-size:15px;line-height:1.25}.bd-cols .bd-cdh small{font-size:12px}
  .bd-emchip{margin-left:auto;border:0;border-radius:20px;background:#e6effb;color:#1d4f91;font:700 12px/1 inherit;padding:5px 9px;cursor:pointer;white-space:nowrap}.bd-emth{list-style:none;margin:0;padding:0;display:grid;gap:10px}.bd-emth li{padding:10px 12px;border-radius:10px;background:#f4f6f8;display:flex;flex-direction:column;gap:3px}.bd-emth li.env{background:#e3f4e9}.bd-emth li.env.erro,.bd-emth li.env.sem{background:#fbe3df}.bd-emth small{color:var(--muted)}.bd-emth p{margin:2px 0;font-size:13px;color:#3a4a55}
  .bd-emcon{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:10px 12px;border-radius:10px;background:#fff6e0;margin:8px 0 12px}.bd-emcon.ok{background:#e3f4e9}.bd-emop{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center}.bd-emop .bd-ck{display:flex;gap:6px;align-items:center}.bd-emls{list-style:none;margin:0;padding:0;display:grid;gap:6px}.bd-emls small{color:var(--muted)}
  .bd-sepbt{margin-top:8px}.bd-sepa{margin-top:8px;padding:8px 10px;border-radius:10px;background:#e3f4e9;border:1px solid #9bd3b0;color:#14532d;display:flex;flex-direction:column;gap:2px}.bd-sepa b{font-size:13.5px}.bd-sepa span{font-size:12.5px}.bd-sepab{display:flex;gap:6px;margin-top:4px;flex-wrap:wrap}
  .bd-cols .bd-cdp{font-size:13px;font-weight:700;line-height:1.35}.bd-pmais{display:inline-block;font-size:11.5px;font-weight:800;color:#1f5f99;background:#e8f0f8;border-radius:999px;padding:0 7px;cursor:help}
  .bd-cols .bd-cdi{font-size:11.5px;line-height:1.35}.bd-cols .bd-cdo{font-size:12px}.bd-cols .bd-pis{gap:4px}.bd-cols .bd-pi{font-size:11.5px;padding:2px 8px}
  .bd-cols .bd-cda{gap:4px 10px;padding-top:6px;margin-top:2px}.bd-cols .bd-cda .bd-b0.sm,.bd-cols .bd-cda .bd-b1.sm{padding:5px 10px;font-size:12.5px}
.bd-totemp{display:flex;flex-wrap:wrap;align-items:center;gap:.35em .6em;margin:.5em 1.3em .3em;font-size:.95em;color:#16323f}.bd-totemp i{width:1px;height:1.3em;background:#c9d3d8;margin:0 .5em}.bd-totemp b{font-size:1.25em}.bd-totemp .bd-tvemp{font-size:.8em;padding:.1em .5em;border-radius:.3em;background:#eef3f6}
  .bd-cdluz{box-shadow:0 0 0 3px #f2b84b!important;transition:box-shadow .3s}
  .bd-cdq{font-size:11.5px;color:#41535d}.bd-cdq b{color:#16323f}
  .bd-cols .bd-cdcg{padding:6px 8px;gap:6px}.bd-cols .bd-cdcg small{font-size:11.5px}.bd-cdfoc .bd-fe{padding:6px 0}.bd-cdfoc .bd-fe p{font-size:12.5px;line-height:1.3}
  .bd-logins{margin-top:14px;padding:14px 16px}.bd-logins h2{margin:0 0 4px;font-size:17px}.bd-rl.pend{background:#fff8e6}.bd-logins select.bd-in{max-width:240px}
  .bd-cols.c5{grid-template-columns:repeat(5,minmax(250px,1fr));overflow-x:auto;padding-bottom:6px}.bd-col.focco .bd-colh i{background:#8a6d3b}.bd-col.focco{background:color-mix(in srgb,#f2a33a 7%,var(--surface2,#f1f4f6))}
  .bd-cdtag{font-size:11px;font-weight:700;color:#5d6e77;background:#eef2f5;border-radius:999px;padding:2px 8px;white-space:nowrap}.bd-cdh{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}
  .bd-cdfoc .bd-fe{border-top:1px solid var(--line);padding:8px 0;display:flex;flex-direction:column;gap:4px;align-items:flex-start}.bd-cdfoc .bd-fe p{margin:0;font-size:13px}.bd-cdfoc .bd-fe .bd-b1{margin-top:4px}
  .bd-cdag .bd-cdp{font-weight:700;margin:6px 0}.bd-cdag .bd-cdr{color:var(--muted)}.bd-cda{border-top:1px solid var(--line);margin-top:8px;padding-top:8px;display:flex;gap:8px}
  .bd-chs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.bd-ch{font-size:12px;font-weight:700;border-radius:999px;padding:3px 9px;background:#eef2f5;color:#41535d}.bd-ch.ok{background:#e3f4ea;color:#17694a}.bd-ch.warn{background:#fff1d6;color:#8a4a08}
  .bd-col.carregada .bd-colh i{background:var(--teal)}.bd-cd.carr{opacity:.92}
  .bd-col{background:color-mix(in srgb,var(--line) 45%,var(--ground,#eef2f4));border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:10px;min-width:0}
  .bd-colh{display:flex;align-items:center;gap:8px;padding:2px 4px}.bd-colh i{width:10px;height:10px;border-radius:50%;background:#9fb1bb}.bd-col.avaliacao .bd-colh i{background:#e9a24a}.bd-col.liberado .bd-colh i{background:#17694a}
  .bd-colh h2{margin:0;font-size:16px}.bd-colh span{margin-left:auto;font-weight:700;color:var(--muted)}.bd-col>.bd-sub{margin:0 4px}.bd-colvz{color:var(--muted);font-size:13px;text-align:center;padding:14px 0}
  .bd-cd{background:var(--surface);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;border:1px solid var(--line)}.bd-cd.atr{border:1.5px solid #c0392b;box-shadow:inset 4px 0 0 #c0392b}.bd-cd.hoje{box-shadow:inset 4px 0 0 #e9a24a}
  .bd-itdia{display:flex;flex-wrap:wrap;align-items:center;gap:.4em .8em;margin:.6em 1.3em 0;padding:.6em .9em;background:#eaf3ee;border:1px solid #b9d8c4;border-radius:.6em;font-size:.8em}.bd-itdia b{color:#1d5b36}.bd-itdia label{display:flex;align-items:center;gap:.35em;font-weight:600}.bd-itdia input,.bd-itdia select{font:inherit;padding:.25em .45em;border:1px solid #b9c7cf;border-radius:.4em}.bd-itdia button[disabled]{opacity:.45;cursor:default}.bd-itdn{flex-basis:100%;font-size:.85em;color:#4d5f68}body.bd-esc .bd-itdia{background:#1d2e25;border-color:#2f5a40}body.bd-esc .bd-itdia b{color:#9fd8b2}body.bd-esc .bd-itdn{color:#a9bccb}
  .bd-tvitt td.bd-compc{white-space:nowrap}.bd-tvitt td.bd-compc small{display:block;font-size:.72em;opacity:.75}.bd-tvitt td.bd-compc.lv{font-weight:800}.bd-tvitt td.bd-compc.f{color:#c0392b}
  .bd-tvtab.ag2 .agpeso small{display:block;margin-left:0!important;line-height:1.1}
  .bd-tvtab .psep-cc .psep-cb{white-space:normal;line-height:1.1}.bd-tvtab .psep-cc .psep-cb b{font-size:.78em;display:block;overflow-wrap:anywhere}.bd-tvtab .psep-cc .psep-cb.so{font-size:.78em}.bd-tvtab td.dem .cl2{font-size:.85em}
  .bd-itped{flex-basis:100%;display:flex;flex-wrap:wrap;gap:.4em 1.6em;padding-bottom:.45em;margin-bottom:.15em;border-bottom:1px dashed #b9d8c4}.bd-itped span{display:flex;flex-direction:column;line-height:1.2}.bd-itped small{font-size:.8em;color:#4d5f68;font-weight:600}.bd-itped b{font-size:1.15em;color:#163c52}.bd-itped .q b{color:#b35c00}body.bd-esc .bd-itped b{color:#e8f2f8}body.bd-esc .bd-itped .q b{color:#ffc27a}body.bd-esc .bd-itped small{color:#a9bccb}
  /* 17/12 14h49 ("a data ficou apagada por conta da cor e ficou tudo muito apertado"): campo branco com letra escura; cabeçalho quebra em duas linhas (título em cima, botões embaixo) */.bd-rkdia{display:flex;align-items:center;gap:.4em;padding:0 .7em;font-weight:600;font-size:.9em;color:#dce6ec;border-left:1px solid rgba(255,255,255,.35)}.bd-rkdia input{font:inherit;font-size:1em;font-weight:700;padding:.25em .45em;border-radius:4px;border:1px solid #b9c7cf;background:#fff;color:#163c52;color-scheme:light;min-width:9.5em}.bd-rkdia.on{background:#fff;color:#163c52}.bd-rkdia.on input{border-color:#163c52}.bd-rkh:has(.bd-rkdia){flex-wrap:wrap;row-gap:.6em}.bd-rkh:has(.bd-rkdia)>div:first-child{flex:1 1 100%}.bd-rkh:has(.bd-rkdia) .bd-rkf{flex:1 1 100%;flex-wrap:wrap;justify-content:flex-start}.bd-rkh:has(.bd-rkdia) .bd-rkx{position:absolute;top:.8em;right:1.3em}.bd-rkh:has(.bd-rkdia)>div:first-child{padding-right:3em}
  .bd-rkq{display:flex;align-items:center;gap:.35em;background:#fff;border-radius:4px;padding:0 .5em;border:1px solid #b9c7cf}.bd-rkq span{font-size:.85em;opacity:.7}.bd-rkq input{font:inherit;font-size:.95em;border:0;outline:0;background:transparent;color:#163c52;padding:.35em .1em;width:13em;color-scheme:light}.bd-rkq:focus-within{box-shadow:0 0 0 2px #7fb3d5}.bd-rk [data-b][hidden]{display:none!important}.bd-rkh{flex-wrap:wrap;row-gap:.6em}.bd-rkf{flex-wrap:wrap}
  .bd-sqwhy{margin:.2em 0 .8em;padding:.7em 1em;border-radius:.5em;background:#fff6d9;border:1px solid #f0d58a;color:#5a4300;font-weight:600}body.bd-esc .bd-sqwhy{background:#3a3118;border-color:#6b5a26;color:#f2dc9a}
  .bd-tvcgb.sem{color:#8a5a00;background:#fff3dc;border-color:#f0d58a;font-size:.72em;text-transform:uppercase;letter-spacing:.03em}
  /* 18/12 14h13 ("está muito espalhafatoso"): mais discreto — hoje azul-escuro do tamanho normal, faltam chegar só com o número em destaque; próximo dia cinza-azulado; outros claros */
  .bd-tvtab.ag2 tr.dia.d0 td{background:#163c52!important;color:#fff!important;padding:.4em .8em}.bd-tvtab.ag2 tr.dia.d0 .agdr{color:#bcd3e0}
  .bd-tvtab.ag2 tr.dia.d0 .agdk{display:inline-flex;flex-wrap:wrap;gap:0 1em;margin-left:1.2em;font-size:.78em;font-weight:600;letter-spacing:0;text-transform:none}.bd-tvtab.ag2 tr.dia.d0 .agdk span{color:#bcd3e0}.bd-tvtab.ag2 tr.dia.d0 .agdk b{color:#fff}
  .bd-tvtab.ag2 tr.dia.d0 .agdk .fc b{color:#ffc061}.bd-tvtab.ag2 tr.dia.d0 .agdk .ok{color:#a8dcb9}.bd-tvtab.ag2 tr.dia.d0 .agdk .fic{color:#f3b8b3}
  .bd-tvtab.ag2 tr.dia.d1 td{background:#c9d9e3!important;color:#163c52!important;padding:.4em .8em;border-top:6px solid #fff}.bd-tvtab.ag2 tr.dia.d1 .agdr{color:#3d5f73}
  .bd-tvtab.ag2 tr.dia.dn td{background:#eef2f5!important;color:#4d6b7c!important;font-size:.9em;padding:.32em .8em}.bd-tvtab.ag2 tr.dia.dn .agdr{color:#7b93a1}
  .bd-tvk span.fc b{color:#ffc061}
  .bd-cp{font:inherit;font-size:.78em;line-height:1;border:1px solid transparent;background:transparent;color:#5d7584;cursor:pointer;padding:.1em .25em;margin-left:.2em;border-radius:.3em;vertical-align:middle}.bd-cp:hover,.bd-cp:focus-visible{border-color:#b9c7cf;background:#f2f5f7;color:#163c52}.bd-tvith .bd-cp{color:#cfe1ec;font-size:.5em}.bd-tvith .bd-cp:hover{background:rgba(255,255,255,.12);color:#fff}body.bd-esc .bd-cp{color:#8fa6b5}
  .bd-lk.ok{color:#1d7a46}.bd-rko button{white-space:nowrap}
  .bd-sqit{display:flex;flex-direction:column;gap:2px;margin:6px 0 2px;padding:5px 8px;background:#fff6d9;border:1px solid #f0d58a;border-radius:6px;font-size:12px;color:#5a4300}.bd-sqit b{color:#3d2e00}body.bd-esc .bd-sqit,body.dark .bd-sqit{background:#3a3118;border-color:#6b5a26;color:#f2dc9a}body.bd-esc .bd-sqit b,body.dark .bd-sqit b{color:#fff0c2}
  .bd-cdh{display:flex;flex-direction:column;gap:1px;min-width:0}.bd-cdh b{font-size:15.5px;line-height:1.25;overflow-wrap:anywhere}.bd-cdh small{font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  /* 02/12/2026 · cartão da solicitação: carga com itens, ações separadas */
  .bd-cdcg{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#f1f6f9;border:1px solid #d9e5ec;border-radius:10px;padding:7px 9px}.bd-cdcg>div{min-width:0}.bd-cdcg>button{white-space:nowrap;flex-shrink:0}.bd-cdcg b{font-size:13.5px;color:#163c52;margin-right:6px}.bd-cdcg .bd-tvemp{display:inline;font-size:11px}.bd-cdcg small{display:block;font-size:12px;color:var(--muted);margin-top:1px}
  .bd-cd .bd-cda{border-top:1px solid var(--line);padding-top:8px;margin-top:2px;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
  .bd-cd{gap:7px;box-shadow:0 1px 2px rgba(22,60,82,.06)}.bd-cd:hover{border-color:#b9cfe4}
  .bd-totd{display:flex;gap:.4em;padding:.6em 1.3em 0;flex-wrap:wrap}.bd-totd button{font:inherit;font-size:.85em;font-weight:700;border:1px solid #c8d2d8;background:#fff;color:#163c52;border-radius:2em;padding:.25em .9em;cursor:pointer}.bd-totd button[aria-pressed=true]{background:#163c52;color:#fff;border-color:#163c52}
  .bd-tvit.fora{font-size:clamp(13px,1.05vw,17px)}.bd-tvit.fora .bd-tvitb{width:min(96vw,1100px)}
  .bd-cdp{font-size:13.5px;font-weight:700;color:var(--teal-strong,#163c52);font-variant-numeric:tabular-nums}.bd-cdi,.bd-cdo{font-size:12.5px;color:var(--muted)}.bd-cdo{font-style:italic}
  .bd-pis{display:flex;flex-wrap:wrap;gap:6px}.bd-pi{font-size:12.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:color-mix(in srgb,var(--line) 70%,transparent)}.bd-pi.crit{background:#fbe9e8;color:#8f1d19}.bd-pi.warn{background:#fff4e5;color:#7a4a06}.bd-pi.ok{background:#e3f1ea;color:#17694a}.bd-pi.info{background:#efe7fb;color:#5b3a99}
  .bd-cda{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:2px}.bd-acao{background:#fff4e5;border-radius:10px;padding:8px 10px;font-size:13px;color:#5a4208;display:flex;flex-direction:column;gap:4px}.bd-acao div{display:flex;gap:6px;align-items:center}
  .bd-lib{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}.bd-lib .bd-lb:nth-child(3){grid-column:1/-1}.bd-libb{display:flex;gap:8px;align-items:center;grid-column:1/-1}.bd-lib .bd-err{grid-column:1/-1}
  .bd-rls{list-style:none;margin:0;padding:0}.bd-rl{display:flex;align-items:center;gap:12px;padding:12px 4px;border-top:1px solid var(--line);flex-wrap:wrap}.bd-rl:first-child{border-top:0}.bd-rl.off{opacity:.6}
  .bd-av{width:40px;height:40px;border-radius:50%;background:#e3ecf1;color:#163c52;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
  .bd-rlt{flex:1;min-width:200px}.bd-rlt b{display:block}.bd-rlt small{display:block;font-size:12.5px;color:var(--muted)}.bd-rla{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.bd-tp2 .bd-lk{font-size:12.5px;padding:0}
  .bd-ajg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:10px 0 14px;max-width:760px}
  /* relatório */
  .bd-r2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.bd-r2>.card{margin:0 0 14px}
  .bd-rb{display:grid;grid-template-columns:170px 1fr 70px;align-items:center;gap:12px;margin:10px 0}.bd-rb span{font-size:14px}.bd-rbt{height:20px;background:color-mix(in srgb,var(--line) 70%,transparent);border-radius:6px;overflow:hidden}.bd-rbt i{display:block;height:100%;background:#163c52;border-radius:6px}.bd-rb b{text-align:right;font-variant-numeric:tabular-nums}
  .bd-nota{font-size:13.5px;background:#fff4e5;color:#7a4a06;border-radius:10px;padding:10px 12px;margin:8px 0 0}
  .bd-hrs{display:flex;align-items:flex-end;gap:8px;height:150px;margin-top:8px}.bd-hrs div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px}.bd-hrs i{width:100%;background:#9fb8c6;border-radius:6px 6px 0 0;min-height:2px}.bd-hrs i.pk{background:#163c52}.bd-hrs b{font-size:12px}.bd-hrs span{font-size:12px;color:var(--muted)}
  .bd-rt{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}.bd-rt th{font-size:12px;color:var(--muted);text-align:left;padding:8px}.bd-rt th.r,.bd-rt td.r{text-align:right}.bd-rt td{padding:8px;border-top:1px solid var(--line)}
  @media print{.side,header.top,.bottomnav,.mob-top,nav.tabs,.crumbs,.bd-np .bd-ta,.bd-tabs{display:none!important}.main{margin:0!important}.card,.bd-kpis>div{break-inside:avoid}}
  /* portaria (celular) */
  .bd-phero{background:var(--teal-strong,#163c52);color:#fff;border-radius:18px;padding:16px;margin:0 0 14px;display:flex;flex-direction:column;gap:12px}.bd-phero h1{margin:2px 0 0;font-size:26px;color:#fff}.bd-phero .bd-eb{color:rgba(255,255,255,.75)}
  .bd-pcnt{display:flex;gap:10px}.bd-pcnt div{flex:1;background:rgba(255,255,255,.1);border-radius:12px;padding:8px 10px}.bd-pcnt b{display:block;font-size:26px}.bd-pcnt span{font-size:13px;opacity:.8}
  .bd-pbig{font:inherit;font-size:19px;font-weight:700;min-height:62px;border-radius:14px;border:0;background:#fff;color:#163c52;display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer}.bd-pbig span{font-size:28px;line-height:1}
  .bd-psec h2{font-size:16px;margin:4px 0 8px;display:flex;gap:6px;align-items:center}.bd-psec h2 span{font-size:13px;background:var(--line);border-radius:999px;padding:1px 8px}
  .bd-pl2{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}.bd-pi2{display:flex;gap:10px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px;flex-wrap:wrap}
  .bd-pi2.atr{box-shadow:inset 4px 0 0 #c0392b}.bd-pi2.fim{background:color-mix(in srgb,var(--ok) 9%,var(--surface))}.bd-pi2.des{opacity:.6}
  .bd-po{width:38px;height:38px;border-radius:10px;background:#e3ecf1;color:#163c52;font-weight:700;font-size:17px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}.bd-pt2{flex:1;min-width:170px}.bd-pt2 b{display:block;font-size:16px}.bd-pt2 small{display:block;font-size:12.5px;color:var(--muted)}.bd-pa{display:flex;gap:4px;align-items:center}
  .bd-pcard{background:var(--surface);border-radius:18px;padding:14px 16px;border:1px solid var(--line)}.bd-ph{display:flex;flex-direction:column;align-items:flex-start;gap:2px;margin-bottom:10px}.bd-ph h1{margin:0;font-size:22px}.bd-ph .bd-lk{padding:4px 0}
  .bd-form.cel .bd-f2{grid-template-columns:1fr 1fr}.bd-form.cel .bd-facts{position:sticky;bottom:0;background:var(--surface);padding:10px 0 4px}.bd-form.cel .bd-facts .bd-b1{flex:1;min-height:56px;font-size:18px}
  .bd-pf{background:var(--surface);border-radius:18px;padding:24px 18px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;border:1px solid var(--line)}.bd-pfok{width:72px;height:72px;border-radius:50%;background:#e3f1ea;color:#17694a;font-size:40px;display:flex;align-items:center;justify-content:center}
  .bd-pf h1{margin:0;font-size:24px}.bd-pfn{margin:0;font-size:16px}.bd-pfn b{font-size:22px}.bd-pf dl{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;margin:6px 0;text-align:left;width:100%}.bd-pf dt{font-size:12px;color:var(--muted)}.bd-pf dd{margin:0;font-weight:700}.bd-pf .bd-b1{width:100%}
  /* TV */
  @media (min-width:901px){body.bd-side-on nav.tabs[aria-label="Diário de bordo"]{display:none}}
  body.bd-tvon .side,body.bd-tvon header.top,body.bd-tvon .bottomnav,body.bd-tvon nav.tabs,body.bd-tvon .mob-top,body.bd-tvon .crumbs{display:none!important}body.bd-tvon .content{padding:0!important;max-width:none!important}body.bd-tvon .main{margin:0!important}
  .bd-tvat{position:absolute;right:.7em;bottom:.2em;font-size:.62em;line-height:1;color:#8a9aa3;pointer-events:none;font-variant-numeric:tabular-nums;z-index:2}.bd-tvat .velho{color:#b7791f;font-weight:700}.bd-tvf{padding-bottom:1.15em!important}
  .bd-tv{position:relative;font-size:clamp(9px,.9vw,22px);background:#fff;color:#1d2b33;display:flex;flex-direction:column;border-radius:14px;overflow:hidden;border:1px solid var(--line)}.bd-tv.so{border-radius:0;border:0;min-height:100vh;font-size:1vw}
  .bd-tvh{display:flex;align-items:center;gap:1.2em;background:#163c52;color:#fff;padding:1.4em 1.4em 0;flex-wrap:nowrap;min-width:0}.bd-tvlogo img{height:2.4em;display:block;margin-bottom:.8em;white-space:nowrap;flex:none}
  .bd-tvt{display:flex;gap:.4em;align-self:flex-end}.bd-tvt button{white-space:nowrap;flex:none;font:inherit;font-size:1.5em;padding:.45em 1.1em;border:0;border-radius:.4em .4em 0 0;background:rgba(255,255,255,.12);color:#fff;cursor:pointer}.bd-tvt button[aria-pressed=true]{background:#fff;color:#163c52;font-weight:700}
  .bd-tvd{font-size:1.2em;opacity:.75;margin-bottom:.8em}.bd-tvk{display:flex;gap:1.1em;margin-left:auto;font-size:1.15em;flex-wrap:nowrap;white-space:nowrap;margin-bottom:.8em;min-width:0;overflow:hidden}.bd-tvh>*{flex-shrink:0}.bd-tvh>.bd-tvk{flex-shrink:1}.bd-tvc{font-size:2.4em;font-weight:700;font-variant-numeric:tabular-nums;margin-bottom:.3em}
  .bd-tvfs{font:inherit;font-size:1em;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;border-radius:.4em;padding:.4em .8em;cursor:pointer;margin-bottom:.8em}
  .bd-tvb{flex:1;padding:1em 1.4em 0}.bd-tvvz{font-size:2em;color:#5d6e77;text-align:center;padding:3em 0}
  .bd-tvtab{width:100%;border-collapse:collapse;font-size:1.15em;font-variant-numeric:tabular-nums}.bd-tvtab.fixa{table-layout:fixed}.bd-tvtab.fixa th,.bd-tvtab.fixa td{overflow:hidden;text-overflow:ellipsis}.bd-tvtab.fixa thead th{white-space:normal;line-height:1.1}.bd-tvtab th,.bd-tvtab td{border:1px solid #c9d4da;padding:.42em .6em;text-align:center;white-space:nowrap}.bd-tvtab .l{text-align:left}.bd-tvtab .b{font-weight:700}
  .bd-tvtab thead tr{background:#163c52;color:#fff;font-size:.85em}.bd-tvtab tr.fim{background:#c9ecd6}.bd-tvtab tr.des{background:#d5dadd;color:#6b7a83}.bd-tvtab tr.al{background:#fbe9e8;box-shadow:inset .5em 0 0 #8f1d19}
  .bd-tvtab td.pend{background:#e64640;color:#fff;font-weight:700}.bd-tvtab td.atr{background:#8f1d19;color:#fff;font-weight:700}.bd-tvtab td.nx{color:#9fb1bb}.bd-tvtab .qb,.mt-tab .qb{white-space:normal!important;overflow-wrap:anywhere;text-overflow:clip!important;line-height:1.1}.bd-tvtab td.dem{color:#8f1d19;font-weight:700}.bd-tvtab td.demsem{color:#8f1d19;font-weight:700;font-style:italic}.bd-tvtab .pl{letter-spacing:.05em}
  /* 03/12/2026 ("tem que padronizar as fontes"): TV do diário com 3 tamanhos fixos.
     1) 1em negrito: Nº, placa, tipo · 2) .9em: motorista, horários e etapas, carga · 3) .8em em até 2 linhas: cliente, representante, veículo, motivo */
  .bd-tvtab.pad td{font-size:1em;line-height:1.15;vertical-align:middle}
  .bd-tvtab.pad td .cl2{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:normal;overflow-wrap:break-word}
  .bd-tvtab.pad td.mo{font-size:.8em;white-space:normal}.bd-tvtab.pad td.tx.vc{font-size:.7em}.bd-tvtab.pad td.pl{font-size:.9em;white-space:normal;letter-spacing:.02em;padding-left:.2em;padding-right:.2em}.bd-tvtab.pad td.tvtp{font-size:.9em;white-space:normal}
  .bd-tvtab.pad td.tx{font-size:.8em;font-weight:600;white-space:normal;text-overflow:clip}.bd-tvtab.pad td.tx.dem,.bd-tvtab.pad td.tx.demsem{font-weight:700}
  .bd-tvtab.pad td.ch2,.bd-tvtab.pad td.tet{font-size:.9em;font-weight:600;padding-left:.15em;padding-right:.15em;text-overflow:clip}
  .bd-tvtab.pad td.ch2 b{font-size:1em;font-weight:600}.bd-tvtab.pad td.ch2 small{font-size:.72em}
  .bd-tvtab.pad td.tet.pend,.bd-tvtab.pad td.tet.atr,.bd-tvtab.pad td.tet.pern{font-size:.9em;font-weight:800;letter-spacing:0}
  .bd-tvtab.pad td.ag2l b{font-size:.8em}.bd-tvtab.pad td.ag2l small{font-size:.65em}
  .bd-tvtab.pad td.cg .bd-tvcgb{font-size:.8em;padding:.08em .25em;letter-spacing:-.01em;text-overflow:clip}.bd-tvtab.pad td.cg .bd-tvemp{font-size:.6em}
  .bd-tvtab.pad td.bd-cl1 .bd-clm{font-size:.85em}
  .bd-tvtab tbody tr.tvq,.bd-mc.tvq{display:none}.bd-tvadd{font:inherit;font-size:.8em;font-weight:700;color:#1f5f99;background:#fff;border:1px dashed #9fb8cc;border-radius:.4em;padding:.1em .45em;cursor:pointer}.bd-tvadd:hover{background:#eef5fb;border-style:solid}.bd-tvpd{color:#8a4a08;font-style:italic}.bd-ibtab tr.foi td{color:#7d8c94;background:#f4f7f5}.bd-ibfoi{display:block;font-size:.8em;color:#17694a;font-weight:600}.bd-totv{margin-top:-.3em}.bd-totv button[aria-pressed="true"]{background:#17694a;border-color:#17694a}.bd-ninfo{display:block;margin-top:4px;font-size:12.5px;color:#1f5f99;font-weight:600}
  /* TV no celular (cartões) */
  .bd-mcs{display:flex;flex-direction:column;gap:10px;padding:10px}
  .bd-mc{text-align:left;border:1px solid #d5dfe5;border-radius:14px;background:#fff;padding:12px;font-size:14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 1px 2px rgba(22,60,82,.06)}
  .bd-mc.al{border-left:6px solid #8f1d19;background:#fdf3f2}.bd-mc.fim{background:#eaf7ef;border-color:#bfe3cc}.bd-mc.des{background:#eef1f3;color:#6b7a83}.bd-mc.pn{background:#eef0f2}.bd-mc.prio{box-shadow:inset 6px 0 0 #f2a33a}
  .bd-mc header{display:flex;align-items:center;gap:10px}.bd-mc .mcn{flex:none;width:34px;height:34px;border-radius:50%;background:#163c52;color:#fff;display:grid;place-items:center;font-weight:800;font-size:16px}
  .bd-mc .mch{flex:1;min-width:0;display:flex;flex-direction:column}.bd-mc .mch b{font-size:16px;line-height:1.2;overflow-wrap:anywhere}.bd-mc .mch small{color:#5d6e77;font-size:12.5px}
  .mcs{flex:none;font-weight:800;font-size:13px;border-radius:999px;padding:5px 10px;white-space:nowrap}.mcs.pend{background:#e64640;color:#fff}.mcs.atr{background:#8f1d19;color:#fff}.mcs.ok{background:#17694a;color:#fff}.mcs.mut{background:#d5dadd;color:#41535d}.mcs.pn{background:#6b7780;color:#fff}
  .bd-mc .mcl{display:flex;flex-direction:row;flex-wrap:nowrap;justify-content:flex-start;align-items:center;gap:8px;font-weight:600;min-width:0}.bd-mc .mcl .bd-clm{flex:none}.bd-mc .mcl>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bd-mc .mcl .bd-tvcgb{margin-left:auto;font-size:13px}
  .bd-mc .mci{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:#41535d}.bd-mc .mci .ag.agendado{color:#17694a;font-weight:700}.bd-mc .mci .ag.sem{color:#8a4a08;font-weight:700}.bd-mc .mci .ag.antecipado{color:#5b3a99;font-weight:700}.bd-mc .mci .ag.atrasado{color:#8f1d19;font-weight:700}
  .bd-mc .mce{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.bd-mc .mce>div{border:1px solid #dfe7ec;border-radius:10px;padding:5px 4px;text-align:center;display:flex;flex-direction:column;gap:2px;font-weight:700;font-size:14px;min-height:46px;justify-content:center}
  .bd-mc .mce small{font-size:10.5px;font-weight:600;color:#6b7780;text-transform:none}.bd-mc .mce .ok{background:#eaf7ef;border-color:#bfe3cc}.bd-mc .mce .pend{background:#e64640;color:#fff;border-color:#e64640}.bd-mc .mce .atr{background:#8f1d19;color:#fff;border-color:#8f1d19}.bd-mc .mce .pend small,.bd-mc .mce .atr small{color:#fde}
  .bd-mc .mce .bd-tvet{font:inherit;color:inherit;background:none;border:0;padding:4px 0;width:100%;cursor:pointer;min-height:28px}
  .bd-mc .mcd{font-size:13px;font-weight:700;color:#8f1d19}.bd-mc .mcd.add .bd-tvdm{color:#1f5f99;font-weight:600}
  @media (max-width:759px){
    .bd-tv{font-size:13px;border-radius:0;border:0}.bd-tvh{flex-wrap:wrap;gap:6px 10px;padding:10px 10px 0}.bd-tvlogo img{height:26px;margin-bottom:0}
    .bd-tvd{display:none}.bd-tvk{order:5;width:100%;margin:0;gap:12px;font-size:12.5px;flex-wrap:wrap;white-space:normal;overflow:visible;padding-bottom:6px}.bd-tvc{margin-left:auto;font-size:22px!important}.bd-tvfs{display:none}
    .bd-tvt{order:6;width:100%}.bd-tvt button{font-size:15px;padding:8px 12px;flex:1}
    .bd-tvf{padding:10px;gap:8px;font-size:13px}.bd-tvf>span:not(.r){display:none}.bd-tvf .r{display:flex;flex-wrap:wrap;gap:8px;width:100%}.bd-tvf .r .bd-tvcong{flex:1 1 auto}
    .bd-tvqb{margin:8px 10px 0;font-size:15px}.bd-tvf .tvtx,.bd-tvf .tvcg{display:none}
    .bd-tvtab.ag2 th:nth-child(3),.bd-tvtab.ag2 td:nth-child(3),.bd-tvtab.ag2 th:nth-child(4),.bd-tvtab.ag2 td:nth-child(4),.bd-tvtab.ag2 th:nth-child(5),.bd-tvtab.ag2 td:nth-child(5){display:none}
    .bd-tvb{overflow-x:auto}.bd-tvit .bd-tvitb{width:96vw;max-width:96vw}
    .bd-tvtab.ag2 colgroup{display:none}.bd-tvtab.fixa.ag2{table-layout:auto;font-size:13px!important}.bd-tvtab.ag2 td,.bd-tvtab.ag2 th{white-space:normal}
  }.bd-tvtab td.ag2l small.agfe{font-weight:600;opacity:.75}
  .bd-tvdm{font:inherit;color:inherit;text-align:left;background:none;border:0;padding:0;margin:0;width:100%;cursor:pointer;display:block}.bd-tvdm:hover .cl2,.bd-tvdm:hover{text-decoration:underline}
  .bd-tvdm .dmadd{color:#8aa0ab;font-weight:600;font-size:.95em}.bd-tvdm:hover .dmadd{color:#1f5f99}
  .bd-tvqb{display:flex;align-items:center;gap:.6em;margin:.5em 0 .2em;padding:.45em .7em;background:#fff;border:2px solid #1f5f99;border-radius:.6em;font-size:1.1em}
  .bd-tvqb input{flex:1;min-width:0;font:inherit;border:0;outline:0;background:transparent;color:#16323f}.bd-tvqb #bd-tvqn{font-weight:700;color:#1f5f99;white-space:nowrap}
  .bd-tvqb button{font:inherit;font-size:.85em;font-weight:700;border:1px solid #c9d4da;background:#f3f6f8;border-radius:.4em;padding:.2em .6em;cursor:pointer}
  .bd-tvqe{display:inline-flex;gap:0;white-space:nowrap}.bd-tvqb .bd-tvqe button{border-radius:0;margin-left:-1px}.bd-tvqb .bd-tvqe button:first-child{border-radius:.4em 0 0 .4em;margin-left:0}.bd-tvqb .bd-tvqe button:last-child{border-radius:0 .4em .4em 0}
  .bd-tvqb .bd-tvqe button[aria-pressed="true"]{background:#1f5f99;border-color:#1f5f99;color:#fff}
  .bd-tvqb .bd-tvqp[aria-pressed="true"]{background:#c99a3a;border-color:#c99a3a;color:#fff}
  .agdn{display:inline-block;margin-left:.35em;padding:.08em .4em;border-radius:.35em;background:#163c52;color:#fff;font-size:.72em;font-weight:800;vertical-align:middle}
  .bd-tvtab td.bd-cl1>div{display:flex;align-items:center;gap:.35em;min-width:0}.bd-tvtab td.bd-cl1 span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .bd-clm{flex:none;font:inherit;font-size:.78em;font-weight:800;line-height:1.2;color:#1f5f99;background:#e8f0f8;border:1px solid #b9cfe4;border-radius:1em;padding:.08em .5em;cursor:pointer}.bd-clm:hover{background:#d6e6f5}
  .bd-tvtab td.ent small.chm{display:block;font-size:.68em;font-weight:700;color:#6b7780;white-space:normal}
  .bd-tvclb{max-width:640px}.bd-tvcl{margin:.6em 0;padding-left:1.6em;font-size:1.1em;line-height:1.5}.bd-tvcl li{padding:.15em 0;border-bottom:1px solid #e3e9ed}
  .bd-tvtab.fixa td.ag2l,.bd-tvtab.fixa td.ch2{white-space:normal;text-overflow:clip;line-height:1.05;padding-left:.2em;padding-right:.2em}.bd-tvtab td.ag2l b,.bd-tvtab td.ch2 b{display:block;font-size:.86em;white-space:nowrap}.bd-tvtab td.ag2l small,.bd-tvtab td.ch2 small{display:block;font-size:.68em;font-weight:700;opacity:.85;white-space:nowrap}.bd-tvtab td.ag.agendado{color:#17694a}
  .bd-tvtab td.ag.antecipado{background:#efe7fb;color:#5b3a99;font-weight:700}.bd-tvtab td.ag.sem{color:#8a4a08;font-weight:700}.bd-tvtab td.ag.atrasado{color:#8f1d19;font-weight:700}
  .bd-tvtab tr.dia td{background:#e3ecf1;color:#163c52;font-weight:700;font-size:1.05em}.bd-tvtab tr.fatr{background:#fdecd6}.bd-tvtab td.okt{color:#17694a;font-weight:700}.bd-tvtab td.st.ok{color:#17694a;font-weight:700}.bd-tvtab td.st.fat{color:#8a4a08;font-weight:700}.bd-tvtab td.st.mut,.bd-tvtab td.mut{color:#5d6e77}.bd-tvtab td.st.atr{background:#8f1d19;color:#fff}
  .bd-tvmais{font-size:1em;color:#5d6e77;margin:.5em 0 0}.bd-tvf .bd-tvmais{color:#8a5a12;font-weight:700;white-space:nowrap;margin:0;flex:none}
  @media (min-width:760px){footer.bd-tvf{flex-wrap:nowrap;gap:1em;padding:.35em 1.4em;font-size:.85em;white-space:nowrap;overflow:hidden}footer.bd-tvf .lg{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}footer.bd-tvf .r{flex:none;display:flex;align-items:center;flex-wrap:nowrap}.bd-tvf .bd-tvcong{margin-left:.5em;padding:.1em .7em}.bd-tvf .tvtx{margin-left:.6em}}
  .bd-tvf{display:flex;gap:2em;align-items:center;padding:.7em 1.4em;font-size:1.05em;color:#5d6e77;flex-wrap:wrap}.bd-tvf i{display:inline-block;width:1em;height:1em;vertical-align:-.15em;margin-right:.4em;border:1px solid rgba(0,0,0,.08)}.bd-tvf .r{margin-left:auto}
  @media (max-width:900px){.bd-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.bd-cols,.bd-r2,.bd-ng,.bd-ng.r,.bd-ajg{grid-template-columns:minmax(0,1fr)}.bd-fl{grid-template-columns:1fr}.bd-busca{margin-left:0;width:100%}.bd-busca input{width:100%}.bd-rb{grid-template-columns:120px 1fr 56px}}
  @media (max-width:520px){.bd-f2{grid-template-columns:1fr}.bd-form.cel .bd-f2{grid-template-columns:1fr}}
  
  @media (min-width:1000px){.bd-ptl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 22px;align-items:start}.bd-ptl>.bd-phero{grid-column:1/-1;flex-direction:row;align-items:center;flex-wrap:wrap}.bd-ptl>.bd-phero>*{flex:1 1 auto}.bd-ptl>.bd-phero .bd-pbig{flex:0 0 320px}
    .cv-appc .bd-pcard,.cv-appc .bd-pf{max-width:820px;margin-left:auto;margin-right:auto}}

  .bd-f4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}@media (max-width:560px){.bd-f4{grid-template-columns:1fr 1fr}}

  .bd-repsel{display:flex;align-items:center;gap:12px;border:2px solid var(--teal-strong,#163c52);border-radius:12px;padding:10px 12px;background:var(--teal-tint,#eaf3f6)}.bd-rst{flex:1;min-width:0}.bd-rst b{display:block}.bd-rst small{color:var(--muted);font-size:12px}.bd-repsel .bd-rdot{flex:none;width:16px;height:16px;border-radius:50%;border:5px solid var(--teal-strong,#163c52);background:#fff}

  .bd-obs{display:block;color:#8a5a12!important;font-style:italic;max-width:340px;white-space:normal}

  .bd-tv.mt .mt-h{font-size:2em;margin:0 0 .35em;white-space:nowrap}
  .mt-tab{width:100%;border-collapse:collapse;table-layout:fixed;font-size:1.9em;font-variant-numeric:tabular-nums}.mt-tab th{background:#163c52;color:#fff;font-size:.5em;font-weight:600;padding:.5em;text-align:left}
  .mt-tab td{border-bottom:2px solid #dde4e8;padding:.35em .5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}.mt-n{font-weight:800;text-align:center;color:#163c52}
  .mt-plc{display:inline-block;border:.08em solid #1d2b33;border-top:.28em solid #2647a5;border-radius:.18em;padding:0 .3em;font-weight:800;letter-spacing:.06em;background:#fff}
  .mt-nm{font-weight:700}.mt-st b{display:block;font-size:.85em}.mt-ps{display:flex;gap:.35em;margin-top:.15em}.mt-p{font-size:.42em;padding:.2em .6em;border-radius:1em;background:#eef2f4;color:#7a8a93;font-weight:700}
  .mt-p.ok{background:#c9ecd6;color:#17694a}.mt-p.ag{background:#163c52;color:#fff}.mt-t{font-size:.7em;color:#33464f}.mt-t small{display:block;font-size:.75em;color:#7a8a93}
  .mt-tab tr.fim{background:#c9ecd6}.mt-tab tr.fim .mt-st b{color:#17694a}
  @keyframes mtpisca{0%,100%{background:#fff3c4}50%{background:#ffe27a}}.mt-tab tr.novo{animation:mtpisca 1.6s ease-in-out infinite}
  @media (prefers-reduced-motion:reduce){.mt-tab tr.novo{animation:none;background:#fff3c4}}
  .mt-vz{font-size:2.4em;text-align:center;color:#5d6e77;margin:3em 0}

  /* 27/11/2026 · "mais visual, tem que chamar atenção, pode ficar piscando" */
  .mt-st b.mt-bd{display:inline-block}.mt-p{font-size:.5em!important}
  .mt-bd{display:inline-block;padding:.08em .5em;border-radius:.3em;font-size:.82em!important;color:#fff}
  .mt-bd.m-ag{background:#5a6b75}.mt-bd.m-cham{background:#d4a000;color:#1d2b33;animation:mtnv 1s steps(2,end) infinite}.mt-bd.m-carr{background:#1f5f99}.mt-tab tr.chm{background:#fff6cc}
  .mt-pd{font-size:.75em;font-weight:800;white-space:normal!important;line-height:1.1}.mt-pd.ok{color:#17694a}.mt-pd.rep{color:#a35a00}.mt-pd.fab{color:#7a3fa0}.mt-cham.ent{background:#d4a000;color:#1d2b33;animation:mtchent 1s steps(2,end) infinite}@keyframes mtchent{50%{background:#ffd84d}}
  .bd-pxc,.bd-pdc{min-width:190px}
  /* 30/11/2026 · "tem que fazer parte da tela": a fila do dia cabe na largura do computador, sem rolar para o lado (Pedido e ⋯ à vista) */
  @media (min-width:1100px){ #view .bd-tab{min-width:0;font-size:13.5px} #view .bd-tab th{padding:8px 5px;white-space:normal;line-height:1.15} #view .bd-tab td{padding:8px 5px}
    #view .bd-pxc,#view .bd-pdc{min-width:0} #view .bd-px{min-height:36px;padding:0 10px;font-size:12.5px;white-space:normal;text-align:center;line-height:1.15}
    #view .bd-seg2{min-width:0;flex-direction:column}#view .bd-seg2 button{min-height:30px;padding:0 10px;font-size:12px;white-space:nowrap}#view .bd-seg2 button+button{border-left:0;border-top:1.5px solid var(--line)}
    #view .bd-et button{min-width:52px;padding:0 6px;font-size:12.5px}
    #view .bd-mnb{min-width:38px;min-height:38px} }.bd-etn{display:block;font-weight:700;line-height:1.1}.bd-ett{display:block;font-size:11.5px;line-height:1.1;opacity:.9}.bd-mnc{width:1%}
  .bd-px{font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;border:1.5px solid var(--line);border-radius:999px;background:var(--surface);color:var(--teal-strong,#143F54);font-size:13px;font-weight:600;padding:0 14px;cursor:pointer;white-space:nowrap}.bd-px:hover{border-color:var(--teal,#1B5C7A);background:var(--teal-wash,#EEF4F6)}.bd-px.ent{color:#1F5F99;border-color:#9DBCDC}
  .bd-pxu{display:block;font:inherit;font-size:11.5px;font-weight:600;color:#8A6326;background:none;border:0;padding:3px 0 0;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
  .bd-pxs{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:10px;background:var(--teal-tint,#E3ECF0);color:#143F54;font-size:13px;font-weight:700;padding:0 10px;white-space:nowrap}
  .bd-pxf{font-size:13px;color:var(--muted);font-weight:600;white-space:nowrap}.bd-pxf.ok{color:#3F7D5C}
  .bd-seg2{display:flex;border:1.5px solid var(--line);border-radius:10px;overflow:hidden;min-width:190px}.bd-seg2 button{font:inherit;flex:1;min-height:42px;border:0;background:var(--surface);color:inherit;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap;padding:0 8px}
  .bd-seg2 button+button{border-left:1.5px solid var(--line)}.bd-seg2 .ok[aria-pressed=true]{background:#E2EEE6;color:#3F7D5C;font-weight:800}.bd-seg2 .rep[aria-pressed=true]{background:#F5ECD6;color:#8A6326;font-weight:800}
  .bd-mn{position:relative}.bd-mnb{font:inherit;min-width:44px;min-height:44px;border:1.5px solid var(--line);border-radius:10px;background:var(--surface);color:inherit;font-size:20px;line-height:1;cursor:pointer}.bd-mnb.crit{background:#A2453D;border-color:#A2453D;color:#fff}
  .bd-mnl{position:fixed;visibility:hidden;right:0;top:calc(100% + 4px);z-index:400;min-width:220px;background:var(--surface);border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 24px rgba(20,63,84,.18);padding:6px;display:flex;flex-direction:column}
  .bd-mnl button{font:inherit;text-align:left;min-height:42px;border:0;border-radius:8px;background:none;color:inherit;font-size:14px;padding:0 12px;cursor:pointer}.bd-mnl button:hover{background:var(--teal-wash,#EEF4F6)}.bd-mnl button.crit{color:#A2453D;font-weight:700}
  .bd-pbus{display:flex;margin:0 0 12px}.bd-pbus input{font:inherit;width:100%;min-height:46px;border:1.5px solid var(--line);border-radius:12px;padding:0 14px;font-size:15px;background:var(--surface);color:inherit}
  .bd-pgr{margin:0 0 6px;font-size:13px;font-weight:700;color:#8A6326}
  .bd-pl3{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}
  .bd-r3{display:grid;grid-template-columns:auto auto minmax(0,1fr);grid-template-areas:"o p m" "s s s" "a a a";gap:8px 10px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:10px 12px}
  .bd-r3>.bd-po{grid-area:o}.bd-r3>.bd-pl,.bd-r3>span:nth-child(2){grid-area:p}.bd-r3m{grid-area:m;display:flex;flex-direction:column;min-width:0}.bd-r3m small,.bd-r3s small{display:block;font-size:12px;color:var(--muted)}
  .bd-r3s{grid-area:s;display:flex;flex-direction:column;gap:2px;align-items:flex-start}.bd-r3a{grid-area:a;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
  .bd-r3.cham{background:#FBF4E3;border-color:#D2A857}.bd-r3.atr{box-shadow:inset 4px 0 0 #c0392b}.bd-r3.sai{background:color-mix(in srgb,var(--ok) 7%,var(--surface))}.bd-r3.des{opacity:.6}
  .bd-st3{display:inline-block;font-size:13px;font-weight:800;color:#fff;background:#5a6b75;border-radius:8px;padding:5px 10px}.bd-st3.cham{background:#D2A857;color:#1A1A1A}.bd-st3.carr{background:#1F5F99}.bd-st3.atr{background:#A2453D}
  .bd-ab1,.bd-ab0{font:inherit;flex:1;min-height:56px;border:0;border-radius:12px;background:#143F54;color:#fff;font-size:18px;font-weight:800;cursor:pointer;padding:0 18px}.bd-ab1.ok{background:#3F7D5C}
  .bd-ab0{min-height:48px;background:var(--surface);color:inherit;border:1.5px solid var(--line);font-size:15px;font-weight:700}.bd-ab0.sm{flex:0 0 auto;font-size:13px;font-weight:600}
  .bd-pwide{display:grid;grid-template-columns:400px minmax(0,1fr);gap:20px;align-items:start}.bd-pwl{position:sticky;top:64px;display:flex;flex-direction:column;gap:10px}
  .bd-pwh{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:12px}.bd-pwh h1{margin:0;font-size:24px}.bd-pwh .bd-eb{margin:0}.bd-pwh .bd-pbus{flex:1 1 220px;margin:0}
  .bd-pok{display:flex;gap:12px;align-items:center;background:#E2EEE6;color:#3F7D5C;border-radius:12px;padding:10px 14px}.bd-pok>span{font-size:22px;font-weight:800}.bd-pok small{display:block;color:#33464f;font-size:12.5px}
  .bd-psec.chm{background:#F5ECD6;border:2px solid #D2A857;border-radius:14px;padding:10px 12px;margin-bottom:12px}.bd-psec.chm h2{color:#8A6326}.bd-psec.chm .bd-pl3{margin:0}
  @media (min-width:900px){.bd-r3{grid-template-columns:48px 140px minmax(0,1fr) 230px 300px;grid-template-areas:"o p m s a";padding:12px 16px}.bd-r3a{justify-content:flex-end;flex-wrap:nowrap}.bd-r3.sai{padding:8px 16px}}
  /* 28/11/2026 (foto "ficou ruim"): portaria numa coluna só, lista na largura toda; nada se sobrepõe */
  .bd-ptl{grid-template-columns:minmax(0,1fr)!important;max-width:1180px;margin:0 auto}.bd-ptl>.bd-pbus{margin:0 0 12px}
  .bd-r3>.bd-pl{justify-self:start}.bd-r3m b{overflow-wrap:anywhere}.bd-r3s .bd-st3{white-space:nowrap}
  @media (min-width:900px){.bd-r3{grid-template-columns:48px 130px minmax(160px,1fr) minmax(200px,auto) auto!important}.bd-r3a{flex-wrap:nowrap}.bd-ab1,.bd-ab0{flex:0 0 auto;min-width:140px}.bd-ab0.sm{min-width:0}}
  @media (min-width:1100px){.bd-pwide .bd-r3{grid-template-columns:44px 120px minmax(0,1fr) 230px;grid-template-areas:"o p m a" "o p s a";padding:10px 14px}.bd-pwide .bd-r3s{flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px 8px}.bd-pwide .bd-r3a{justify-content:flex-end}}
  .bd-foc{display:block;font-size:11.5px;color:var(--muted)}.bd-foc.ok{color:var(--ok);font-weight:600}.bd-focb{margin-top:4px;border:1px solid var(--ok);background:color-mix(in srgb,var(--ok) 10%,transparent);color:var(--ok);font:600 12px inherit;border-radius:8px;padding:3px 8px;cursor:pointer}.bd-robo{margin:4px 0 0}
  .bd-pi.ant{background:#E6F0F8;color:#1F5F99;font-weight:700}.bd-pi.rg{background:#FFF3DC;color:#8A5A00;font-weight:700}.bd-antb.rg{color:#8A5A00;background:#FFF3DC}.bd-antb.ft{color:#0f6b3a;background:#dff3e7}.bd-antb.ft.par{color:#2c6a8a;background:#e3f0f7}/* 17/12: era .sp, nome já usado pela tela dividida → virava uma bola roxa na tela inteira */.bd-antb.bd-sepsel{color:#5b3d8f;background:#efe7fb}body.bd-esc .bd-antb.ft{color:#9fe0b8;background:#1d3a2a}body.bd-esc .bd-antb.bd-sepsel{color:#d3c2f3;background:#2f2643}.bd-ag.ant{background:#E6F0F8;color:#1F5F99}body .bd-tvtab td.ag.ant{color:#1F5F99}body .bd-tvtab td.ag.ant b{color:#1F5F99}.bd-antbt{margin-left:6px}
  .bd-antb{display:inline-block;margin-right:.4em;font-size:.62em;font-weight:800;color:#1F5F99;background:#E6F0F8;border-radius:999px;padding:.1em .6em;vertical-align:middle;white-space:nowrap}
  .bd-ficou{display:inline-block;margin-left:6px;font-size:11px;font-weight:700;color:#8a4a08;background:#fdecd6;border-radius:999px;padding:1px 8px}.bd-cham.on{color:#8a5a00;font-weight:700}.bd-ent{color:#1f5f99;font-weight:700}.bd-ped.ok{color:#17694a;font-weight:700}.bd-ped.rep{color:#a35a00;font-weight:700}
  .bd-psec.chm h2{color:#8a5a00}.bd-pchm{color:#8a5a00!important;font-weight:700}
  .mt-bd.s-mix{background:#5a6b75}.mt-bd.s-fat{background:#c77a12}.mt-bd.s-carr{background:#1f5f99}.mt-bd.s-fim{background:#6b4e9b}
  .mt-bd.lib{background:#12804f;animation:mtlib 1.2s linear infinite}
  @keyframes mtlib{0%,49%{background:#12804f;color:#fff}50%,100%{background:#ffd400;color:#1d2b33}}
  .mt-tab tr.fim{background:#bdf0cf!important;animation:mtfim 1.2s ease-in-out infinite}@keyframes mtfim{0%,100%{background:#bdf0cf}50%{background:#7fe0a3}}
  .mt-novo{display:inline-block;margin-left:.4em;font-style:normal;font-size:.42em;font-weight:800;background:#ffd400;color:#1d2b33;padding:.2em .6em;border-radius:1em;vertical-align:middle;animation:mtnv .8s steps(2,end) infinite}@keyframes mtnv{50%{opacity:.15}}
  .mt-tab tr.novo{animation:mtpisca2 .9s ease-in-out infinite}@keyframes mtpisca2{0%,100%{background:#fff3c4}50%{background:#ffd84d}}
  .mt-t.dem{color:#b3261e;font-weight:800}.mt-t.dem small{color:#b3261e;animation:mtnv 1s steps(2,end) infinite}
  .mt-cham{display:flex;align-items:center;gap:1em;flex-wrap:wrap;margin:.6em 1.4em 0;padding:.5em 1em;border-radius:.5em;font-size:2.1em;font-weight:800;color:#fff;background:#12804f;animation:mtcham 1s steps(2,end) infinite}
  @keyframes mtcham{0%{background:#12804f}50%{background:#0a5c38}}.mt-chx{white-space:nowrap}.mt-cham .mt-plc{color:#1d2b33;font-size:.85em}.mt-chi{font-size:1em}
  .bd-tvtab td.atr{animation:tvatr 1s steps(2,end) infinite}@keyframes tvatr{50%{background:#e64640}}
  .bd-tvtab td.pend{animation:tvpend 2s ease-in-out infinite}@keyframes tvpend{50%{background:#f07a75}}

  .bd-avl{flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border-radius:10px;padding:8px 10px;font-size:13px;font-weight:600;margin-bottom:6px;background:#fdf1dc;color:#7a4b06}.bd-avl.dia{background:#e8f0f8;color:#1f4f7a}.bd-avl.ok{background:#dcf3e5;color:#17694a}.bd-avl>div{display:flex;gap:6px;flex-wrap:wrap}
  .bd-cd[draggable=true]{cursor:grab}.bd-cd.bd-arr{opacity:.45}.bd-col.bd-alvo{outline:2px dashed var(--teal);outline-offset:2px;background:color-mix(in srgb,var(--teal) 7%,transparent)}.bd-lbw{grid-column:span 2}.bd-mais{font-weight:600}
  .bd-fx{margin-bottom:14px;border:2px solid #e7b04a}.bd-fxh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px}.bd-fxi{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.bd-fxi small{display:block;color:var(--muted);font-size:12px}.bd-fxi.foco{background:#fffbe6;margin:0 -10px;padding:8px 10px;border-radius:8px}.bd-fxi .bd-avl{margin:0}
  @media (max-width:760px){.bd-fxi{grid-template-columns:1fr}}

  html:has(body.bd-tvon),body.bd-tvon{overflow:hidden}
  /* 11/12/2026 · TV maior e com a tabela em maiúsculas (letra fixa, rola em vez de diminuir) */
  @media (min-width:760px){
  .bd-tvb .bd-tvtab tbody{text-transform:uppercase} /* 11/12 15h30: "em maiúsculo só dentro da tabela; pode deixar como está os títulos, filtros etc." */
  .bd-tvb.rola{flex:none;min-height:0;overflow-y:auto;overflow-x:hidden;padding-top:0;margin-top:.6em;scrollbar-width:thin}
  .bd-tvb.rola .bd-tvtab.pad th,.bd-tvb.rola .bd-tvtab.pad td{padding-left:.22em;padding-right:.22em}
  .bd-tvb.rola .bd-tvtab thead th{position:sticky;top:0;z-index:2;background-color:#eef2f5!important;box-shadow:0 1px 0 #c9d4da}
  .bd-tvtab thead tr{font-size:.64em!important}.bd-tvtab thead th{font-weight:800;letter-spacing:.02em}
  .bd-tvtab.pad td{line-height:1.12}
  .bd-tvb .bd-tvtab tbody button{text-transform:inherit}
  /* 13/12 20h10 ("está muito infantil o design"): visual sóbrio, igual ao resto da TV — sem emoji, sem cores de pódio, uma cor só nas barras */
  .bd-rk{position:fixed;inset:0;z-index:60;background:rgba(8,24,34,.6);display:grid;place-items:center;padding:2.5vh 2.5vw}
  .bd-rkb{width:100%;max-width:1600px;max-height:95vh;overflow:auto;background:#fff;border-radius:6px;box-shadow:0 16px 48px rgba(0,0,0,.3);font-size:clamp(13px,1.05vw,22px)}
  .bd-rkh{display:flex;justify-content:space-between;align-items:center;gap:1em;position:sticky;top:0;z-index:1;background:#163c52;color:#fff;padding:.8em 1.3em}
  .bd-rkh h2{margin:0;font-size:1.45em;font-weight:700;letter-spacing:.01em;color:#fff}.bd-rkh p{margin:.15em 0 0;color:#b9cad4;font-size:.9em}
  .bd-rkf{display:flex;gap:.8em;align-items:center}.bd-rko{display:flex;border:1px solid rgba(255,255,255,.35);border-radius:4px;overflow:hidden}
  .bd-rko button{border:0;background:transparent;color:#dce6ec;font:inherit;font-size:.9em;font-weight:600;padding:.4em 1em;cursor:pointer}.bd-rko button[aria-pressed="true"]{background:#fff;color:#163c52}
  .bd-rkm{padding:.6em 1.2em 1em}.bd-rkmi{margin:.2em 0 .8em;color:#4a5a66}.bd-rkmt{width:100%;border-collapse:separate;border-spacing:4px}.bd-rkmt th{font-size:.85em;color:#5d6d78;font-weight:700;padding:.2em .3em}.bd-rkmt th.p{text-align:left}
  .bd-rkmt td{padding:.2em .2em;text-align:center;vertical-align:middle;background:transparent!important}.bd-rkmt td.n{color:#8a99a3;font-weight:700;width:2em}.bd-rkmt td.p{text-align:left;min-width:20em}.bd-rkmp{display:flex;gap:.7em;align-items:center}.bd-rkmp .bd-rkft{width:2.6em;height:2.6em;flex:none}
  .bd-rkhc{display:block;border-radius:6px;padding:.55em .3em;background:rgba(31,95,130,var(--a));color:#0f2a3a;font-weight:700;min-width:4.2em;font-variant-numeric:tabular-nums}.bd-rkhc.esc{color:#fff}
  .bd-rkhc.mx{box-shadow:inset 0 0 0 3px #e3a21a}.bd-rkmt td.f b{font-size:1.15em;color:#a86a00}.bd-rkmt td.t{text-align:right;white-space:nowrap}.bd-rkmt td.t b{font-size:1.2em}.bd-rkmb{display:block;color:#7a8a95;font-size:.8em}
  body.bd-esc .bd-rkmi{color:#a9bccb}body.bd-esc .bd-rkhc{color:#e8f2f8;background:rgba(80,160,210,var(--a))}body.bd-esc .bd-rkmt th{background:transparent!important}body.bd-esc .bd-rkmt th{color:#9fb3c2}body.bd-esc .bd-rkmt td.f b{color:#f2c14e}
  .bd-rkx{width:2.1em;height:2.1em;border-radius:4px;border:1px solid rgba(255,255,255,.35);background:transparent;color:#fff;font-size:1em;cursor:pointer}
  .bd-rkls{list-style:none;margin:0;padding:.3em 1.3em .6em}
  .bd-rkl{display:grid;grid-template-columns:2.2em 3.8em minmax(12em,30%) minmax(0,1fr) 9.5em;gap:.9em;align-items:center;padding:.55em 0;border-bottom:1px solid #e3e9ed}
  .bd-rkn{font-size:1.25em;font-weight:700;color:#5b6e78;text-align:right;font-variant-numeric:tabular-nums}
  .bd-rkft{width:3.8em;height:3.8em;border-radius:3px;object-fit:contain;background:#fff;border:1px solid #e3e9ed}.bd-rkft.vz{display:grid;place-items:center;font-size:.62em;color:#9aa7ae;text-align:center;width:6.1em;height:6.1em;background:#f6f8f9}
  .bd-rkt{display:flex;flex-direction:column;min-width:0;line-height:1.2}.bd-rkt b{font-size:1.1em;color:#163c52}.bd-rkt span{color:#34505f;font-size:.92em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-transform:uppercase}.bd-rkt small{color:#6b7c85;font-size:.78em;margin-top:.15em}
  .bd-rkbar{height:1.1em;background:#eef2f5;border-radius:2px;overflow:hidden}.bd-rkbar i{display:block;height:100%;background:#2b6c8f}
  .bd-rkv{text-align:right;white-space:nowrap;color:#34505f;font-size:.95em;font-variant-numeric:tabular-nums}.bd-rkv b{font-size:1.35em;color:#163c52}.bd-rkv small{font-size:.8em;color:#8a99a1}
  .bd-rkvz{padding:2em;text-align:center;color:#4f616b}.bd-rknt{margin:0;padding:0 1.6em 1em;color:#8a99a1;font-size:.8em}
  @media (max-width:760px){ .bd-rkb{font-size:14px} .bd-rkh{flex-wrap:wrap} .bd-rkl{grid-template-columns:1.6em 3em minmax(0,1fr) 6.5em} .bd-rkbar{grid-column:3/5} .bd-rkft{width:3em;height:3em} }
  footer.bd-tvf .bd-tvfl{display:flex;align-items:center;gap:.45em;flex:0 1 auto;min-width:0}
  .bd-tvfl .bd-tvcong{margin-left:0}.bd-tvfl .bd-tvcong[aria-pressed="true"]{background:#163c52;color:#fff;border-color:#163c52}
  .bd-tvb.rola .bd-tvtab .cl2{overflow-wrap:normal;word-break:normal}
  .bd-tvb.rola .bd-tvtab thead th{font-size:1em;overflow-wrap:normal;word-break:normal;padding-top:.35em;padding-bottom:.35em}
  .bd-tvb.rola .bd-tvtab.pad td.pl{font-size:.92em}.bd-tvb.rola .bd-tvtab.pad td.pl .cl2{overflow-wrap:normal}
  .bd-tvb.rola .bd-tvtab.pad td.tvtp{font-size:.78em}
  .bd-tvb.rola .bd-tvtab.pad td.tx.vc{font-size:.6em}.bd-tvb.rola .bd-tvtab.pad td.vc .cl2{overflow-wrap:normal}
  .bd-tvb.rola .bd-tvtab td.bd-cl1 span{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.1}
  footer.bd-tvf{font-size:1.05em!important}
  }


  .bd-dem{display:block;color:#93413f!important;font-weight:600;max-width:360px;white-space:normal}.bd-lkw{color:#b3261e!important;font-weight:700}

  .bd-avl.parc{background:#fdf1dc;color:#7a4b06}

  .bd-seg2 .fab[aria-pressed=true]{background:#EEE4F5;color:#6B3E8E;font-weight:800}

  .bd-pedit{font-size:12px;font-weight:600;margin-left:6px}.bd-cdpe{margin:6px 0;display:flex;flex-direction:column;gap:6px}.bd-cdpe>div{display:flex;gap:8px;align-items:center}

  .bd-cgl{display:block;font-size:12px;font-weight:700;margin-top:2px;text-align:left;padding:0}

  .bd-tvcg{display:block;font-size:.72em;font-weight:700;color:#1f5f99;line-height:1.1}.bd-tvcong{margin-left:.8em;font:inherit;font-size:.95em;font-weight:700;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;padding:.15em .8em;cursor:pointer}.bd-tvcong.on{background:#163c52;color:#fff;border-color:#163c52}

  .bd-tvtab td.cg{padding:0 .2em}.bd-tvcgb{font:inherit;font-size:.85em;font-weight:800;color:#1f5f99;background:#e8f0f8;border:1px solid #b9cfe4;border-radius:.35em;padding:.1em .35em;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .bd-tvit{position:fixed;inset:0;background:rgba(10,25,35,.55);display:flex;align-items:center;justify-content:center;z-index:50;font-size:1.25vw}
  .bd-tvitb{background:#fff;color:#1d2b33;border-radius:.8em;width:min(92vw,1400px);max-height:88vh;overflow:auto;padding:1em 1.3em;box-shadow:0 1em 3em rgba(0,0,0,.35)}
  .bd-tvith{display:flex;justify-content:space-between;align-items:flex-start;gap:1em;margin-bottom:.6em}
  .bd-tvit .bd-tvith{cursor:grab;touch-action:none;user-select:none}.bd-tvit .bd-tvith:active{cursor:grabbing}
  .bd-tvit.arr{background:transparent;pointer-events:none}.bd-tvit.arr .bd-tvitb{position:fixed;margin:0;pointer-events:auto;box-shadow:0 .6em 2.4em rgba(0,0,0,.45);outline:3px solid #1f5f99}.bd-tvith b{font-size:1.6em;display:block}.bd-tvith span{color:#5d6e77}
  .bd-tvitc{font:inherit;font-weight:700;border:1px solid #c8d2d8;background:#fff;border-radius:.5em;padding:.3em .8em;cursor:pointer}
  .bd-tvitt{width:100%;border-collapse:collapse}.bd-tvitt th{background:#163c52;color:#fff;font-size:.8em;padding:.45em .6em}.bd-tvitt td{border-bottom:1px solid #dde4e8;padding:.4em .6em;text-align:center}.bd-tvitt .l{text-align:left}.bd-tvitt .b{font-weight:800}
  .bd-tvitn{color:#7a8a93;font-size:.8em;margin:.6em 0 0}

  .bd-tvtab.fixa td.atr,.bd-tvtab.fixa td.pend{font-size:.82em;text-overflow:clip;padding-left:.15em;padding-right:.15em;letter-spacing:-.01em}

  .bd-tvitb{padding:0!important;overflow:auto}.bd-tvit .bd-tvitt td.ps{white-space:normal;overflow-wrap:anywhere;min-width:6.5em}.bd-tvith{background:#163c52;color:#fff;padding:.9em 1.3em;margin:0!important}.bd-tvith span{color:#c9d8e1!important;display:block}.bd-tvith b{font-size:2.1em!important;letter-spacing:.02em;line-height:1.1}
  .bd-tvitk{font-size:.75em;font-weight:700;text-transform:none;color:#9fc3d8!important}.bd-tvitc{background:transparent!important;color:#fff;border-color:rgba(255,255,255,.5)!important}
  .bd-tvchips{display:flex;gap:.7em;flex-wrap:wrap;padding:1em 1.3em .4em}.bd-tvchip{background:#f2f5f7;border-radius:.6em;padding:.5em 1em;min-width:6.5em}.bd-tvchip b{display:block;font-size:1.9em;line-height:1.05;color:#163c52}.bd-tvchip span{color:#5d6e77;font-weight:600}
  .bd-tvchip.pal{background:#163c52}.bd-tvchip.pal b,.bd-tvchip.pal span{color:#fff}.bd-tvchip.sc{background:#e8f0f8}.bd-tvchip.sc b{color:#1f5f99}
  .bd-tvitw{margin:.2em 1.3em 0;color:#8a5a12;font-weight:600;font-size:.85em}
  .bd-tvitt{margin:.6em 1.3em 0;width:calc(100% - 2.6em)!important}.bd-tvitt tbody tr:nth-child(even){background:#f7f9fa}.bd-tvitt td.cd{color:#163c52}.bd-tvitt td small{color:#5d6e77;font-weight:600}.bd-tvitt td.ps{color:#5d6e77}
  .bd-tvitn{padding:0 1.3em 1em}

  .bd-cgf{margin:.35em 0 0;font-size:13px;color:#1f5f99}.bd-cgf small{color:var(--muted)}.bd-cgesc{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:10px;border-radius:10px;background:#fdf1dc}.bd-cgesc b{color:#7a4b06;font-size:13px}.bd-cgesc .bd-b0{text-align:left;white-space:normal}

  .bd-ibq{padding:1em 1.3em .3em}.bd-ibq input{width:100%;font-size:1.3em;padding:.5em .7em}
  .bd-ibres{padding:0 1.3em 1em}.bd-ibh{color:#5d6e77;margin:.8em 0}
  .bd-ibi{border:1px solid #dde4e8;border-radius:.6em;margin-top:.8em;overflow:hidden;overflow-x:auto}.bd-ibtab td,.bd-ibtab th{overflow-wrap:normal;word-break:normal}.bd-ibtab td:first-child{white-space:nowrap}.bd-ibt{display:flex;justify-content:space-between;gap:1em;align-items:center;background:#f2f5f7;padding:.6em .9em}
  .bd-ibt b{font-size:1.25em;color:#163c52;margin-right:.5em}.bd-ibt span{color:#33464f}.bd-ibtot{text-align:right}.bd-ibtot b{display:block;font-size:1.5em;margin:0}.bd-ibtot span{color:#1f5f99;font-weight:700}
  .bd-ibtab{width:100%;border-collapse:collapse}.bd-ibtab th{font-size:.8em;color:#5d6e77;font-weight:600;padding:.35em .6em;border-bottom:1px solid #dde4e8}.bd-ibtab td{padding:.4em .6em;border-bottom:1px solid #eef2f4;text-align:center}.bd-ibtab .l{text-align:left}.bd-ibtab .b{font-weight:800}

  .bd-cgin{font-weight:700;letter-spacing:.03em}

  .bd-tvemp{display:block;font-size:.6em;font-weight:800;line-height:1.1;margin-top:.1em}.bd-tvemp.cf{color:#c0392b}.bd-tvemp.fx{color:#1f6f43}
  /* 02/12/2026 · prioridade */
  .bd-prb{font:inherit;font-size:.72em;font-weight:800;border:1px solid #c9d4da;background:#fff;color:#8a95a0;border-radius:1em;padding:0 .5em;margin-right:.45em;cursor:pointer;vertical-align:middle;line-height:1.5}
  .bd-prb.on{background:#f2a33a;border-color:#d98a1f;color:#3b2200}span.bd-prb{cursor:default}
  .bd-tvtab tr.prio{box-shadow:inset .45em 0 0 #f2a33a} /* 07/12: sem o fundo creme, que era igual ao Faturado da legenda */
  .bd-prt{display:inline-block;margin-left:.4em;font-size:.72em;font-weight:800;color:#3b2200;background:#f2a33a;border-radius:1em;padding:.05em .55em;vertical-align:middle}.bd-prt.tv{margin:0 .3em 0 0;font-size:.9em}
  /* 02/12/2026 · ficou para outro dia */
  .bd-pern{display:inline-block;margin-left:.4em;font-size:.72em;font-weight:800;color:#3f4a52;background:#e3e6e9;border-radius:1em;padding:.05em .55em;vertical-align:middle}
  .bd-st3.pern{background:#6b7780!important;color:#fff!important}.bd-ab0.on{background:#e3e6e9;border-color:#6b7780;color:#3f4a52}
  .bd-tvtab tr.bd-pn{background:#e3e6e9;color:#4b565d}.bd-tvtab tr.bd-pn td.ag.antecipado{background:transparent;color:#4b565d}.bd-tvtab td.pern{background:#6b7780;color:#fff;font-weight:800;font-size:.85em}
  .bd-tab tr.bd-pn{background:#eef0f2}

  /* 02/12/2026 · TV Agendados com visual novo */
  .bd-tvtab.ag2 td{padding:.38em .55em;vertical-align:middle}.bd-tvtab.ag2 tbody tr:not(.dia):not(.fim):not(.fatr):not(.vz):nth-child(even){background:#f6f9fb}
  .bd-tvtab.ag2 td.cg{padding:.2em .3em}.bd-tvcgb.ag{font-size:.95em;padding:.18em .5em;letter-spacing:.01em}
.bd-tvtab.ag2 .agcli{line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bd-tvtab.ag2 .agc1{display:inline}
  .bd-tvtab.ag2 .agmais{display:inline-block;margin-left:.45em;font-size:.72em;font-weight:800;color:#1f5f99;background:#e8f0f8;border-radius:1em;padding:0 .55em}
  .bd-tvtab.ag2 .agped{font-size:.9em}.bd-tvtab.ag2 .agpeso small,.bd-tvtab.ag2 .aghr small{font-size:.72em;font-weight:700;color:#5d6e77;margin-left:.4em}.bd-tvtab.ag2 .agpeso,.bd-tvtab.ag2 .aghr{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .bd-tvtab.ag2 td.cg{white-space:nowrap}.bd-tvtab.ag2 td.cg .bd-tvemp{display:inline;margin:0 0 0 .3em;font-size:.62em}
  .bd-tvtab.ag2 tr.dia td{background:#163c52;color:#fff;font-size:1em;padding:.32em .7em;border-color:#163c52}.bd-tvtab.ag2 tr.dia td>span:first-child{font-weight:800}
  .bd-tvtab.ag2 .agdr{float:right;font-weight:700;color:#bcd3e0;font-size:.9em}
  .bd-tvtab.ag2 td.st{padding:.2em .35em}.agst{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:2em;padding:.18em .75em;font-size:.88em;font-weight:800;background:#e7edf1;color:#41535d}
  .agst.ok{background:#17694a;color:#fff}.agst.fat{background:#f2a33a;color:#3b2200}.agst.atr{background:#8f1d19;color:#fff;animation:tvatr2 1s steps(2,end) infinite}@keyframes tvatr2{50%{background:#e64640}}
  .bd-tvtab.ag2 td.st.atr{background:transparent}
  .bd-tvet{font:inherit;color:inherit;background:transparent;border:0;width:100%;height:100%;min-height:1.6em;cursor:pointer;padding:0;display:block;text-align:center}.bd-tvet:hover{outline:2px dashed rgba(31,95,153,.5);outline-offset:-2px}
</style>`);
})();
