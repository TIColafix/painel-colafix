/* Agendamentos (24/11/2026, pedido da Iasmyn: "o faturamento me passa os pedidos e eu confiro se tem como agendar e pra quando").
   Tela `agendamentos` do módulo `agend`. Quem vê: a administradora (e quem receber o módulo em Equipe e cargos).
   Entrada: o PDF "Mapa de Itens" do Focco (RPDV0206_MIT, filtrado por um pedido). O painel lê o número do pedido e, por item,
   código, descrição, unidade, quantidade, atendida, cancelada, pendente, saldo em estoque e valor. Pode arrastar vários PDFs.
   A data quem decide é a Iasmyn: o painel só mostra o saldo que veio no PDF (tem / falta) para ajudar na conferência.
   Dados em agendamentos/{p<pedido>} {pedido, cliente, carga (carga do sistema), transp, obs, data (AAAA-MM-DD ou ''),
     status 'aguardando'|'agendado'|'carregado'|'cancelado', aberto, itens[{cod,desc,un,qtd,atend,canc,pend,saldo,valor}],
     total, relData (data/hora do relatório), arquivo, criadoEm/Por, alteradoEm/Por, fechadoEm, hist[{em,por,t}]}.
   Leituras: os abertos (aberto==true) + os 80 últimos fechados. Regra do banco: a geral (não precisa publicar nada).
   Reimportar o PDF de um pedido que já existe troca só os itens (cliente, carga, data e observação ficam).
   Avisos no Meu dia: carregar hoje, data que já passou e pedidos esperando data. Prefixo `ag`.
   24/11 (2ª): "Sem carga por enquanto" (semCarga), transportadoras guardadas (config/agendamentos.transps, lista ao digitar),
   quantidade total e PALETES por pedido, por carga e por dia (ppDe: Ajustes › Itens ou o digitado; config/agendamentos.pp).
   24/11 (3ª): layout novo (semana em paletes, alertas, lista em colunas, janela com resumo à direita); paletes somados ITEM A ITEM
   (soma(): quantidade de cada código no grupo ÷ palete do item); "Montar carga": marcar pedidos (A.sel) e dar carga, ORDEM NO
   DIÁRIO DE BORDO (campo `diario`, o nº do caminhão no diário da portaria), transportadora e data de uma vez (janCarga/salvarCarga).
   24/11 (4ª): visual leve (sem caixas, botões discretos, aviso só quando falta estoque, por item recolhido); PDF com vários pedidos
   no filtro do Focco ("146474,146475,…") = um agendamento com `pedidos[]` (id p<n1>_<n2>…), mostrado como "146474 +6".
   24/11 (7ª): bloco do lado com CALENDÁRIO do mês (A.cal/A.mes) e, embaixo, os itens do dia escolhido: em paletes os que têm
   palete, na unidade (fardos, caixas, baldes) os que não têm; TOTAL DO DIA (paletes + unidades), VALOR (do pendente) e, com mais
   de uma, por EMPRESA (empresa do cabeçalho do PDF, `empresa:{cod,nome}`, mostrada em cada pedido).
   24/11 (8ª): busca nos itens do dia (#ag-tq, sem redesenhar); em cada item, a quantidade de CADA EMPRESA com o saldo daquela empresa
   no PDF mais recente e "transferir N" quando falta (item.trf); "Baixar PDF do dia" (pdfDia, Painel.pdf: total, itens, por empresa,
   transferências, pedidos e cargas).
   25/11 ("pode fazer tudo"): PLANO de estoque (saldo total = base do PCP pcpbase/itens ou soma dos PDFs, consumido em ordem de data/ordem/
   carga; produção = S.ordens abertas antes do dia), limite de paletes/dia, veículo (capacidade pal/kg) e peso pela descrição, dias úteis
   (feriados do painel, sábado opcional), Ajustes do módulo (config/agendamentos), situação separado/chegou/carregou com hora, motivo do
   atraso, ordem de carregamento, horário, placa, telefone da transportadora, arrastar para o calendário, entrega parcial (id -r2),
   colar texto, pedido repetido, diferença ao reimportar, PDF de separação, PDF da semana, planilha CSV, aba Indicadores (query por
   carregadoEm), só ver por módulo (soVerMods), carga em cartão, calendário com intensidade, abas no celular, atalhos.
   25/11 (ajustes da Iasmyn): "Reagendar" + reag[] ("reagendado · era 24/11", Indicadores, planilha); a TV saiu e o bloco do lado virou a
   aba CALENDÁRIO (agcal: calendário grande + painel do dia com carregado × pendente por item e por carga). A lista ocupa a largura toda. */
(function(){ const P=window.Painel; if(!P) return;
  if(P.icone) P.icone('agendar','<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>');
  if(P.icone) P.icone('caminhao2','<path d="M2.5 6.5h11v9h-11z"/><path d="M13.5 9.5h4l3 3v3h-7z"/><circle cx="6.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>');
  const COL='agendamentos', PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  const A={abertos:[],fechados:[],cfg:{transps:[],pp:{}},lido:{a:false,f:false},aba:'quadro',emp:'',dia:'',cal:'',mes:'',sel:new Set(),pi:{},q:'',lendo:'',jan:null,ed:null};
  window.__agend=A;
  const esc=P.esc, U=()=>P.ui, hoje=()=>P.hojeStr();
  const eu=()=>(P.S.nomes||{})[P.S.uid]||P.nomeDe(P.S.uid)||'';
  /* 19/12 23h44 ("só o meu login marca o dia; faturamento e analista comercial podem reagendar e pedir agendamento"):
     CONFIRMAR o 1º dia de um agendamento (aguardando → agendado, solicitação → agendado, pedido novo com dia) só o dono do painel
     e quem ele liga em Ajustes do Agendamento › "Quem confirma o dia" (config/agendamentos.confirmam = [uid]). Reagendar (mudar o dia de quem
     já está agendado, antecipar) e pedir agendamento continuam para quem edita. */
  P.agConfirma=()=>{ const a=P.S.acs||{}; if(a.dono) return true; return !!(P.S.uid&&A.cfg&&(A.cfg.confirmam||[]).includes(P.S.uid)); };
  P.agConfirmaMsg='Só o dono do painel (ou quem ele liberar em Ajustes do Agendamento) confirma o primeiro dia. Você pode reagendar e pedir agendamento.';
  /* só ver: perfil só leitura OU o módulo em "só ver" para a pessoa (Equipe e cargos › soVerMods; ex.: o faturamento) */
  const pode=()=>{ if(P.soVer()) return false; const d=P.S.acs&&P.S.acs.doc; return !(d&&!(P.S.acs&&P.S.acs.dono)&&(d.soVerMods||[]).includes('agend')); };
  const br=d=>d&&/^\d{4}-\d\d-\d\d/.test(d)?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
  const brC=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
  const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
  const semana=d=>SEM[new Date(d+'T12:00:00').getDay()];
  const addD=(d,n)=>{ const x=new Date(d+'T12:00:00'); x.setDate(x.getDate()+n); return P.hojeStr(x); };
  const fN=(n,c)=>Number(n||0).toLocaleString('pt-BR',{minimumFractionDigits:c||0,maximumFractionDigits:c==null?3:c});
  const fR=n=>'R$ '+fN(n,2);
  const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const docId=ped=>'p'+String(ped).replace(/[^0-9A-Za-z_-]/g,'');
  /* vários pedidos no mesmo PDF (24/11: o Focco filtrado por "146474,146475,…" soma os itens de todos): um agendamento com a lista */
  const pedList=x=>(x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[\s,;|]+/)).filter(Boolean);
  const pedCurto=x=>{ const l=pedList(x); return l.length>1?l[0]+' +'+(l.length-1):(l[0]||x.pedido||(x.carga?'Carga '+x.carga:'')); };
  const pedTodos=x=>pedList(x).join(', ');
  /* PDF com vários pedidos = uma carga (24/11: "eu já coloquei porque são uma carga, posso só flegar que é uma carga?").
     Começa marcado; desmarcar grava ehCarga:false. Sem número de carga, o dia mostra "Carga com N pedidos". */
  const ehCarga=x=>pedList(x).length>1&&x.ehCarga!==false;
  /* "sem carga" digitado no campo da carga (versão antiga) = Sem carga por enquanto */
  const normaliza=x=>{ if(/^\s*sem\s*carga\s*$/i.test(x.carga||'')){ x.carga=''; x.semCarga=true; } return x; };
  const todos=()=>{ const m=new Map(); A.fechados.concat(A.abertos).forEach(x=>m.set(x._id,x)); return [...m.values()]; };
  const deId=id=>todos().find(x=>x._id===id);
  const STN={aguardando:'Esperando data',agendado:'Agendado',carregado:'Carregado',cancelado:'Cancelado'};
  const STT={aguardando:'warn',agendado:'info',carregado:'ok',cancelado:'crit'};

  /* ---------- número do Focco: "1.248,000" → 1248 ---------- */
  function num(t){ t=String(t==null?'':t).trim(); if(!t) return 0; const neg=/^-/.test(t)||/-$/.test(t); t=t.replace(/[^\d.,]/g,'');
    const x=Number(t.includes(',')?t.replace(/\./g,'').replace(',','.'):t); return Number.isFinite(x)?(neg?-x:x):0; }
  const ehNum=s=>/^-?[\d.]*\d,\d+-?$/.test(String(s).trim())||/^-?\d+-?$/.test(String(s).trim());

  /* ---------- leitura do PDF ---------- */
  async function pdfLib(){
    if(!window.pdfjsLib) await new Promise((ok,er)=>{ const s=document.createElement('script'); s.src=PDFJS+'pdf.min.js'; s.onload=ok; s.onerror=()=>er(new Error('Não consegui carregar o leitor de PDF. Confira a internet e tente de novo.')); document.head.appendChild(s); });
    if(!window.pdfjsLib) throw new Error('O leitor de PDF não carregou. Recarregue a página e tente de novo.');
    try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js'; }catch(e){}
    return window.pdfjsLib; }
  /* linhas do PDF: cada linha = lista de pedaços {x, t}, de cima para baixo */
  async function pdfLinhas(buf){ const lib=await pdfLib(); const doc=await lib.getDocument({data:new Uint8Array(buf)}).promise, out=[];
    for(let p=1;p<=doc.numPages;p++){ const tc=await (await doc.getPage(p)).getTextContent(), g=new Map();
      tc.items.forEach(it=>{ if(!it.str||!it.str.trim()) return; const y=Math.round(it.transform[5]/2)*2; (g.get(y)||g.set(y,[]).get(y)).push({x:it.transform[4],t:it.str.trim()}); });
      [...g.keys()].sort((a,b)=>b-a).forEach(y=>out.push(g.get(y).sort((a,b)=>a.x-b.x))); }
    return out; }
  /* "Mapa de Itens" do Focco → {pedido, cliente, relData, itens, total}. Também é usado pelo teste (window.agLerMapa). */
  function lerMapa(linhas){ const R={pedido:'',cliente:'',relData:'',itens:[],total:0,mapa:false}; let xUn=null, xQt=null;
    for(const L of linhas){ const txt=L.map(p=>p.t).join(' '), m0=txt.match(/^(\S[^:]*?)\.{2,}\s*:\s*(.*)$/);
      if(/Mapa de Itens/i.test(txt)) R.mapa=true;
      if(m0){ const k=norm(m0[1]).trim(), v=m0[2].trim();
        if(k==='pedido'&&!/^tod/i.test(v)){ const ps=v.split(/[\s,;|]+/).filter(x=>/^[0-9A-Za-z-]+$/.test(x)); R.pedidos=[...new Set(ps)]; R.pedido=R.pedidos.join(', '); }
        if(k==='empresa'){ const me=v.match(/^(\d+)\s*-\s*(.+)$/); if(me) R.empresa={cod:me[1],nome:me[2].trim()}; }
        if(k==='cliente'&&!/^tod/i.test(v)) R.cliente=v.replace(/^\d+\s*-\s*/,'').trim();
        continue; }
      const md=txt.match(/Data:\s*(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}:\d{2}))?/); if(md&&!R.relData){ R.relData=md[3]+'-'+md[2]+'-'+md[1]+(md[4]?' '+md[4]:''); continue; }
      const hu=L.find(p=>/^Un\.?$/i.test(p.t)), hq=L.find(p=>/^Quantidade$/i.test(p.t)); if(hu){ xUn=hu.x; xQt=hq?hq.x:null; continue; }
      if(/^Total$/i.test(L[0].t)||(L.length<=3&&L.some(p=>/^Total$/i.test(p.t)))){ const v=L.filter(p=>ehNum(p.t)).pop(); if(v) R.total=num(v.t); continue; }
      /* linha de item: código + descrição + (unidade) + 6 números no fim */
      let fim=L.length; while(fim>0&&ehNum(L[fim-1].t)) fim--; const ns=L.slice(fim);
      if(ns.length<6||fim<2||!/^[A-Z0-9][A-Z0-9.\-\/]{1,24}$/i.test(L[0].t)) continue;
      const v=ns.slice(-6).map(p=>num(p.t)); let meio=L.slice(1,fim), un='';
      if(xUn!=null){ const lim=xUn-8; un=meio.filter(p=>p.x>=lim&&(xQt==null||p.x<xQt-40)).map(p=>p.t).join(' '); meio=meio.filter(p=>p.x<lim); }
      if(!un&&meio.length>1&&/^[A-Z]{1,4}$/.test(meio[meio.length-1].t)) un=meio.pop().t;
      let desc=meio.map(p=>p.t).join(' ').trim();
      if(!un){ const mu=desc.match(/^(.*\S)\s+([A-Z]{2})$/); if(mu&&/^(SC|CX|BD|FD|UN|PC|GL|LT|KG|BL|PT|SA|TB|RL|MT|M2|M3)$/.test(mu[2])){ desc=mu[1]; un=mu[2]; } }
      R.itens.push({cod:L[0].t,desc,un,qtd:v[0],atend:v[1],canc:v[2],pend:v[3],saldo:v[4],valor:v[5]}); }
    if(!R.total) R.total=Math.round(R.itens.reduce((s,i)=>s+i.valor,0)*100)/100;
    return R; }
  window.agLerMapa=lerMapa;
  /* a conta usa a PENDENTE do Focco (o que falta carregar: quantidade − atendida − cancelada; confirmado com a Iasmyn em 24/11) */
  const falta=i=>Math.max(0,(+i.pend||0)-Math.max(0,+i.saldo||0));
  const semSaldo=x=>(x.itens||[]).filter(i=>falta(i)>0);

  /* ---------- banco ---------- */
  function carregar(){ if(!P.db()) return;
    P.inscrever('agend-abertos',()=>P.db().collection(COL).where('aberto','==',true).limit(600),s=>{ A.abertos=s.docs.map(d=>normaliza(Object.assign({_id:d.id},d.data()))); A.lido.a=true; P.rerender(); });
    /* base do PCP ao vivo: a importação de saldo nova atualiza o plano e dispara o aviso da análise */
    P.inscrever('agend-base',()=>P.db().doc('pcpbase/itens'),g=>{ A.base=g&&g.exists?g.data():null; A._pl=null; P.rerender(); });
    P.db().doc('config/agendamentos').get().then(g=>{ if(g.exists) A.cfg=Object.assign({transps:[],pp:{}},g.data()); P.rerender(); }).catch(()=>{});
    /* o tamanho do palete vem de Ajustes › Itens: quem não tem a Produção não recebe os itens; aí lê uma vez */
    setTimeout(()=>{ if((P.S.itens||[]).length) return; P.db().collection('itens').limit(1000).get().then(q=>{ if((P.S.itens||[]).length) return; P.S.itens=q.docs.map(d=>Object.assign({_id:d.id},d.data())); P.rerender(); }).catch(()=>{}); },5000);
    /* 28/11/2026: cargas do Focco (tela "Produtos por carga" do AvisoRecebimento), gravadas pelo robo-cargas, um documento por dia */
    P.inscrever('agend-robo',()=>P.db().doc('config/robocargas'),g=>{ A.robo=g&&g.exists?g.data():null; P.rerender(); });
    /* 30/11/2026 · "esse filtro do diário agora vem do diário do painel": caminhões do Diário de bordo de hoje */
    P.inscrever('agend-bordo',()=>P.db().collection('bordo').where('dia','==',hoje()).limit(120),s=>{ A.bordo=s.docs.map(d=>Object.assign({_id:d.id},d.data())).filter(e=>!e.removido); A._pl=null; P.rerender(); });
    P.inscrever('agend-ger',()=>P.db().doc('cargasfocco/gerenciar'),g=>{ const nv=g&&g.exists?g.data():null; if(nv&&A.ger&&nv.em&&nv.em===A.ger.em){ A.ger.lido=nv.lido; return; } A.ger=nv; P.rerender(); });
    P.inscrever('agend-focco',()=>P.db().collection('cargasfocco').where('dia','>=',addD(hoje(),-10)).limit(30),s=>{ /* 17/12: só refaz quando alguma carga mudou (em), não quando o robô só marcou que leu */ const ds=s.docs.map(d=>d.data()), sg=ds.map(d=>d.dia+'@'+(d.em||'')).join('|'); if(A.focSig===sg&&A.foc) return; A.focSig=sg; A.foc=focMonta(ds); P.rerender(); });
    P.inscrever('agend-fechados',()=>P.db().collection(COL).orderBy('fechadoEm','desc').limit(80),s=>{ A.fechados=s.docs.map(d=>normaliza(Object.assign({_id:d.id},d.data()))).filter(x=>!x.aberto); A.lido.f=true; P.rerender(); }); }
  function local(id,o){ const x=deId(id); const n=Object.assign({},x||{_id:id},o); A.abertos=A.abertos.filter(y=>y._id!==id); A.fechados=A.fechados.filter(y=>y._id!==id); (n.aberto?A.abertos:A.fechados).unshift(n); return n; }
  async function grava(id,o,hist){ if(!pode()) throw new Error('Seu acesso é só para ver.'); const em=new Date().toISOString(), x=deId(id);
    o=Object.assign({},o,{alteradoEm:em,alteradoPor:P.S.uid,alteradoPorNome:eu()});
    if(!x){ o.criadoEm=em; o.criadoPor=P.S.uid; o.criadoPorNome=eu(); }
    if(hist) o.hist=((x&&x.hist)||[]).concat([{em,por:eu(),t:hist}]).slice(-40);
    await P.db().collection(COL).doc(id).set(o,{merge:true}); return local(id,o); }

  /* ---------- importar ---------- */
  async function importar(files){ files=[...(files||[])].filter(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf');
    if(!files.length){ P.toast('Escolha o PDF "Mapa de Itens" do Focco.'); return; }
    if(!pode()){ P.toast('Seu acesso é só para ver.'); return; }
    const ok=[], ruins=[]; let ult=null;
    for(const f of files){ A.lendo='Lendo '+f.name+'…'; P.rerender();
      try{ const R=lerMapa(await pdfLinhas(await f.arrayBuffer()));
        if(!R.itens.length){ ruins.push(f.name+': não achei os itens (é o "Mapa de Itens" do Focco?)'); continue; }
        if(!R.pedido){ if(files.length===1){ A.lendo=''; P.rerender(); abrirNovo(R,f.name); return; } ruins.push(f.name+': o PDF não tem o número do pedido (filtre um pedido só no Focco)'); continue; }
        ult=await salvarLido(R,f.name); ok.push(R.pedido); }
      catch(e){ console.warn('[agend] PDF',e); ruins.push(f.name+': '+((e&&e.message)||'não consegui ler')); } }
    A.lendo=''; P.rerender();
    if(ruins.length) P.toast(ruins.join(' · '));
    if(ok.length===1&&ult&&!ruins.length) editar(ult._id);
    else if(ok.length) P.toast(ok.length+' pedido'+(ok.length>1?'s':'')+' importado'+(ok.length>1?'s':'')+': '+ok.join(', ')+(ruins.length?' · '+ruins.length+' com problema':'')); }
  /* reimportar: o que mudou nos itens (pendente e saldo) — vai para o histórico e para o aviso */
  function difItens(velhos,novos){ const m={}, out=[]; (velhos||[]).forEach(i=>{ m[String(i.cod).toUpperCase()]=i; });
    (novos||[]).forEach(i=>{ const v=m[String(i.cod).toUpperCase()]; if(!v){ out.push(i.cod+' entrou ('+fN(i.pend)+')'); return; } delete m[String(i.cod).toUpperCase()]; if(+v.pend!==+i.pend) out.push(i.cod+': '+fN(v.pend)+' → '+fN(i.pend)); });
    Object.values(m).forEach(i=>out.push(i.cod+' saiu')); return out; }
  async function salvarLido(R,arquivo){ const ps=R.pedidos&&R.pedidos.length?R.pedidos:[R.pedido], id=docId(ps.join('_')), x=deId(id);
    /* o mesmo pedido em outro agendamento aberto (ex.: sozinho e dentro de uma carga de vários) */
    const dup=A.abertos.filter(y=>y._id!==id&&!(y.parcial&&y.parcial.de===id)&&pedList(y).some(p=>ps.includes(p)));
    if(dup.length) setTimeout(()=>P.toast('Atenção: '+ps.filter(p=>dup.some(y=>pedList(y).includes(p))).join(', ')+' também está em '+dup.map(pedCurto).join(', ')+'.'),900);
    const o={...(R.empresa?{empresa:R.empresa}:{}),pedido:R.pedido,pedidos:ps,...(ps.length>1&&!x?{ehCarga:true}:{}),itens:R.itens,total:R.total,relData:R.relData,arquivo};
    if(!x){ Object.assign(o,{cliente:R.cliente||'',carga:'',transp:'',obs:'',data:'',status:'aguardando',aberto:true}); return grava(id,o,'Importado do PDF do Focco'); }
    if(R.cliente&&!x.cliente) o.cliente=R.cliente;
    const dif=difItens(x.itens,R.itens); if(dif.length) setTimeout(()=>P.toast('Pedido '+pedCurto(x)+': '+dif.slice(0,4).join(' · ')+(dif.length>4?'…':'')),600);
    return grava(id,o,'Itens atualizados pelo PDF do Focco'+(R.relData?' ('+br(R.relData.slice(0,10))+')':'')+(dif.length?': '+dif.join(' · '):': sem mudança nas quantidades')); }
  /* PDF sem número de pedido: abre a janela para digitar o número */
  function abrirNovo(R,arquivo){ A.ed={novo:true,R,arquivo}; janela({pedido:'',cliente:R.cliente||'',carga:'',transp:'',obs:'',data:'',status:'aguardando',itens:R.itens,total:R.total,relData:R.relData}); }

  /* ---------- paletes (24/11, pedido: "o mais importante é ter a quantidade total e em paletes agendados";
     ex.: 500 + 500 na mesma carga para amanhã = 1.000 SC = 10,41 paletes de 96) ----------
     Tamanho do palete, nesta ordem: o digitado na janela (item.pp) · Ajustes › Itens (itens/{cod}.palete, config/geral.paleteProd,
     o palete da linha do item em config/geral.paletes, a mesma conta do paleteDe da produção) · o que já foi digitado antes para o
     item em outro pedido (config/agendamentos.pp). Paletes com 2 casas, sem arredondar para cima (1.000 ÷ 96 = 10,41). */
  function ppCad(cod){ const S=P.S, c=String(cod||'').toUpperCase(), it=(S.itens||[]).find(i=>String(i.codigo||i._id).toUpperCase()===c);
    if(it&&+it.palete>0) return +it.palete; const pp=(S.cfg||{}).paleteProd||{}; if(+pp[c]>0) return +pp[c];
    const pl=(S.cfg||{}).paletes||{}, l=((it&&it.linhas)||[]).find(x=>+pl[x]>0); return l?+pl[l]:0; }
  const ppDe=i=>+i.pp>0?+i.pp:(ppCad(i.cod)||+(A.cfg.pp||{})[String(i.cod).toUpperCase()]||0);
  const qtdDe=i=>Math.max(0,+i.pend||0);
  const fP=x=>fN(Math.floor(x*100+1e-6)/100,2);
  /* soma de vários pedidos: {un:{SC:1000}, pal, semPal:[códigos], n} */
  /* soma de vários pedidos, ITEM A ITEM (pedido de 24/11: "a somatória dos paletes por dia tem que ser por item"):
     junta a quantidade de cada código em todos os pedidos e divide pelo palete daquele item; o total = soma dos itens.
     {un:{SC:1000}, it:[{cod,desc,un,q,pp,pal}], pal, semPal:[códigos], n, val} */
  /* 07/12/2026 ("a tela anda travando"): a mesma soma era refeita várias vezes por desenho (dia, grupo, total). Guardada só durante UM desenho
     (zera na microtarefa seguinte); a chave são os agendamentos e a hora da última gravação de cada um. */
  const tickA={m:null};
  function soma(xs){ if(!tickA.m){ tickA.m=new Map(); Promise.resolve().then(()=>{ tickA.m=null; }); } const k=xs.map(x=>(x._id||'?')+':'+(x.atualizado||x.em||'')+':'+(x.itens||[]).map(i=>i.cod+'='+(i.qtd||'')+'/'+(i.pend==null?'':i.pend)+'/'+(i.saldo==null?'':i.saldo)).join(',')).join('|');
    if(tickA.m.has(k)) return tickA.m.get(k); const r=soma0(xs); tickA.m.set(k,r); return r; }
  function soma0(xs){ const r={un:{},it:[],pal:0,semPal:[],n:xs.length,val:0,kg:0,semKg:0}, m=new Map();
    xs.forEach(x=>{ r.val+=+x.total||0; (x.itens||[]).forEach(i=>{ const q=qtdDe(i); if(!(q>0)) return; const c=String(i.cod).toUpperCase();
      const u=i.un||'un'; r.un[u]=(r.un[u]||0)+q; const o=m.get(c)||{cod:i.cod,desc:i.desc,un:u,q:0,pp:0,kg:0}; o.q+=q; const ku=kgUn(i.desc,i.cod); o.kg+=q*ku; r.kg=(r.kg||0)+q*ku; if(!ku) r.semKg=(r.semKg||0)+1; o.v=(o.v||0)+(+i.qtd>0?(+i.valor||0)*q/(+i.qtd):(+i.valor||0)); if(!o.pp) o.pp=ppDe(i);
      /* empresa: quanto o pedido pede e o saldo daquela empresa no PDF mais recente (para saber o que transferir) */
      const ek=empTxt(x)||'Sem empresa', e=(o.emp=o.emp||{})[ek]||(o.emp[ek]={q:0,saldo:null,rel:''}); e.q+=q;
      if(e.saldo==null||String(x.relData||'')>=e.rel){ e.saldo=+i.saldo||0; e.rel=String(x.relData||''); } m.set(c,o); }); });
    r.it=[...m.values()].map(o=>Object.assign(o,{pal:o.pp>0?o.q/o.pp:null,trf:Object.entries(o.emp||{}).map(([k,e])=>({emp:k,q:e.q,saldo:e.saldo,falta:Math.max(0,e.q-Math.max(0,e.saldo||0))}))})).sort((a,b)=>(b.pal||0)-(a.pal||0)||b.q-a.q);
    r.vp=0; r.it.forEach(o=>{ r.vp+=o.v||0; if(o.pal!=null) r.pal+=o.pal; else r.semPal.push(o.cod); }); return r; }
  const unTxt=r=>Object.keys(r.un).sort((a,b)=>r.un[b]-r.un[a]).map(u=>fN(r.un[u])+' '+u).join(' · ')||'0';
  const palTxt=r=>!(r.pal>0)&&r.semPal.length?'palete ?':fP(r.pal)+' palete'+(Math.floor(r.pal*100+1e-6)===100?'':'s');
  const semPalTxt=r=>r.semPal.length?r.semPal.length+' ite'+(r.semPal.length>1?'ns':'m')+' sem palete cadastrado':'';
  const cargaTxt=x=>x.carga?'Carga '+x.carga:x.semCarga?'Sem carga':'';
  /* empresa do pedido (cabeçalho do PDF do Focco: "Empresa: 1 - COLFIX INDUSTRIA E COMERCIO LTDA") */
  const empCurto=e=>{ const w=String(e&&e.nome||'').trim().split(/\s+/)[0]||''; return w?w[0].toUpperCase()+w.slice(1).toLowerCase():''; };
  const empTxt=x=>x.empresa&&x.empresa.cod?'Empresa '+x.empresa.cod+(empCurto(x.empresa)?' ('+empCurto(x.empresa)+')':''):'';
  /* filtro de empresa (24/11: "um filtro de empresa pra mim entrar nos pedidos"): vale para a lista, as abas, o calendário e o PDF */
  const empK=x=>empTxt(x)||'Sem empresa';
  /* vincular empresa à mão (24/11: "os que estão sem empresa posso vincular?"): lista das empresas que já vieram nos PDFs */
  function empConhecidas(){ const m=new Map(); todos().forEach(x=>{ if(x.empresa&&x.empresa.cod&&!m.has(String(x.empresa.cod))) m.set(String(x.empresa.cod),x.empresa); });
    (A.cfg.empresas||[]).forEach(e=>{ if(e&&e.cod&&!m.has(String(e.cod))) m.set(String(e.cod),e); });
    return [...m.values()].sort((a,b)=>String(a.cod).localeCompare(String(b.cod),'pt-BR',{numeric:true})); }
  function empCampo(atual,manter){ const ls=empConhecidas(), cod=atual&&atual.cod?String(atual.cod):(manter?'__manter':'');
    return `<label class="pc-campo pc-c6"><span>Empresa</span><select id="ag-empsel">${manter?'<option value="__manter" selected>Manter a de cada pedido</option>':''}<option value=""${!manter&&!cod?' selected':''}>Sem empresa</option>${ls.map(e=>`<option value="${esc(e.cod)}"${cod===String(e.cod)?' selected':''}>${esc(empTxt({empresa:e}))}</option>`).join('')}<option value="__outra">Outra…</option></select>
      <input id="ag-empnova" type="text" placeholder="Código - nome (ex.: 9 - FIXCOL INDUSTRIA)" hidden autocomplete="off"><em>${atual&&atual.cod?'':'Vem do PDF do Focco; aqui dá para escolher à mão.'}</em></label>`; }
  /* lê o campo: undefined = não mexer; null = sem empresa; {cod,nome} */
  function empLida(){ const sel=A.jan&&A.jan.el.querySelector('#ag-empsel'); if(!sel) return undefined; const v=sel.value;
    if(v==='__manter') return undefined; if(!v) return null;
    if(v==='__outra'){ const t=val('#ag-empnova'), m=t.match(/^\s*(\d+)\s*[-–]?\s*(.*)$/); if(!m){ P.toast('Digite a empresa como "código - nome", ex.: 9 - FIXCOL.'); return false; } return {cod:m[1],nome:(m[2]||'').trim().toUpperCase()}; }
    return empConhecidas().find(e=>String(e.cod)===v)||{cod:v,nome:''}; }
  /* filtros da tela: empresa e "só as cargas do diário de bordo" (25/11, ajuste: "filtro somente as cargas do diário, inclusive para
     saber se vai ter material para os pedidos do diário") — com o do diário ligado, o plano de estoque também conta só esses pedidos */
  /* CLASSIFICAÇÃO = tipo de produto (25/11, ajuste "filtro de classificação"; a Iasmyn escolheu "tipo de produto"): pela descrição do
     Focco — ARGAMASSA + CINZA/BRANCA/…, REJUNTE, PRIMER… (1ª palavra; argamassa leva a 2ª). Com o filtro, o pedido entra se tiver o tipo
     e as quantidades/paletes contam SÓ os itens daquele tipo (cópia do pedido com os itens filtrados; gravar usa sempre o original). */
  const tc=t=>String(t||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
  function classeDe(i){ const w=String(i&&i.desc||'').toUpperCase().replace(/[^A-ZÀ-Ú0-9 ]/g,' ').trim().split(/\s+/); if(!w[0]) return String(i&&i.cod||'').replace(/\d+.*$/,'')||'Outros';
    if(/^ARGAMASS/.test(w[0])&&w[1]&&!/^\d/.test(w[1])&&!/^AC\d/.test(w[1])) return tc(w[0]+' '+w[1]); return tc(w[0]); }
  const classesOpc=()=>{ const m={}; todos().forEach(x=>(x.itens||[]).forEach(i=>{ const c=classeDe(i); m[c]=(m[c]||0)+1; })); return Object.keys(m).sort((a,b)=>a.localeCompare(b,'pt-BR')); };
  /* DIAS (25/11, ajuste "filtro de dias"): hoje, amanhã, esta semana, próximos 7 dias ou de/até */
  function perDias(){ const t=A.per&&A.per.t, h=hoje(); if(!t) return null; if(t==='hoje') return [h,h]; if(t==='amanha'){ const d=addD(h,1); return [d,d]; }
    if(t==='semana'){ const w=new Date(h+'T12:00:00').getDay(), seg=addD(h,-(w===0?6:w-1)); return [seg,addD(seg,6)]; } if(t==='prox7') return [h,addD(h,6)];
    if(t==='datas') return [A.per.de||'0000-00-00',A.per.ate||'9999-12-31']; return null; }
  const naPer=x=>{ const r=perDias(); if(!r) return true; return !!x.data&&x.data>=r[0]&&x.data<=r[1]; };
  /* caminhão do Diário de bordo (hoje) de um agendamento: pelos pedidos, pela carga ou pelo id ligado na chegada */
  const nPd=p=>String(p||'').replace(/\D/g,'');
  function bordoDe(x){ const ps=pedList(x).map(nPd), cg=nPd(x.carga); return (A.bordo||[]).find(e=>!e.des&&(((e.agIds||[]).includes(x._id))||(cg&&nPd(e.carga)===cg)||(e.peds||[]).some(p=>ps.includes(nPd(p)))))||null; }
  const noDiario=x=>!!bordoDe(x);
  const fE=xs=>{ if(A.emp) xs=xs.filter(x=>empK(x)===A.emp); if(A.soDiario) xs=xs.filter(x=>noDiario(x)); if(A.soFat) xs=xs.filter(x=>x.fat&&x.aberto);
    if(A.cls) xs=xs.filter(x=>(x.itens||[]).some(i=>classeDe(i)===A.cls)).map(x=>Object.assign({},x,{itens:(x.itens||[]).filter(i=>classeDe(i)===A.cls),_cls:A.cls})); return xs; };
  const temFiltro=()=>!!(A.emp||A.soDiario||A.soFat||A.soFal||A.cls||A.per||A.q||A.dia||A.tq);
  /* COPIAR os números dos pedidos (25/11, ajuste "copiar os pedidos"): "169992,169988,170028" — o formato do filtro do Focco */
  async function copiar(xs,oque){ const ns=[...new Set(xs.flatMap(x=>pedList(x)))]; if(!ns.length){ P.toast('Nenhum pedido para copiar.'); return; } const t=ns.join(',');
    let ok=false; try{ if(navigator.clipboard&&window.isSecureContext){ await navigator.clipboard.writeText(t); ok=true; } }catch(e){}
    if(!ok){ try{ const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.cssText='position:fixed;left:-9999px;top:0'; document.body.appendChild(a); a.select(); ok=document.execCommand('copy'); a.remove(); }catch(e){} }
    window.__agendCopiado=t; P.toast(ok?(ns.length+' pedido'+(ns.length>1?'s':'')+' copiado'+(ns.length>1?'s':'')+(oque?' ('+oque+')':'')+': '+(t.length>60?t.slice(0,60)+'…':t)):'Não deu para copiar automaticamente: '+t); }
  const empOpcoes=()=>[...new Set(todos().map(empK).concat((()=>{ try{ const L=(A.foc||A.ger)?focLivres():null; return L?L.ab.map(o=>{ const e=focEmp(o.emp); return e?empK({empresa:e}):''; }).filter(Boolean):[]; }catch(e){ return []; } })()))].sort((a,b)=>a==='Sem empresa'?1:b==='Sem empresa'?-1:a.localeCompare(b,'pt-BR',{numeric:true}));
  /* 02/12/2026 ("tem que aparecer o número do diário mesmo sem agendamento, só ligando pelo pedido"): sem nº digitado,
     usa o nº do caminhão de hoje no Diário de bordo com o mesmo pedido, a mesma carga ou ligado na chegada (bordoDe) */
  const diarioDe=x=>{ if(!x) return ''; if(x.diario) return String(x.diario); const e=bordoDe(x); return e&&e.ord?String(e.ord):''; };
  const diarioTxt=x=>{ const d=diarioDe(x); return d?'Diário nº '+d:''; };
  /* tabela "paletes por item" de um grupo (dia, carga ou pedidos marcados) */
  function porItem(r,o){ o=o||{}; if(!r.it.length) return '';
    return `<div class="pc-rola"><table class="ag-pit"><thead><tr><th>Item</th><th class="dir">Quantidade</th><th class="dir">Por palete</th><th class="dir">Paletes</th></tr></thead><tbody>${r.it.map(i=>`<tr><td><b>${esc(i.cod)}</b> <span>${esc(i.desc||'')}</span></td><td class="dir">${fN(i.q)} ${esc(i.un)}</td><td class="dir">${i.pp>0?fN(i.pp):'<em>sem palete</em>'}</td><td class="dir"><b>${i.pal!=null?fP(i.pal):'—'}</b></td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total</td><td class="dir">${esc(unTxt(r))}</td><td></td><td class="dir"><b>${!(r.pal>0)&&r.semPal.length?'—':esc(fP(r.pal))}</b></td></tr></tfoot></table></div>`; }

  /* ---------- janela do pedido (25/11: estoque pelo plano + produção, veículo, placa, horário, motivo do atraso, abas no celular) ---------- */
  /* pendente 0: cancelado (Qtd. Cancelada) ou já atendido — não confundir (24/11: AC0003 com 90 cancelados aparecia "Atendido") */
  function estoqueSelo(i,x,pl){ if((+i.pend||0)<=0) return (+i.canc||0)>0&&(+i.canc||0)>=(+i.atend||0)?U().selo('Cancelado '+fN(i.canc),'crit'):U().selo('Atendido','ok');
    if(!comSaldo()) return '';
    const r=x?dispItens(Object.assign({},x,{itens:[i]})).find(o=>o.c===String(i.cod).toUpperCase()):null;
    if(r){ if(r.falta>0) return U().selo('Falta '+fN(r.falta),r.disp>0?'warn':'crit'); if(r.semProd>0) return U().selo('Com a produção','info'); return U().selo('Tem','ok'); }
    const f=falta(i); return f>0?U().selo('Falta '+fN(f),(+i.saldo||0)>0?'warn':'crit'):U().selo('Tem','ok'); }
  function itensTab(x,pl){ const its=x.itens||[];
    if(!its.length) return '<div class="empty">Sem itens.</div>';
    const cs=comSaldo(), D={}; if(cs) dispItens(x).forEach(o=>{ D[o.c]=o; });
    return `<div class="pc-rola ag-itw"><table class="pc-tab ag-it"><thead><tr><th>Produto</th><th class="dir">Pendente</th>${cs?'<th class="dir">Disponível</th><th>Estoque</th>':'<th>Situação</th>'}<th class="dir">Por palete</th><th class="dir">Paletes</th></tr></thead><tbody>${its.map((i,k)=>{ const pp=ppDe(i), cad=ppCad(i.cod), st=saldoTotal(i.cod), r=pl&&cs?faltaPl(pl,x,i):null, pr=cs&&((r&&r.faltaSemProd>0)||falta(i)>0)?prodDe(i.cod):[];
      return `<tr><td><div class="ag-prod">${x._id&&window.Painel&&window.Painel.cargasDiaItem?`<button type="button" class="ag-codbt" data-act="cgd-abre" data-c="${esc(i.cod)}" data-ag="${esc(x._id)}" data-q="${qtdDe(i)}" data-un="${esc(i.un||'')}" data-dt="${esc(x.data||'')}" data-st="${esc(x.status||'')}" data-cg="${esc(x.carga||'')}" data-d="${esc(i.desc||'')}" title="Ver ${esc(i.cod)}: cargas dos próximos dias, saldo e ordens">${esc(i.cod)} ›</button>`:`<b>${esc(i.cod)}</b>`}<span>${esc(i.desc)}</span></div></td><td class="dir ag-nq">${fN(i.pend)} <small>${esc(i.un||'')}</small>${(+i.canc||0)>0||(+i.atend||0)>0?`<small class="ag-qx">de ${fN(i.qtd)}${(+i.atend||0)>0?' · atendido '+fN(i.atend):''}${(+i.canc||0)>0?' · cancelado '+fN(i.canc):''}</small>`:''}</td>
        ${cs?`<td class="dir ag-nq">${(()=>{ const o=D[String(i.cod).toUpperCase()]; return o?fN(Math.max(0,o.disp)):'—'; })()}</td>`:''}
        <td>${estoqueSelo(i,x,pl)}${(()=>{ const o=D[String(i.cod).toUpperCase()]; return o?`<small class="ag-qx ag-dxp">${esc(dispTxt(o))}</small>`:''; })()}${pr.length?`<small class="ag-qx ag-prq">Produção: ${esc(prodTxt(pr))}</small>`:''}</td>
        <td class="dir"><input class="txt ag-pp${pp>0?'':' vz'}" type="number" min="0" step="1" inputmode="numeric" data-k="${k}" value="${pp>0?pp:''}" placeholder="—" aria-label="${esc(i.un||'')} por palete de ${esc(i.cod)}" title="${cad?'Ajustes › Itens: '+cad+' por palete':'Sem palete em Ajustes › Itens: digite quantos '+esc(i.un||'')+' vão num palete'}"${pode()?'':' disabled'}></td>
        <td class="dir ag-pl" data-k="${k}">${pp>0&&qtdDe(i)>0?fP(qtdDe(i)/pp):'—'}</td></tr>`; }).join('')}</tbody></table></div>
      ${!cs?'<p class="ag-dica">Sem saldo de estoque por enquanto: o painel mostra só o que está pedido e o somatório dos agendados. "Por palete" vem do cadastro de Itens do painel ou do que você digitar aqui (fica guardado para o código).</p>':`<p class="ag-dica">Saldo do PDF${x.relData?' de '+esc(br(x.relData.slice(0,10))+(x.relData.length>10?' às '+x.relData.slice(11):'')):''}${baseEm()?' · base do PCP de '+esc(br(baseEm().slice(0,10))+' '+baseEm().slice(11)):''}. Disponível = base − o que os pedidos agendados antes deste já reservaram + a produção programada (sem data: depois de todos os agendados). É a mesma conta do cartão e da Análise. "Por palete" vem do cadastro de Itens do painel ou do que você digitar aqui (fica guardado para o código).</p>`}`; }
  /* resumo à direita: paletes, quantidade, peso, estoque */
  function totpHtml(x){ const r=soma([x]), n=(x.itens||[]).length, ss=faltasDe(x);
    return `<div class="ag-rl">Total a carregar</div><div class="ag-pbig">${esc(!(r.pal>0)&&r.semPal.length?unTxt(r):palTxt(r))}</div><div class="ag-run">${esc(!(r.pal>0)&&r.semPal.length?'sem palete cadastrado':unTxt(r))}${r.kg?' · '+esc(fKg(r.kg)):''}</div>
      ${fora(r).length?`<div class="ag-rw">Sem palete (ficam na unidade): ${esc(foraTxt(r))}</div>`:''}
      <div class="ag-rs"><span>${n} ite${n>1?'ns':'m'}</span>${n&&x._id?itBt('ag-itens',x._id,'lnk'):''}${!comSaldo()?'':ss.length?`<b class="ag-f" title="${esc(ss.map(i=>i.cod+' '+fN(i._falta)).join(' · '))}">${ss.length} sem estoque suficiente: ${esc(ss.slice(0,3).map(i=>i.cod).join(', '))}${ss.length>3?' +'+(ss.length-3):''}</b>`:'<b class="ag-okt">todos com estoque</b>'}</div>${estFocHtml(x)}${veicHtml(r)}`; }
  /* 04/12/2026: estoque do Focco (robô, almox. da expedição) para os itens deste agendamento, da empresa dele */
  function estFocHtml(x){ try{ if(!P.estFalta||!(x.itens||[]).length) return ''; const e=x.empresa||{};
    /* 16/12/2026 ("quando vou agendar fica difícil pois não sei quanto do material já está comprometido"): por item, o estoque do Focco,
       o que já está agendado (cargas confirmadas, não carregadas, sem o faturado; antes do dia escolhido, ou todas se ainda não tem dia) e o livre */
    const dia=(A.jan?val('#ag-data'):'')||x.data||'', hr=(A.jan?val('#ag-hora'):'')||x.hora||'', hj=P.hojeStr?P.hojeStr(new Date()):'';
    const key=x.carga?'c'+String(x.carga).replace(/\D/g,'').replace(/^0+/,''):'a'+(x._id||'novo');
    const r=P.estFalta((x.itens||[]).map(i=>({cod:i.cod,pend:qtdDe(i),un:i.un})),e.nome||(e.cod?'Empresa '+e.cod:''),{key,ord:dia?((hj&&dia<hj?hj:dia)+' '+(hr||'99:99')):''}); if(!r||!r.conhecidos) return '';
    const lt=P.estLido(), qd=lt?' (robô, '+hm(lt)+')':'', u=o=>esc(String(o.un||'').toLowerCase()), tc=r.todos.some(o=>o.comp>0);
    const linhas=r.todos.slice().sort((a,b)=>((b.q>b.livre)-(a.q>a.livre))||String(a.c).localeCompare(String(b.c))).map(o=>{ const f=o.q>o.livre+0.0001;
      return `<tr class="${f?'f':''}"><td><b>${esc(o.c)}</b>${o.em?`<small class="fl">${esc(o.em)}</small>`:''}</td><td>${esc(fN(o.q))} ${u(o)}</td><td>${esc(fN(o.est))}</td><td>${o.comp?`${esc(fN(o.comp))}<small class="fl">${o.nComp} carga${o.nComp===1?'':'s'}</small>`:'—'}</td><td class="lv">${f?`<b>${esc(fN(Math.max(0,o.livre)))}</b><small class="fl">faltam ${esc(fN(o.f))}</small>`:`${esc(fN(o.livre))} ✓`}</td></tr>`; }).join('');
    return `<div class="ag-estf${r.falta.length?'':' ok'}"><b>${r.falta.length?`Estoque livre no Focco${esc(qd)}: falta${r.falta.length>1?'m':''} ${r.falta.length} ite${r.falta.length>1?'ns':'m'}`:`✓ Estoque livre no Focco${esc(qd)} cobre os ${r.conhecidos} ite${r.conhecidos>1?'ns':'m'}${r.conhecidos<r.total?' (de '+r.total+')':''}`}</b>
      <table class="ag-estt"><thead><tr><th>Item</th><th>Carga</th><th>Estoque</th><th title="Cargas já confirmadas (agendadas e não carregadas, sem o já faturado)${dia?' antes deste dia e hora':''}">Já agendado</th><th>Livre</th></tr></thead><tbody>${linhas}</tbody></table>
      <span class="ag-estn">${tc?`Já agendado = cargas confirmadas e ainda não carregadas${dia?' antes deste dia':''} (o faturado não conta: já saiu do estoque). Livre = estoque − já agendado.`:'Nenhuma outra carga confirmada usa estes itens.'}</span></div>`; }catch(er){ console.warn('[ag] estoque',er); return ''; } }
  /* peso e paletes × veículo escolhido; o menor veículo em que a carga cabe */
  function veicHtml(r){ const vk=A.jan?val('#ag-veic'):'', v=vk?veicDe(vk):null, mn=menorVeic(r), m=maiorV(); let h='';
    if(acimaMaior(r)) h+=`<div class="ag-rw ag-vc">Acima do maior veículo (${esc((m.v||{}).nome||'')}: ${fN(m.pal)} paletes · ${esc(fKg(m.kg))}). Divida a carga.</div>`;
    if(v){ const pk=(r.kg||0)-(+v.kg||0), pp=(r.pal||0)-(+v.pal||0); h+=pk>0||pp>0?`<div class="ag-rw ag-vc">Passa ${[pk>0?esc(fKg(pk)):'',pp>0?esc(fP(pp))+' paletes':''].filter(Boolean).join(' / ')} do ${esc(v.nome.toLowerCase())}.</div>`:`<div class="ag-rs ag-vok">Cabe no ${esc(v.nome.toLowerCase())}.</div>`; }
    if(mn&&(!v||mn.k!==v.k)) h+=`<div class="ag-rs">Menor veículo que leva: <b>${esc(mn.nome)}</b></div>`; return h; }
  function itensJan(x){ const its=(x.itens||[]).map(i=>Object.assign({},i)); if(!A.jan) return its;
    A.jan.el.querySelectorAll('.ag-pp').forEach(inp=>{ const i=its[+inp.dataset.k]; if(!i) return; const v=Math.round(+String(inp.value).replace(',','.')||0);
      if(v>0&&v!==ppCad(i.cod)) i.pp=v; else delete i.pp; }); return its; }
  function transps(){ const s=new Set((A.cfg.transps||[]).filter(Boolean)); todos().forEach(x=>{ if(x.transp) s.add(x.transp); }); return [...s].sort((a,b)=>a.localeCompare(b,'pt-BR')); }
  const atl=d=>{ const h=hoje(); return d===h?'Hoje':d===addD(h,1)?'Amanhã':semana(d)[0].toUpperCase()+semana(d).slice(1); };
  /* atalhos de data: os próximos dias úteis de expedição */
  /* as opções do dia na janela do pedido: como o dia fica com este pedido e se tem material */
  function diaOpcoes(x){ if(!x||!(x.itens||[]).length) return null; const lim=limiteDia(); let melhor=false;
    return semDias(5).map(d=>{ const outros=A.abertos.filter(y=>y.status==='agendado'&&y.data===d&&y._id!==x._id), xi=Object.assign({},x,{data:d,status:'agendado'});
      const r0=soma(outros), r=soma(outros.concat([xi])); let fal=[]; try{ const pl=plano(xi); fal=(xi.itens||[]).map(i=>({i,f:faltaPl(pl,xi,i)})).filter(o=>o.f&&o.f.falta>0); }catch(e){}
      const over=lim&&r.pal>lim, k=fal.length?'f':over?'w':'ok', t=fal.length?'falta '+fal[0].i.cod:over?'passa do limite':(!melhor?(melhor=true,'melhor dia · tem material'):'tem material');
      return {d,k,n:(r0.pal>0||r.pal>0)?fP(r0.pal)+' → '+fP(r.pal)+' pal.':unTxt(r),t}; }); }
  function atalhos(){ const h=hoje(), ds=[]; let d=diaUtil(h)?h:proxUtil(h,0); while(ds.length<4){ ds.push(d); d=proxUtil(d,1); } return ds; }
  const MOTIVOS=['Falta de material','Produção atrasou','Transportadora não veio','Cliente pediu para mudar','Caminhão sem espaço','Outro'];
  /* campos da carga (iguais na janela do pedido e em "Montar carga") */
  /* telefone da transportadora: botões de WhatsApp e ligar */
  function telLinks(t){ const tel=(A.cfg.tels||{})[t||'']||'', d=tel.replace(/\D/g,''); if(!t) return 'Escolha da lista. Transportadora nova: "+ Nova transportadora".'; if(!d) return 'Sem telefone: coloque em Ajustes.';
    const w=d.length<=11?'55'+d:d; return `${esc(tel)} · <a href="https://wa.me/${w}" target="_blank" rel="noopener">WhatsApp</a> · <a href="tel:+${w}">Ligar</a>`; }
  /* transportadora nova: confere se já existe parecida ("GRIBLER" × "Transportes Gribler") */
  function novaTransp(sel){ const nome=String(prompt('Nome da transportadora nova:')||'').replace(/\s+/g,' ').trim(); if(!nome){ sel.value=''; return; }
    const k=s=>norm(s).replace(/\b(transportes?|transportadora|ltda|me|eireli|logistica)\b/g,'').replace(/[^a-z0-9]/g,''), kn=k(nome), ja=transps().find(t=>{ const kt=k(t); return kt&&kn&&(kt===kn||kt.includes(kn)||kn.includes(kt)); });
    if(ja&&confirm('Já existe "'+ja+'". Usar essa?')){ sel.value=ja; return; }
    const op=document.createElement('option'); op.value=nome; op.textContent=nome; sel.insertBefore(op,sel.querySelector('option[value="__nova"]')); sel.value=nome; }
  function camposCarga(c,o){ const u=U(), sc=!!c.semCarga&&!c.carga, tl=transps(), tel=(A.cfg.tels||{})[c.transp||'']||'', vs=veics(), h=hoje();
    return `<label class="pc-campo pc-c6 ag-cg"><span>Carga do sistema</span><input id="ag-carga" type="text" value="${esc(c.carga||'')}" placeholder="${sc?'Sem carga por enquanto':'Nº da carga no Focco'}"${sc?' disabled':''}>
        <button type="button" class="ag-sc${sc?' on':''}" data-act="ag-semcarga" aria-pressed="${sc}">${sc?'✓ ':''}Sem carga por enquanto</button>${o.ehc||''}</label>
      ${(()=>{ const eb=!c.diario?bordoDe(c):null; return u.campo({r:'Ordem no diário de bordo',id:'ag-diario',v:c.diario||(eb&&eb.ord?String(eb.ord):''),col:6,im:'numeric',ph:'Nº do caminhão no diário',dica:eb&&eb.ord?'Veio do Diário de bordo de hoje: caminhão nº '+eb.ord+(eb.placa?' · '+eb.placa:'')+(eb.mot?' · '+eb.mot:'')+' (pelo pedido).':o.carga?'':'Vale para todos os pedidos da mesma carga.'}); })()}
      <label class="pc-campo pc-c6"><span>Transportadora</span><select id="ag-transp"><option value="">—</option>${(c.transp&&!tl.includes(c.transp)?tl.concat([c.transp]):tl).map(t=>`<option value="${esc(t)}"${c.transp===t?' selected':''}>${esc(t)}</option>`).join('')}<option value="__nova">+ Nova transportadora…</option></select>
        <em id="ag-teltx">${telLinks(c.transp)}</em></label>
      ${u.campo({r:'Placa',id:'ag-placa',v:c.placa||'',col:3,ph:'ABC1D23'})}
      <label class="pc-campo pc-c3"><span>Veículo</span><select id="ag-veic"><option value="">—</option>${vs.map(v=>`<option value="${esc(v.k)}"${c.veiculo===v.k?' selected':''}>${esc(v.nome)} (${fN(v.pal)} pal.)</option>`).join('')}</select></label>
      <div class="pc-c12 ag-dtw"><span class="ag-lb">Agendar para</span>
        <div class="ag-dtl"><input id="ag-data" class="txt" type="date" value="${esc(c.data||'')}" aria-label="Data do carregamento">
          <div class="ag-atl" role="group" aria-label="Atalhos de data">${(()=>{ const op=o.carga?null:diaOpcoes(c); return (op?semDias(5):atalhos()).map((d,i)=>{ const z=op&&op[i]; return `<button type="button" class="ag-atb${c.data===d?' on':''}${z?' op '+z.k:''}" data-act="ag-dt" data-v="${d}"><b>${esc(atl(d))}</b><small>${esc(brC(d))}</small>${z?`<span class="ag-opn">${esc(z.n)}</span><span class="ag-opt">${esc(z.t)}</span>`:''}</button>`; }).join(''); })()}<button type="button" class="ag-atb sd${!c.data?' on':''}" data-act="ag-dt" data-v=""><b>Sem data</b><small>esperar</small></button></div>
          <input id="ag-hora" class="txt ag-hr" type="text" list="ag-hl" value="${esc(c.hora||'')}" placeholder="Horário" aria-label="Horário (manhã, tarde ou hora)"><datalist id="ag-hl"><option value="Manhã"><option value="Tarde"><option value="07:30"><option value="13:30"></datalist></div>
        ${o.atrasado?`<label class="ag-mot"><span>A data já passou: por que vai mudar?</span><select id="ag-motivo" class="txt"><option value="">Escolha o motivo</option>${MOTIVOS.map(m=>`<option>${esc(m)}</option>`).join('')}</select></label>`:o.agendado?`<label class="ag-mot op"><span>Se mudar a data (reagendar), o motivo</span><select id="ag-motivo" class="txt"><option value="">Sem motivo</option>${MOTIVOS.map(m=>`<option>${esc(m)}</option>`).join('')}</select></label>`:''}</div>`; }
  function lerCarga(){ const scBt=A.jan&&A.jan.el.querySelector('[data-act="ag-semcarga"]'), sc=!!(scBt&&scBt.classList.contains('on'));
    return {carga:sc?'':val('#ag-carga'),semCarga:sc&&!val('#ag-carga'),diario:val('#ag-diario'),transp:val('#ag-transp'),placa:val('#ag-placa').toUpperCase(),veiculo:val('#ag-veic'),hora:val('#ag-hora'),data:val('#ag-data')}; }
  function focBox(x){ const fi=x&&x.carga?focInfo(x.carga,x):null; if(!x||!x.carga) return '';
    if(!fi) return `<div class="ag-fbx"><b>Focco</b><span>Carga ${esc(x.carga)}: não está na leitura do robô${A.robo&&A.robo.ultima?' de '+esc(hmL(A.robo.ultima)):''}.</span></div>`;
    return `<div class="ag-fbx${fi.naoEnc?' w':''}"><b>Focco · lido às ${esc(hmL(fi.lido)||'—')}</b><span>Situação: ${esc(fi.sit||'não lido')}${fi.fat?' / '+esc(fi.fat):''} · Frete: ${esc(fi.frete||'não lido')}</span><span>Cidade/UF e representante: não lido · Bloqueio de crédito, entrega prometida e NF: não lido</span>${fi.naoEnc?`<span class="ag-f">Não encontrada na última leitura (sumiu às ${esc(hmL(fi.naoEnc))}). O painel não apagou: confira no Focco.</span>`:''}</div>`; }
  function janela(x){ const u=U(); if(A.jan) A.jan.fechar(); const novo=!!(A.ed&&A.ed.novo), h=hoje(); A.ed.x=x;
    const atrasado=!novo&&x.status==='agendado'&&x.data&&x.data<h, pl=plano();
    const ehc=pedList(x).length>1?`<button type="button" class="ag-sc ag-ec${ehCarga(x)?' on':''}" data-act="ag-ehcarga" aria-pressed="${ehCarga(x)}">${ehCarga(x)?'✓ ':''}Estes ${pedList(x).length} pedidos são uma carga</button>`:'';
    const form=`<div class="pc-form ag-fm">
        ${novo?u.campo({r:'Número do pedido',id:'ag-ped',v:'',obr:1,col:12,im:'numeric',dica:'O PDF não trouxe o número.'}):''}
        ${novo?'':solHtml(x)}
        ${u.campo({r:'Cliente',id:'ag-cli',v:x.cliente||((focCompleta(x)||{}).cliente)||'',col:6,ph:'Nome do cliente'})}
        ${empCampo(x.empresa,false)}
        ${camposCarga(x,{ehc,atrasado,agendado:!novo&&x.status==='agendado'})}
        ${u.campo({r:'Observação',id:'ag-obs',tipo:'area',v:x.obs||'',col:12,ph:'Ex.: cliente pediu para antes, entrega parcial, falta produzir o AC3…'})}
      </div>`;
    const temH=!novo&&(x.hist||[]).length;
    const gj=novo?[]:pedCliDe(x), cab=gj.length&&(gj.length>1||(gj[0].ns||[]).length>1)?`<div class="ag-jcab"><div class="ag-jcr"><span>Cliente</span><span>Pedidos</span></div>${gj.map(g=>`<div class="ag-jcl"><b title="${esc(g.cli)}">${esc(g.cli==='—'?'Pedidos da carga':g.cli||'cliente não lido')}</b>${pedChips(g.ns,12)}</div>`).join('')}</div>`:'';
    const corpo=`${cab}<div class="ag-tabs" role="tablist"><button type="button" class="on" data-act="ag-tab" data-v="dados">Dados</button><button type="button" data-act="ag-tab" data-v="itens">Itens (${(x.itens||[]).length})</button>${temH?'<button type="button" data-act="ag-tab" data-v="hist">Histórico</button>':''}</div>
      <section class="ag-sec on" data-tab="dados"><div class="ag-jg">${form}<aside class="ag-res">${focBox(x)}<div id="ag-totp">${totpHtml(x)}</div><div class="ag-diap" id="ag-diap">${diaHtml(x.data||'',x)}</div></aside></div></section>
      <section class="ag-sec" data-tab="itens"><h3 class="ag-h3">Itens do pedido</h3>${itensTab(x,x.status==='agendado'?pl:null)}</section>
      ${temH?`<section class="ag-sec" data-tab="hist"><details class="ag-hist"><summary>Histórico (${x.hist.length})</summary>${u.tempo(x.hist.slice().reverse().map(e=>({t:e.t,q:new Date(e.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})+(e.por?' · '+e.por:'')})))}</details></section>`:''}`;
    const fechado=x.status==='carregado'||x.status==='cancelado', vNovo=!!(A.ed&&A.ed.virt&&A.ed.virt.tipo==='novo');
    const rod=vNovo?`<span class="ag-vnv">Ainda não foi salvo: só vira agendamento quando você salvar.</span><span style="flex:1"></span>${pode()?u.bt('Salvar','ag-salvar',{dv:x._id||''}):''}`:`${!novo&&x.origem==='focco'&&x.status==='aguardando'&&pode()?u.bt('Devolver para Do Focco','ag-devolver',{sec:1,dv:x._id}):''}${!novo?(fechado?u.bt('Reabrir','ag-reabrir',{sec:1,dv:x._id}):u.bt('Cancelar pedido','ag-cancelar',{sec:1,dv:x._id}))+u.bt('Apagar','ag-apagar',{sec:1,dv:x._id,cls:'ag-apg'})+(!fechado&&(x.itens||[]).some(i=>qtdDe(i)>1)?u.bt('Dividir','ag-dividir',{sec:1,dv:x._id,cls:'ag-dvb'}):''):''}<span style="flex:1"></span>
      ${!novo?u.bt('Copiar nº','ag-copiarids',{sec:1,dv:x._id}):''}${!novo&&x.aberto&&pode()?u.bt(x.fat?'✓ Faturado':'Faturado','ag-etapa',{sec:1,dv:'fat|'+x._id}):''}${!novo&&x.status==='agendado'&&pode()?u.bt('Reagendar','ag-reag',{sec:1,dv:x._id}):''}${!novo&&x.status==='agendado'?u.bt('Carregou','ag-carregou',{sec:1,dv:x._id}):''}${pode()?u.bt(!novo&&solDo(x)&&solDo(x).st!=='liberado'?'Salvar e avisar o representante':'Salvar','ag-salvar',{dv:x._id||''}):''}`;
    const sub=novo?[empTxt(x),A.ed.arquivo||''].filter(Boolean).join(' · '):[empTxt(x),STN[x.status]||'',x.data?'para '+br(x.data)+' ('+semana(x.data)+')':'',cargaTxt(x),x.transp||'',x.parcial&&x.parcial.de?'parte de uma entrega parcial':''].filter(Boolean).join(' · ');
    let snap=''; const fot=()=>{ try{ return [...A.jan.el.querySelectorAll('input,select,textarea')].map(e=>e.type==='checkbox'?e.checked:e.value).join('\u0001')+'|'+[...A.jan.el.querySelectorAll('.ag-sc,.ag-ec')].map(b=>b.classList.contains('on')).join(); }catch(e){ return ''; } };
    const npl=pedList(x).length, tit=novo?'Pedido novo':x.carga&&!x.semCarga?'Carga '+x.carga+(npl>1?' · '+npl+' pedidos':''):npl>1?npl+' pedidos':'Pedido '+(x.pedido||'');
    A.jan=u.janela({tit,sub:(vNovo?'Do Focco · ainda não salvo · ':'')+sub,corpo,rodape:rod,larga:true,foco:novo,
      antesFechar:()=>{ const mudou=snap&&fot()!==snap; return !mudou||confirm('Descartar alterações?'); },aoFechar:()=>{ A.jan=null; A.ed=null; }});
    A.jan.el.classList.add('ag-jan'); setTimeout(()=>{ if(A.jan) snap=fot(); },120); }
  /* o dia escolhido: o que já está nele + este pedido, a capacidade e o que vai faltar (com os pedidos antes e a produção) */
  function diaHtml(d,x){ if(!d) return `<div class="ag-rl">Dia do carregamento</div><p class="ag-dv">Sem data: o pedido fica em "Esperando data".</p>`;
    const outros=A.abertos.filter(y=>y.status==='agendado'&&y.data===d&&y._id!==x._id), xi=Object.assign({},x,{itens:itensJan(x),data:d,status:'agendado'});
    const r0=soma(outros), r=soma(outros.concat([xi])), lim=limiteDia(), pl=plano(xi), fer=feriado(d);
    const fal=(xi.itens||[]).map(i=>({i,f:faltaPl(pl,xi,i)})).filter(o=>o.f&&o.f.falta>0);
    return `<div class="ag-rl">${esc(atl(d))} · ${esc(brC(d))} (${esc(semana(d))})</div>
      ${!diaUtil(d)?`<p class="ag-dv ag-f">${fer?'Feriado: '+esc(fer.nome||'feriado'):'Dia sem expedição'}.</p>`:''}
      <p class="ag-dv">${outros.length?`Já tem ${outros.length} pedido${outros.length>1?'s':''} (${esc(palTxt(r0))}).`:'Nenhum outro pedido neste dia.'}</p>
      <p class="ag-dv">Com este pedido fica <b>${esc(totDia(r))}</b>${r.kg?' · '+esc(fKg(r.kg)):''}</p>
      ${lim&&r.pal>lim?`<p class="ag-dv ag-wn">Passa do limite de ${fN(lim)} paletes por dia.</p>`:''}
      ${fal.length?`<p class="ag-dv ag-f">Vai faltar: ${fal.map(o=>esc(o.i.cod)+' '+fN(o.f.falta)).join(' · ')}</p>`:''}`; }
  function janAtualiza(){ if(A.jan&&A.ed&&A.ed.carga){ const dv=val('#ag-data'); A.jan.el.querySelectorAll('.ag-atb').forEach(b=>b.classList.toggle('on',(b.dataset.v||'')===dv)); return; } if(!A.jan||!A.ed||!A.ed.x) return; const x=Object.assign({},A.ed.x,{itens:itensJan(A.ed.x)});
    A.jan.el.querySelectorAll('.ag-pl').forEach(td=>{ const i=x.itens[+td.dataset.k]; if(!i) return; const pp=ppDe(i); td.textContent=pp>0&&qtdDe(i)>0?fP(qtdDe(i)/pp):'—'; });
    A.jan.el.querySelectorAll('.ag-pp').forEach(i=>i.classList.toggle('vz',!(+i.value>0)));
    const t=A.jan.el.querySelector('#ag-totp'); if(t) t.innerHTML=totpHtml(x);
    const dv=val('#ag-data'); A.jan.el.querySelectorAll('.ag-atb').forEach(b=>b.classList.toggle('on',(b.dataset.v||'')===dv));
    const dp=A.jan.el.querySelector('#ag-diap'); if(dp) dp.innerHTML=diaHtml(dv,A.ed.x); }
  function editar(id){ const x=deId(id); if(!x) return; A.ed={id}; janela(x); }
  P.agAbrir=id=>{ if(deId(id)) editar(id); };
  /* 02/12/2026: paletes, unidades e peso de uma lista de itens (para a janela da carga na TV do diário) */
  /* 21/12: o tablet do supervisor (sem o módulo de Agendamentos) precisa do "por palete" para os paletes do pátio e do que sai */
  let cfgPalLido=false; P.agCfgPal=()=>{ if(cfgPalLido||!P.db()) return; cfgPalLido=true; P.db().doc('config/agendamentos').get().then(g=>{ if(g.exists) A.cfg=Object.assign({transps:[],pp:{}},A.cfg||{},g.data()); P.rerender(); }).catch(()=>{ cfgPalLido=false; }); };
  P.agSomaItens=its=>{ try{ const r=soma([{itens:(its||[]).map(i=>({cod:i.c,desc:i.d||'',un:i.un||'',qtd:+i.q||0,pend:+i.q||0}))}]); return {pal:r.pal,semPal:r.semPal,un:r.un,kg:r.kg||0,porCod:Object.fromEntries(r.it.map(o=>[String(o.cod).toUpperCase(),o.pal]))}; }catch(e){ return null; } };
  const val=s=>{ const e=A.jan&&A.jan.el.querySelector(s); return e?String(e.value||'').trim():''; };
  async function salvarCfg(o){ try{ await P.db().doc('config/agendamentos').set(o,{merge:true}); Object.keys(o).forEach(k=>{ A.cfg[k]=typeof o[k]==='object'&&!Array.isArray(o[k])?Object.assign({},A.cfg[k]||{},o[k]):o[k]; }); }catch(e){ console.warn('[agend] config',e); } }
  /* campos que valem para a carga inteira (mesmo caminhão) */
  const CAMPOS_CARGA=[['diario','Diário de bordo'],['transp','Transportadora'],['placa','Placa'],['veiculo','Veículo'],['hora','Horário']];
  async function salvar(id){ const novo=!!(A.ed&&A.ed.novo), base=A.ed&&A.ed.x;
    const ecBt=A.jan&&A.jan.el.querySelector('[data-act="ag-ehcarga"]'); const emp=empLida(); if(emp===false) return;
    const c=lerCarga(); const sc=c.semCarga||(!c.carga&&!!(A.jan.el.querySelector('[data-act="ag-semcarga"].on')));
    const o=Object.assign({...(ecBt?{ehCarga:ecBt.classList.contains('on')}:{}),cliente:val('#ag-cli'),obs:val('#ag-obs')},c,{semCarga:sc});
    const its=base?itensJan(base):null;
    let x; if(novo){ const ped=val('#ag-ped').replace(/\s+/g,''); if(!ped){ P.toast('Digite o número do pedido.'); return; } id=docId(ped); x=deId(id);
      Object.assign(o,{...(A.ed.R.empresa?{empresa:A.ed.R.empresa}:{}),itens:its||A.ed.R.itens,total:A.ed.R.total,relData:A.ed.R.relData,arquivo:A.ed.arquivo}); if(!x) o.pedido=ped; }
    else { x=deId(id); if(its) o.itens=its; const fc=x&&focCompleta(Object.assign({},x,{cliente:o.cliente||x.cliente})); if(fc){ Object.keys(fc).forEach(k=>{ if(!(k in o)||!o[k]) o[k]=fc[k]; }); } }
    const vt=A.ed&&A.ed.virt; if(vt&&vt.tipo==='novo'){ Object.keys(vt.doc).forEach(k=>{ if(!(k in o)) o[k]=vt.doc[k]; }); if(x&&x.status==='devolvido') x=null; }
    else if(vt&&vt.tipo==='junta'){ Object.keys(vt.up).forEach(k=>{ if(!(k in o)||k==='itens') o[k]=k==='itens'&&its?its:vt.up[k]; }); }
    if(o.carga) o.semCarga=false; if(emp!==undefined) o.empresa=emp;
    if(vt){ const src=vt.doc||vt.up||{}; ['empresa','cliente','transp','placa','cidade','uf','rep'].forEach(k=>{ if((o[k]==null||o[k]==='')&&src[k]) o[k]=src[k]; }); }
    /* data que já passou mudando: pede o motivo (vai para os indicadores) */
    const atrasado=x&&x.status==='agendado'&&x.data&&x.data<hoje()&&(x.data||'')!==o.data;
    if(atrasado&&o.data){ const m=val('#ag-motivo'); if(!m){ P.toast('Escolha o motivo do atraso.'); const s=A.jan.el.querySelector('#ag-motivo'); if(s) s.focus(); return; } }
    if(comSaldo()&&o.data&&(!x||!x.data)){ const si=saldoIdade(); if(si.k==='crit'&&!confirm('O saldo do Focco tem '+si.t+'. Agendar mesmo assim?')) return; }
    const rg=x?reagDe(x,o.data,val('#ag-motivo')):null; if(rg) Object.assign(o,rg);
    const st=x&&(x.status==='carregado'||x.status==='cancelado')?x.status:(o.data?'agendado':'aguardando');
    if(st==='agendado'&&!(x&&x.status==='agendado')&&!P.agConfirma()){ P.toast('Sem permissão para confirmar o dia: salve sem data (fica Aguardando). '+P.agConfirmaMsg); return; }
    o.status=st; o.aberto=st==='aguardando'||st==='agendado';
    const mud=[]; if(vt) mud.push(vt.txt); if(!x&&!vt) mud.push('Criado à mão (PDF sem número)');
    if(x){ if((x.data||'')!==o.data) mud.push(o.data?(x.data?(rg?'Reagendado de ':'Data mudou de ')+br(x.data)+' para '+br(o.data):'Agendado para '+br(o.data)):'Data tirada (voltou a esperar data)');
      if(rg&&rg.reag[rg.reag.length-1].motivo) mud.push('Motivo: '+rg.reag[rg.reag.length-1].motivo);
      if(emp!==undefined&&empTxt({empresa:emp})!==empTxt(x)) mud.push(emp?'Empresa: '+empTxt({empresa:emp})+' (à mão)':'Empresa tirada');
      [['cliente','Cliente'],['carga','Carga']].concat(CAMPOS_CARGA,[['obs','Observação']]).forEach(([k,r])=>{ if((x[k]||'')!==(o[k]||'')) mud.push(r+(o[k]?': '+String(k==='veiculo'?(veicDe(o[k])||{}).nome||o[k]:o[k]).slice(0,60):' apagado')); });
      if(!!x.semCarga!==sc&&sc) mud.push('Sem carga por enquanto'); }
    /* 04/12/2026 ("não deixar agendar duas vezes o mesmo pedido"): pedido que já está em outro agendamento aberto com dia marcado não é agendado de novo.
       Quem salva escolhe: tirar o pedido do outro agendamento (que é cancelado se ficar sem pedidos) ou não salvar. */
    if(st==='agendado'){ const nrm=v=>String(v||'').replace(/\D/g,''), meus=[...new Set(((o.pedidos&&o.pedidos.length?o.pedidos:(x&&x.pedidos&&x.pedidos.length?x.pedidos:String(o.pedido||(x&&x.pedido)||'').split(/[^\d]+/)))||[]).map(nrm).filter(Boolean))];
      const pedsY=y=>[...new Set((y.pedidos&&y.pedidos.length?y.pedidos:String(y.pedido||'').split(/[^\d]+/)).map(nrm).filter(Boolean))];
      const dup=meus.length?A.abertos.filter(y=>y._id!==id&&y.status==='agendado'&&y.aberto!==false&&pedsY(y).some(p=>meus.includes(p))):[];
      if(dup.length){ const txt=dup.map(y=>{ const ps=pedsY(y).filter(p=>meus.includes(p)); return 'pedido'+(ps.length>1?'s ':' ')+ps.join(', ')+' já agendado'+(ps.length>1?'s':'')+(y.carga?' na carga '+String(y.carga).replace(/^0+(?=\d)/,''):'')+(y.data?' para '+br(y.data):'')+(y.cliente?' ('+y.cliente+')':''); }).join('\n');
        if(!confirm('Não dá para agendar o mesmo pedido duas vezes:\n'+txt+'\n\nOK = tirar esse(s) pedido(s) do outro agendamento e agendar aqui.\nCancelar = não salvar.')) return;
        for(const y of dup){ const fica=pedsY(y).filter(p=>!meus.includes(p)), sai=pedsY(y).filter(p=>meus.includes(p)), alvo='agendamento '+(o.carga?'da carga '+String(o.carga).replace(/^0+(?=\d)/,''):'do pedido '+meus.join(', '));
          const up=fica.length?{pedidos:fica,pedido:fica.join(', ')}:{status:'cancelado',aberto:false,motivoCanc:'Pedido agendado em outro agendamento'};
          try{ await grava(y._id,up,(fica.length?'Pedido'+(sai.length>1?'s ':' ')+sai.join(', ')+' saiu deste agendamento: foi para o '+alvo+' (confira os itens)':'Cancelado: o'+(sai.length>1?'s pedidos ':' pedido ')+sai.join(', ')+' foi para o '+alvo)); }catch(e){ P.erro('Não consegui tirar o pedido do outro agendamento',e); return; } } } }
    try{ await grava(id,o,mud.join(' · ')||null);
      /* mesma carga = mesmo caminhão: diário, transportadora, placa, veículo e horário valem para os outros pedidos abertos da carga */
      if(o.carga){ for(const y of A.abertos.filter(y=>y._id!==id&&y.carga===o.carga)){ const up={}, tx=[]; CAMPOS_CARGA.forEach(([k,r])=>{ if(o[k]&&(y[k]||'')!==o[k]){ up[k]=o[k]; tx.push(r+': '+(k==='veiculo'?(veicDe(o[k])||{}).nome||o[k]:o[k])); } }); if(tx.length) await grava(y._id,up,tx.join(' · ')+' (pela carga '+o.carga+')'); } }
      const cfg={}; if(o.transp&&!(A.cfg.transps||[]).includes(o.transp)) cfg.transps=(A.cfg.transps||[]).concat([o.transp]).sort((a,b)=>a.localeCompare(b,'pt-BR')).slice(-300);
      const pp={}; (o.itens||[]).forEach(i=>{ if(+i.pp>0&&+(A.cfg.pp||{})[String(i.cod).toUpperCase()]!==+i.pp) pp[String(i.cod).toUpperCase()]=+i.pp; }); if(Object.keys(pp).length) cfg.pp=pp;
      if(Object.keys(cfg).length) salvarCfg(cfg);
      /* confirmou a data: a solicitação do representante fica liberada (e ele é avisado) */
      const sl=x?solDo(x):null; if(sl&&o.data&&o.data>=hoje()&&st==='agendado'&&P.bordoLibera&&(sl.st!=='liberado'||!sl.lib||sl.lib.dia!==o.data||(sl.lib.hora||'')!==(o.hora||''))){ try{ await P.bordoLibera(sl._id,{dia:o.data,hora:o.hora||'',veic:o.veiculo||''}); }catch(e){ console.warn('[agend] solicitação',e); } }
      if(A.jan) A.jan.fechar(); const r=soma([deId(id)||o]);
      P.toast(o.data&&st==='agendado'?'Agendado para '+br(o.data)+' ('+semana(o.data)+') · '+palTxt(r)+'.':'Salvo.'); if(A.aba!=='quadro'){ if(st==='agendado') A.aba='agendado'; else if(st==='aguardando') A.aba='aguardando'; } P.rerender(); }
    catch(e){ P.erro(e); } }
  /* 07/12/2026 ("tudo tem que se conectar: uma de amanhã já carregou"): carregou antes do dia agendado = antecipado, sozinho.
     A data vai para o dia em que carregou, com antecip[{auto:true}] e reag[ant:true] (métrica Antecipados; não conta como reagendamento). */
  const antCarregou=(x,em)=>{ const h=hoje(); if(!(x&&x.data&&x.data>h)) return null; return {data:h,antecip:(x.antecip||[]).concat([{de:x.data,em,por:eu(),auto:true}]).slice(-10),reag:(x.reag||[]).concat([{de:x.data,para:h,motivo:'',em,ant:true}]).slice(-20)}; };
  async function mudaStatus(id,st,txt){ const x=deId(id); if(!x) return; const agora=new Date();
    const o={status:st,aberto:st==='aguardando'||st==='agendado'}; if(!o.aberto) o.fechadoEm=agora.toISOString(); const ac=st==='carregado'?antCarregou(x,agora.toISOString()):null; if(st==='carregado'){ o.carregadoEm=agora.toISOString(); o.carregadoDia=hoje(); Object.assign(o,ac||{}); }
    try{ await grava(id,o,txt+(st==='carregado'?' às '+agora.toTimeString().slice(0,5):'')+(ac?' · antecipado (era '+br(x.data)+')':'')); if(A.jan) A.jan.fechar(); P.toast('Pedido '+x.pedido+': '+(STN[st]||st).toLowerCase()+'.'); P.rerender(); }catch(e){ P.erro(e); } }
  /* situação na expedição de um grupo (carga): separado / chegou / carregou, com a hora */
  async function etapa(ids,k){ const xs=ids.map(deId).filter(Boolean); if(!xs.length) return; const agora=new Date(), hhmm=agora.toTimeString().slice(0,5);
    if(k==='carregou'){ if(!confirm('Marcar '+(xs.length>1?'os '+xs.length+' pedidos desta carga':'o pedido '+xs[0].pedido)+' como carregado?')) return;
      for(const x of xs){ const ac=antCarregou(x,agora.toISOString()); await grava(x._id,Object.assign({status:'carregado',aberto:false,fechadoEm:agora.toISOString(),carregadoEm:agora.toISOString(),carregadoDia:hoje()},ac||{}),'Carregado às '+hhmm+(ac?' · antecipado (era '+br(x.data)+')':'')); }
      P.toast((xs.length>1?xs.length+' pedidos carregados':'Pedido '+xs[0].pedido+' carregado')+' às '+hhmm+'.'); P.rerender(); return; }
    const liga=!xs.every(x=>x[k]); const nome=k==='sep'?'Separado':k==='fat'?'Faturado':'Caminhão chegou';
    for(const x of xs) await grava(x._id,{[k]:liga?agora.toISOString():null},liga?nome+' às '+hhmm:nome+' desmarcado');
    if(k==='fat') P.toast(liga?(xs.length>1?xs.length+' pedidos faturados':'Pedido '+xs[0].pedido+' faturado')+' às '+hhmm+', falta carregar.':'Faturado desmarcado.');
    if(A.jan&&A.jan.el.querySelector('[data-act="ag-etapa"]')) A.jan.fechar();
    P.rerender(); }
  /* entrega parcial: o que vai agora fica neste agendamento; o resto vira outro, esperando data */
  function janDividir(id){ const u=U(), x=deId(id); if(!x) return; if(A.jan) A.jan.fechar(); A.ed={dividir:id};
    const its=(x.itens||[]).map((i,k)=>({i,k})).filter(o=>qtdDe(o.i)>0);
    const corpo=`<p class="ag-dica">Digite quanto vai <b>agora</b> em cada item. O que sobrar vira outro agendamento do mesmo pedido, em "Esperando data".</p>
      <table class="ag-pit ag-dvt"><thead><tr><th>Item</th><th class="dir">Pendente</th><th class="dir">Vai agora</th></tr></thead><tbody>${its.map(o=>`<tr><td><b>${esc(o.i.cod)}</b> <span>${esc(o.i.desc||'')}</span></td><td class="dir">${esc(qtdUn(qtdDe(o.i),o.i.un))}</td><td class="dir"><input class="txt ag-dvq" type="number" min="0" max="${qtdDe(o.i)}" step="1" data-k="${o.k}" value="${qtdDe(o.i)}"></td></tr>`).join('')}</tbody></table>`;
    A.jan=u.janela({tit:'Dividir o pedido '+pedCurto(x),sub:'Entrega parcial',corpo,rodape:`<span style="flex:1"></span>${u.bt('Dividir','ag-dvsalvar',{dv:id})}`,aoFechar:()=>{ A.jan=null; A.ed=null; }}); A.jan.el.classList.add('ag-jan'); }
  async function salvarDividir(id){ const x=deId(id); if(!x) return; const q={}; A.jan.el.querySelectorAll('.ag-dvq').forEach(i=>{ q[+i.dataset.k]=Math.max(0,+i.value||0); });
    const agora=[], resto=[]; let mudou=false;
    (x.itens||[]).forEach((i,k)=>{ const p=qtdDe(i); if(!(k in q)){ agora.push(i); return; } const a=Math.min(p,q[k]); if(a<p) mudou=true;
      const fr=+i.qtd>0?(+i.valor||0)/(+i.qtd):0;
      if(a>0) agora.push(Object.assign({},i,{pend:a})); if(p-a>0) resto.push(Object.assign({},i,{pend:p-a,qtd:p-a,atend:0,canc:0,valor:Math.round(fr*(p-a)*100)/100})); });
    if(!mudou||!resto.length){ P.toast('Nada para dividir: tudo vai agora.'); return; }
    let n=2; while(deId(x._id+'-r'+n)) n++; const nid=x._id+'-r'+n, tot=Math.round(resto.reduce((s,i)=>s+(+i.valor||0),0)*100)/100;
    try{ await grava(nid,{pedido:x.pedido,pedidos:pedList(x),empresa:x.empresa||null,cliente:x.cliente||'',itens:resto,total:tot,relData:x.relData||'',arquivo:x.arquivo||'',carga:'',transp:'',obs:'',data:'',status:'aguardando',aberto:true,parcial:{de:x._id}},'Resto da entrega parcial do pedido '+pedCurto(x));
      await grava(x._id,{itens:agora,parcial:Object.assign({},x.parcial||{},{resto:nid})},'Entrega parcial: o resto ('+resto.map(i=>i.cod+' '+fN(i.pend)).join(', ')+') foi para outro agendamento');
      A.jan.fechar(); P.toast('Pedido dividido: o resto está em "Esperando data".'); P.rerender(); }catch(e){ P.erro(e); } }
  /* mover para outro dia (arrastar no calendário ou "passar para o próximo dia útil"), pedindo o motivo se a data já passou */
  function janMotivo(tit,cb){ const u=U(); if(A.jan) A.jan.fechar(); A.ed={motivo:true,cb};
    A.jan=u.janela({tit,corpo:`<label class="pc-campo"><span>Motivo</span><select id="ag-motivo" class="txt"><option value="">Escolha o motivo</option>${MOTIVOS.map(m=>`<option>${esc(m)}</option>`).join('')}</select></label>`,rodape:`<span style="flex:1"></span>${u.bt('Confirmar','ag-motok')}`,aoFechar:()=>{ A.jan=null; A.ed=null; }}); A.jan.el.classList.add('ag-jan'); }
  /* reagendamento (25/11, ajuste "incluir possibilidade de reagendado"): toda mudança de data de um pedido JÁ agendado fica em
     reag[{de,para,motivo,em}] — aparece como "reagendado · era 24/11" e conta nos Indicadores. Data que já passou exige o motivo
     (também vai para atrasos[], como antes). */
  /* 07/12/2026 ("tem que existir uma métrica para os reagendados também"): cada mudança guarda quem fez (por). Mudar para um dia ANTES do que estava
     é antecipação, não reagendamento: vai com ant:true + antecip[] (métrica Antecipados), como o botão "Antecipar para hoje". */
  function reagDe(x,para,motivo){ if(!(x&&x.status==='agendado'&&x.data&&para&&para!==x.data)) return null; const em=new Date().toISOString(), m=motivo&&motivo!=='-'?motivo:'', ant=para<x.data;
    const o={reag:(x.reag||[]).concat([Object.assign({de:x.data,para,motivo:m,em,por:eu()},ant?{ant:true}:{})]).slice(-20)};
    if(ant) o.antecip=(x.antecip||[]).concat([{de:x.data,em,por:eu()}]).slice(-10);
    else if(x.data<hoje()&&m) o.atrasos=(x.atrasos||[]).concat([{de:x.data,para,motivo:m,em}]).slice(-20); return o; }
  async function moverPara(ids,d,como,motivoDado){ let xs=ids.map(deId).filter(x=>x&&x.aberto); if(!xs.length||!d) return; const h=hoje();
    const atr=xs.filter(x=>x.status==='agendado'&&x.data&&x.data<h&&x.data!==d);
    const naoConf=P.agConfirma()?[]:xs.filter(x=>x.status!=='agendado'); if(naoConf.length){ P.toast((naoConf.length===xs.length?'':naoConf.length+' sem dia ficaram como estavam. ')+P.agConfirmaMsg); xs=xs.filter(x=>x.status==='agendado'); if(!xs.length) return; }
    const vai=async motivo=>{ for(const x of xs){ if(x.data===d&&x.status==='agendado') continue; const o=Object.assign({data:d,status:'agendado',aberto:true},reagDe(x,d,motivo)||{});
        await grava(x._id,o,(x.data?(x.status==='agendado'?(d<x.data?'Antecipado de ':'Reagendado de '):'Data mudou de ')+br(x.data)+' para '+br(d):'Agendado para '+br(d))+' ('+como+')'+(motivo&&motivo!=='-'?' · Motivo: '+motivo:'')); }
      P.toast(xs.length+' pedido'+(xs.length>1?'s':'')+' reagendado'+(xs.length>1?'s':'')+' para '+br(d)+' ('+semana(d)+').'); A.cal=d; A.mes=d.slice(0,7); P.rerender(); };
    if(atr.length&&!(motivoDado&&motivoDado!=='-')) janMotivo('A data já passou: por que vai para '+brC(d)+'?',m=>vai(m)); else await vai(motivoDado||''); }
  /* 07/12/2026 ("uma métrica, um botão no agendamento com antecipado para hoje"): o botão "Antecipar para hoje" fica no quadro (bordo.js,
     anteciparHoje). Grava antecip[{de,em,por}] (métrica "Antecipados" dos Indicadores) e reag[] com ant:true, que NÃO conta como reagendamento. */
  /* janela Reagendar: nova data (atalhos dos dias úteis) + motivo (obrigatório se a data já passou) */
  function janReagendar(ids){ const u=U(); if(A.jan) A.jan.fechar(); const xs=ids.map(deId).filter(Boolean); if(!xs.length) return; const h=hoje(), atr=xs.some(x=>x.data&&x.data<h);
    A.ed={reag:ids}; const d0=xs[0].data||'';
    const corpo=`<p class="ag-dica">${xs.length>1?xs.length+' pedidos · ':''}${esc(xs.map(pedCurto).join(', '))}${d0?' · hoje está para <b>'+esc(br(d0))+'</b>':''}</p>
      <div class="ag-dtl"><input id="ag-data" class="txt" type="date" value="" aria-label="Nova data">
        <div class="ag-atl" role="group" aria-label="Atalhos de data">${atalhos().filter(d=>d!==d0).map(d=>`<button type="button" class="ag-atb" data-act="ag-dt" data-v="${d}"><b>${esc(atl(d))}</b><small>${esc(brC(d))}</small></button>`).join('')}</div></div>
      <label class="pc-campo ag-mt"><span>Motivo${atr?' (a data já passou)':' (opcional)'}</span><select id="ag-motivo" class="txt"><option value="">${atr?'Escolha o motivo':'Sem motivo'}</option>${MOTIVOS.map(m=>`<option>${esc(m)}</option>`).join('')}</select></label>`;
    A.jan=u.janela({tit:'Reagendar',corpo,rodape:`<span style="flex:1"></span>${u.bt('Reagendar','ag-reagok')}`,aoFechar:()=>{ A.jan=null; A.ed=null; }}); A.jan.el.classList.add('ag-jan'); }
  const reagTxt=x=>{ const r=x.reag||[]; if(!r.length) return ''; const u=r[r.length-1]; if(u.ant) return 'antecipado · era '+brC(u.de); return 'reagendado'+(r.length>1?' '+r.length+'x':'')+' · era '+brC(r[0].de); };
  const reagTit=x=>(x.reag||[]).map(e=>brC(e.de)+' → '+brC(e.para)+(e.motivo?' ('+e.motivo+')':'')).join(' · ');

  /* ---------- tela: lista em colunas, um cartão por carga dentro do dia ---------- */
  /* busca por material (25/11, ajuste: "a pesquisa pelo material tem que funcionar pra eu saber o quanto já tenho comprometido"):
     soma o item em todos os pedidos em aberto (com os filtros de empresa/diário/faturado), por dia, contra o estoque */
  function compDados(q,xs){ const ps=norm(q).split(/\s+/).filter(Boolean); if(!ps.length||norm(q).replace(/\s/g,'').length<2) return [];
    const m={}; xs.forEach(x=>(x.itens||[]).forEach(i=>{ const q=qtdDe(i); if(!(q>0)) return; const t=norm(i.cod+' '+(i.desc||'')); if(!ps.every(p=>t.includes(p))) return;
      const c=String(i.cod).toUpperCase(), o=m[c]||(m[c]={cod:c,desc:i.desc||'',un:i.un||'',pp:ppDe(i),ag:0,es:0,fat:0,dias:{},ids:new Set()});
      o.ids.add(x._id); if(x.status==='agendado'){ o.ag+=q; if(x.data) o.dias[x.data]=(o.dias[x.data]||0)+q; if(x.fat) o.fat+=q; } else o.es+=q; }));
    return Object.values(m).sort((a,b)=>(b.ag+b.es)-(a.ag+a.es)); }
  function comp(){ const its=compDados(A.q,fE(A.abertos)); if(!its.length) return '';
    const h=hoje(), vv=(q,o)=>o.pp>0?`<b>${esc(fP(q/o.pp))} pal.</b><small>${esc(qtdUn(q,o.un))}</small>`:`<b>${esc(qtdUn(q,o.un))}</b>`;
    const lin=o=>{ const sd=saldoTotal(o.cod), so=sd.q-o.ag, so2=so-o.es, ds=Object.keys(o.dias).sort();
      return `<tr><td><b>${esc(o.cod)}</b><span>${esc(o.desc)}</span><button type="button" class="lnk" data-act="ag-copiarids" data-v="${esc([...o.ids].join(','))}">Copiar pedidos (${o.ids.size})</button></td>
        <td class="dir">${o.ag>0?vv(o.ag,o):'—'}</td>
        <td><div class="ag-cpdias">${ds.map(d=>`<span class="${d<h?'atr':''}">${esc(d===h?'Hoje':d===addD(h,1)?'Amanhã':brC(d))} <b>${esc(o.pp>0?fP(o.dias[d]/o.pp)+' pal.':fN(o.dias[d])+' '+String(o.un).toLowerCase())}</b></span>`).join('')||'—'}</div></td>
        <td class="dir">${o.fat>0?vv(o.fat,o):'—'}</td><td class="dir">${o.es>0?vv(o.es,o):'—'}</td>${!comSaldo()?'</tr>':`
        <td class="dir">${sd.fonte?vv(sd.q,o):'<small>sem saldo</small>'}</td>
        <td class="dir">${sd.fonte?`<span class="${so<0?'ag-wn c':'ag-okt'}">${so<0?'falta ':''}${vv(Math.abs(so),o)}</span>${o.es>0?`<small class="${so2<0?'ag-wn':''}">${so2<0?'falta '+esc(o.pp>0?fP(-so2/o.pp)+' pal.':qtdUn(-so2,o.un)):'sobra '+esc(o.pp>0?fP(so2/o.pp)+' pal.':qtdUn(so2,o.un))} com esperando data</small>`:''}`:'—'}</td></tr>`}`; };
    const cs=comSaldo(), em=cs&&its.map(o=>saldoTotal(o.cod)).find(x=>x.fonte);
    return `<section class="ag-comp" aria-label="Material comprometido"><header><h3>Comprometido em agendamentos</h3><small>${its.length} ite${its.length>1?'ns':'m'} com "${esc(A.q.trim())}" nos pedidos em aberto${temFiltro()&&(A.emp||A.soDiario||A.soFat)?' (com os filtros)':''}${em&&em.em?' · estoque de '+esc(br(em.em.slice(0,10)))+(em.em.length>10?' '+esc(em.em.slice(11,16)):''):''}</small></header>
      <div class="ag-cpw"><table class="ag-cpt"><thead><tr><th>Material</th><th class="dir">Agendado</th><th>Por dia</th><th class="dir">Faturado</th><th class="dir">Esperando data</th>${cs?'<th class="dir">Estoque</th><th class="dir">Sobra</th>':''}</tr></thead><tbody>${its.slice(0,8).map(lin).join('')}</tbody></table></div>
      ${its.length>8?`<p class="ag-dica">Mostrando 8 de ${its.length}. Digite mais do nome ou o código para achar o item.</p>`:''}</section>`; }
  function filtra(xs){ const ps=norm(A.q).split(/\s+/).filter(Boolean); if(!ps.length) return xs;
    return xs.filter(x=>{ const t=norm([x.pedido,x.cliente,x.carga,diarioDe(x),x.transp,x.placa,x.obs,empTxt(x),x.empresa&&x.empresa.nome,(x.itens||[]).map(i=>i.cod+' '+i.desc).join(' ')].join(' ')); return ps.every(p=>t.includes(p)); }); }
  /* o mesmo número de pedido em outro agendamento aberto */
  function dupDe(x){ const ps=pedList(x); return A.abertos.filter(y=>y._id!==x._id&&!(x.parcial&&(x.parcial.de===y._id||x.parcial.resto===y._id))&&!(y.parcial&&(y.parcial.de===x._id||y.parcial.resto===x._id))&&pedList(y).some(p=>ps.includes(p))); }
  function linha(x,o){ o=o||{}; const ss=faltasDe(x), h=hoje(), atras=x.status==='agendado'&&x.data&&x.data<h, r=soma([x]), n=(x.itens||[]).length, dup=x.aberto?dupDe(x):[];
    const sub=[(()=>{ const t=solTxt(pedList(x)); return t?`<span class="ag-stx info">${esc(t)}</span>`:''; })(),o.emCarga?'':empTxt(x)?`<span class="ag-emp ${/fixcol/i.test(empCurto(x.empresa))?'fx':'cf'}" title="${esc(empTxt(x))}">${esc(empCurto(x.empresa))}</span>`:`<span class="ag-semp" title="Importado antes de o painel ler a empresa: importe o PDF de novo">sem empresa</span>`,pedList(x).length>1?(o.emCarga?`<span class="ag-pls" title="${esc(pedTodos(x))}">${pedList(x).length} pedidos</span>`:`<span class="ag-pls">${ehCarga(x)?'carga com '+pedList(x).length+' pedidos: ':'pedidos '}${esc(pedTodos(x))}</span>`):'',x.parcial&&(x.parcial.de||x.parcial.resto)?'<span class="ag-stx info">entrega parcial</span>':'',x.fat&&x.aberto?`<span class="ag-fat" title="Faturado em ${esc(new Date(x.fat).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}))}">faturado ${esc(hm(x.fat))} · falta carregar</span>`:'',reagTxt(x)?`<span class="ag-rg" title="${esc(reagTit(x))}">${esc(reagTxt(x))}</span>`:'',dup.length?`<span class="ag-wn" title="Também em: ${esc(dup.map(pedCurto).join(', '))}">pedido repetido</span>`:'',o.st?`<span class="ag-stx ${STT[x.status]}">${esc(STN[x.status])}${x.data?' '+esc(brC(x.data)):''}${x.carregadoEm&&String(x.carregadoEm).length>10?' às '+esc(new Date(x.carregadoEm).toTimeString().slice(0,5)):''}</span>`:'',!o.semCarga&&cargaTxt(x)&&!/^Carga/i.test(pedCurto(x))?esc(cargaTxt(x)):'',!o.semCarga&&x.diario?esc(diarioTxt(x)):'',!o.semCarga&&x.transp?esc(x.transp):'',n+' ite'+(n>1?'ns':'m'),ss.length?`<span class="ag-wn${ss.length===n?' c':''}">falta estoque em ${ss.length} ite${ss.length>1?'ns':'m'}</span>`:''].filter(Boolean).join(' · ');
    return `<div class="ag-ln${atras?' atr':''}${A.sel.has(x._id)?' sel':''}"data-act="ag-abrir" data-v="${esc(x._id)}" data-b="${esc(norm([x.pedido,x.cliente,x.carga,x.transp,x.placa,x.obs,cargaTxt(x),diarioTxt(x),empTxt(x),x.empresa&&x.empresa.nome,(x.itens||[]).map(i=>i.cod+' '+(i.desc||'')).join(' ')].join(' ')))}">
      <div class="ag-pd">${o.ck&&pode()?`<input type="checkbox" class="ag-ck" data-act="ag-sel" data-v="${esc(x._id)}" aria-label="Marcar o pedido ${esc(x.pedido)}"${A.sel.has(x._id)?' checked':''}>`:''}<b title="${esc(pedTodos(x))}">${esc(pedCurto(x))}</b></div>
      <div class="ag-mid"><div class="ag-cl">${x.cliente?esc(x.cliente):'<span class="ag-scl">Sem cliente · abra para conferir os pedidos da carga</span>'}</div><div class="ag-sub">${sub}</div>${x.obs?`<div class="ag-obs">${esc(x.obs)}</div>`:''}</div>
      <div class="ag-qt">${esc(unTxt(r))}</div>
      <div class="ag-ac">${o.semCarga?`<button type="button" class="lnk ag-psep" data-act="ag-pdfsep" data-v="${esc(x._id)}" title="Separar o material antes de montar a carga">PDF de separação</button>`:''}${o.bt&&(pode()||o.bt[1]==='ag-abrir')?`<button type="button" class="ag-bt${o.bt[2]?' sec':''}" data-act="${o.bt[1]}" data-v="${esc(x._id)}">${esc(pode()?o.bt[0]:'Ver')}</button>`:''}</div></div>`; }
  const UNN={SC:['saco','sacos'],FD:['fardo','fardos'],CX:['caixa','caixas'],BD:['balde','baldes'],UN:['unidade','unidades'],PC:['peça','peças'],GL:['galão','galões'],LT:['litro','litros'],KG:['kg','kg'],PT:['pote','potes'],RL:['rolo','rolos']};
  const unN=(u,q)=>{ const n=UNN[String(u||'').toUpperCase()]; return n?(Math.abs(q-1)<1e-9?n[0]:n[1]):String(u||'').toLowerCase(); };
  const qtdUn=(q,u)=>fN(q)+' '+unN(u,q);
  /* o que não vai em palete (sem palete cadastrado), somado por unidade: "10 fardos · 40 caixas" */
  function fora(r){ const m={}; r.it.filter(i=>i.pal==null).forEach(i=>{ m[i.un]=(m[i.un]||0)+i.q; }); return Object.keys(m).map(u=>[u,m[u]]); }
  const foraTxt=r=>fora(r).map(([u,q])=>qtdUn(q,u)).join(' · ');
  /* total do dia: "10,41 paletes · 10 fardos" */
  const totDia=r=>[r.pal>0?fP(r.pal)+' palete'+(Math.floor(r.pal*100+1e-6)===100?'':'s'):'',foraTxt(r)].filter(Boolean).join(' · ')||'—';
  const totLin=r=>`<b class="ag-tp">${esc(totDia(r))}</b>`;
  const hm=iso=>iso?new Date(iso).toTimeString().slice(0,5):'';
  /* grupos do dia: uma carga (nº ou "são uma carga") = um cartão; pedidos sem carga ficam juntos no fim. Ordem = ordem de carregamento */
  function gruposDia(xs){ const g=new Map(); xs.forEach(x=>{ const k=x.carga?'c:'+x.carga:ehCarga(x)?'r:'+x._id:'sem'; (g.get(k)||g.set(k,[]).get(k)).push(x); });
    const ord=k=>{ const ys=g.get(k), m=Math.min(...ys.map(y=>+y.ordemDia>0?+y.ordemDia:99)); return m; };
    return [...g.keys()].sort((a,b)=>a==='sem'?1:b==='sem'?-1:(ord(a)-ord(b))||a.localeCompare(b,'pt-BR',{numeric:true})).map(k=>({k,ys:g.get(k)})); }
  /* ---------- Focco: carga pelo número (o mesmo do campo Carga) ---------- */
  const cgN=v=>String(v||'').replace(/\D/g,'');
  const empD=e=>(String(e||'').match(/Empresa\s*(\d+)/i)||String(e||'').match(/^(\d+)\s*[-–]/)||[])[1]||'';
  function focMonta(docs){ const m={}, dia0={}; let lido=''; docs.forEach(D=>{ if(D.lido&&D.lido>lido) lido=D.lido; Object.entries(D.cargas||{}).flatMap(([num,c])=>[[num,c,'']].concat((c.outras||[]).map(x=>[num,x,empD(x.emp)]))).forEach(([num,c,ed])=>{ const k0=cgN(num); if(!k0) return; const k=ed?k0+'~'+ed:k0;
      const it=c.it||[], o={num:k0,fid:k,dia:D.dia,emp:c.emp||'',sit:c.sit||'',it,q:0,at:0,sd:0,ca:0,pl:0,semAt:0,em:D.em||'',iniEm:c.iniEm||'',okEm:c.okEm||'',naoEnc:c.naoEnc||'',lido:D.lido||''};
      it.forEach(i=>{ o.q+=+i.q||0; if(i.at==null) o.semAt++; else o.at+=+i.at||0; o.sd+=i.sd!=null?(+i.sd||0):Math.max(0,(+i.q||0)-(+i.at||0)); o.ca+=+i.ca||0; o.pl+=+i.pl||0; });
      if(!m[k]||String(D.dia)>String(m[k].dia)) m[k]=o; });
      const dd=dia0[D.dia]={n:0,pl:0,it:{}}; Object.values(D.cargas||{}).flatMap(c=>[c].concat(c.outras||[])).forEach(c=>{ dd.n++; (c.it||[]).forEach(i=>{ dd.pl+=(+i.q>0&&+i.at>0)?(+i.pl||0)*(+i.at)/(+i.q):0; const cc=String(i.c||'').toUpperCase(); if(!cc) return;
        const t=dd.it[cc]||(dd.it[cc]={cod:i.c,desc:i.d||'',un:i.um||'',q:0,at:0}); t.q+=Math.max(0,(+i.q||0)-(+i.ca||0)); t.at+=+i.at||0; }); }); });
    m._lido=lido; m._dia=dia0; return m; }
  /* tela "Gerenciar cargas" (cargasfocco/gerenciar): pedidos, cliente, transportadora e placa das cargas ainda não faturadas totalmente */
  /* 02/12/2026 · o mesmo nº de carga na Colafix (empresa 1) e na Fixcol (empresa 9): o robô manda a outra em cargas[nº].outras.
     fid = "nº" (a 1ª) ou "nº~9" (a da outra empresa). alvo = agendamento (empresa e pedidos) para escolher a certa. */
  function fidPar(v){ const t=String(v||''), i=t.indexOf('~'); return i>=0?{k:cgN(t.slice(0,i)),e:t.slice(i+1).replace(/\D/g,'')}:{k:cgN(t),e:''}; }
  function gerCands(k){ const c=k&&A.ger&&(A.ger.cargas||{})[k]; return c?[{c,fid:k}].concat((c.outras||[]).map(x=>({c:x,fid:k+'~'+empD(x.emp)}))):[]; }
  function alvoEmp(alvo){ if(!alvo) return ''; if(alvo.empresa&&alvo.empresa.cod) return String(alvo.empresa.cod); return ''; }
  function escolheCand(cs,e,alvo){ if(!cs.length) return null; if(cs.length===1&&!e) return cs[0];
    if(e){ const x=cs.find(o=>empD(o.c.emp)===e)||cs.find(o=>o.fid.endsWith('~'+e)); if(x) return x; }
    const ae=alvoEmp(alvo); if(ae){ const x=cs.find(o=>empD(o.c.emp)===ae); if(x) return x; }
    const ps=alvo?pedList(alvo).map(p=>String(p).replace(/\D/g,'')):[]; if(ps.length){ const x=cs.find(o=>(o.c.peds||[]).some(p=>ps.includes(String(p.n).replace(/\D/g,'')))); if(x) return x; }
    return cs[0]; }
  function fidDe(num,alvo){ const P_=fidPar(num); if(!P_.k) return ''; const cs=gerCands(P_.k); if(cs.length){ const x=escolheCand(cs,P_.e,alvo); return x?x.fid:P_.k; }
    if(P_.e) return P_.k+'~'+P_.e; const ae=alvoEmp(alvo); if(ae&&A.foc&&A.foc[P_.k+'~'+ae]) return P_.k+'~'+ae; return P_.k; }
  function focG(num,alvo){ const P_=fidPar(num), x=escolheCand(gerCands(P_.k),P_.e,alvo); if(!x) return null; const k=P_.k, c=x.c;
    const it=[]; (c.peds||[]).forEach(p=>(p.it||[]).forEach(i=>it.push(Object.assign({ped:p.n},i))));
    const o={num:k,fid:x.fid,dia:c.dia||'',emp:c.emp||'',sit:c.sit||'',fat:c.fat||'',transp:c.transp||'',placa:c.placa||'',mot:c.mot||'',frete:c.frete||'',peds:c.peds||[],it,q:0,at:0,sd:0,ca:0,pl:+c.pl||0,semAt:0,ger:true,naoEnc:c.naoEnc||'',lido:(A.ger&&A.ger.lido)||''};
    it.forEach(i=>{ o.q+=+i.q||0; if(i.at==null) o.semAt++; else o.at+=+i.at||0; o.sd+=i.sd!=null?(+i.sd||0):Math.max(0,(+i.q||0)-(+i.at||0)); o.ca+=+i.ca||0; }); return o; }
  function focDia(f,alvo){ if(!A.foc||!f) return null; const P_=fidPar(f), g=focG(f,alvo), e=P_.e||(g?empD(g.emp):'')||alvoEmp(alvo);
    const cs=Object.keys(A.foc).filter(x=>x===P_.k||x.startsWith(P_.k+'~')).map(x=>A.foc[x]); if(!cs.length) return null; return (e&&cs.find(o=>empD(o.emp)===e))||(P_.e?null:cs[0]); }
  const focDe=(num,alvo)=>{ const f=fidDe(num,alvo); if(!f) return null; return focDia(f,alvo)||focG(f,alvo); };
  /* 29/11/2026 · o que o robô sabe da carga (dado do robô: só avisa, nunca bloqueia; sempre com a hora da leitura) */
  function focInfo(num,alvo){ const fd=fidDe(num,alvo), k=fidPar(fd).k; if(!k) return null; const f=focDia(fd,alvo), g=focG(fd,alvo); if(!f&&!g) return null;
    return {num:k,fid:fd,emp:(g&&g.emp)||(f&&f.emp)||'',frete:(g&&g.frete)||'',naoEnc:(f&&f.naoEnc)||(!f&&g&&g.naoEnc)||'',lido:(f&&f.lido)||(g&&g.lido)||'',fat:(g&&g.fat)||'',sit:(f&&f.sit)||(g&&g.sit)||'',peds:((g&&g.peds)||[]).map(p=>String(p.n)),ger:!!g}; }
  const hmL=iso=>{ if(!iso) return ''; const d=new Date(iso), l=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); return l===hoje()?hm(iso):brC(l)+' '+hm(iso); };
  const freteSelo=fi=>fi?(fi.frete?`<span class="agq-s i" title="Tipo de frete no Focco (lido às ${esc(hmL(fi.lido))})">${esc(/fob/i.test(fi.frete)?'FOB':/cif/i.test(fi.frete)?'CIF':fi.frete)}</span>`:(fi.ger?'':'')):'';
  const naoEncSelo=fi=>fi&&fi.naoEnc?`<span class="agq-s w" title="Esta carga estava na leitura anterior e não apareceu na de ${esc(hmL(fi.lido))}. O painel não apagou: confira no Focco se foi desmontada.">não encontrada na última leitura</span>`:'';
  const focFechada=o=>/fech/i.test(o.sit);
  /* 29/11/2026 · mudou no Focco entre duas leituras (itens, quantidades, peso)? Registra no histórico do pedido:
     "Focco alterou AC0019 de 1.152 para 960 sc (leitura de 30/11 08:00)". Guarda a última versão vista em focSnap. Não muda os itens
     do agendamento (isso continua no "Usar os itens do Focco"); só avisa. Roda no painel de quem pode gravar, uma vez por leitura. */
  const snapDe=o=>{ const m={}; focItens(o).forEach(i=>{ const c=String(i.cod).toUpperCase(); m[c]=(m[c]||0)+(qtdDe(i)||0); }); return {it:m,pl:Math.round(+o.pl||0)}; };
  let _vig='';
  async function focVigia(){ if(!pode()||!A.lido.a) return; const chave=[(A.foc&&A.foc._lido)||'',(A.ger&&A.ger.lido)||''].join('|'); if(!chave.replace('|','')||chave===_vig) return; _vig=chave;
    for(const x of A.abertos.filter(x=>x.carga&&x.status!=='devolvido')){ let o=focDe(x.carga,x), fi=focInfo(x.carga,x);
      /* 04/12: os pedidos do agendamento saíram da carga dele e estão TODOS numa outra carga do Focco (mesma empresa) → troca o nº da carga */
      try{ const nr=v=>String(v||'').replace(/\D/g,''), meus=[...new Set((x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[^\d]+/)).map(nr).filter(Boolean))];
        const cur=o&&!(fi&&fi.naoEnc)?(fi&&fi.peds&&fi.peds.length?fi.peds:(o.peds||[]).map(p=>p.n)).map(nr):[];
        /* 04/12 tarde ("ainda está ali? sempre considerar o do Focco"): as cargas do Focco (mesma empresa) que têm pedidos deste agendamento;
           vale a que tem mais deles e, empatando, a mais nova (dia e nº). Se não for a do agendamento, troca. */
        const ae=alvoEmp(x), seqN=c=>+(cgN(c.num).slice(-2))||0, cands=meus.length?focLista().filter(c=>!c.naoEnc&&!(focInfo(c.fid||c.num)||{}).naoEnc&&(!ae||empD(c.emp)===ae)).map(c=>({c,n:meus.filter(p=>(c.peds||[]).some(q=>nr(q.n)===p)).length})).filter(z=>z.n>0):[];
        cands.sort((a,b)=>b.n-a.n||String(b.c.dia||'').localeCompare(String(a.c.dia||''))||seqN(b.c)-seqN(a.c));
        if(cands.length){ const best=cands[0].c, curZ=cgN(x.carga).replace(/^0+/,''), curC=cands.find(z=>cgN(z.c.num).replace(/^0+/,'')===curZ);
          if(cgN(best.num).replace(/^0+/,'')!==curZ&&(!curC||cands[0].n>curC.n||(cands[0].n===curC.n&&best!==curC.c))){ const nv=best, em=new Date().toISOString(), lt=(A.ger&&A.ger.lido)||em;
            const v0=x.focSnap, meuIt={}; (x.itens||[]).forEach(i=>{ const c=String(i.cod).toUpperCase(); meuIt[c]=(meuIt[c]||0)+(qtdDe(i)||0); });
            const iguais=!(x.itens||[]).length||(v0&&v0.it&&Object.keys(Object.assign({},meuIt,v0.it)).every(c=>Math.round(meuIt[c]||0)===Math.round(v0.it[c]||0)));
            const z=v=>cgN(v).replace(/^0+/,''), troca=iguais&&(nv.it||[]).length;
            const up=Object.assign({carga:nv.num,focSnap:troca?snapDe(nv):null},troca?{itens:focItens(nv,x.itens)}:{},{hist:(x.hist||[]).concat([{em,por:'robô do Focco',t:'Focco: os pedidos foram para a carga '+z(nv.num)+' (era '+z(x.carga)+')'+(troca?' · itens atualizados com os do Focco':'')+' (leitura de '+brC(String(lt).slice(0,10))+' '+hm(lt)+')'}]).slice(-40)});
            await P.db().collection(COL).doc(x._id).set(up,{merge:true}); local(x._id,up); Object.assign(x,up); o=focDe(x.carga,x); fi=focInfo(x.carga,x); } } }catch(e){ console.warn('[agend] troca de carga',e); }
      if(!o||!fi||fi.naoEnc) continue;
      /* 04/12/2026 ("não puxou todos os pedidos, por quê?"): o agendamento guardava só os pedidos do dia em que foi criado; pedido que o
         faturamento juntou depois na carga do Focco não entrava. Agora, a cada leitura, pedido novo da carga entra no agendamento (fica no
         histórico) e, se os itens do agendamento ainda são os do Focco (iguais à última versão vista), os itens passam a ser os de agora.
         Pedido que saiu do Focco não é tirado: só fica anotado. */
      try{ const fp=[...new Set((fi.peds||[]).map(p=>String(p).replace(/\D/g,'')).filter(Boolean))], ap=[...new Set((x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[^\d]+/)).map(p=>String(p).replace(/\D/g,'')).filter(Boolean))];
        const emOutro=new Set(A.abertos.filter(y=>y._id!==x._id&&y.status==='agendado'&&y.aberto!==false).flatMap(y=>(y.pedidos&&y.pedidos.length?y.pedidos:String(y.pedido||'').split(/[^\d]+/)).map(p=>String(p).replace(/\D/g,''))));
        /* 04/12: pedido que já está em outro agendamento aberto não entra aqui (não agendar duas vezes o mesmo pedido) */
        const novos=fp.filter(p=>!ap.includes(p)&&!emOutro.has(p)), sairam=ap.filter(p=>fp.length&&!fp.includes(p)), jaAvisou=(x.focSaiu||'')===sairam.join(',');
        if(novos.length||(sairam.length&&!jaAvisou)){ const em=new Date().toISOString(), lt=fi.lido||em, up={}, tx=[];
          if(novos.length){ const ps=ap.concat(novos); Object.assign(up,{pedidos:ps,pedido:ps.join(', ')},ps.length>1?{ehCarga:true}:{}); tx.push('entrou'+(novos.length>1?'ram':'')+' na carga o'+(novos.length>1?'s':'')+' pedido'+(novos.length>1?'s ':' ')+novos.join(', '));
            const v0=x.focSnap, meu={}; (x.itens||[]).forEach(i=>{ const c=String(i.cod).toUpperCase(); meu[c]=(meu[c]||0)+(qtdDe(i)||0); });
            const iguais=v0&&v0.it&&Object.keys(Object.assign({},meu,v0.it)).every(c=>Math.round(meu[c]||0)===Math.round(v0.it[c]||0));
            if((o.it||[]).length&&(iguais||!(x.itens||[]).length)){ up.itens=focItens(o,x.itens); up.focSnap=snapDe(o); tx.push('itens atualizados com os do Focco'); } }
          if(sairam.length&&!jaAvisou){ up.focSaiu=sairam.join(','); tx.push((sairam.length>1?'os pedidos ':'o pedido ')+sairam.join(', ')+' não est'+(sairam.length>1?'ão':'á')+' mais na carga (continua'+(sairam.length>1?'m':'')+' aqui; confira)'); }
          up.hist=(x.hist||[]).concat([{em,por:'robô do Focco',t:'Focco: '+tx.join(' · ')+' (leitura de '+brC(String(lt).slice(0,10))+' '+hm(lt)+')'}]).slice(-40);
          await P.db().collection(COL).doc(x._id).set(up,{merge:true}); local(x._id,up); Object.assign(x,up); } }catch(e){ console.warn('[agend] pedidos do Focco',e); }
      if(!(o.it||[]).length) continue;
      const n=snapDe(o), v=x.focSnap; if(!v||!v.it){ try{ await P.db().collection(COL).doc(x._id).set({focSnap:n},{merge:true}); x.focSnap=n; }catch(e){} continue; }
      const tx=[]; new Set(Object.keys(n.it).concat(Object.keys(v.it))).forEach(c=>{ const a=v.it[c]||0, b=n.it[c]||0; if(Math.round(a)!==Math.round(b)){ const un=((x.itens||[]).find(i=>String(i.cod).toUpperCase()===c)||{}).un||''; tx.push(c+(a&&!b?' saiu (era '+fN(a)+')':!a?' entrou ('+fN(b)+')':' de '+fN(a)+' para '+fN(b))+(un?' '+String(un).toLowerCase():'')); } });
      if(v.pl&&n.pl&&Math.abs(v.pl-n.pl)>=1) tx.push('peso de '+fKg(v.pl)+' para '+fKg(n.pl));
      if(!tx.length) continue; const em=new Date().toISOString(), lt=fi.lido||em;
      const hs=(x.hist||[]).concat([{em,por:'robô do Focco',t:'Focco alterou '+tx.join(' · ')+' (leitura de '+brC(String(lt).slice(0,10))+' '+hm(lt)+')'}]).slice(-40);
      try{ await P.db().collection(COL).doc(x._id).set({focSnap:n,hist:hs},{merge:true}); local(x._id,{focSnap:n,hist:hs}); }catch(e){ console.warn('[agend] vigia',e); } } }
  const focOk=o=>o.q>0&&!o.semAt&&o.sd<=0.0001;
  /* 28/11/2026 ("algo que ainda seja necessário daquela aba de cargas, mas que funcione no agendamento"):
     carga do Focco vira agendamento · diferença Focco × agendado · carregado de verdade por dia */
  const focEmp=v=>{ const m=String(v||'').match(/(\d+)\s*[-–]\s*(.+)$/); return m?{cod:m[1],nome:m[2].trim()}:null; };
  const focItens=(o,velhos)=>{ const pp={}; (velhos||[]).forEach(i=>{ if(+i.pp>0) pp[String(i.cod).toUpperCase()]=+i.pp; });
    const m=new Map(); o.it.forEach(i=>{ const c=String(i.c).toUpperCase(), q=+i.q||0, ca=+i.ca||0, x=m.get(c)||Object.assign({cod:i.c,desc:i.d||'',un:i.um||'',qtd:0,atend:0,canc:0,pend:0,valor:0},pp[c]?{pp:pp[c]}:{});
      x.qtd+=q; x.atend+=+i.at||0; x.canc+=ca; x.pend+=Math.max(0,q-ca); m.set(c,x); }); return [...m.values()]; };
  const focLista=()=>{ const m=new Map(); if(A.foc) Object.keys(A.foc).filter(k=>k[0]!=='_').forEach(k=>m.set(k,A.foc[k])); if(A.ger) Object.keys(A.ger.cargas||{}).forEach(k=>gerCands(cgN(k)).forEach(x=>{ const g=focG(x.fid); if(g) m.set(x.fid,g); })); return [...m.values()]; };
  const focPeds=o=>(o.peds||[]).map(p=>String(p.n));
  /* agendamento aberto que já tem algum pedido desta carga (veio da solicitação ou do PDF) */
  const focJunta=o=>{ const ps=focPeds(o); return ps.length?A.abertos.find(x=>!cgN(x.carga)&&pedList(x).some(p=>ps.includes(String(p)))):null; };
  /* 30/11/2026 · "mesmo sem agenda tem que aparecer nos totais, para ter uma estimativa do quanto vai carregar no dia; entra como não
     agendado": carga do Focco ainda sem agendamento cujo pedido está num caminhão de hoje no Diário de bordo conta no dia de hoje, à parte. */
  function naoAgDia(d){ if(d!==hoje()||!(A.bordo||[]).length) return []; const ps=new Set((A.bordo||[]).filter(e=>!e.des).flatMap(e=>(e.peds||[]).map(nPd)).filter(Boolean)); if(!ps.size) return [];
    const L=focLivres(); return L.ab.concat(L.ok).filter(o=>(o.peds||[]).some(p=>ps.has(nPd(p.n)))).map(o=>({_id:'foc'+o.num,carga:o.num,cliente:[...new Set((o.peds||[]).map(p=>p.cli).filter(Boolean))].join(' / '),
      pedidos:focPeds(o),itens:focItens(o),status:'agendado',data:d,aberto:true,_naoAg:true,_ok:focOk(o)})); }
  function naoAgHtml(d){ const xs=naoAgDia(d); if(!xs.length) return ''; const r=soma(xs);
    return `<div class="ag-nag"><b>Não agendado · no diário de bordo hoje</b><span>${esc(totDia(r))}${r.kg?' · '+esc(fKg(r.kg)):''}</span><ul>${xs.map(x=>`<li>Carga ${esc(x.carga)} · ${esc(x.cliente||'')} · ${esc(totDia(soma([x])))}${x._ok?' · já atendida no Focco':''} <button type="button" class="lnk" data-act="ag-diafoc" data-v="${esc(x.carga)}">abrir no Do Focco</button></li>`).join('')}</ul></div>`; }
  function focLivres(){ const ag=new Set(), ign0=A.cfg.focIgn||{}, ign={}; todos().forEach(x=>{ if(x.status==='devolvido') return; const k=fidDe(x.carga,x); if(k) ag.add(k); });
    focLista().forEach(o=>{ const f=o.fid||o.num; if(ign0[f]) ign[o.num===f?o.num:f]=1; }); const ig=o=>!!ign0[o.fid||o.num];
    /* 04/12 ("está duplicando as cargas, são os mesmos pedidos"): carga do Focco cujos pedidos já estão todos num agendamento aberto não é
       "sem agendamento" (o faturamento remontou a carga com outro número); a vigia troca o nº da carga no agendamento */
    const pAg=new Set(todos().filter(x=>x.status==='agendado'&&x.aberto!==false).flatMap(x=>(x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[^\d]+/)).map(p=>String(p).replace(/\D/g,''))).filter(Boolean));
    const jaAg=o=>{ const ps=(o.peds||[]).map(p=>String(p.n).replace(/\D/g,'')).filter(Boolean); return ps.length>0&&ps.some(p=>pAg.has(p)); };
    const xs=focLista().filter(o=>!ag.has(o.fid||o.num)&&!jaAg(o)).sort((a,b)=>String(b.dia).localeCompare(String(a.dia))||b.num.localeCompare(a.num));
    /* 02/12/2026 ("se não está no Focco e não está pedindo agendamento não tem por que estar aqui"): carga que sumiu da última leitura
       do robô (naoEnc) só fica na lista se algum pedido dela tiver solicitação de representante; senão vai para "Sumiram do Focco" */
    const solOk=!P.bordoSolPronto||P.bordoSolPronto();
    const sumiu=o=>{ const fi=focInfo(o.fid||o.num); if(!(fi&&fi.naoEnc)&&!o.naoEnc) return false; if(!solOk) return false; return !solInfo((o.peds||[]).map(p=>String(p.n))); };
    const ys=xs.filter(o=>!sumiu(o));
    return {ab:ys.filter(o=>!ig(o)&&!focOk(o)&&o.q>0), ok:ys.filter(o=>!ig(o)&&focOk(o)), ign:ys.filter(o=>ig(o)), sum:xs.filter(o=>sumiu(o)&&!ig(o))}; }
  function focDif(o,ys){ const a={}, f={}, d={}; ys.forEach(y=>(y.itens||[]).forEach(i=>{ const c=String(i.cod).toUpperCase(); a[c]=(a[c]||0)+qtdDe(i); d[c]=d[c]||i.un||''; }));
    o.it.forEach(i=>{ const c=String(i.c).toUpperCase(); f[c]=(f[c]||0)+Math.max(0,(+i.q||0)-(+i.ca||0)); d[c]=d[c]||i.um||''; });
    const out=[]; new Set([...Object.keys(a),...Object.keys(f)]).forEach(c=>{ const va=a[c]||0, vf=f[c]||0; if(Math.abs(va-vf)>0.001) out.push({c,a:va,f:vf,un:d[c]}); });
    return out.sort((x,y)=>x.c.localeCompare(y.c)); }
  const difTxt=z=>z.a<=0?z.c+' só no Focco ('+qtdUn(z.f,z.un)+')':z.f<=0?z.c+' não está na carga do Focco (agendado '+qtdUn(z.a,z.un)+')':z.c+': agendado '+fN(z.a)+' · Focco '+qtdUn(z.f,z.un);
  function focDifHtml(o,ys){ const df=focDif(o,ys); if(!df.length) return '';
    return `<div class="ag-fdif"><b>Diferente do agendado</b><span>${df.slice(0,6).map(z=>esc(difTxt(z))).join(' · ')}${df.length>6?' · +'+(df.length-6):''}</span>${pode()?(ys.length===1?`<button type="button" class="ag-bt sec" data-act="ag-focusar" data-v="${esc(ys[0]._id)}|${esc(o.num)}">Usar os itens do Focco</button>`:'<small>vários pedidos: acerte no Focco ou reimporte o PDF de cada pedido</small>'):''}</div>`; }
  const trNome=t=>String(t||'').replace(/^\d+\s*-\s*/,'').trim();
  async function focAgendar(num){ const o=focG(num)||focDe(num); if(!o){ P.toast('Carga não encontrada.'); return; }
    const ps=focPeds(o), e=focEmp(o.emp), cli=[...new Set((o.peds||[]).map(p=>p.cli).filter(Boolean))].join(' / '), j=focJunta(o);
    const p0=(o.peds||[])[0]||{}, ex={}; ['cid','uf','rep'].forEach(k=>{ const v=p0[k]||o[k]; if(v) ex[k==='cid'?'cidade':k]=v; });
    const base=Object.assign(e?{empresa:e}:{},ex,{carga:o.num,focDia:o.dia,focSnap:snapDe(o),itens:focItens(o,j&&j.itens)},ps.length?{pedidos:ps,pedido:ps.join(', ')}:{},ps.length>1?{ehCarga:true}:{});
    /* 29/11/2026 ("Analisar não pode gravar"): abrir só mostra. O agendamento só é criado (ou ligado) no Salvar; fechar descarta. */
    if(j){ const up=Object.assign({},base,{cliente:j.cliente||cli,transp:j.transp||trNome(o.transp),placa:j.placa||o.placa||''});
      A.ed={id:j._id,virt:{tipo:'junta',up,txt:'Ligado à carga '+o.num+' do Focco: itens, pedidos e cliente do Focco'}}; janela(Object.assign({},j,up)); return; }
    const id=ps.length?docId(ps.join('_')):'c'+o.num, ja=deId(id); if(ja&&ja.status!=='devolvido'){ editar(id); return; }
    const doc=Object.assign(base,{origem:'focco',total:0,relData:'',cliente:cli,transp:trNome(o.transp),placa:o.placa||'',obs:'',data:'',status:'aguardando',aberto:true},ps.length?{}:{pedido:'',pedidos:[]});
    A.ed={id,virt:{tipo:'novo',doc,txt:(ja?'Agendado de novo pela':'Criado pela')+' carga '+o.num+' do Focco ('+br(o.dia)+')'}}; janela(Object.assign({_id:id,hist:(ja&&ja.hist)||[]},doc)); }
  /* devolver uma carga criada por engano para "Do Focco" (fica no histórico; a carga volta para a lista do Focco) */
  async function devolverFoc(id){ const x=deId(id); if(!x) return; if(!confirm('Devolver '+(x.carga?'a carga '+x.carga:'o pedido '+pedCurto(x))+' para "Do Focco"? Ele sai dos agendamentos e a carga volta para a lista do Focco.')) return;
    try{ await grava(id,{status:'devolvido',aberto:false,data:'',fechadoEm:new Date().toISOString()},'Devolvido para "Do Focco" (criado por engano)'); if(A.jan) A.jan.fechar(); P.toast('Devolvido para "Do Focco".'); P.rerender(); }catch(e){ P.erro(e); } }
  async function focUsar(id,num){ const x=deId(id), o=focDe(num,x); if(!x||!o) return; const df=focDif(o,[x]);
    try{ await grava(id,{itens:focItens(o,x.itens)},'Itens trocados pelos da carga '+o.num+' do Focco: '+df.map(difTxt).join(' · ')); P.toast('Itens iguais aos da carga '+o.num+' do Focco.'); P.rerender(); }catch(e){ P.erro(e); } }
  function vFocco(){ const u=U(), L=Object.assign({},focLivres()), lin=o=>{ const its=focItens(o), r=soma([{itens:its}]), e=focEmp(o.emp);
      const ps=o.peds||[], j=focJunta(o), cl=[...new Set(ps.map(p=>p.cli).filter(Boolean))];
      const cE=e?empCurto(e):'', st=[o.sit,o.fat].filter(Boolean).join(' · '), eb=bordoDe({_id:'',carga:'',pedidos:ps.map(p=>String(p.n))});
      return `<article class="ag-fl ag-fl2${j?' jt':''}" data-b="${esc(norm([o.num,o.emp,o.sit,ps.map(p=>p.n+' '+p.cli).join(' '),o.it.map(i=>i.c+' '+(i.d||'')).join(' ')].join(' ')))}">
        <div class="ag-fl2m"><div class="ag-fl2t"><b>Carga ${esc(o.num)}</b>${cE?`<span class="ag-emp ${/fixcol/i.test(cE)?'fx':'cf'}">${esc(cE)}</span>`:''}<span class="ag-fl2d">${esc(brC(o.dia))}</span>${st?`<span class="ag-fl2s${/aberta/i.test(o.sit||'')?' ab':''}">${esc(st)}</span>`:''}</div>
          <div class="ag-ccl" title="${esc(cl.join(' / '))}">${cl.length?esc(cl[0])+(cl.length>1?` <span class="ag-ccm">+${cl.length-1} cliente${cl.length>2?'s':''}</span>`:''):'<span class="ag-fl2x">Cliente aparece quando o robô ler o "Gerenciar cargas"</span>'}</div>
          <small class="ag-ccd">${[ps.length?(ps.length>1?`<span title="${esc(ps.map(p=>p.n).join(', '))}">${ps.length} pedidos</span>`:'Pedido '+esc(ps[0].n)):'',trNome(o.transp)?'<span>Transp.</span> '+esc(trNome(o.transp)):'',o.placa?esc(o.placa):'',o.at>0?'já atendido '+esc(fN(o.at))+' de '+esc(fN(o.q)):''].filter(Boolean).join(' · ')}</small>
          <div class="ag-fl2i">${r.it.slice(0,5).map(i=>`<span><b>${esc(i.cod)}</b> ${esc(qtdUn(i.q,i.un))}</span>`).join('')}${r.it.length>5?`<span class="mais">+${r.it.length-5} itens</span>`:''}</div>
          ${eb&&eb.ord?`<small class="ag-flj">No diário de bordo hoje: caminhão nº ${esc(eb.ord)}${eb.placa?' · '+esc(eb.placa):''}${eb.mot?' · '+esc(eb.mot):''}</small>`:''}${j?`<small class="ag-flj">Já tem agendamento do pedido ${esc(pedCurto(j))}${j.data?' para '+esc(brC(j.data)):' esperando data'}: vou só juntar</small>`:''}</div>
        <div class="ag-flp"><b class="ag-tp">${esc(totDia(r))}</b><small>${o.pl?esc(fKg(o.pl)):''}</small></div>
        <div class="ag-fla">${pode()?`<button type="button" class="ag-bt" data-act="ag-focag" data-v="${esc(o.fid||o.num)}">${j?'Juntar':'Agendar'}</button>`:''}${itBt('ag-focit',o.fid||o.num,'ag-bt sec')}${pode()?`<button type="button" class="lnk ag-fl2n" data-act="ag-focign" data-v="${esc(o.fid||o.num)}">não agendar</button>`:''}</div></article>`; };
    if(!A.foc&&!A.ger) return u.vazio({tit:'Esperando as cargas do Focco',txt:'O robô das cargas ainda não gravou nada nos últimos 10 dias.'});
    const lido=(A.ger&&A.ger.lido)||(A.foc&&A.foc._lido);
    /* 02/12/2026 ("o filtro dia da carga do Focco não está funcionando"): os filtros de cima (dia, empresa, produto, só do diário)
       valem também para o Do Focco; o dia é a data da carga no Focco */
    const tot0=L.ab.length, r0=perDias(), pseudo=o=>({empresa:focEmp(o.emp),itens:focItens(o),pedidos:(o.peds||[]).map(p=>String(p.n)),pedido:'',carga:'',_id:''});
    L.ab=L.ab.filter(o=>{ if(r0&&!(o.dia&&o.dia>=r0[0]&&o.dia<=r0[1])) return false; if(A.emp||A.soDiario||A.cls){ const x=pseudo(o);
        if(A.emp&&empK(x)!==A.emp) return false; if(A.soDiario&&!bordoDe(x)) return false; if(A.cls&&!(x.itens||[]).some(i=>classeDe(i)===A.cls)) return false; } return true; });
    if(tot0&&!L.ab.length) return `<div class="ag-dm ag-dm2"><span>Nenhuma carga do Focco com esses filtros (${tot0} sem agendamento no total).</span> <button type="button" class="lnk" data-act="ag-limpar">Limpar filtros</button></div>`;
    return `<div class="ag-dm ag-dm2">${L.ab.length<tot0?`<b>${L.ab.length} de ${tot0} cargas</b> · `:''}<span>Cargas montadas no Focco que ainda não estão nos agendamentos${lido?' · robô leu às '+esc(hm(lido)):''}.</span><details><summary>Como funciona</summary><p><b>Agendar</b> cria o agendamento com pedidos, cliente e itens da carga (sem importar o PDF). Se já existe agendamento de algum pedido (da solicitação ou do PDF), <b>Juntar</b> completa ele. Depois é só escolher a data.</p></details>${A.ger?'':' <i>Ainda sem a tela "Gerenciar cargas": atualize o robô para vir com pedidos e cliente.</i>'}</div>
      ${L.ab.length?'<div class="ag-fls">'+L.ab.map(lin).join('')+'</div>':u.vazio({tom:'ok',tit:'Todas as cargas do Focco já estão agendadas'})}
      ${L.ok.length?`<details class="ag-fld"><summary>Já atendidas no Focco e sem agendamento (${L.ok.length})</summary><p class="ag-dcok">${L.ok.map(o=>'Carga '+esc(o.num)+' ('+esc(brC(o.dia))+')').join(' · ')}</p></details>`:''}
      ${(L.sum||[]).length?`<details class="ag-fld"><summary>Sumiram do Focco (${L.sum.length})</summary><p class="ag-dcok">Estavam numa leitura do robô e não apareceram mais (excluídas ou renumeradas no Focco) e não têm solicitação de representante. Somem daqui em 3 dias. ${L.sum.map(o=>'Carga '+esc(o.num)+' ('+esc(brC(o.dia))+')').join(' · ')}</p></details>`:''}
      ${L.ign.length?`<details class="ag-fld"><summary>Marcadas para não agendar (${L.ign.length})</summary><p class="ag-dcok">${L.ign.map(o=>'Carga '+esc(o.num)+(pode()?` <button type="button" class="lnk" data-act="ag-focvolta" data-v="${esc(o.fid||o.num)}">voltar</button>`:'')).join(' · ')}</p></details>`:''}`; }
  /* atendido no Focco num dia (cargas com a data do dia) × agendado: {pal, txt, it:[{cod,desc,un,ag,at}]} */
  function focSaiu(fd,xs){ if(!fd) return null; const r=soma([{itens:Object.values(fd.it).map(i=>({cod:i.cod,desc:i.desc,un:i.un,pend:i.at}))}]), ra=soma(xs);
    const it=new Map(); ra.it.forEach(i=>it.set(String(i.cod).toUpperCase(),{cod:i.cod,desc:i.desc,un:i.un,ag:i.q,at:0}));
    Object.values(fd.it).forEach(i=>{ const c=String(i.cod).toUpperCase(), o=it.get(c)||{cod:i.cod,desc:i.desc,un:i.un,ag:0,at:0}; o.at+=i.at; it.set(c,o); });
    return {r,ra,n:fd.n,pl:fd.pl,it:[...it.values()].filter(o=>o.ag>0||o.at>0).sort((a,b)=>Math.abs(b.ag-b.at)-Math.abs(a.ag-a.at))}; }
  function focSaiuHtml(d,xs){ const z=A.foc&&focSaiu(A.foc._dia&&A.foc._dia[d],xs); if(!z) return '';
    return `<details class="ag-dpe ag-fsa"${A.fsa?' open':''}><summary>Saiu pelo Focco: <b>${esc(totDia(z.r))}</b> · ${z.n} carga${z.n>1?'s':''} do dia${z.pl?' · '+esc(fKg(z.pl)):''}</summary>
      <table class="ag-pit"><thead><tr><th>Item</th><th class="dir">Agendado</th><th class="dir">Atendido no Focco</th><th class="dir">Diferença</th></tr></thead><tbody>${z.it.map(o=>{ const df=o.at-o.ag; return `<tr><td><b>${esc(o.cod)}</b><span>${esc(o.desc||'')}</span></td><td class="dir">${o.ag?esc(qtdUn(o.ag,o.un)):'—'}</td><td class="dir">${o.at?esc(qtdUn(o.at,o.un)):'—'}</td><td class="dir${Math.abs(df)>0.001?(df<0?' ag-f':' ag-okt'):''}">${Math.abs(df)>0.001?(df>0?'+':'')+esc(fN(df)):'='}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td>Total</td><td class="dir">${esc(totDia(z.ra))}</td><td class="dir">${esc(totDia(z.r))}</td><td></td></tr></tfoot></table>
      <p class="ag-dica">Atendido = o que o Focco já deu baixa nas cargas com a data deste dia (tela Produtos por carga). Agendado = os pedidos deste dia no painel.</p></details>`; }
  function focFaixa(k,ys){ if(k[0]!=='c'||(!A.foc&&!A.ger)) return ''; const o=focDe(k.slice(2),(ys||[])[0]);
    if(!o) return '';
    const pct=o.q?Math.min(100,Math.round(o.at/o.q*100)):0, crit=focFechada(o)&&o.at<=0&&o.q>0&&String((ys[0]||{}).data||'')<=hoje(), ok=focOk(o), tudo=ys.every(y=>!y.aberto);
    const falta=o.it.filter(i=>(i.sd!=null?+i.sd:(+i.q||0)-(+i.at||0))>0).map(i=>i.c+' '+fN(i.sd!=null?i.sd:(i.q-(i.at||0)))+' '+(i.um||'')).join(' · ');
    return `<div class="ag-foc${crit?' crit':ok?' ok':''}" title="${esc(falta?'Falta atender: '+falta:'Tudo atendido')}"><b>Focco</b> · ${esc(o.sit||'?')} · ${o.semAt===o.it.length?'atendido sem informação':`atendido ${esc(fN(o.at))} de ${esc(fN(o.q))} (${pct}%)`}${o.pl?' · '+esc(fKg(o.pl)):''}
      <i class="ag-focb"><i style="width:${pct}%"></i></i>${crit?'<span class="ag-focw">Fechada sem atendimento</span>':focFechada(o)&&o.at<=0&&o.q>0?'<span class="ag-focn">pronta para carregar</span>':''}${ok&&!tudo&&pode()?`<button type="button" class="ag-et fim" data-act="ag-cgcarregou" data-v="${esc(ys.map(y=>y._id).join(','))}">Atendida no Focco · marcar Carregou</button>`:ok?'<span class="ag-foco">✓ atendida</span>':''}</div>${focDifHtml(focG(o.num)||o,ys)}`; }
  /* 02/12/2026 ("ver os itens da carga direto aqui"): abre a janela de itens do Diário de bordo (P.itensJanela) com os itens
     dos agendamentos; sem itens, os da carga do Focco */
  function itensAg(ids){ const ys=String(ids||'').split(',').map(deId).filter(Boolean); if(!ys.length||!P.itensJanela) return;
    const nums=[...new Set(ys.map(y=>y.carga&&!y.semCarga?String(y.carga):'').filter(Boolean))], e=ys.map(y=>y.empresa).find(Boolean);
    const its=ys.flatMap(y=>(y.itens||[]).map(i=>({ped:pedList(y).join(', '),c:i.cod||'',d:i.desc||'',q:+(i.qtd!=null?i.qtd:i.pend)||0,un:i.un||''})));
    if(!its.length&&nums.length){ const o=focDe(nums[0],ys[0]); if(o) return itensFoc(o); }
    const cls=[...new Set(ys.map(y=>y.cliente).filter(Boolean))], d=ys[0].data;
    P.itensJanela({k:'ag',num:nums.join(' + ')||('Pedido '+pedList(ys[0]).join(', ')),emp:e?empCurto(e):'',cli:cls.join(' / '),it:()=>its},
      [cls.slice(0,2).join(' / ')+(cls.length>2?' +'+(cls.length-2):''),d?brC(d)+(ys[0].hora?' às '+ys[0].hora:''):'esperando data',e?empCurto(e):''].filter(Boolean).join(' · ')); }
  function itensFoc(o){ if(!o||!P.itensJanela) return; const e=focEmp(o.emp), ps=o.peds||[], cls=[...new Set(ps.map(p=>p.cli).filter(Boolean))];
    const pit=ps.some(p=>(p.it||[]).length), its=pit?ps.flatMap(p=>(p.it||[]).map(i=>({ped:p.n,c:i.c||'',d:i.d||'',q:Math.max(0,(+i.q||0)-(+i.ca||0)),at:+i.at||0,un:i.um||''}))):(o.it||[]).map(i=>({ped:'',c:i.c||'',d:i.d||'',q:Math.max(0,(+i.q||0)-(+i.ca||0)),at:+i.at||0,un:i.um||''}));
    P.itensJanela({k:'foc',num:o.num,emp:e?empCurto(e):'',cli:cls.join(' / '),it:()=>its},[cls.slice(0,2).join(' / ')+(cls.length>2?' +'+(cls.length-2):''),o.dia?brC(o.dia):'',e?empCurto(e):'',trNome(o.transp)].filter(Boolean).join(' · ')); }
  if(!window.__agMais){ window.__agMais=1; document.addEventListener('click',e=>{ document.querySelectorAll('details.ag-mais[open]').forEach(d=>{ if(!d.contains(e.target)||e.target.closest('.ag-maisl button')) setTimeout(()=>{ d.open=false; },0); }); }); }
  const itBt=(act,v,cls)=>`<button type="button" class="${cls||'lnk'} ag-itb" data-act="${act}" data-v="${esc(v)}">Ver itens</button>`;
  function cartaoCarga(k,ys,pos,n,d){ const h=hoje(), cap=capCarga(ys), r=cap.r, ids=ys.map(y=>y._id).join(','), tr=[...new Set(ys.map(y=>y.transp).filter(Boolean))].join(' / '), dr=[...new Set(ys.map(y=>diarioDe(y)).filter(Boolean))].join(' / ');
    const pl=[...new Set(ys.map(y=>y.placa).filter(Boolean))].join(' / '), hr=[...new Set(ys.map(y=>y.hora).filter(Boolean))].join(' / '), tel=tr&&(A.cfg.tels||{})[tr];
    const sep=ys.every(y=>y.sep), che=ys.every(y=>y.chegou), fat=ys.every(y=>y.fat), atr=d<h, nome=k[0]==='r'?'Carga com '+pedList(ys[0]).length+' pedidos':'Carga '+k.slice(2);
    const pct=cap.v?Math.min(100,Math.round(r.pal/cap.v.pal*100)):0;
    return `<article class="ag-cc${atr?' atr':''}${fat?' fat':''}${cap.palOver||cap.kgOver?' over':''}" data-ids="${esc(ids)}">
      <header class="ag-cch">
        <div class="ag-cco">${pode()?`<button type="button" class="ag-ob" data-act="ag-ord" data-v="${esc(ids)}|-1" aria-label="Carregar antes"${pos===0?' disabled':''}>▲</button>`:''}<b class="ag-ord" title="Ordem de carregamento">${pos+1}º</b>${pode()?`<button type="button" class="ag-ob" data-act="ag-ord" data-v="${esc(ids)}|1" aria-label="Carregar depois"${pos>=n-1?' disabled':''}>▼</button>`:''}</div>
        <div class="ag-cct"><div><b>${esc(nome)}</b>${(()=>{ const e=ys.map(y=>y.empresa).find(Boolean), c=e?empCurto(e):''; return c?` <span class="ag-emp ${/fixcol/i.test(c)?'fx':'cf'}">${esc(c)}</span>`:''; })()}${k[0]==='r'?' <span class="ag-sn">sem número ainda</span>':''}${k[0]==='c'&&(A.foc||A.ger)&&!focDe(k.slice(2),ys[0])?' <span class="ag-fnl" title="A carga ainda não apareceu na tela Produtos por carga do Focco">Focco: ainda não leu</span>':''}${dr?` <span class="ag-dnum">diário nº ${esc(dr)}</span>`:''}</div>
          ${(()=>{ const cls=[...new Set(ys.map(y=>y.cliente).filter(Boolean))]; return cls.length?`<div class="ag-ccl" title="${esc(cls.join(' / '))}">${esc(cls[0])}${cls.length>1?` <span class="ag-ccm">+${cls.length-1} cliente${cls.length>2?'s':''}</span>`:''}</div>`:''; })()}
          <small class="ag-ccd">${[hr?'<b>'+esc(hr)+'</b>':'',tr?'<span>Transp.</span> '+esc(tr)+(tel?' · '+esc(tel):''):'<span>Sem transportadora</span>',pl?esc(pl):'',cap.v?esc(cap.v.nome):'',ys.length>1?ys.length+' pedidos':''].filter(Boolean).join(' · ')}</small></div>
        <div class="ag-ccs"><b class="ag-tp">${esc(totDia(r))}</b><small>${r.kg?esc(fKg(r.kg)):''}${cap.v?' de '+fN(cap.v.pal)+' pal. / '+esc(fKg(cap.v.kg)):''}</small>${cap.v?`<i class="ag-cap"><i style="width:${pct}%"></i></i>`:''}${cap.palOver||cap.kgOver?`<span class="ag-wn">${esc(capTxt(cap))}</span>`:''}</div>
      </header>${focFaixa(k,ys)}
      <div class="ag-cce">${pode()?`<div class="ag-stp" role="group" aria-label="Etapas da carga"><button type="button" class="ag-et${sep?' on':''}" data-act="ag-etapa" data-v="sep|${esc(ids)}"><i>1</i>${sep?'Separado <small>'+hm(ys[0].sep)+'</small>':'Separado'}</button><button type="button" class="ag-et${che?' on':''}" data-act="ag-etapa" data-v="chegou|${esc(ids)}"><i>2</i>${che?'Chegou <small>'+hm(ys[0].chegou)+'</small>':'Caminhão chegou'}</button><button type="button" class="ag-et fat${fat?' on':''}" data-act="ag-etapa" data-v="fat|${esc(ids)}" title="Nota emitida, mas ainda não carregou"><i>3</i>${fat?'Faturado <small>'+hm(ys[0].fat)+'</small>':'Faturado'}</button><button type="button" class="ag-et fim" data-act="ag-cgcarregou" data-v="${esc(ids)}"><i>4</i>Carregou</button></div>`:`<span class="ag-stx">${sep?'Separado '+hm(ys[0].sep):'Não separado'}${che?' · chegou '+hm(ys[0].chegou):''}${fat?' · faturado '+hm(ys[0].fat):''}</span>`}
        <span class="ag-cesp"></span>${itBt('ag-itens',ids,'ag-bt sec')}<button type="button" class="ag-bt sec ag-itb" data-act="ag-pdfsep" data-v="${esc(ids)}" title="Lista para separar o material">PDF de separação</button><details class="ag-mais"><summary>Mais ▾</summary><div class="ag-maisl">${pode()?`<button type="button" data-act="ag-reag" data-v="${esc(ids)}">Reagendar</button>`:''}${atr&&pode()?`<button type="button" data-act="ag-adiar" data-v="${esc(ids)}">Passar para ${esc(brC(diaUtil(h)?h:proxUtil(h,0)))}</button>`:''}<button type="button" data-act="ag-copiarids" data-v="${esc(ids)}">Copiar pedidos</button>${pode()?`<button type="button" data-act="ag-cgedit" data-v="${esc(ids)}">${k[0]==='r'?'Dar o número da carga':'Editar carga'}</button>`:''}</div></details></div>
      ${ys.map(x=>linha(x,{semCarga:true,ck:true,emCarga:true})).join('')}</article>`; }
  /* dia: título com paletes (só), avisos de limite e de falta; cartões das cargas */
  function grupoDia(d,xs){ const h=hoje(), r=soma(xs), lim=limiteDia(), fal=diaFaltas(d), gs=gruposDia(xs), cargas=gs.filter(g=>g.k!=='sem'), sem=gs.find(g=>g.k==='sem');
    const nome=d<h?'Já passou':d===h?'Hoje':d===addD(h,1)?'Amanhã':semana(d)[0].toUpperCase()+semana(d).slice(1);
    return `<section class="ag-dia${d<h?' atr':d===h?' hj':''}" id="ag-d-${d}"><header class="ag-dh"><h3>${esc(nome)} <span>${esc(br(d))}</span></h3>
        <div class="ag-dt2"><button type="button" class="lnk ag-cpd" data-act="ag-copiarids" data-v="${esc(xs.map(x=>x._id).join(','))}" title="Copiar os números dos pedidos do dia">Copiar</button> ${(()=>{ const ok=fE(A.fechados).filter(y=>y.status==='carregado'&&y.data===d); return ok.length?`<span class="ag-okt">${ok.length} já carregado${ok.length>1?'s':''}</span> · pendente `:''; })()}${xs.length} pedido${xs.length>1?'s':''} · ${totLin(r)}${lim?` <span class="${r.pal>lim?'ag-wn':'ag-lm'}">de ${fN(lim)}</span>`:''}</div></header>
      ${d<h?`<p class="ag-atx">Marque "Carregou" ou mude a data.${pode()?` <button type="button" class="lnk" data-act="ag-adiar" data-v="${esc(xs.map(x=>x._id).join(','))}">Passar tudo para ${esc(brC(diaUtil(h)?h:proxUtil(h,0)))}</button>`:''}</p>`:''}
      ${fal.length?`<p class="ag-fdia">Falta material: ${fal.map(o=>`<b>${esc(o.cod)}</b> ${esc(fN(o.falta))}`).join(' · ')}</p>`:''}
      ${cargas.map((g,i)=>cartaoCarga(g.k,g.ys,i,cargas.length,d)).join('')}
      ${sem?`<div class="ag-cgb sem"><div class="ag-cgh"><span class="ag-cgt"><b>Sem carga</b>${sem.ys.length>1?' · '+sem.ys.length+' pedidos':''}</span><span class="ag-cgs"><button type="button" class="lnk ag-psep" data-act="ag-pdfsep" data-v="${esc(sem.ys.map(y=>y._id).join(','))}" title="Uma folha com todos os pedidos sem carga deste dia">PDF de separação${sem.ys.length>1?' de todos':''}</button>${pode()?`<button type="button" class="lnk ag-cge" data-act="ag-cgedit" data-v="${esc(sem.ys.map(y=>y._id).join(','))}">Montar carga</button>`:''}</span></div>${sem.ys.map(x=>linha(x,{bt:['Carregou','ag-carregou'],semCarga:true,ck:true})).join('')}</div>`:''}</section>`; }

  /* ---------- PLANEJAMENTO (25/11, "pode fazer tudo"): estoque somado entre os pedidos, produção programada, saldo atualizado,
     limite de paletes por dia, veículo/capacidade, peso e dias úteis ----------
     Saldo para "falta material" = TOTAL das empresas: a base do PCP (pcpbase/itens.l[cód].a3+a30, "Saldo das duas empresas") quando é
     mais nova que o PDF; senão a soma do saldo mais recente de cada empresa nos PDFs. Os pedidos agendados consomem esse saldo em ordem
     (data, ordem de carregamento, carga, pedido). Produção programada = ordens abertas do painel (S.ordens: produto, data, total, linha)
     com data ANTES do dia do carregamento. As transferências entre empresas continuam pelo saldo de cada empresa no PDF. */
  const VEIC_PAD=[{k:'CAMIONETE',nome:'Camionete',pal:2,kg:700},{k:'HR',nome:'HR',pal:4,kg:1500},{k:'TOCO',nome:'Toco',pal:10,kg:6000},
    {k:'TRUCK',nome:'Truck',pal:14,kg:12000},{k:'BITRUCK',nome:'Bitruck',pal:18,kg:18000},{k:'CARRETA',nome:'Carreta',pal:28,kg:27000},{k:'CARRETA_GRANELEIRA',nome:'Carreta graneleira',pal:28,kg:30000}];
  const veics=()=>Array.isArray(A.cfg.veics)&&A.cfg.veics.length?A.cfg.veics:VEIC_PAD;
  const veicDe=k=>veics().find(v=>v.k===k)||null;
  /* peso por unidade, pela descrição do Focco: "20 KG", "20X1 KG" (fardo de 20 de 1 kg), "25KG" */
  /* 19/12 ("só o peso"): peso por unidade DIRETO DO FOCCO — o robô lê a coluna "Peso (kg)" de cada item no Gerenciar cargas (peso da linha
     para a Quantidade). kg/un = soma dos kg ÷ soma das quantidades do código em todas as cargas lidas. Sem o código lá, vale a descrição como antes. */
  let KGF=null, KGFem=null;
  P.kgFoc=cod=>{ const c=String(cod||'').toUpperCase().trim(); if(!c||!A.ger||!A.ger.cargas) return 0;
    if(KGFem!==(A.ger.em||A.ger.lido||'x')||!KGF){ KGF=new Map(); KGFem=A.ger.em||A.ger.lido||'x'; const sm=new Map();
      Object.values(A.ger.cargas).forEach(c0=>[c0].concat(c0.outras||[]).forEach(cg=>(cg.peds||[]).forEach(p=>(p.it||[]).forEach(i=>{ const k=String(i.c||'').toUpperCase().trim(), q=+i.q||0, kg=+i.kg||0;
        if(k&&q>0&&kg>0){ const o=sm.get(k)||{q:0,kg:0}; o.q+=q; o.kg+=kg; sm.set(k,o); } }))));
      sm.forEach((o,k)=>KGF.set(k,Math.round(o.kg/o.q*1000)/1000)); }
    return KGF.get(c)||0; };
  function kgUn(desc,cod){ const f=cod?P.kgFoc(cod):0; if(f>0) return f; return kgUnD(desc); }
  function kgUnD(desc){ const d=String(desc||'').toUpperCase().replace(/,/g,'.'); let m=d.match(/(\d+(?:\.\d+)?)\s*X\s*(\d+(?:\.\d+)?)\s*KG/); if(m) return (+m[1])*(+m[2]);
    m=d.match(/(\d+(?:\.\d+)?)\s*KG/); return m?+m[1]:0; }
  const fKg=kg=>kg>=1000?fN(kg/1000,1)+' t':fN(kg)+' kg';
  /* dias úteis de expedição: sem domingo, sem sábado (a não ser que os Ajustes liguem) e sem feriado do painel */
  function feriado(d){ try{ return P.feriadoDe?P.feriadoDe(d):null; }catch(e){ return null; } }
  function diaUtil(d){ const w=new Date(d+'T12:00:00').getDay(); if(w===0) return false; if(w===6&&!A.cfg.sabado) return false; return !feriado(d); }
  function proxUtil(d,n){ let x=d, k=0; n=n==null?1:n; if(n===0){ while(!diaUtil(x)) x=addD(x,1); return x; } while(k<n){ x=addD(x,1); if(diaUtil(x)) k++; } return x; }
  /* base do PCP */
  function baseItens(){ const B=(P.S.anl&&P.S.anl.base&&P.S.anl.base.itens&&P.S.anl.base.itens.l)?P.S.anl.base.itens:A.base; return B&&B.l?B:null; }
  const t16=s=>String(s||'').replace('T',' ').slice(0,16);
  function baseEm(){ const B=baseItens(); return B?t16((B.atual||{}).SALDO||B.em||''):''; }
  /* saldo total (todas as empresas) de um item: {q, fonte:'base'|'pdf'|'', em} */
  function saldoTotal(cod){ const c=String(cod).toUpperCase(), B=baseItens(), pe={}; let rel='';
    todos().forEach(x=>(x.itens||[]).forEach(i=>{ if(String(i.cod).toUpperCase()!==c) return; const k=empK(x), r=t16(x.relData);
      if(!pe[k]||r>=pe[k].rel) pe[k]={q:+i.saldo||0,rel:r}; if(r>rel) rel=r; }));
    const bx=B&&B.l[c], bem=baseEm();
    if(bx&&A.cfg.usarBase!==false&&(!rel||bem>=rel)) return {q:(+bx.a3||0)+(+bx.a30||0),fonte:'base',em:bem};
    const ks=Object.keys(pe); if(ks.length) return {q:ks.reduce((s,k)=>s+pe[k].q,0),fonte:'pdf',em:rel};
    if(bx) return {q:(+bx.a3||0)+(+bx.a30||0),fonte:'base',em:bem}; return {q:0,fonte:'',em:''}; }
  /* produção programada do item: ordens abertas a partir de hoje */
  function prodDe(cod){ const c=String(cod).toUpperCase(), h=hoje();
    return (P.S.ordens||[]).filter(o=>o&&o.status==='aberta'&&String(o.produto||'').toUpperCase()===c&&String(o.data||'')>=h)
      .map(o=>({data:String(o.data).slice(0,10),q:+o.total||0,linha:o.linha||'',num:o.num||''})).sort((a,b)=>a.data.localeCompare(b.data)); }
  const prodTxt=ps=>ps.slice(0,3).map(p=>fN(p.q)+' em '+brC(p.data)+(p.linha?' ('+String(p.linha).replace(/^linha\s*/i,'L')+')':'')).join(' · ');
  const ordK=x=>[x.data||'9999',String(+x.ordemDia>0?x.ordemDia:99).padStart(3,'0'),x.carga||'~',pedList(x)[0]||''].join('|');
  /* plano: consome o saldo total em ordem. extra = pedido simulado (ex.: a data escolhida na janela) */
  function plano(extra){ const key=extra?null:A.abertos.map(x=>x._id+x.data+x.status+(x.ordemDia||'')+(x.alteradoEm||'')).join()+'|'+(P.S.ordens||[]).length+'|'+baseEm()+'|'+(A.cfg.usarBase!==false)+'|'+(A.soDiario?1:0);
    if(key&&A._pl&&A._pl.k===key) return A._pl.v;
    let xs=A.abertos.filter(x=>x.status==='agendado'&&x.data&&(!A.soDiario||noDiario(x))); if(extra){ xs=xs.filter(x=>x._id!==extra._id); if(extra.data) xs.push(extra); }
    xs=xs.slice().sort((a,b)=>ordK(a).localeCompare(ordK(b)));
    const usado={}, s0={}, pr={}, porPI={}, porDia={}, resPor={};
    xs.forEach(x=>(x.itens||[]).forEach(i=>{ const q=qtdDe(i); if(!(q>0)) return; const c=String(i.cod).toUpperCase();
      if(!s0[c]){ s0[c]=saldoTotal(c); pr[c]=prodDe(c); }
      const prodAte=pr[c].filter(p=>p.data<x.data).reduce((s,p)=>s+p.q,0), u=usado[c]||0;
      const disp=s0[c].q+prodAte-u, f=Math.max(0,q-Math.max(0,disp)), fs=Math.max(0,q-Math.max(0,s0[c].q-u));
      usado[c]=u+q; porPI[x._id+'|'+c]={falta:f,faltaSemProd:fs,disp,prodAte,base:s0[c].q,res:u,resPor:(resPor[c]||[]).slice()};
      (resPor[c]=resPor[c]||[]).push({id:x._id,ped:pedCurto(x),q,data:x.data});
      const D=(porDia[x.data]=porDia[x.data]||{}), o=D[c]||(D[c]={cod:i.cod,desc:i.desc,un:i.un,pede:0,falta:0,faltaSemProd:0,prodAte});
      o.pede+=q; o.falta+=f; o.faltaSemProd+=fs; o.prodAte=prodAte; }));
    const v={porPI,porDia,s0,pr,usado,resPor}; if(key) A._pl={k:key,v}; return v; }
  const faltaPl=(pl,x,i)=>{ if(!comSaldo()) return null; const r=pl.porPI[x._id+'|'+String(i.cod).toUpperCase()]; return r||null; };
  /* itens que faltam: agendado = pelo plano (com os pedidos antes dele e a produção); sem data = pelo saldo do PDF */
  /* 29/11/2026 · UMA conta de disponibilidade por item e por pedido (cartão, janela, Análise e números do topo usam esta):
     saldo da base − o que os agendados antes dele já reservaram (em ordem de data) + a produção programada até o dia.
     Sem data: entra depois de todos os agendados (base − tudo o que está agendado + toda a produção programada). */
  function dispItens(x,plx){ const pl=plx||plano(), ag=x.status==='agendado'&&x.data;
    return (x.itens||[]).filter(i=>qtdDe(i)>0).map(i=>{ const c=String(i.cod).toUpperCase(), q=qtdDe(i);
      if(ag){ const r=pl.porPI[x._id+'|'+c]; if(r) return {i,c,q,base:r.base,res:r.res,resPor:r.resPor,prod:r.prodAte,disp:r.disp,falta:r.falta,semProd:r.faltaSemProd,ag:true}; }
      const st=pl.s0[c]||saldoTotal(c), por=(pl.resPor[c]||[]).filter(o=>o.id!==x._id), res=por.reduce((t,o)=>t+o.q,0), prod=(pl.pr[c]||prodDe(c)).reduce((t,p)=>t+p.q,0);
      const disp=st.q+prod-res; return {i,c,q,base:st.q,res,resPor:por,prod,disp,falta:Math.max(0,q-Math.max(0,disp)),semProd:Math.max(0,q-Math.max(0,st.q-res)),ag:false}; }); }
  /* 29/11/2026 22:51 · "não vamos trabalhar com saldo por enquanto, só o somatório dos agendados": sem saldo (padrão) não há falta,
     análise, idade do saldo nem transferência; volta em Ajustes › "Usar o saldo do estoque" (config/agendamentos.usarSaldo). */
  function comSaldo(){ return A.cfg.usarSaldo===true; }
  function faltasDe(x){ if(!comSaldo()) return []; return dispItens(x).filter(o=>o.falta>0).map(o=>Object.assign({},o.i,{_falta:o.falta})); }
  /* selo do cartão: todos os itens em falta ("falta AC0017 +2") */
  const faltaSelo=ss=>!ss.length?'':`<span class="agq-s c" title="${esc('Falta: '+ss.map(i=>i.cod+' '+fN(i._falta)).join(' · '))}">falta ${esc(ss[0].cod)}${ss.length>1?' +'+(ss.length-1):''}</span>`;
  /* explicação do saldo: "Base 942 − 846 reservados (146500, 146502) + 0 produção = 96 disponíveis" */
  const dispTxt=o=>'Base '+fN(o.base)+(o.res?' − '+fN(o.res)+' reservado'+(o.res===1?'':'s')+(o.resPor&&o.resPor.length?' ('+o.resPor.slice(0,4).map(r=>r.ped+(r.data?' '+brC(r.data):'')).join(', ')+(o.resPor.length>4?' +'+(o.resPor.length-4):'')+')':''):'')+(o.prod?' + '+fN(o.prod)+' de produção'+(o.ag?' até o dia':' programada'):'')+' = '+fN(Math.max(0,o.disp))+' disponíve'+(Math.max(0,o.disp)===1?'l':'is');
  const diaFaltas=d=>{ if(!comSaldo()) return []; const D=plano().porDia[d]||{}; return Object.values(D).filter(o=>o.falta>0); };
  const diaCobertos=d=>{ if(!comSaldo()) return []; const D=plano().porDia[d]||{}; return Object.values(D).filter(o=>o.falta<=0&&o.faltaSemProd>0); };
  const limiteDia=()=>+A.cfg.limiteDia>0?+A.cfg.limiteDia:0;
  /* capacidade da carga: veículo comum aos pedidos do grupo */
  function capCarga(ys){ const vk=[...new Set(ys.map(y=>y.veiculo).filter(Boolean))]; const v=vk.length===1?veicDe(vk[0]):null; const r=soma(ys);
    return {v,r,palOver:v&&r.pal>v.pal,kgOver:v&&r.kg>v.kg}; }

  /* "passa de 10 paletes e do peso (6 t) do toco" */
  const capTxt=c=>!c||!c.v?'':'passa '+[c.palOver?'de '+fN(c.v.pal)+' paletes':'',c.kgOver?'do peso ('+fKg(c.v.kg)+')':''].filter(Boolean).join(' e ')+' do '+c.v.nome.toLowerCase();
  /* faixa "só do diário": quantas cargas e se tem material para elas (pelo plano, contando só os pedidos do diário) */
  function faixaDiario(){ if(!A.soDiario) return ''; const es=(A.bordo||[]).slice().sort((a,b)=>(+a.ord||0)-(+b.ord||0)), L=focLista();
    const linha=e=>{ const ps=(e.peds||[]).map(nPd).filter(Boolean), ag=A.abertos.filter(x=>pedList(x).map(nPd).some(p=>ps.includes(p))), fc=L.filter(o=>(o.peds||[]).some(p=>ps.includes(nPd(p.n))));
      const sit=e.des?'<span class="ag-dxs cz">desistiu</span>':(e.et||{}).fim?'<span class="ag-dxs ok">finalizado</span>':(e.et||{}).carr?'<span class="ag-dxs ok">carregado</span>':'<span class="ag-dxs">no pátio</span>';
      const onde=!ps.length?'sem pedido no diário':ag.length?ag.map(x=>`<button type="button" class="lnk" data-act="ag-abrir" data-v="${esc(x._id)}">${esc(x.status==='agendado'&&x.data?'agendado '+brC(x.data):x.status==='aguardando'?'esperando data':STN[x.status]||x.status)}</button>`).join(' · ')
        :fc.length?fc.map(o=>`<button type="button" class="lnk" data-act="ag-diafoc" data-v="${esc(o.num)}">carga ${esc(o.num)} no Do Focco (sem agendamento)</button>`).join(' · '):'<span class="ag-f">não achei nos agendamentos nem no Focco</span>';
      return `<li><b>nº ${esc(e.ord||'?')}</b> ${esc(e.placa||'')} · ${esc(e.mot||'')}${e.cli?' · '+esc(e.cli):''} ${sit}<br><small>Pedidos ${esc(ps.join(', ')||'—')} → ${onde}</small></li>`; };
    return `<div class="ag-fdx"><b>Cargas do diário de bordo de hoje</b><span>${es.length?es.length+' caminh'+(es.length>1?'ões':'ão')+' no diário do painel · '+fE(A.abertos).length+' pedido(s) ligados':'Nenhum caminhão registrado hoje no Diário de bordo.'}</span>
      ${es.length?`<ul class="ag-dxl">${es.map(linha).join('')}</ul>`:''}</div>`; }
  /* ---------- ANÁLISE COM O SALDO NOVO (25/11: "quando eu importar o saldo, ele faz uma análise do que tenho que fazer nos agendamentos
     atualizado?") ----------
     A base do PCP (pcpbase/itens) é acompanhada ao vivo; quando a data do saldo muda (importação nova), aparece o aviso "Saldo novo
     importado" com a análise: o que PRODUZIR (falta depois da produção programada, a partir de que dia), as CARGAS SEM MATERIAL por dia,
     os pedidos ESPERANDO DATA que já têm material para agendar e o que MUDOU desde a última análise vista (guardada neste navegador). */
  const LS_AN='ag-analise-'+((P.S&&P.S.uid)||'x');
  function lsLer(){ try{ return JSON.parse(localStorage.getItem(LS_AN)||'null'); }catch(e){ return null; } }
  function lsGravar(o){ try{ localStorage.setItem(LS_AN,JSON.stringify(o)); }catch(e){} }
  function analise(){ const pl=plano(), h=hoje(), ag=A.abertos.filter(x=>x.status==='agendado'&&x.data&&(!A.soDiario||noDiario(x)));
    const prod={}, cargas=[], faltas={};
    ag.slice().sort((a,b)=>ordK(a).localeCompare(ordK(b))).forEach(x=>{ const fs=(x.itens||[]).map(i=>({i,r:faltaPl(pl,x,i)})).filter(o=>o.r&&qtdDe(o.i)>0);
      fs.forEach(o=>{ const c=String(o.i.cod).toUpperCase(); faltas[x._id+'|'+c]=o.r.falta; if(o.r.falta>0||o.r.faltaSemProd>0){ const p=prod[c]||(prod[c]={cod:o.i.cod,desc:o.i.desc,un:o.i.un,falta:0,cobre:0,dia:x.data,pp:ppDe(o.i)}); p.falta+=o.r.falta; p.cobre+=Math.max(0,o.r.faltaSemProd-o.r.falta); if(x.data<p.dia) p.dia=x.data; } });
      const f=fs.filter(o=>o.r.falta>0); if(f.length) cargas.push({x,f}); });
    /* esperando data: dá para agendar se o que sobra do saldo (depois de todos os agendados e com a produção programada) cobre o pedido */
    const pode=[], naoPode=[];
    A.abertos.filter(x=>x.status==='aguardando'&&(!A.soDiario||noDiario(x))).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||''))).forEach(x=>{
      const ds=dispItens(x,pl); if(!ds.length) return; const fal=ds.filter(o=>o.falta>0).map(o=>({i:o.i,f:o.falta}));
      if(!fal.length) pode.push(x); else naoPode.push({x,fal}); });
    const prodL=Object.values(prod).sort((a,b)=>a.dia.localeCompare(b.dia)||b.falta-a.falta);
    /* o que mudou desde a última análise vista */
    const ult=lsLer(), mud={ok:[],falta:[]}; if(ult&&ult.faltas){ ag.forEach(x=>(x.itens||[]).forEach(i=>{ const k=x._id+'|'+String(i.cod).toUpperCase(); if(!(k in faltas)||!(k in ult.faltas)) return; if(ult.faltas[k]>0&&faltas[k]<=0) mud.ok.push({x,i}); else if(ult.faltas[k]<=0&&faltas[k]>0) mud.falta.push({x,i,f:faltas[k]}); })); }
    return {em:baseEm(),prodL,cargas,pode,naoPode,mud,ult,faltas,nAg:ag.length,okAg:ag.filter(x=>!cargas.some(c=>c.x._id===x._id)).length}; }
  const novoSaldo=()=>{ if(!comSaldo()) return false; const em=baseEm(), u=lsLer(); return !!em&&!!A.lido.a&&(!u||u.em!==em)&&A.abertos.length>0; };
  function janAnalise(){ const u=U(), a=analise(); if(A.jan) A.jan.fechar(); A.ed={analise:true};
    const pedL=x=>`<button type="button" class="lnk" data-act="ag-abrir" data-v="${esc(x._id)}">${esc(pedCurto(x))}</button>${x.cliente?' '+esc(x.cliente):''}`;
    const sec=(t,n,h)=>`<section class="ag-ans"><h3 class="ag-h3">${esc(t)}${n!=null?` <span class="ag-ann">${n}</span>`:''}</h3>${h}</section>`;
    const corpo=`<p class="ag-dica">Saldo da base do PCP ${a.em?'de <b>'+esc(br(a.em.slice(0,10))+' às '+a.em.slice(11))+'</b>':'(não carregado)'}${A.soDiario?' · só as cargas do diário de bordo':''}. O estoque é consumido pelos agendados em ordem de data e soma a produção programada.</p>
      ${u.nums([{r:'Agendados com material',v:a.okAg+' de '+a.nAg,tom:a.okAg<a.nAg?'warn':'ok'},{r:'Itens para produzir',v:a.prodL.filter(p=>p.falta>0).length,tom:a.prodL.some(p=>p.falta>0)?'crit':'ok'},{r:'Podem ser agendados',v:a.pode.length,tom:a.pode.length?'info':'',s:'esperando data, com material'}])}
      ${sec('Produzir',a.prodL.filter(p=>p.falta>0).length,a.prodL.length?`<table class="ag-pit"><thead><tr><th>Item</th><th class="dir">Falta</th><th class="dir">A partir de</th><th class="dir">Produção programada</th></tr></thead><tbody>${a.prodL.map(p=>`<tr${p.falta>0?'':' class="ag-anok"'}><td><b>${esc(p.cod)}</b> <span>${esc(p.desc||'')}</span></td><td class="dir">${p.falta>0?`<b class="ag-f">${esc(qtdUn(p.falta,p.un))}</b>${p.pp>0?'<small> = '+esc(fP(p.falta/p.pp))+' pal.</small>':''}`:'<span class="ag-okt">coberto</span>'}</td><td class="dir">${esc(atl(p.dia))} ${esc(brC(p.dia))}</td><td class="dir">${esc(prodTxt(prodDe(p.cod))||'—')}</td></tr>`).join('')}</tbody></table>`:'<p class="ag-okt">Nada para produzir: o saldo cobre todos os agendados.</p>')}
      ${sec('Cargas sem material',a.cargas.length,a.cargas.length?`<ul class="ag-anl">${a.cargas.map(c=>`<li><span class="ag-and">${esc(atl(c.x.data))} ${esc(brC(c.x.data))}</span><span>${c.x.carga?'Carga '+esc(c.x.carga)+' · ':''}${pedL(c.x)}</span><span class="ag-f">falta ${c.f.map(o=>esc(o.i.cod)+' '+esc(fN(o.r.falta))).join(' · ')}</span>${pode()?`<button type="button" class="lnk" data-act="ag-reag" data-v="${esc(c.x._id)}">Reagendar</button>`:''}</li>`).join('')}</ul>`:'<p class="ag-okt">Todas as cargas agendadas têm material.</p>')}
      ${sec('Já dá para agendar',a.pode.length,a.pode.length?`<ul class="ag-anl">${a.pode.map(x=>`<li><span>${pedL(x)}</span><span>${esc(totDia(soma([x])))}</span>${pode()?`<button type="button" class="ag-bt sec" data-act="ag-abrir" data-v="${esc(x._id)}">Agendar</button>`:''}</li>`).join('')}</ul>${a.naoPode.length?`<p class="ag-dica">Ainda sem material: ${a.naoPode.map(o=>esc(pedCurto(o.x))+' ('+o.fal.map(f=>esc(f.i.cod)+' '+esc(fN(f.f))).join(', ')+')').join(' · ')}</p>`:''}`:(a.naoPode.length?`<p class="ag-dica">Nenhum pedido esperando data tem material completo ainda: ${a.naoPode.map(o=>esc(pedCurto(o.x))+' ('+o.fal.map(f=>esc(f.i.cod)+' '+esc(fN(f.f))).join(', ')+')').join(' · ')}.</p>`:'<p class="ag-dica">Nenhum pedido esperando data.</p>'))}
      ${a.ult&&a.ult.em?sec('O que mudou desde a análise de '+br(String(a.ult.em).slice(0,10))+' '+String(a.ult.em).slice(11),null,(a.mud.ok.length||a.mud.falta.length)?`${a.mud.ok.length?`<p class="ag-okt">Agora tem material: ${a.mud.ok.map(o=>esc(pedCurto(o.x))+' '+esc(o.i.cod)).join(' · ')}</p>`:''}${a.mud.falta.length?`<p class="ag-f">Passou a faltar: ${a.mud.falta.map(o=>esc(pedCurto(o.x))+' '+esc(o.i.cod)+' '+esc(fN(o.f))).join(' · ')}</p>`:''}`:'<p class="ag-dica">Nada mudou nos agendados.</p>'):''}`;
    A.jan=u.janela({tit:'Análise dos agendamentos',sub:a.em?'Saldo de '+br(a.em.slice(0,10))+' '+a.em.slice(11):'',corpo,rodape:`<span style="flex:1"></span>${u.bt('Entendi','ag-anok')}`,larga:true,aoFechar:()=>{ A.jan=null; A.ed=null; lsGravar({em:a.em,faltas:a.faltas,vistoEm:new Date().toISOString()}); P.rerender(); }});
    A.jan.el.classList.add('ag-jan'); }
  /* aviso no topo da tela quando chegou saldo novo */
  function faixaSaldo(){ if(!novoSaldo()) return ''; const a=analise(), nP=a.prodL.filter(p=>p.falta>0).length;
    return `<div class="ag-sn2" role="status"><div><b>Saldo novo importado</b> (${esc(br(a.em.slice(0,10))+' '+a.em.slice(11))}): ${a.cargas.length?`<span class="ag-f">${a.cargas.length} carga${a.cargas.length>1?'s':''} sem material</span>`:'<span class="ag-okt">todas as cargas com material</span>'} · ${nP?nP+' ite'+(nP>1?'ns':'m')+' para produzir':'nada para produzir'} · ${a.pode.length} pedido${a.pode.length===1?'':'s'} já pode${a.pode.length===1?'':'m'} ser agendado${a.pode.length===1?'':'s'}</div><button type="button" class="btn" data-act="ag-analise">Ver análise</button></div>`; }

  /* ---------- ajustes do módulo (limite por dia, sábado, saldo da base, veículos, telefones das transportadoras) ---------- */
  const vLinha=v=>`<tr data-vkey="${esc(v.k||'')}"><td><input class="txt" data-f="nome" value="${esc(v.nome||'')}" placeholder="Nome do veículo"></td><td class="dir"><input class="txt" type="number" min="0" data-f="pal" value="${esc(v.pal==null?'':v.pal)}"></td><td class="dir"><input class="txt" type="number" min="0" data-f="kg" value="${esc(v.kg==null?'':v.kg)}"></td><td class="dir"><button type="button" class="lnk" data-act="ag-vdel" aria-label="Tirar o veículo">×</button></td></tr>`;
  function janAjustes(){ const u=U(); if(A.jan) A.jan.fechar(); A.ed={ajustes:true};
    const vs=veics(), tels=A.cfg.tels||{}, tl=transps();
    const corpo=`<div class="pc-form">
      ${u.campo({r:'Limite de paletes por dia',id:'ag-lim',tipo:'number',v:A.cfg.limiteDia||'',col:6,ph:'Ex.: 80',dica:'O calendário fica laranja quando o dia passa do limite. Vazio = sem limite.'})}
      <div class="pc-c6 ag-ajc"><label class="ag-chk"><input type="checkbox" id="ag-sab"${A.cfg.sabado?' checked':''}> Tem expedição aos sábados</label>
        <label class="ag-chk"><input type="checkbox" id="ag-usal"${A.cfg.usarSaldo===true?' checked':''}> Usar o saldo do estoque (falta material, análise e transferências). Desligado: só o somatório dos agendados</label>
        <label class="ag-chk"><input type="checkbox" id="ag-base"${A.cfg.usarBase!==false?' checked':''}> Usar o saldo da base do PCP quando for mais novo que o PDF</label>
        <small>Base do PCP: ${baseEm()?esc(br(baseEm().slice(0,10))+' '+baseEm().slice(11)):'não carregada'}</small></div></div>
      ${P.S.acs&&P.S.acs.dono?`<h3 class="ag-h3">Quem confirma o dia</h3><p class="ag-dica">Confirmar o primeiro dia de um agendamento é só seu. Marque aqui quem mais pode (ex.: nas suas férias). Os outros continuam podendo reagendar e pedir agendamento.</p>
      <div class="ag-confl">${Object.entries(P.S.nomes||{}).filter(([id,n])=>n&&id!==P.S.uid).sort((a,b)=>String(a[1]).localeCompare(String(b[1]))).map(([id,n])=>`<label class="ag-chk"><input type="checkbox" class="ag-conf" value="${esc(id)}"${(A.cfg.confirmam||[]).includes(id)?' checked':''}> ${esc(n)}</label>`).join('')||'<small>Nenhum outro login.</small>'}</div>`:''}
      <h3 class="ag-h3">Veículos</h3><p class="ag-dica">Quantos paletes e quantos quilos cada veículo leva. O painel avisa quando a carga passa.</p>
      <table class="ag-pit ag-vt"><thead><tr><th>Veículo</th><th class="dir">Paletes</th><th class="dir">Peso (kg)</th><th></th></tr></thead><tbody>${vs.map(v=>vLinha(v)).join('')}</tbody></table>
      <button type="button" class="lnk" data-act="ag-vadd">+ Adicionar veículo</button> <small class="ag-dica">Ex.: Bitrem, Rodotrem, Vanderléia.</small>
      <h3 class="ag-h3">Telefone das transportadoras</h3>${tl.length?`<table class="ag-pit"><tbody>${tl.map(t=>`<tr><td>${esc(t)}</td><td class="dir"><input class="txt ag-tel" data-t="${esc(t)}" value="${esc(tels[t]||'')}" placeholder="(51) 9…"></td></tr>`).join('')}</tbody></table>`:'<p class="ag-dica">As transportadoras aparecem aqui depois do primeiro pedido salvo com elas.</p>'}`;
    A.jan=u.janela({tit:'Ajustes do Agendamento',corpo,rodape:`<span style="flex:1"></span>${u.bt('Salvar ajustes','ag-ajsalvar')}`,larga:true,aoFechar:()=>{ A.jan=null; A.ed=null; }}); A.jan.el.classList.add('ag-jan'); }
  async function salvarAjustes(){ const el=A.jan.el, vs=[];
    el.querySelectorAll('.ag-vt tbody tr').forEach(tr=>{ const g=f=>(tr.querySelector('[data-f="'+f+'"]')||{}).value||''; const nome=g('nome').trim(); if(!nome) return;
      const k=tr.dataset.vkey||norm(nome).toUpperCase().replace(/[^A-Z0-9]+/g,'_').slice(0,20)||('V'+Date.now()); vs.push({k,nome,pal:Math.max(0,+g('pal')||0),kg:Math.max(0,+g('kg')||0)}); });
    if(!vs.length){ P.toast('Deixe pelo menos um veículo.'); return; }
    const tels=Object.assign({},A.cfg.tels||{}); el.querySelectorAll('.ag-tel').forEach(i=>{ const t=i.dataset.t, v=i.value.trim(); if(v) tels[t]=v; else delete tels[t]; });
    const o={limiteDia:Math.max(0,+val('#ag-lim')||0),sabado:el.querySelector('#ag-sab').checked,usarBase:el.querySelector('#ag-base').checked,usarSaldo:!!(el.querySelector('#ag-usal')||{}).checked,veics:vs,tels};
    if(P.S.acs&&P.S.acs.dono&&el.querySelector('.ag-confl')) o.confirmam=[...el.querySelectorAll('.ag-conf:checked')].map(i=>i.value);
    if(!pode()){ P.toast('Seu acesso é só para ver.'); return; }
    await salvarCfg(o); A.cfg.tels=tels; A.cfg.veics=vs; A._pl=null; A.jan.fechar(); P.toast('Ajustes salvos.'); P.rerender(); }

  /* ---------- aba CALENDÁRIO (25/11, ajuste: "a TV da expedição não está sendo útil, pode tirar; o calendário lateral com os itens e
     total pode ficar no lugar com layout mais organizado; preciso saber quando tá pendente de carregar conforme vou marcando carregado") ----------
     Tela `agcal`: calendário grande do mês (paletes PENDENTES por dia + barra do que já foi carregado) e o painel do dia: carregado × pendente,
     itens (total / carregado / pendente), cargas do dia com a situação e "Carregou", empresas e transferências, ações.
     Os carregados do mês vêm de uma leitura por data (where data no mês), juntados com os abertos/fechados que já estão na tela. */
  function diaPadrao(agd){ const h=hoje(), ds=[...new Set(agd.map(x=>x.data).filter(Boolean))].sort(); return ds.includes(h)?h:(ds.find(d=>d>h)||h); }
  function lerMes(mes){ A.mesDocs=A.mesDocs||{}; if(A.mesDocs[mes]||(A.mesLendo||{})[mes]) return; (A.mesLendo=A.mesLendo||{})[mes]=true;
    P.db().collection(COL).where('data','>=',mes+'-01').where('data','<=',mes+'-31').limit(1500).get()
      .then(q=>{ A.mesDocs[mes]=q.docs.map(d=>normaliza(Object.assign({_id:d.id},d.data()))); }).catch(e=>{ console.warn('[agend] mês',e); A.mesDocs[mes]=[]; })
      .then(()=>{ A.mesLendo[mes]=false; P.rerender(); }); }
  /* pedidos do mês (agendados + carregados), com o que está na tela por cima (mais novo) */
  function doMes(mes){ const m=new Map(); (A.mesDocs&&A.mesDocs[mes]||[]).forEach(x=>m.set(x._id,x)); A.fechados.concat(A.abertos).forEach(x=>{ if(String(x.data||'').slice(0,7)===mes) m.set(x._id,x); else if(m.has(x._id)) m.delete(x._id); });
    return fE([...m.values()]).filter(x=>x.status==='agendado'||x.status==='carregado'); }
  /* carregado × pendente de um grupo, item a item */
  function cxp(xs){ const tot=soma(xs), car=soma(xs.filter(x=>x.status==='carregado')), pen=soma(xs.filter(x=>x.status==='agendado'));
    const it=tot.it.map(i=>{ const c=car.it.find(o=>o.cod===i.cod), p=pen.it.find(o=>o.cod===i.cod); return Object.assign({},i,{cq:c?c.q:0,pq:p?p.q:0,cpal:c&&c.pal!=null?c.pal:null,ppal:p&&p.pal!=null?p.pal:null}); });
    return {tot,car,pen,it,ncar:xs.filter(x=>x.status==='carregado').length,n:xs.length}; }
  const vq=(pal,q,un)=>pal!=null?fP(pal)+' pal.':qtdUn(q,un);
  function vCal(){ const u=U(); if(!u) return '<section class="card"><div class="empty">Carregando…</div></section>';
    const h=hoje(), agd=fE(A.abertos).filter(x=>x.status==='agendado'); if(!A.cal) A.cal=diaPadrao(agd); if(!A.mes) A.mes=A.cal.slice(0,7); lerMes(A.mes);
    const xsM=doMes(A.mes), g={}; xsM.forEach(x=>{ if(x.data) (g[x.data]=g[x.data]||[]).push(x); });
    const [Y,M]=A.mes.split('-').map(Number), ini=new Date(Y,M-1,1,12), nd=new Date(Y,M,0).getDate(), pad=ini.getDay(), lim=limiteDia();
    const nm0=ini.toLocaleDateString('pt-BR',{month:'long'}), nomeMes=nm0[0].toUpperCase()+nm0.slice(1)+' '+Y;
    const cs={}; let mx=lim||1; Object.keys(g).forEach(d=>{ cs[d]=cxp(g[d]); if(!lim) mx=Math.max(mx,cs[d].tot.pal); });
    const eo=empOpcoes(); if(A.emp&&!eo.includes(A.emp)) A.emp='';
    const cel=['D','S','T','Q','Q','S','S'].map(x=>`<span class="ag-cw">${x}</span>`); for(let k=0;k<pad;k++) cel.push('<span class="ag-cd vz" aria-hidden="true"></span>');
    for(let dd=1;dd<=nd;dd++){ const d=A.mes+'-'+String(dd).padStart(2,'0'), c=cs[d], fer=feriado(d), util=diaUtil(d);
      const pend=c?c.pen:null, feito=c&&c.n&&c.ncar===c.n, pct=c&&c.tot.pal>0?Math.round(c.car.pal/c.tot.pal*100):(c&&c.n?Math.round(c.ncar/c.n*100):0);
      const over=c&&lim&&c.tot.pal>lim, fal=c&&c.pen.n&&diaFaltas(d).length, al=c?Math.round(8+26*Math.min(1,c.tot.pal/mx)):0;
      const na=!c&&d===h?naoAgDia(d):[]; if(na.length){ const rn=soma(na); cel.push(`<button type="button" class="ag-cd hj${d===A.cal?' on':''} tem nag" data-act="ag-cal" data-v="${d}" aria-pressed="${d===A.cal}" title="Caminhões no diário de bordo sem agendamento: ${esc(totDia(rn))} (estimado)"><b>${dd}</b><small>${esc(rn.pal>0?fP(rn.pal):'•')}</small><small class="nag">sem agenda</small></button>`); continue; }
      const v=!c?'':feito?'✓':(pend.pal>0?fP(pend.pal):fora(pend).length?fN(fora(pend)[0][1])+' '+String(fora(pend)[0][0]).toLowerCase():'•');
      cel.push(`<button type="button" class="ag-cd${d===h?' hj':''}${d===A.cal?' on':''}${c?' tem':''}${c&&d<h&&!feito?' atr':''}${feito?' ok':''}${over?' over':''}${fal?' fal':''}${!util?' nu':''}"${c&&!over&&!feito&&!(d<h)?` style="--ag-al:${al}%"`:''} data-act="ag-cal" data-v="${d}" aria-pressed="${d===A.cal}" title="${esc([fer?'Feriado: '+(fer.nome||''):'',!util&&!fer?'Sem expedição':'',c?c.ncar+' de '+c.n+' pedidos carregados':'',over?'Passa do limite de '+fN(lim)+' paletes':'',fal?'Falta material':''].filter(Boolean).join(' · '))}" aria-label="${esc(br(d))}${c?': pendente '+esc(totDia(pend)):''}">
        <b>${dd}</b>${v?`<small>${esc(v)}</small>`:fer?'<small class="fer">feriado</small>':''}${c&&!feito&&c.ncar?`<i class="ag-cbar"><i style="width:${pct}%"></i></i>`:''}</button>`); }
    /* painel do dia */
    const d=A.cal, xs=g[d]||[], c=cxp(xs), D=plano().porDia[d]||{}, fer=feriado(d), r=c.tot;
    const tit=d<h?'Já passou':d===h?'Hoje':d===addD(h,1)?'Amanhã':semana(d)[0].toUpperCase()+semana(d).slice(1);
    /* 02/12/2026 (layout): paletes em destaque e as outras unidades em etiquetas pequenas */
    const bigT=t=>{ const ps=String(t||'').split(' · '); return ps.length>1&&/palete/.test(ps[0])?`${esc(ps[0])}<span class="ag-bt2">${ps.slice(1).map(x=>`<span>${esc(x)}</span>`).join('')}</span>`:esc(t); };
    const pctP=r.pal>0?Math.min(100,Math.round(c.car.pal/r.pal*100)):(c.n?Math.round(c.ncar/c.n*100):0);
    const nota=i=>{ const o=D[String(i.cod).toUpperCase()]; if(!o||!(i.pq>0)) return ''; if(o.falta>0) return `<small class="ag-tfl c">falta ${esc(fN(o.falta))}</small>`; if(o.faltaSemProd>0) return '<small class="ag-tfl">com a produção</small>'; return ''; };
    const itens=c.it.map(i=>`<tr data-b="${esc(norm(i.cod+' '+(i.desc||'')))}"${i.pq>0?'':' class="feito"'}><td><b>${esc(i.cod)}</b><span>${esc(i.desc||'')}</span>${nota(i)}</td><td class="dir">${esc(vq(i.pal,i.q,i.un))}${i.pal!=null?`<small>${esc(qtdUn(i.q,i.un))}</small>`:''}</td><td class="dir ag-cq">${i.cq>0?esc(vq(i.cpal,i.cq,i.un)):'—'}</td><td class="dir ag-pq">${i.pq>0?`<b>${esc(vq(i.ppal,i.pq,i.un))}</b>${i.ppal!=null?`<small>${esc(qtdUn(i.pq,i.un))}</small>`:''}`:'<span class="ag-okt">✓</span>'}</td></tr>`).join('');
    /* transferências (25/11, ajuste: "os itens que já foram carregados têm que sair da parte de transferir"): só o que ainda falta carregar,
       e o botão "Transferido" tira a linha (config/agendamentos.trfFeito["dia|cód|empresa"]) */
    const empr=[...new Set(xs.filter(x=>x.status==='agendado').map(empK))], tf=A.cfg.trfFeito||{}, trf=[], trfOk=[];
    if(comSaldo()) soma(xs.filter(x=>x.status==='agendado')).it.forEach(i=>i.trf.filter(t=>t.falta>0).forEach(t=>{ const k=d+'|'+i.cod+'|'+t.emp, f=tf[k]; if(f&&+f.q>=t.falta) trfOk.push({i,t,f}); else trf.push({i,t,k}); }));
    const gs=gruposDia(xs.filter(x=>x.status==='agendado')), carrs=xs.filter(x=>x.status==='carregado');
    const cargaL=(k,ys,i)=>{ const x0=ys[0], rr=soma(ys), sep=ys.every(y=>y.sep), che=ys.every(y=>y.chegou), fat=ys.every(y=>y.fat), ids=ys.map(y=>y._id).join(',');
      const nome=k==='sem'?'Pedido '+pedCurto(x0):k[0]==='r'?'Carga com '+pedList(x0).length+' pedidos':'Carga '+k.slice(2), cls=[...new Set(ys.map(y=>y.cliente).filter(Boolean))], e=ys.map(y=>y.empresa).find(Boolean), cE=e?empCurto(e):'';
      const det=[x0.hora?'<b>'+esc(x0.hora)+'</b>':'',[...new Set(ys.map(y=>y.transp).filter(Boolean))].map(esc).join(' / '),esc(x0.placa||''),esc((veicDe(x0.veiculo)||{}).nome||''),ys.length>1&&k!=='sem'?ys.length+' pedidos':''].filter(Boolean).join(' · ');
      return `<div class="ag-dc ag-dc2"><b class="ag-dco">${i+1}º</b><div class="ag-dcn"><div class="ag-dct"><span>${esc(nome)}</span>${cE?`<span class="ag-emp ${/fixcol/i.test(cE)?'fx':'cf'}">${esc(cE)}</span>`:''}<span class="ag-stx ${che?'info':sep?'ok':'warn'}">${che?'Chegou '+hm(x0.chegou):sep?'Separado '+hm(x0.sep):'Pendente'}</span>${fat?`<span class="ag-fat">Faturado ${esc(hm(x0.fat))}</span>`:''}</div>
        <b class="ag-dccl" title="${esc(cls.join(' / '))}">${cls.length?esc(cls[0])+(cls.length>1?` <span class="ag-ccm">+${cls.length-1}</span>`:''):'<span class="ag-scl">Sem cliente</span>'}</b>${det?`<small>${det}</small>`:''}</div>
        <span class="ag-dcp">${esc(totDia(rr))}${rr.kg?`<small>${esc(fKg(rr.kg))}</small>`:''}</span><span class="ag-dca">${itBt('ag-itens',ids,'ag-bt sec')}${pode()?`<button type="button" class="ag-bt" data-act="ag-cgcarregou" data-v="${esc(ids)}">Carregou</button>`:''}</span></div>`; };
    const lista=[]; gs.forEach(gq=>{ if(gq.k==='sem') gq.ys.forEach(y=>lista.push({k:'sem',ys:[y]})); else lista.push(gq); });
    const painel=`<section class="ag-dp" aria-label="Dia ${esc(br(d))}">
      <header class="ag-dph"><div><h2>${esc(tit)} <span>${esc(br(d))}</span></h2><p>${fer?'Feriado: '+esc(fer.nome||'')+' · ':!diaUtil(d)?'Sem expedição · ':''}${c.n?`${c.n} pedido${c.n>1?'s':''} · ${c.ncar} carregado${c.ncar===1?'':'s'}`:naoAgDia(d).length?'Nada agendado, mas há carga no diário de bordo sem agenda.':'Nada agendado neste dia.'}</p></div>
        ${c.n?`<div class="ag-dpa"><button type="button" class="ag-bt" data-act="ag-pdfdia" data-v="${d}">PDF do dia</button><button type="button" class="ag-bt sec" data-act="ag-verdia" data-v="${d}">Ver na lista</button></div>`:''}</header>
      ${(()=>{ const na=naoAgDia(d); if(!na.length) return ''; const rn=soma(na), tt=soma(xs.filter(x=>x.status==='agendado'||x.status==='carregado').concat(na));
        return `<div class="ag-est"><span>Estimativa do dia</span><b>${esc(totDia(tt))}</b><small>${c.n?esc(totDia(r))+' agendado + ':''}${esc(totDia(rn))} não agendado (no diário de bordo)</small></div>${naoAgHtml(d)}`; })()}
      ${c.n?`<div class="ag-prog"><div class="ag-pgl"><div><span>Pendente</span><b>${c.pen.n?bigT(totDia(c.pen)):'Tudo carregado'}</b></div><div class="dir"><span>Carregado</span><b class="ag-okt">${esc(c.ncar?totDia(c.car):'—')}</b></div></div>
        <i class="ag-pgb" role="progressbar" aria-valuenow="${pctP}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pctP}%"></i></i>
        <div class="ag-pgk"><span>Total do dia <b>${esc(totDia(r))}</b></span>${r.kg?`<span>Peso <b>${esc(fKg(r.kg))}</b></span>`:''}${lim?`<span class="${r.pal>lim?'ag-wn':''}">Limite <b>${fN(lim)}</b></span>`:''}</div></div>
      <div class="ag-dtab" role="tablist" aria-label="Cargas ou itens do dia"><button type="button" role="tab" data-act="ag-caltab" data-v="cargas" aria-selected="${A.calTab!=='itens'}">Cargas do dia <span>${lista.length}</span></button><button type="button" role="tab" data-act="ag-caltab" data-v="itens" aria-selected="${A.calTab==='itens'}">Itens do dia <span>${c.it.length}</span></button></div>
      <div class="ag-dpc"${A.calTab==='itens'?' hidden':''}><div class="ag-dcs">${lista.map((gq,i)=>cargaL(gq.k,gq.ys,i)).join('')||'<p class="ag-dica">Todas as cargas do dia já foram carregadas.</p>'}${carrs.length?`<p class="ag-dcok">Já carregados: ${carrs.map(x=>esc(pedCurto(x))+(x.carregadoEm&&String(x.carregadoEm).length>10?' ('+hm(x.carregadoEm)+')':'')).join(', ')}</p>`:''}</div>
      </div><div class="ag-dpi"${A.calTab==='itens'?'':' hidden'}><div class="ag-h3r">${c.it.length>=3?`<input type="search" id="ag-tq" class="txt ag-tq" placeholder="Buscar item…" aria-label="Buscar item do dia" autocomplete="off" value="${esc(A.tq||'')}">`:''}</div>
      <div class="pc-rola"><table class="ag-pit ag-dit"><thead><tr><th>Item</th><th class="dir">Total</th><th class="dir">Carregado</th><th class="dir">Pendente</th></tr></thead><tbody class="ag-tl">${itens}</tbody>
        <tfoot><tr><td>Total</td><td class="dir">${esc(totDia(r))}</td><td class="dir">${esc(c.ncar?totDia(c.car):'—')}</td><td class="dir"><b>${esc(c.pen.n?totDia(c.pen):'✓')}</b></td></tr></tfoot></table></div><p class="ag-tqv" hidden>Nenhum item com essa busca.</p>${focSaiuHtml(d,xs)}
      ${empr.length>1||trf.length||trfOk.length?`<details class="ag-dpe"${A.dpe?' open':''}><summary>Por empresa${trf.length?' e transferências ('+trf.length+')':trfOk.length?' e transferências (feitas)':''}</summary>
        ${empr.length>1?`<table class="ag-pit"><tbody>${empr.map(e=>{ const ce=cxp(xs.filter(x=>empK(x)===e)); return `<tr><td>${esc(e)}</td><td class="dir">pendente <b>${esc(ce.pen.n?totDia(ce.pen):'✓')}</b></td><td class="dir">total ${esc(totDia(ce.tot))}</td></tr>`; }).join('')}</tbody></table>`:''}
        ${trf.length?`<table class="ag-pit"><thead><tr><th>Transferir</th><th>Para</th><th class="dir">Pedido</th><th class="dir">Saldo</th><th class="dir">Transferir</th><th></th></tr></thead><tbody>${trf.map(o=>`<tr><td><b>${esc(o.i.cod)}</b></td><td>${esc(o.t.emp)}</td><td class="dir">${esc(fN(o.t.q))}</td><td class="dir">${esc(fN(o.t.saldo||0))}</td><td class="dir ag-f">${esc(fN(o.t.falta))}</td><td class="dir">${pode()?`<button type="button" class="ag-bt sec ag-trb" data-act="ag-trf" data-v="${esc(o.k)}|${o.t.falta}">Transferido</button>`:''}</td></tr>`).join('')}</tbody></table>`:''}
        ${trfOk.length?`<p class="ag-dcok">Já transferido: ${trfOk.map(o=>esc(o.i.cod)+' '+esc(fN(o.f.q))+' para '+esc(o.t.emp)+(o.f.em?' ('+esc(hm(o.f.em))+')':'')).join(' · ')}${pode()?` <button type="button" class="lnk" data-act="ag-trfdesf" data-v="${esc(d)}">desfazer</button>`:''}</p>`:''}</details>`:''}</div>`:''}
    </section>`;
    const head=`<div class="head ag-head"><div><div class="eyebrow">AGENDAMENTOS</div><h1>Calendário de carregamentos</h1><div class="sub">Toque num dia para ver os itens, o que já foi carregado e o que ainda está pendente.</div></div>
      <div class="ag-acts">${(()=>{ const cl=classesOpc(); return cl.length>1||A.cls?`<select id="ag-cls" class="txt ag-fs${A.cls?' on':''}" aria-label="Tipo de produto"><option value="">Todos os produtos</option>${cl.map(c=>`<option value="${esc(c)}"${A.cls===c?' selected':''}>${esc(c)}</option>`).join('')}</select>`:''; })()}<button type="button" class="ag-fdb${A.soDiario?' on':''}" data-act="ag-sodiario" aria-pressed="${!!A.soDiario}">${A.soDiario?'✓ ':''}Só do diário de bordo</button>${A.emp||A.soDiario||A.cls||A.tq?'<button type="button" class="lnk ag-limpa" data-act="ag-limpar">Limpar filtros</button>':''}${eo.length>1||A.emp?`<select id="ag-emp" class="txt ag-esel${A.emp?' on':''}" aria-label="Filtrar por empresa"><option value="">Todas as empresas</option>${eo.map(e=>`<option value="${esc(e)}"${A.emp===e?' selected':''}>${esc(e)}</option>`).join('')}</select>`:''}<button type="button" class="btn sec" data-act="ag-pdfsem" data-v="${d}">PDF da semana</button><button type="button" class="btn sec" data-act="ag-csv">Planilha</button></div></div>`;
    if(A.tq) setTimeout(tqFiltra,0);
    return head+faixaSaldo()+faixaDiario()+`<div class="ag-cl2"><section class="ag-cal ag-calg" aria-label="Calendário"><div class="ag-ch"><button type="button" class="ag-mv" data-act="ag-mes" data-v="-1" aria-label="Mês anterior">‹</button><b>${esc(nomeMes)}</b><button type="button" class="ag-mv" data-act="ag-mes" data-v="1" aria-label="Próximo mês">›</button></div>
      <div class="ag-cg7">${cel.join('')}</div>
      <div class="ag-leg"><span><i class="l1"></i>paletes pendentes</span><span><i class="l4"></i>carregado</span>${lim?`<span><i class="l2"></i>passa de ${fN(lim)}</span>`:''}<span><i class="l3"></i>falta material</span><span><i class="l5"></i>sem agenda (caminhão no diário)</span><span>← → mudam o dia</span></div></section>${painel}</div>`; }

  /* ---------- PDF do dia (24/11: "precisamos da quantidade de cada empresa para poder transferir e um PDF") ---------- */
  async function pdfDia(d){ const PP=window.Painel&&window.Painel.pdf; if(!PP||!PP.novo){ P.toast('O gerador de PDF ainda não carregou. Tente de novo.'); return; }
    try{ if(!(window.jspdf&&window.jspdf.jsPDF)&&PP.carregar) await PP.carregar(); }catch(e){}
    if(!(window.jspdf&&window.jspdf.jsPDF)){ P.toast('O gerador de PDF não carregou. Confira a internet e tente de novo.'); return; }
    const xs=fE(A.abertos).filter(x=>x.status==='agendado'&&x.data===d); if(!xs.length){ P.toast('Nada agendado neste dia.'); return; }
    const r=soma(xs), es=[...new Set(xs.map(x=>empTxt(x)||'Sem empresa'))].sort(), h=hoje();
    const nome=d===h?'Hoje':d===addD(h,1)?'Amanhã':semana(d)[0].toUpperCase()+semana(d).slice(1);
    try{ const img=await PP.imgs(), Q=PP.novo('Carregamentos · '+br(d),nome+' · '+xs.length+' pedido'+(xs.length>1?'s':'')+(A.emp?' · só '+A.emp:''),img); Q.capa();
      Q.secao('Total do dia');
      Q.kpis([{t:'Paletes',v:r.pal>0?fP(r.pal):'—',s:r.semPal.length?'+ '+foraTxt(r):unTxt(r),c:'pet'},{t:'Quantidade',v:unTxt(r)},{t:'Peso',v:r.kg?fKg(r.kg):'—'},{t:'Pedidos',v:String(xs.length),s:es.join(' · ')}],4);
      const cols=[{t:'Item',w:16},{t:'Descrição',w:44},{t:'Quantidade',w:20,al:'r'},{t:'Paletes',w:13,al:'r'}].concat(es.length>1?es.map(e=>({t:e,w:22,al:'r'})):[]);
      const rows=r.it.map(i=>[i.cod,i.desc||'',qtdUn(i.q,i.un),i.pal!=null?fP(i.pal):'—'].concat(es.length>1?es.map(e=>{ const t=i.trf.find(z=>z.emp===e); return t?fN(t.q)+' '+i.un:''; }):[]));
      const tr=['Total','',unTxt(r),r.pal>0?fP(r.pal):'—'].concat(es.length>1?es.map(e=>totDia(soma(xs.filter(x=>(empTxt(x)||'Sem empresa')===e)))):[]); tr._tot=1; rows.push(tr);
      Q.secao('Itens do dia','soma de todos os pedidos'); Q.tabela(cols,rows);
      if(es.length>1){ Q.secao('Por empresa'); const re=es.map(e=>{ const ys=xs.filter(x=>(empTxt(x)||'Sem empresa')===e), z=soma(ys); return [e,String(ys.length),unTxt(z),totDia(z)]; });
        Q.tabela([{t:'Empresa',w:30},{t:'Pedidos',w:10,al:'r'},{t:'Quantidade',w:30,al:'r'},{t:'Paletes / unidades',w:40,al:'r'}],re); }
      const trf=[], tfd=A.cfg.trfFeito||{}; r.it.forEach(i=>i.trf.filter(t=>comSaldo()&&t.falta>0&&!(tfd[d+'|'+i.cod+'|'+t.emp]&&+tfd[d+'|'+i.cod+'|'+t.emp].q>=t.falta)).forEach(t=>trf.push([i.cod,i.desc||'',t.emp,qtdUn(t.q,i.un),t.saldo!=null?fN(t.saldo):'—',fN(t.falta)+' '+i.un])));
      Q.secao('Transferir entre empresas','pedido da empresa maior que o saldo dela no PDF do Focco');
      if(trf.length){ const c=[{t:'Item',w:14},{t:'Descrição',w:40},{t:'Empresa',w:24},{t:'Pedido',w:18,al:'r'},{t:'Saldo',w:12,al:'r'},{t:'Transferir',w:18,al:'r'}]; trf.forEach(t=>{ t._cor=[null,null,null,null,null,'crit']; }); Q.tabela(c,trf); }
      else Q.vazio('Nenhuma transferência: cada empresa tem saldo para os próprios pedidos.');
      Q.secao('Pedidos e cargas');
      const ord=xs.slice().sort((a,b)=>String(a.carga||'~').localeCompare(String(b.carga||'~'),'pt-BR',{numeric:true}));
      Q.tabela([{t:'Carga',w:16},{t:'Diário',w:9},{t:'Pedido(s)',w:26},{t:'Empresa',w:20},{t:'Cliente',w:30},{t:'Transportadora',w:24},{t:'Quantidade',w:22,al:'r'}],
        ord.map(x=>[x.carga||(ehCarga(x)?'(sem número)':'—'),diarioDe(x),pedTodos(x),empTxt(x),x.cliente||'',x.transp||'',unTxt(soma([x]))]));
      Q.fim('carregamentos-'+d+(A.emp?'-'+norm(A.emp).replace(/[^a-z0-9]+/g,'-').replace(/-+$/,''):'')+'.pdf'); P.toast('PDF do dia '+br(d)+' baixado.'); }
    catch(e){ console.warn('[agend] pdf',e); P.toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
  /* ---------- PDF de separação (por carga), PDF da semana e planilha ---------- */
  async function pdfPronto(){ const PP=window.Painel&&window.Painel.pdf; if(!PP||!PP.novo){ P.toast('O gerador de PDF ainda não carregou. Tente de novo.'); return null; }
    try{ if(!(window.jspdf&&window.jspdf.jsPDF)&&PP.carregar) await PP.carregar(); }catch(e){}
    if(!(window.jspdf&&window.jspdf.jsPDF)){ P.toast('O gerador de PDF não carregou. Confira a internet e tente de novo.'); return null; } return PP; }
  /* 28/11/2026 · separação do dia: total por item (paletes completos e avulsos) e, depois, uma tabela por carga */
  async function pdfSepDia(d){ const PP=await pdfPronto(); if(!PP) return; const xs=A.abertos.filter(x=>x.status==='agendado'&&x.data===d); if(!xs.length){ P.toast('Nada agendado neste dia.'); return; }
    const lin=r=>{ let pc=0; const av={}; const L=r.it.map(i=>{ const comp=i.pp>0?Math.floor(i.q/i.pp+1e-9):0, sob=i.pp>0?Math.round((i.q-comp*i.pp)*1000)/1000:i.q; pc+=comp; if(sob>0) av[i.un]=(av[i.un]||0)+sob;
        return [i.cod,i.desc||'',qtdUn(i.q,i.un),i.pp>0?(comp?String(comp)+' × '+fN(i.pp):'0'):'—',sob>0?qtdUn(sob,i.un):'—','[   ]']; }); return {L,pc,av:Object.keys(av).map(u=>qtdUn(av[u],u)).join(' · ')}; };
    const cols=[{t:'Item',w:14},{t:'Descrição',w:52},{t:'Quantidade',w:20,al:'r'},{t:'Paletes',w:16,al:'r'},{t:'Avulsos',w:20,al:'r'},{t:'Conf.',w:10}];
    try{ const img=await PP.imgs(), r=soma(xs), t=lin(r), gs=gruposDia(xs), Q=PP.novo('Separação do dia · '+semana(d)+' '+br(d),gs.length+' carga'+(gs.length>1?'s':'')+' · '+xs.length+' pedido'+(xs.length>1?'s':''),img); Q.capa();
      Q.kpis([{t:'Paletes completos',v:String(t.pc),s:t.av?'+ avulsos: '+t.av:'sem avulsos',c:'pet'},{t:'Quantidade',v:unTxt(r)},{t:'Peso',v:r.kg?fKg(r.kg):'—'},{t:'Cargas',v:String(gs.length)}],4);
      Q.secao('Total do dia por item'); Q.tabela(cols,t.L);
      gs.forEach((G,i)=>{ const ys=G.ys, y0=ys[0], rg=soma(ys), tg=lin(rg), nome=G.k==='sem'?'Pedidos sem carga':G.k.startsWith('c:')?'Carga '+G.k.slice(2):'Carga com '+pedList(y0).length+' pedidos';
        Q.secao((G.k!=='sem'?(i+1)+'º · ':'')+nome+' · '+[diarioDe(y0)?'diário nº '+diarioDe(y0):'',y0.transp||'',y0.placa||'',y0.hora||''].filter(Boolean).join(' · '));
        Q.tabela(cols,tg.L.concat([['','Total · '+ys.flatMap(pedList).join(', ').slice(0,60),unTxt(rg),String(tg.pc)+' pal.',tg.av||'—','']])); });
      Q.fim('separacao-dia-'+d+'.pdf'); }catch(e){ P.erro(e); } }
  async function pdfSep(ids){ const PP=await pdfPronto(); if(!PP) return; const xs=ids.map(deId).filter(Boolean); if(!xs.length) return;
    const r=soma(xs), cap=capCarga(xs), x0=xs[0], k=x0.carga?'Carga '+x0.carga:ehCarga(x0)?'Carga com '+pedList(x0).length+' pedidos':xs.length>1?xs.length+' pedidos sem carga':'Pedido '+pedCurto(x0);
    try{ const img=await PP.imgs(), Q=PP.novo('Separação · '+k,[x0.data?br(x0.data):'sem data',diarioDe(x0)?'diário nº '+diarioDe(x0):'',x0.transp||'',x0.placa||'',cap.v?cap.v.nome:'',x0.hora||''].filter(Boolean).join(' · '),img); Q.capa();
      /* 28/11/2026 ("separar sacos avulsos e paletes completos nas colunas e colocar peso líquido"): paletes completos = quantidade ÷ palete (sem arredondar para cima),
         avulsos = o que sobra; peso líquido do Focco (tela Produtos por carga) quando a carga já apareceu lá, senão pelo peso da descrição */
      const fo=x0.carga?focDe(x0.carga,x0):null, foKg={}; if(fo) fo.it.forEach(i=>{ if(i.pl!=null){ const c=String(i.c).toUpperCase(); foKg[c]=(foKg[c]||0)+(+i.pl||0); } });
      let pc=0, av={}, kgT=0, kgF=0;
      const lin=r.it.map(i=>{ const c=String(i.cod).toUpperCase(), comp=i.pp>0?Math.floor(i.q/i.pp+1e-9):0, sob=i.pp>0?Math.round((i.q-comp*i.pp)*1000)/1000:i.q;
        pc+=comp; if(sob>0) av[i.un]=(av[i.un]||0)+sob; const kg=foKg[c]!=null?foKg[c]:(i.kg||0); if(foKg[c]!=null) kgF++; kgT+=kg;
        return [i.cod,i.desc||'',qtdUn(i.q,i.un),i.pp>0?(comp?String(comp)+' × '+fN(i.pp):'0'):'—',sob>0?qtdUn(sob,i.un):'—',kg?fKg(kg):'—','[   ]']; });
      const avTxt=Object.keys(av).map(u=>qtdUn(av[u],u)).join(' · ');
      Q.kpis([{t:'Paletes completos',v:String(pc),s:avTxt?'+ avulsos: '+avTxt:'sem avulsos',c:'pet'},{t:'Quantidade',v:unTxt(r)},{t:'Peso líquido',v:kgT?fKg(kgT):'—',s:(kgF?(kgF===r.it.length?'do Focco':'Focco em '+kgF+' de '+r.it.length+' itens'):'pelo peso da descrição')+(cap.v?' · veículo: '+fKg(cap.v.kg):'')},{t:'Pedidos',v:String(xs.length)}],4);
      Q.secao('Itens para separar');
      Q.tabela([{t:'Item',w:14},{t:'Descrição',w:46},{t:'Quantidade',w:18,al:'r'},{t:'Paletes',w:16,al:'r'},{t:'Avulsos',w:18,al:'r'},{t:'Peso líq.',w:16,al:'r'},{t:'Conf.',w:10}],
        lin.concat([['Total','',unTxt(r),String(pc),avTxt||'—',kgT?fKg(kgT):'—','']]));
      Q.secao('Pedidos');
      Q.tabela([{t:'Pedido(s)',w:30},{t:'Empresa',w:24},{t:'Cliente',w:44},{t:'Quantidade',w:24,al:'r'}],xs.map(x=>[pedTodos(x),empTxt(x),x.cliente||'',unTxt(soma([x]))]));
      Q.vazio('Separado por: ____________________    Conferido por: ____________________    Hora: ________');
      Q.fim('separacao-'+norm(k).replace(/[^a-z0-9]+/g,'-').replace(/-+$/,'')+'.pdf'); P.toast('PDF de separação baixado.'); }
    catch(e){ console.warn('[agend] pdf sep',e); P.toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
  function semanaDe(d){ const w=new Date(d+'T12:00:00').getDay(), seg=addD(d,-(w===0?6:w-1)); return [0,1,2,3,4,5].map(k=>addD(seg,k)); }
  async function pdfSemana(d){ const PP=await pdfPronto(); if(!PP) return; const ds=semanaDe(d), ab=fE(A.abertos).filter(x=>x.status==='agendado'&&ds.includes(x.data));
    if(!ab.length){ P.toast('Nada agendado nesta semana.'); return; }
    const por={}; ds.forEach(x=>{ por[x]=soma(ab.filter(y=>y.data===x)); }); const tot=soma(ab);
    try{ const img=await PP.imgs(), Q=PP.novo('Carregamentos da semana','de '+br(ds[0])+' a '+br(ds[5])+(A.emp?' · só '+A.emp:''),img); Q.capa();
      Q.kpis([{t:'Paletes',v:tot.pal>0?fP(tot.pal):'—',s:fora(tot).length?'+ '+foraTxt(tot):'',c:'pet'},{t:'Pedidos',v:String(ab.length)},{t:'Peso',v:tot.kg?fKg(tot.kg):'—'}],3);
      Q.secao('Por dia');
      Q.tabela([{t:'Dia',w:30},{t:'Pedidos',w:14,al:'r'},{t:'Paletes / unidades',w:46,al:'r'},{t:'Peso',w:26,al:'r'}],ds.map(x=>{ const n=ab.filter(y=>y.data===x).length; return [semana(x)[0].toUpperCase()+semana(x).slice(1)+' '+brC(x),String(n),n?totDia(por[x]):'—',n&&por[x].kg?fKg(por[x].kg):'']; }));
      Q.secao('Itens por dia','paletes (ou unidade, quando o item não tem palete)');
      const cols=[{t:'Item',w:16},{t:'Descrição',w:40}].concat(ds.map(x=>({t:semana(x).slice(0,3)+' '+brC(x),w:14,al:'r'})),[{t:'Total',w:16,al:'r'}]);
      const celV=(r,cod)=>{ const i=r.it.find(o=>o.cod===cod); return i?(i.pal!=null?fP(i.pal):fN(i.q)+' '+i.un):''; };
      Q.tabela(cols,tot.it.map(i=>[i.cod,i.desc||''].concat(ds.map(x=>celV(por[x],i.cod)),[i.pal!=null?fP(i.pal):fN(i.q)+' '+i.un])));
      Q.fim('carregamentos-semana-'+ds[0]+'.pdf'); P.toast('PDF da semana baixado.'); }
    catch(e){ console.warn('[agend] pdf semana',e); P.toast('Não foi possível gerar o PDF ('+((e&&e.message)||'erro')+').'); } }
  /* planilha (CSV com ; para o Excel em português): um item por linha, dos pedidos abertos (respeita o filtro de empresa) */
  function planilhaCsv(){ const xs=fE(A.abertos).slice().sort((a,b)=>ordK(a).localeCompare(ordK(b))); if(!xs.length){ P.toast('Nada para exportar.'); return; }
    const q=v=>{ const t=String(v==null?'':v); return /[;"\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t; }, n=v=>String(Math.round((+v||0)*100)/100).replace('.',',');
    const L=[['Data','Situação','Faturado','Ordem','Carga','Diário','Transportadora','Placa','Veículo','Horário','Pedido(s)','Reagendado de','Empresa','Cliente','Item','Descrição','Pendente','Un','Paletes','Peso kg'].join(';')];
    xs.forEach(x=>(x.itens||[]).filter(i=>qtdDe(i)>0).forEach(i=>{ const pp=ppDe(i), q2=qtdDe(i);
      L.push([x.data?br(x.data):'',STN[x.status]||x.status,x.fat?new Date(x.fat).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'',x.ordemDia||'',x.carga||(ehCarga(x)?'(sem número)':''),x.diario||'',x.transp||'',x.placa||'',(veicDe(x.veiculo)||{}).nome||'',x.hora||'',pedTodos(x),(x.reag&&x.reag.length?br(x.reag[0].de):''),empTxt(x),x.cliente||'',i.cod,i.desc||'',n(q2),i.un||'',pp>0?n(q2/pp):'',n(q2*kgUn(i.desc,i.cod))].map(q).join(';')); }));
    const blob=new Blob(['﻿'+L.join('\r\n')],{type:'text/csv;charset=utf-8'}), a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='agendamentos-'+hoje()+(A.emp?'-'+norm(A.emp).replace(/[^a-z0-9]+/g,'-').replace(/-+$/,''):'')+'.csv'; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500);
    P.toast('Planilha baixada ('+(L.length-1)+' linhas). Abre no Excel.'); }
  /* 28/11/2026 ("sempre fazer os pdfs e excel detalhados e bonitos"): Excel no padrão do painel (PainelXls),
     com Resumo por dia, Cargas e pedidos e Itens; sem o gerador de Excel, sai o .csv de antes */
  async function planilha(){ const xs=fE(A.abertos).slice().sort((a,b)=>ordK(a).localeCompare(ordK(b))); if(!xs.length){ P.toast('Nada para exportar.'); return; }
    if(!window.PainelXls||!PainelXls.gerar) return planilhaCsv();
    const r2=v=>Math.round((+v||0)*100)/100, fat=x=>x.fat?new Date(x.fat).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'';
    const dias={}; xs.forEach(x=>{ const k=x.data||''; (dias[k]=dias[k]||[]).push(x); });
    const resumo=Object.keys(dias).sort((a,b)=>(a||'9').localeCompare(b||'9')).map(d=>{ const ys=dias[d], r=soma(ys), nc=new Set(ys.map(x=>x.carga?'c'+cgN(x.carga):x._id)).size, fal=d?diaFaltas(d):[];
      return [d?br(d):'Sem data',d?semana(d):'',nc,ys.length,r2(r.pal),Math.round(ys.reduce((t,x)=>t+(x.itens||[]).reduce((u,i)=>u+qtdDe(i),0),0)),r2(r.kg||0),ys.filter(x=>x.fat).length,fal.length?fal.map(o=>o.cod+' ('+fN(o.falta)+')').join(', '):'']; });
    const pedidos=xs.map(x=>{ const r=soma([x]), ss=faltasDe(x);
      return [x.data?br(x.data):'',STN[x.status]||x.status,x.carga||(ehCarga(x)?'(sem número)':''),diarioDe(x),pedTodos(x),x.cliente||'',empTxt(x),x.transp||'',x.placa||'',(veicDe(x.veiculo)||{}).nome||'',x.hora||'',r2(r.pal),r2(r.kg||0),fat(x),(x.reag&&x.reag.length?br(x.reag[0].de):''),ss.length?ss.map(o=>o.cod+' ('+fN(o._falta)+')').join(', '):'Tem material']; });
    const itens=[]; xs.forEach(x=>(x.itens||[]).filter(i=>qtdDe(i)>0).forEach(i=>{ const pp=ppDe(i), q2=qtdDe(i);
      itens.push([x.data?br(x.data):'',x.carga||'',pedTodos(x),x.cliente||'',empTxt(x),i.cod,i.desc||'',r2(q2),i.un||'',pp>0?r2(q2/pp):'',r2(q2*kgUn(i.desc,i.cod))]); }));
    const tot=soma(xs), filtros=[A.emp?'Empresa: '+A.emp:'',A.cls?'Produto: '+A.cls:'',A.soDiario?'Só do diário de bordo':'',A.soFat?'Faturado, falta carregar':'',A.q?'Busca: '+A.q:''].filter(Boolean);
    try{ await PainelXls.gerar('Agendamentos-'+hoje()+(A.emp?'-'+norm(A.emp).replace(/[^a-z0-9]+/g,'-').replace(/-+$/,''):''),[
        {nome:'Resumo por dia',titulo:'Resumo por dia',sub:'Pedidos abertos: '+xs.length+' · '+fP(tot.pal)+' paletes',cab:['Dia','Dia da semana','Cargas','Pedidos','Paletes','Quantidade','Peso (kg)','Faturados','Falta material'],linhas:resumo,tipos:['txt','txt','int','int','dec','int','dec','int','txt'],tot:[2,3,4,5,6,7]},
        {nome:'Cargas e pedidos',titulo:'Cargas e pedidos',cab:['Data','Situação','Carga','Diário','Pedido(s)','Cliente','Empresa','Transportadora','Placa','Veículo','Horário','Paletes','Peso (kg)','Faturado','Reagendado de','Material'],linhas:pedidos,tipos:['txt','txt','txt','txt','txt','txt','txt','txt','txt','txt','txt','dec','dec','txt','txt','txt'],tot:[11,12]},
        {nome:'Itens',titulo:'Itens de cada pedido',cab:['Data','Carga','Pedido(s)','Cliente','Empresa','Item','Descrição','Pendente','Un','Paletes','Peso (kg)'],linhas:itens,tipos:['txt','txt','txt','txt','txt','txt','txt','dec','txt','dec','dec'],tot:[7,9,10]}
      ],{tit:'Agendamentos de carregamento',sub:'Pedidos abertos por dia, carga e item',filtros});
      P.toast('Excel baixado: '+xs.length+' pedidos, '+itens.length+' itens.'); }
    catch(e){ console.warn('[agend] excel',e); planilhaCsv(); } }

  /* ---------- indicadores do mês (carregados no prazo, atrasos e motivos, por empresa e transportadora) ---------- */
  async function lerIndic(mes){ A.ind=Object.assign(A.ind||{},{mes,lendo:true}); P.rerender();
    try{ const q=await P.db().collection(COL).where('carregadoEm','>=',mes+'-01').where('carregadoEm','<=',mes+'-31').limit(2000).get();
      let fd=null; try{ const qf=await P.db().collection('cargasfocco').where('dia','>=',mes+'-01').where('dia','<=',mes+'-31').limit(31).get(); fd=focMonta(qf.docs.map(d=>d.data()))._dia; }catch(e){ console.warn('[agend] focco do mês',e); }
      A.ind={mes,lendo:false,xs:q.docs.map(d=>normaliza(Object.assign({_id:d.id},d.data()))).filter(x=>x.status==='carregado'),fd}; }
    catch(e){ console.warn('[agend] indicadores',e); A.ind={mes,lendo:false,xs:[],erro:(e&&e.message)||'erro'}; } P.rerender(); }
  function vIndic(){ const u=U(), h=hoje(); if(!A.ind||!A.ind.mes){ lerIndic(h.slice(0,7)); return '<div class="empty">Carregando…</div>'; }
    const I=A.ind; if(I.lendo) return '<div class="empty">Carregando o mês…</div>';
    const [Y,M]=I.mes.split('-').map(Number), nm=new Date(Y,M-1,1,12).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
    const xs=fE(I.xs||[]), dia=x=>x.carregadoDia||String(x.carregadoEm||'').slice(0,10), noPrazo=xs.filter(x=>!x.data||dia(x)<=x.data), atr=xs.filter(x=>x.data&&dia(x)>x.data);
    const dias=atr.map(x=>Math.round((new Date(dia(x)+'T12:00:00')-new Date(x.data+'T12:00:00'))/864e5)), r=soma(xs);
    const mot={}, vistos=new Set(); let nReag=0, nAnt=0; const ant=[], rg=[]; const mp=new Map(); fE(((A.mesDocs&&A.mesDocs[I.mes])||[]).concat(I.xs||[],todos())).forEach(x=>mp.set(x._id,x)); /* o que está na tela (mais novo) por último */
    [...mp.values()].forEach(x=>{ (x.reag||[]).concat(x.atrasos||[]).forEach(a=>{ if(String(a.em||'').slice(0,7)!==I.mes) return; const k=x._id+a.em; if(vistos.has(k)) return; vistos.add(k); if(a.ant) return; if((x.reag||[]).includes(a)){ nReag++; rg.push({x,a}); } const km='m'+(x.carga?'c'+x.carga:'a'+x._id)+'|'+String(a.em||'').slice(0,16)+'|'+a.motivo; if(a.motivo&&!vistos.has(km)){ vistos.add(km); mot[a.motivo]=(mot[a.motivo]||0)+1; } }); /* 07/12: motivo conta 1 por carga */
      (x.antecip||[]).forEach(a=>{ if(String(a.em||'').slice(0,7)!==I.mes) return; const k='ant'+x._id+a.em; if(vistos.has(k)) return; vistos.add(k); nAnt++; ant.push({x,a}); }); });
    const rgCg=new Set(rg.map(o=>o.x.carga?'c'+o.x.carga:'a'+o.x._id)).size, rgDias=rg.length?rg.reduce((t,o)=>t+Math.round((new Date(o.a.para+'T12:00:00')-new Date(o.a.de+'T12:00:00'))/864e5),0)/rg.length:0;
    const antCg=new Set(ant.map(o=>o.x.carga?'c'+o.x.carga:'a'+o.x._id)).size, antDias=ant.length?ant.reduce((t,o)=>t+Math.max(0,Math.round((new Date(o.a.de+'T12:00:00')-new Date(String(o.a.em).slice(0,10)+'T12:00:00'))/864e5)),0)/ant.length:0;
    const grp=f=>{ const m={}; xs.forEach(x=>{ const k=f(x)||'—'; (m[k]=m[k]||[]).push(x); }); return Object.entries(m).map(([k,ys])=>({k,n:ys.length,r:soma(ys)})).sort((a,b)=>b.r.pal-a.r.pal||b.n-a.n); };
    const pdia={}; xs.forEach(x=>{ const d=dia(x); pdia[d]=(pdia[d]||0)+soma([x]).pal; }); const mxd=Math.max(1,...Object.values(pdia));
    const nd=new Date(Y,M,0).getDate(), barras=[...Array(nd)].map((_,k)=>{ const d=I.mes+'-'+String(k+1).padStart(2,'0'), v=pdia[d]||0; return `<span class="ag-ib" title="${esc(br(d))}: ${esc(fP(v))} paletes"><i style="height:${v?Math.max(4,Math.round(v/mxd*100)):0}%"></i><small>${k+1}</small></span>`; }).join('');
    const tab=(tit,ls)=>ls.length?`<div class="ag-it2"><h3 class="ag-h3">${esc(tit)}</h3><table class="ag-pit"><tbody>${ls.map(o=>`<tr><td>${esc(o.k)}</td><td class="dir">${o.n} pedido${o.n>1?'s':''}</td><td class="dir"><b>${esc(totDia(o.r))}</b></td></tr>`).join('')}</tbody></table></div>`:'';
    return `<div class="ag-ind"><div class="ag-ich"><button type="button" class="ag-mv" data-act="ag-imes" data-v="-1" aria-label="Mês anterior">‹</button><b>${esc(nm[0].toUpperCase()+nm.slice(1))}</b><button type="button" class="ag-mv" data-act="ag-imes" data-v="1" aria-label="Próximo mês">›</button></div>
      ${I.erro?`<p class="ag-f">Não foi possível ler o mês (${esc(I.erro)}).</p>`:''}
      ${u.nums([{r:'Carregados',v:xs.length,s:totDia(r)},{r:'No dia combinado',v:xs.length?Math.round(noPrazo.length/xs.length*100)+'%':'—',tom:xs.length&&noPrazo.length/xs.length<0.9?'warn':'ok',s:noPrazo.length+' pedido'+(noPrazo.length===1?'':'s')},{r:'Atrasados',v:atr.length,tom:atr.length?'crit':'',s:atr.length?'em média '+fN(dias.reduce((a,b)=>a+b,0)/atr.length,1)+' dia(s)':''},{r:'Reagendados',v:rgCg,tom:rgCg?'warn':'',s:rgCg?nReag+' mudança'+(nReag===1?'':'s')+' de data · em média '+fN(rgDias,1)+' dia(s) depois':'cargas que mudaram de dia'},{r:'Antecipados',v:antCg,tom:antCg?'ok':'',s:antCg?nAnt+' pedido'+(nAnt===1?'':'s')+' · em média '+fN(antDias,1)+' dia(s) antes':'cargas trazidas para o dia'}])}
      <div class="ag-ibs" aria-label="Paletes carregados por dia">${barras}</div>
      <div class="ag-ig">${Object.keys(mot).length?`<div class="ag-it2"><h3 class="ag-h3">Motivos dos atrasos e reagendamentos</h3><table class="ag-pit"><tbody>${Object.entries(mot).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<tr><td>${esc(k)}</td><td class="dir"><b>${n}</b></td></tr>`).join('')}</tbody></table></div>`:''}
        ${rg.length?`<div class="ag-it2"><h3 class="ag-h3">Reagendados no mês</h3><table class="ag-pit"><tbody>${(()=>{ const m=new Map(); rg.slice().sort((p,q)=>String(q.a.em).localeCompare(String(p.a.em))).forEach(o=>{ const k=(o.x.carga?'c'+o.x.carga:'a'+o.x._id)+'|'+o.a.em.slice(0,16); if(!m.has(k)) m.set(k,o); }); return [...m.values()].map(o=>`<tr><td>${esc(brC(String(o.a.em).slice(0,10)))} · ${esc(o.x.carga?'carga '+String(o.x.carga).replace(/^0+(?=\d)/,''):pedCurto(o.x))}<small style="display:block;color:var(--muted)">${esc(o.x.cliente||'')}${o.a.motivo?' · '+esc(o.a.motivo):''}${o.a.por?' · por '+esc(o.a.por):''}</small></td><td class="dir">${esc(brC(o.a.de))} → <b>${esc(brC(o.a.para))}</b></td></tr>`).join(''); })()}</tbody></table></div>`:''}
        ${ant.length?`<div class="ag-it2"><h3 class="ag-h3">Antecipados no mês</h3><table class="ag-pit"><tbody>${(()=>{ const m=new Map(); ant.slice().sort((p,q)=>String(q.a.em).localeCompare(String(p.a.em))).forEach(o=>{ const k=o.x.carga?'c'+o.x.carga:'a'+o.x._id; if(!m.has(k)) m.set(k,o); }); return [...m.values()].map(o=>`<tr><td>${esc(brC(String(o.a.em).slice(0,10)))} · ${esc(o.x.carga?'carga '+String(o.x.carga).replace(/^0+(?=\d)/,''):pedCurto(o.x))}<small style="display:block;color:var(--muted)">${esc(o.x.cliente||'')}${o.a.por?' · por '+esc(o.a.por):''}</small></td><td class="dir">era <b>${esc(brC(o.a.de))}</b></td></tr>`).join(''); })()}</tbody></table></div>`:''}
        ${tab('Por empresa',grp(empK))}${tab('Por transportadora',grp(x=>x.transp))}</div>
      ${(()=>{ const fd=I.fd||{}, ds=Object.keys(fd).sort(); if(!ds.length) return '';
        const agd=[...mp.values()].filter(x=>x.data&&x.data.slice(0,7)===I.mes&&x.status!=='cancelado'), lin=ds.map(d=>{ const z=focSaiu(fd[d],agd.filter(x=>x.data===d)); return {d,z}; });
        const tA=soma(agd.filter(x=>ds.includes(x.data))), tF=soma([{itens:ds.flatMap(d=>Object.values(fd[d].it).map(i=>({cod:i.cod,desc:i.desc,un:i.un,pend:i.at})))}]);
        return `<div class="ag-it2 ag-ifo"><h3 class="ag-h3">Agendado × saiu pelo Focco</h3><p class="ag-dica">Saiu = atendido no Focco nas cargas com a data do dia (robô das cargas). Agendado = pedidos do painel com a data do dia.</p>
          <table class="ag-pit"><thead><tr><th>Dia</th><th class="dir">Agendado</th><th class="dir">Saiu pelo Focco</th><th class="dir">Cargas</th></tr></thead><tbody>${lin.map(o=>{ const df=o.z.r.pal-o.z.ra.pal; return `<tr><td>${esc(semana(o.d).slice(0,3)+' '+brC(o.d))}</td><td class="dir">${esc(totDia(o.z.ra))}</td><td class="dir${o.z.ra.pal>0&&df<-0.5?' ag-f':''}"><b>${esc(totDia(o.z.r))}</b></td><td class="dir">${o.z.n}</td></tr>`; }).join('')}</tbody>
          <tfoot><tr><td>Total</td><td class="dir">${esc(totDia(tA))}</td><td class="dir"><b>${esc(totDia(tF))}</b></td><td class="dir">${lin.reduce((t,o)=>t+o.z.n,0)}</td></tr></tfoot></table></div>`; })()}
      ${!xs.length?u.vazio({tit:'Nenhum pedido carregado neste mês',txt:'Os indicadores contam os pedidos marcados como "Carregou".'}):''}</div>`; }

  /* 28/11/2026 · aviso pequeno do robô das cargas (Agendamentos e Diário de bordo): última leitura do Focco */
  /* 29/11/2026 · tempo contado só em horário útil (seg–sex 7h–18h, sábado se "Tem expedição aos sábados"; sem feriado) */
  function minUteis(iso){ if(!iso) return null; const t0=new Date(iso), t1=new Date(); if(!(t0<t1)) return 0; let m=0, d=new Date(t0.getFullYear(),t0.getMonth(),t0.getDate());
    for(let k=0;k<400&&d<=t1;k++){ const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      if(diaUtil(ds)){ const a=new Date(d); a.setHours(7,0,0,0); const b=new Date(d); b.setHours(18,0,0,0); const ini=Math.max(a,t0), fim=Math.min(b,t1); if(fim>ini) m+=(fim-ini)/60000; }
      d.setDate(d.getDate()+1); } return Math.round(m); }
  /* idade do saldo da base do PCP: laranja acima de 24 h úteis, vermelho acima de 48 h úteis (pede confirmação ao agendar) */
  function saldoIdade(){ const em=baseEm(); if(!em) return {k:'',t:''}; const mu=minUteis(em)||0, dias=Math.max(0,Math.round((new Date(hoje()+'T12:00:00')-new Date(String(em).slice(0,10)+'T12:00:00'))/864e5));
    const t=dias===0?'hoje':dias===1?'1 dia':dias+' dias'; return {k:mu>48*60?'crit':mu>24*60?'warn':'ok',t,dias,h:Math.round(mu/60)}; }
  const saldoHtml=()=>{ if(!comSaldo()) return ''; const si=saldoIdade(); if(!si.k) return ''; return `<span class="ag-robo ${si.k}" title="Saldo da base do PCP de ${esc(br(String(baseEm()).slice(0,10))+' '+String(baseEm()).slice(11,16))} · ${si.h} h úteis. Importe o saldo novo do Focco.">● Saldo ${si.dias===0?'de hoje':'de '+esc(si.t)+' atrás'}</span>`; };
  function roboInfo(){ const ts=[A.robo&&A.robo.ultima,A.ger&&A.ger.lido,A.foc&&A.foc._lido].filter(Boolean).sort(); const ult=ts[ts.length-1]||'';
    if(!ult&&!A.robo) return null; const min=ult?minUteis(ult):null, erro=A.robo&&A.robo.ok===false;
    const inc=!erro&&A.robo&&A.robo.res==='incompleta', res=erro?'erro':inc?'incompleta':'OK';
    return {ult,min,erro,k:erro?'crit':inc||min==null||min>20?'warn':'ok',t:erro?'Robô das cargas com erro'+(A.robo.erro?': '+String(A.robo.erro).slice(0,80):''):min==null?'Robô das cargas sem leitura':min>20?'Focco não é lido há '+(min>=120?Math.round(min/60)+' h':min+' min')+' úteis · robô parado? (última leitura: '+res+')':inc?'Leitura incompleta às '+hm(A.robo.incEm||ult)+' · mantive a última leitura boa':'Focco lido às '+hm(ult)}; }
  const roboHtml=()=>{ const r=roboInfo(); return r?`<span class="ag-robo ${r.k}" title="${r.k==='ok'?'O robô das cargas lê o Focco a cada minuto.':'Confira o computador do robô (o mesmo do Face ID): ligado e com o robô rodando.'}">● ${esc(r.t)}</span>`:''; };
  P.agRobo=roboHtml;
  /* Focco de uma carga para o Diário de bordo: atendido, quando começou e quando terminou */
  /* 03/12 ("o módulo agendamento pode ser só um, com o layout das Solicitações, e uma coluna com cargas do Focco que não estão agendadas") */
  P.agVigia=()=>{ try{ focVigia().catch(()=>{}); }catch(e){} };  /* 04/12: o quadro (agsol, bordo.js) também roda a vigia do Focco */
  /* 17/12 15h40 ("não puxou essa carga"): por que uma carga do Focco não aparece no quadro — para a pesquisa explicar em vez de "Nada com" */
  P.agFocPorque=num=>{ try{ const z=cgN(num).replace(/^0+/,''); if(!z) return null; const os=focLista().filter(o=>cgN(o.num).replace(/^0+/,'')===z||cgN(o.fid).replace(/^0+/,'')===z);
      if(!os.length) return {k:'nao',t:'A carga '+z+' não está na última leitura do robô'+(A.ger&&A.ger.lido?' ('+new Date(A.ger.lido).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+')':'')+'. Ela entra na próxima leitura (o robô lê a cada poucos minutos, só cargas de até 30 dias). Se demorar, confira se o robô está ligado.'};
      const o=os[0], ps=(o.peds||[]).map(p=>String(p.n).replace(/\D/g,'')).filter(Boolean), ab=todos().filter(x=>x.status!=='devolvido'&&x.status!=='cancelado');
      const comK=ab.filter(x=>fidDe(x.carga,x)===(o.fid||o.num)); if(comK.length){ const x=comK[0]; return {k:'ag',t:'A carga '+z+' já tem agendamento: '+(x.cliente||'')+(x.data?' · '+x.data.split('-').reverse().join('/'):'')+' ('+x.status+').'}; }
      const comP=ab.filter(x=>x.status==='agendado'&&x.aberto!==false&&(x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[^\d]+/)).map(cgN).some(p=>ps.includes(p)));
      if(comP.length){ const x=comP[0], pp=ps.filter(p=>(x.pedidos&&x.pedidos.length?x.pedidos:String(x.pedido||'').split(/[^\d]+/)).map(cgN).includes(p)); return {k:'ped',t:'A carga '+z+' não aparece porque o pedido '+pp.join(', ')+' já está no agendamento de '+(x.cliente||'?')+(x.carga?' (carga '+x.carga+')':'')+(x.data?' para '+x.data.split('-').reverse().join('/'):'')+'. Se a carga foi remontada, pesquise o pedido '+pp[0]+' e ajuste aquele agendamento.'}; }
      if((A.cfg.focIgn||{})[o.fid||o.num]) return {k:'ign',t:'A carga '+z+' foi marcada para ignorar (fora do quadro).'};
      if(focOk(o)) return {k:'ok',t:'A carga '+z+' já foi atendida no Focco.'};
      if(!(o.q>0)) return {k:'zero',t:'A carga '+z+' não tem nada pendente para carregar no Focco.'};
      return {k:'?',t:'A carga '+z+' está no Focco sem agendamento, mas os pedidos dela já estão numa solicitação. Pesquise o pedido '+(ps[0]||'')+'.'}; }catch(e){ return null; } };
  P.agFocSemAg=()=>{ try{ return focLivres().ab.map(o=>({fid:o.fid||o.num,num:cgN(o.num)||String(o.num),dia:o.dia||'',emp:o.emp||'',peds:(o.peds||[]).map(p=>({n:String(p.n),cli:p.cli||''})),q:o.q||0,transp:trNome(o.transp)||'',placa:o.placa||''})); }catch(e){ console.warn('[agend] Do Focco',e); return []; } };
  P.agFocAgendar=fid=>{ if(pode()) focAgendar(fid); };
  P.agLista=()=>({ab:A.abertos||[],fe:A.fechados||[],lido:!!A.lido.a});
  /* 15/12 15h13 ("está aparecendo 1 carga só que a carga está com o item zerado"): o que ainda falta carregar de cada item NA CARGA do Focco
     (q − cancelado − atendido), por código; null quando a carga não foi lida. Usado pelas Cargas do dia / Controle PCP para não contar item zerado na carga. */
  P.agFocResto=(num,alvo)=>{ try{ const o=focDe(num,alvo); if(!o||!(o.it||[]).length) return null; const m={}; o.it.forEach(i=>{ const c=String(i.c||'').toUpperCase().trim(); if(!c) return; m[c]=(m[c]||0)+Math.max(0,(+i.q||0)-(+i.ca||0)); }); return m; }catch(e){ return null; } };
  /* 18/12: faturado (Atendida do Focco) por item da carga — faturar antes não tira o material da carga, só informa */
  P.agFocFat=(num,alvo)=>{ try{ const o=focDe(num,alvo); if(!o||!(o.it||[]).length) return null; const m={}; o.it.forEach(i=>{ const c=String(i.c||'').toUpperCase().trim(); if(c&&+i.at>0) m[c]=(m[c]||0)+(+i.at); }); return m; }catch(e){ return null; } };
  P.agFoc=(num,alvo)=>{ const o=focDe(num,alvo); if(!o) return null; return {num:o.num,q:o.q,at:o.at,ok:focOk(o),okEm:o.okEm||'',iniEm:o.iniEm||'',sit:o.sit,fat:o.fat||((focInfo(num,alvo)||{}).fat)||''}; };
  /* solicitação do representante destes pedidos (módulo do diário de bordo) */
  const solDo=x=>{ try{ const ss=P.bordoSolDe?P.bordoSolDe(pedList(x)):[]; return ss.find(s=>s.st!=='liberado')||ss[0]||null; }catch(e){ return null; } };
  function solHtml(x){ const s=solDo(x); if(!s) return ''; const lib=s.st==='liberado'&&s.lib;
    return `<div class="pc-c12 ag-solj${lib?' ok':''}"><b>${lib?'Solicitação liberada para '+esc(br(s.lib.dia)):'Solicitação do representante'}</b> ${esc([s.repNome,s.recebido?'recebida '+brC(String(s.recebido).slice(0,10))+' às '+hm(s.recebido):'',!lib&&s.prazoConf?'confirmar até '+hm(s.prazoConf)+(String(s.prazoConf).slice(0,10)!==hoje()?' de '+brC(String(s.prazoConf).slice(0,10)):''):''].filter(Boolean).join(' · '))}<small>${lib?'Mudando a data aqui, a solicitação muda junto e o representante é avisado.':'Ao salvar com a data, a solicitação fica liberada e o representante é avisado.'}</small></div>`; }
  /* total por item de um dia (fica no Quadro) */
  function totItensHtml(d,xs){ const r=soma(xs), fal=diaFaltas(d), fc={}; fal.forEach(o=>fc[String(o.cod).toUpperCase()]=o.falta);
    return `<div class="agq-ti"><div class="agq-tih"><b>Total por item · ${esc(atl(d))} ${esc(brC(d))}</b><span>${esc(totDia(r))}${r.kg?' · '+esc(fKg(r.kg)):''}</span><span class="agq-tia">${pode()&&xs.length?`<button type="button" class="ag-bt" data-act="ag-sepdia" data-v="${d}">Separação do dia (PDF)</button>`:''}<button type="button" class="ag-bt sec" data-act="ag-verdia" data-v="${d}">Ver os pedidos</button></span></div>
      ${r.it.length?`<div class="pc-rola"><table class="ag-pit"><thead><tr><th>Item</th><th class="dir">Quantidade</th><th class="dir">Paletes completos</th><th class="dir">Avulsos</th><th class="dir">Paletes</th></tr></thead><tbody>${r.it.map(i=>{ const comp=i.pp>0?Math.floor(i.q/i.pp+1e-9):0, sob=i.pp>0?Math.round((i.q-comp*i.pp)*1000)/1000:i.q, f=fc[String(i.cod).toUpperCase()];
        return `<tr><td><b>${esc(i.cod)}</b> <span>${esc(i.desc||'')}</span>${f?` <span class="agq-s c">falta ${esc(fN(f))}</span>`:''}</td><td class="dir">${esc(qtdUn(i.q,i.un))}</td><td class="dir">${i.pp>0?(comp?comp+' × '+fN(i.pp):'0'):'—'}</td><td class="dir">${sob>0?esc(qtdUn(sob,i.un)):'—'}</td><td class="dir"><b>${i.pal!=null?esc(fP(i.pal)):'—'}</b></td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td>Total</td><td class="dir">${esc(unTxt(r))}</td><td></td><td></td><td class="dir"><b>${!(r.pal>0)&&r.semPal.length?'—':esc(fP(r.pal))}</b></td></tr></tfoot></table></div>`:'<p class="agq-vz">Nada agendado neste dia.</p>'}</div>`; }
  /* 28/11/2026 · repaginada (protótipo "Agendamentos repaginado", escolha: "a A com as opções do dia do B"):
     Quadro por etapa (Para decidir · Agendados · Na expedição · Carregados hoje), com números no alto e a semana com a capacidade */
  function semDias(n,cHoje){ const h=hoje(), ds=[]; let d=diaUtil(h)?h:proxUtil(h,0); if(cHoje&&!diaUtil(h)) ds.push(h); while(ds.length<n){ ds.push(d); d=proxUtil(d,1); } return ds; }
  function semanaHtml(agd){ const lim=limiteDia(), h=hoje();
    return `<div class="agq-sem" role="group" aria-label="Próximos dias">${semDias(6,agd.some(x=>x.data===hoje())).map(d=>{ const xs=agd.filter(x=>x.data===d), r=soma(xs), fal=diaFaltas(d), pc=lim?Math.min(100,r.pal/lim*100):Math.min(100,r.pal*3), over=lim&&r.pal>lim;
      const nc=new Set(xs.map(x=>x.carga?'c'+cgN(x.carga):x._id)).size;
      return `<button type="button" class="agq-d${d===h?' hj':''}${d===A.qd?' sel':''}${over?' ov':''}" data-act="ag-qdia" data-v="${d}" aria-pressed="${d===A.qd}"><span class="agq-dl">${d===h?'HOJE · ':''}${esc(semana(d).slice(0,3).toUpperCase())} ${esc(brC(d))}</span><b>${r.pal>0?esc(fP(r.pal)):xs.length?esc(unTxt(r)):'—'}</b>
        <span class="agq-bar"><i style="width:${pc.toFixed(0)}%"></i></span><small class="${fal.length?'f':over?'w':''}">${fal.length?'● falta '+esc(fal.slice(0,2).map(o=>o.cod).join(', ')):over?'passa do limite':nc?nc+' carga'+(nc>1?'s':''):'livre'}</small></button>`; }).join('')}</div>`; }
  /* 29/11/2026: a carga do Focco mostra a solicitação do representante (quem pediu e para quando) */
  const solInfo=peds=>{ try{ return (P.bordoSolInfo&&P.bordoSolInfo(peds))||null; }catch(e){ return null; } };
  const solTxt=peds=>{ const x=solInfo(peds); if(!x) return ''; return 'Solicitado'+(x.rep?' por '+x.rep:'')+(x.recebido?' em '+brC(String(x.recebido).slice(0,10)):'')+(x.dia?' · precisa '+brC(x.dia)+(x.turno?' '+x.turno:''):'')+(x.carrAte?' · carregar até '+brC(x.carrAte):''); };
  /* 29/11/2026 · peso e paletes por veículo: o maior cadastrado e o menor em que a carga cabe */
  const maiorV=()=>{ const vs=veics(); return {kg:Math.max(0,...vs.map(v=>+v.kg||0)),pal:Math.max(0,...vs.map(v=>+v.pal||0)),v:vs.slice().sort((a,b)=>(+b.kg||0)-(+a.kg||0))[0]}; };
  const acimaMaior=r=>{ const m=maiorV(); return (m.kg&&r.kg>m.kg)||(m.pal&&r.pal>m.pal); };
  const menorVeic=r=>veics().filter(v=>(+v.kg||0)>=(r.kg||0)&&(+v.pal||0)>=(r.pal||0)).sort((a,b)=>(+a.kg||0)-(+b.kg||0)||(+a.pal||0)-(+b.pal||0))[0]||null;
  const pesoSelo=r=>acimaMaior(r)?`<span class="agq-s c" title="${esc('O maior veículo cadastrado ('+(maiorV().v||{}).nome+') leva '+fN(maiorV().pal)+' paletes e '+fKg(maiorV().kg)+'. Esta carga: '+fP(r.pal)+' paletes e '+fKg(r.kg||0)+'.')}">Acima do maior veículo</span>`:'';
  /* cartão da carga: cliente · cidade/UF · representante · pedidos · paletes e peso · selos */
  /* solicitação com pedidos que não estão nesta carga */
  const parcialSelo=(si,pn)=>{ if(!si||!si.peds||!si.peds.length) return ''; const tem=new Set((pn||[]).map(p=>String(p).replace(/\D/g,''))), fal=si.peds.filter(p=>!tem.has(p)); return fal.length?`<span class="agq-s w" title="A solicitação tem estes pedidos fora da carga">carga parcial: faltam os pedidos ${esc(fal.join(', '))}</span>`:''; };
  /* 30/11/2026 · "melhore a visualização dos números dos pedidos e do nome do cliente; o card com o número da carga":
     pedidos agrupados por cliente (do "Gerenciar cargas" quando a carga está lá), número da carga no topo do cartão. */
  function pedGrupos(peds,cliTxt){ const m=new Map(); (peds||[]).forEach(p=>{ const c=String(p.cli||'').trim()||'—'; if(!m.has(c)) m.set(c,[]); if(p.n&&!m.get(c).includes(String(p.n))) m.get(c).push(String(p.n)); });
    if(!m.size&&cliTxt) m.set(cliTxt,[]); return [...m.entries()].map(([cli,ns])=>({cli,ns})); }
  function pedCliDe(x){ const g=x&&x.carga?focG(x.carga,x):null, pl=pedList(x);
    if(g&&g.peds&&g.peds.length){ const ps=g.peds.filter(p=>!pl.length||pl.includes(String(p.n))); if(ps.length) return pedGrupos(ps.concat(pl.filter(n=>!ps.some(p=>String(p.n)===n)).map(n=>({n,cli:''})))); }
    const cs=String(x.cliente||'').split(' / ').map(t=>t.trim()).filter(Boolean);
    if(cs.length<=1) return [{cli:cs[0]||'',ns:pl}];
    return cs.map(c=>({cli:c,ns:[]})).concat(pl.length?[{cli:'—',ns:pl}]:[]); }
  /* 02/12/2026 ("se o cliente é o Pisocenter por que não preencheu o nome do cliente e dos pedidos"): agendamento criado da carga
     do Focco antes de o robô ler o "Gerenciar cargas" ficou sem cliente e sem pedidos. focCompleta(x) devolve o que falta, vindo da
     carga no Focco; a janela já abre preenchida, o Salvar grava, e quem pode gravar completa sozinho os abertos (autoCompleta). */
  function focCompleta(x){ if(!x||!x.carga||x.semCarga) return null; const g=focG(String(x.carga),x); if(!g||!(g.peds||[]).length) return null;
    const up={}, cls=[...new Set(g.peds.map(p=>String(p.cli||'').replace(/^\d+\s*-\s*/,'').trim()).filter(Boolean))], ns=g.peds.map(p=>String(p.n)).filter(Boolean);
    if(!String(x.cliente||'').trim()&&cls.length) up.cliente=cls.join(' / ');
    if(!pedList(x).length&&ns.length){ up.pedidos=ns; up.pedido=ns[0]; }
    if(!x.transp&&g.transp) up.transp=trNome(g.transp); if(!x.placa&&g.placa) up.placa=g.placa;
    return Object.keys(up).length?up:null; }
  const ACOMP=new Set();
  function autoCompleta(){ if(!pode()||!A.ger||autoCompleta._t) return; autoCompleta._t=setTimeout(async()=>{ autoCompleta._t=0;
      for(const x of (A.abertos||[]).filter(x=>x.carga&&!ACOMP.has(x._id))){ ACOMP.add(x._id); const up=focCompleta(x); if(!up) continue;
        try{ await grava(x._id,up,'Completado pela carga '+x.carga+' do Focco: '+[up.cliente?'cliente':'',up.pedidos?'pedidos '+up.pedidos.join(', '):'',up.transp?'transportadora':'',up.placa?'placa':''].filter(Boolean).join(', ')); }catch(e){ console.warn('[agend] completar',e); } } },1500); }
  const pedChips=(ns,max)=>{ max=max||6; return ns.length?`<span class="agq-pds">${ns.slice(0,max).map(n=>`<span class="agq-pd">${esc(n)}</span>`).join('')}${ns.length>max?`<span class="agq-pd mais" title="${esc(ns.slice(max).join(', '))}">+${ns.length-max}</span>`:''}</span>`:''; };
  function cardCarga(o){ const cid=[o.cid,o.uf].filter(Boolean).join('/'), rep=o.rep||'', gs=(o.grp||[]).filter(g=>g.cli&&g.cli!=='—'), ns=(o.grp||[]).flatMap(g=>g.ns);
    const cls=gs.slice(0,2).map(g=>`<div class="agq-cli" title="${esc(g.cli+(g.ns.length?' · pedido'+(g.ns.length>1?'s ':' ')+g.ns.join(', '):''))}">${esc(g.cli)}</div>`).join('')||'<div class="agq-cli nl">cliente: não lido</div>';
    return `<div class="agq-c agq-cc${o.tom?' '+o.tom:''}" data-b="${esc(norm([o.carga,ns.join(' '),gs.map(g=>g.cli).join(' '),rep,o.info,o.busca].join(' ')))}"><div class="agq-ch2"><span class="agq-cg${o.carga?'':' sem'}"><small>${o.carga?'Carga':''}</small>${esc(o.carga||'Sem carga')}</span>${o.selo||''}</div>
      <div class="agq-clis">${cls}${gs.length>2?`<div class="agq-mais" title="${esc(gs.slice(2).map(g=>g.cli).join(' · '))}">+${gs.length-2} cliente${gs.length-2>1?'s':''}</div>`:''}</div>
      ${ns.length?`<div class="agq-pl"><span class="agq-plr">${ns.length>1?ns.length+' pedidos':'Pedido'}</span>${pedChips(ns)}</div>`:''}
      ${(()=>{ /* 02/12/2026 (layout): sem "não lido"; empresa em selo colorido */ const inf=String(o.info||''), em=(inf.match(/Colafix|Fixcol/i)||[])[0]||(/Empresa 9/.test(inf)?'Fixcol':/Empresa 1\b/.test(inf)?'Colafix':''), resto=inf.replace(/Empresa \d+( \([^)]*\))?/,'').replace(/^\s*·\s*|\s*·\s*$/g,'');
        const l=[cid,rep?'Rep. '+rep:'',resto].filter(Boolean).join(' · '); return (em||l)?`<div class="agq-l1">${em?`<span class="ag-emp ${/fixcol/i.test(em)?'fx':'cf'}">${esc(em[0].toUpperCase()+em.slice(1).toLowerCase())}</span> `:''}${esc(l)}</div>`:''; })()}
      ${o.sol?`<div class="agq-sol">${esc(o.sol)}</div>`:''}<div class="agq-cf"><b>${esc(o.tot)}${o.kg?' · '+esc(fKg(o.kg)):''}</b>${o.selos||''}${o.bt||''}</div></div>`; }
  function cardCargaAntigo(o){ const cid=[o.cid,o.uf].filter(Boolean).join('/'), rep=o.rep||'', l1=['Cidade/UF: '+(cid||'não lido'),'Rep.: '+(rep||'não lido')].join(' · ');
    return qCard({t:o.cli||'cliente: não lido',selo:o.selo,tom:o.tom,l1,l2:o.peds,
      pe:`${o.sol?`<div class="agq-sol">${esc(o.sol)}</div>`:''}<div class="agq-cf"><b>${esc(o.tot)}${o.kg?' · '+esc(fKg(o.kg)):''}</b>${o.selos||''}${o.bt||''}</div>`}); }
  function qCard(o){ return `<div class="agq-c${o.tom?' '+o.tom:''}"${o.act?` data-act="${o.act}" data-v="${esc(o.v)}" role="button" tabindex="0"`:''}><div class="agq-ch"><b>${esc(o.t)}</b>${o.selo||''}</div>${o.l1?`<div class="agq-l1">${esc(o.l1)}</div>`:''}${o.l2?`<div class="agq-l2">${esc(o.l2)}</div>`:''}${o.pe||''}</div>`; }
  const selo=(t,k)=>`<span class="agq-s ${k||''}">${esc(t)}</span>`;
  function grpInfo(ys){ const ps=ys.flatMap(pedList), cl=[...new Set(ys.map(y=>y.cliente).filter(Boolean))], r=soma(ys);
    return {ps,cl,r,pTxt:(ps.length>1?ps[0]+' +'+(ps.length-1):(ps[0]||pedCurto(ys[0])))+(cl.length?' · '+cl.slice(0,2).join(' / ')+(cl.length>2?' +'+(cl.length-2):''):'')}; }
  function vQuadro(ag,agd,car){ const u=U(), h=hoje(), lim=limiteDia(), L=focLivres(), q0=A.q?filtra:(xs=>xs), q=xs=>{ const r=q0(xs); return A.soFal?r.filter(x=>faltasDe(x).length):r; };
    const fl=A.soFat?[]:A.soDiario?L.ab.filter(o=>{ const ps=(A.bordo||[]).flatMap(e=>(e.peds||[]).map(nPd)); return (o.peds||[]).some(p=>ps.includes(nPd(p.n))); }):A.q?L.ab.filter(o=>norm([o.num,(o.peds||[]).map(p=>p.n+' '+p.cli).join(' '),o.it.map(i=>i.c).join(' ')].join(' ')).includes(norm(A.q))):L.ab;
    const flF=A.soFal?fl.filter(o=>faltasDe({_id:'foc'+o.num,itens:focItens(o),status:'aguardando'}).length):fl;
    const exp=x=>x.sep||x.chegou||x.fat, agdV=q(agd), naExp=agdV.filter(x=>x.data<=h&&exp(x)), agen=agdV.filter(x=>!(x.data<=h&&exp(x)));
    const carH=q(car).filter(x=>(x.carregadoDia||String(x.carregadoEm||'').slice(0,10))===h);
    /* números */
    const naH=naoAgDia(h), rNa=naH.length?soma(naH):null, rH=soma(agd.filter(x=>x.data===h)), d1=proxUtil(h,1), r1=soma(agd.filter(x=>x.data===d1)), fat=A.abertos.filter(x=>x.fat&&x.aberto&&x.status!=='carregado');
    const falD=semDias(6,agd.some(x=>x.data===h)).map(d=>({d,f:diaFaltas(d)})).filter(o=>o.f.length), nH=new Set(agd.filter(x=>x.data===h).map(x=>x.carga?'c'+cgN(x.carga):x._id)).size;
    const nums=kpis([{r:'Para decidir',v:fl.length+ag.length,s:fl.length?fl.length+' do Focco':'sem data',tom:fl.length+ag.length?'warn':'',ic:'relogio',act:'ag-aba',dv:fl.length?'focco':'aguardando'},
      !comSaldo()?{r:'Agendado hoje',v:rH.pal>0?fP(rH.pal)+' pal.':rNa&&!rH.n?'0 · ~'+(rNa.pal>0?fP(rNa.pal)+' pal.':unTxt(rNa)):unTxt(rH),ic:'caminhao',tom:lim&&rH.pal>lim?'warn':'',s:[rH.kg?fKg(rH.kg):'',rNa?(rH.n?'+ '+(rNa.pal>0?fP(rNa.pal)+' pal.':unTxt(rNa))+' ':'')+'não agendado (diário de bordo)':'',r1.n?'amanhã '+(r1.pal>0?fP(r1.pal)+' pal.':unTxt(r1)):''].filter(Boolean).join(' · ')||'nada para hoje',act:'',dv:''}:(()=>{ const sa=agd.filter(x=>faltasDe(x).length), se=ag.filter(x=>faltasDe(x).length); return {r:'Agendados sem material',v:sa.length,tom:sa.length?'crit':se.length?'warn':'ok',ic:'alerta',s:(sa.length?sa.map(pedCurto).slice(0,2).join(', '):'nenhum')+(se.length?' · +'+se.length+' esperando data sem material':''),act:sa.length||se.length?'ag-sofal':'',dv:''}; })(),
      {r:'Faturado, falta carregar',v:fat.length,tom:fat.length?'info':'',ic:'caminhao',s:fat.length?'desde '+hm(fat.map(x=>x.fat).sort()[0]):'nenhum',act:'ag-sofat'},
      {r:'Carregados hoje',v:gruposDia(carH).length,tom:'ok',ic:'check',s:'cargas',act:'ag-aba',dv:'carregado'}]);
    A._kpi=nums;
    /* coluna 1 · para decidir */
    const c1=flF.map(o=>{ const ps=o.peds||[], cl=[...new Set(ps.map(p=>p.cli).filter(Boolean))], its=focItens(o), r=soma([{itens:its}]), j=focJunta(o), e=focEmp(o.emp), pn=ps.map(p=>p.n), si=solInfo(pn), ss=faltasDe({_id:'foc'+o.num,itens:its,status:'aguardando'});
        return cardCarga({busca:its.map(i=>i.cod+' '+(i.desc||'')).join(' '),carga:o.num,grp:pedGrupos(ps),info:e?'Empresa '+e.cod:'',cid:(ps[0]||{}).cid||o.cid||'',uf:(ps[0]||{}).uf||o.uf||'',rep:(ps[0]||{}).rep||o.rep||(si&&si.rep)||'',selo:selo('do Focco','i'),
          peds:[pn.length?(pn.length>1?'Pedidos '+pn.join(', '):'Pedido '+pn[0]):'',('Carga '+o.num),e?'Empresa '+e.cod:''].filter(Boolean).join(' · '),sol:solTxt(pn),tot:totDia(r),kg:r.kg||o.pl||0,
          selos:faltaSelo(ss)+pesoSelo(Object.assign({},r,{kg:r.kg||o.pl||0}))+freteSelo(focInfo(o.fid||o.num))+naoEncSelo(focInfo(o.fid||o.num))+parcialSelo(si,pn),bt:itBt('ag-focit',o.fid||o.num,'lnk agq-it')+(pode()?`<button type="button" class="btn agq-bt" data-act="ag-focag" data-v="${esc(o.fid||o.num)}">${j?'Juntar e analisar':'Analisar'}</button>`:'')}); })
      .concat(q(ag).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||''))).map(x=>{ const r=soma([x]), ss=faltasDe(x), v=x.criadoEm&&(Date.now()-new Date(x.criadoEm).getTime())>3*864e5, pl=pedList(x), si=solInfo(pl);
        return cardCarga({busca:(x.itens||[]).map(i=>i.cod+' '+(i.desc||'')).join(' ')+' '+[x.transp,x.placa,x.obs].join(' '),carga:x.carga&&!x.semCarga?String(x.carga):'',grp:pedCliDe(x),info:[empTxt(x),v?'há mais de 3 dias':''].filter(Boolean).join(' · '),cli:x.cliente||'',cid:x.cidade||'',uf:x.uf||'',rep:x.rep||(si&&si.rep)||'',selo:selo('esperando data','w'),tom:v?'warn':'',
          peds:[pl.length?(pl.length>1?'Pedidos '+pl.join(', '):'Pedido '+pl[0]):'',x.carga?'Carga '+x.carga:'sem carga',empTxt(x),v?'há mais de 3 dias':''].filter(Boolean).join(' · '),sol:solTxt(pl),tot:totDia(r),kg:r.kg||0,
          selos:faltaSelo(ss)+pesoSelo(r)+freteSelo(focInfo(x.carga,x))+naoEncSelo(focInfo(x.carga,x))+parcialSelo(si,pl),bt:((x.itens||[]).length?itBt('ag-itens',x._id,'lnk agq-it'):'')+(pode()?`<button type="button" class="btn sec agq-bt" data-act="ag-abrir" data-v="${esc(x._id)}">Analisar</button>`:'')}); }));
    /* coluna 2 · agendados por dia, por carga */
    const g={}; agen.forEach(x=>(g[x.data]=g[x.data]||[]).push(x)); const ds=Object.keys(g).sort();
    const c2=ds.map(d=>{ const xs=g[d], r=soma(xs), fal=diaFaltas(d), fc=new Set(fal.map(o=>String(o.cod).toUpperCase())), pc=lim?Math.min(100,r.pal/lim*100):0;
      return `<div class="agq-dh${d<h?' at':''}"><b>${d<h?'ATRASADO · ':''}${esc(atl(d).toUpperCase())}</b><span>${esc(fP(r.pal))}${lim?' / '+fN(lim):''} pal.</span></div>${lim?`<span class="agq-bar"><i style="width:${pc.toFixed(0)}%"></i></span>`:''}`
        +gruposDia(xs).map((G,i)=>{ const gi=grpInfo(G.ys), fa=G.ys.some(y=>(y.itens||[]).some(it=>fc.has(String(it.cod).toUpperCase()))), x0=G.ys[0];
          const t=G.k==='sem'?'Sem carga':G.k.startsWith('c:')?'Carga '+G.k.slice(2):'Carga · '+gi.ps.length+' pedidos';
          return qCard({t:(G.k!=='sem'?(i+1)+'º · ':'')+t,tom:d<h||fa?'crit':'',selo:fa?selo('falta material','c'):selo('tem material','ok'),l1:gi.pTxt,l2:[diarioDe(x0)?'diário nº '+diarioDe(x0):'',x0.transp,x0.hora,x0.placa].filter(Boolean).join(' · '),pe:`<div class="agq-cf"><b>${esc(totDia(gi.r))}</b>${itBt('ag-itens',G.ys.map(y=>y._id).join(','),'lnk agq-it')}</div>`,act:'ag-abrir',v:x0._id}); }).join(''); }).join('');
    /* coluna 3 · na expedição */
    const ge=gruposDia(naExp), c3=ge.map(G=>{ const gi=grpInfo(G.ys), x0=G.ys[0], ids=G.ys.map(y=>y._id).join(','), k=G.k.startsWith('c:')?G.k.slice(2):'', fo=k&&focDe(k,x0), ok=fo&&focOk(fo);
        const pas=[['sep','Separado'],['chegou','Chegou'],['fat','Faturado']].map(([c,n])=>`<span class="${G.ys.some(y=>y[c])?'on':''}">${G.ys.some(y=>y[c])?'✓':'○'} ${n}</span>`).join('');
        return qCard({t:k?'Carga '+k:'Pedido '+pedCurto(x0),selo:x0.fat?selo('Faturado '+hm(x0.fat),'i'):x0.chegou?selo('Chegou '+hm(x0.chegou),''):selo('Separado','') ,l1:gi.pTxt,
          pe:`<div class="agq-pas">${pas}</div>${ok?'<div class="agq-fok">Focco: atendido '+esc(fN(fo.at))+' de '+esc(fN(fo.q))+'</div>':''}<div class="agq-cf"><b>${esc(totDia(gi.r))}</b>${pode()?`<button type="button" class="btn${ok?'':' sec'} agq-bt" data-act="ag-cgcarregou" data-v="${esc(ids)}">Carregou</button>`:''}</div>`}); }).join('');
    /* coluna 4 · carregados hoje */
    const c4=gruposDia(carH).map(G=>{ const gi=grpInfo(G.ys), x0=G.ys[0]; return `<div class="agq-c mn"><b>${esc(G.k.startsWith('c:')?'Carga '+G.k.slice(2):'Pedido '+pedCurto(x0))}</b> <span class="agq-l2">${esc(hm(x0.carregadoEm))}</span><div class="agq-l2">${esc(gi.pTxt)} · ${esc(totDia(gi.r))}</div></div>`; }).join('');
    const col=(t,n,body,vz,mais)=>`<section class="agq-col" aria-label="${esc(t)}"><div class="agq-coh"><span>${esc(t)}</span><span>${n}</span></div>${body||`<p class="agq-vz">${esc(vz)}</p>`}${mais||''}</section>`;
    const agS=fE(A.abertos).filter(x=>x.status==='agendado'), dS=semDias(6,agS.some(x=>x.data===h)); if(!A.qd||!dS.includes(A.qd)) A.qd=dS.find(d=>agS.some(x=>x.data===d))||dS[0];
    return `<div class="agq agq2"><div class="agq2-l">${col('1 · Para decidir',fl.length+q(ag).length,c1.join(''),'Nada para decidir.',(A.foc||A.ger)?'':'<p class="agq-vz">Ligue o robô das cargas para as cargas do Focco aparecerem aqui.</p>')}
      ${col('2 · Agendados',agen.length,c2,'Nada agendado.')}${col('3 · Na expedição',ge.length,c3,'Nenhuma carga separada, no pátio ou faturada.')}</div>
      <aside class="agq2-r"><section class="agq2-cd" aria-label="Próximos dias"><div class="agq2-h"><span class="agq2-ic">${svgI('calendario')}</span><b>Próximos dias</b>${lim?`<span class="agq2-n">limite ${esc(fN(lim))} pal.</span>`:''}</div>${semanaHtml(agS)}</section>
      ${totItensHtml(A.qd,agS.filter(x=>x.data===A.qd))}
      ${col('4 · Carregados hoje',gruposDia(carH).length,c4,'Nada carregado hoje ainda.','<button type="button" class="lnk agq-mais" data-act="ag-aba" data-v="carregado">Ver todos e cancelados</button>')}</aside></div>`; }
  /* números do alto com ícone (visual novo de 28/11) */
  const SVG={relogio:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',alerta:'<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>',caminhao:'<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',check:'<path d="M5 12l5 5 9-10"/>',calendario:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',palete:'<path d="M3 16h18M5 16v4M12 16v4M19 16v4"/><rect x="5" y="6" width="14" height="10" rx="1"/>',feito:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'};
  const svgI=n=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[n]||''}</svg>`;
  function kpis(xs){ return `<div class="agq-nums ag-kpis">${xs.map(o=>{ const tag=o.act?'button':'div';
    return `<${tag} class="ag-kpi${o.tom?' '+o.tom:''}"${o.act?` type="button" data-act="${o.act}" data-v="${esc(o.dv||'')}"`:''}><span class="ag-kic">${svgI(o.ic)}</span><span class="ag-kt"><span class="ag-kr">${esc(o.r)}</span> <b>${esc(String(o.v))}</b> <small>${esc(o.s||'')}</small></span></${tag}>`; }).join('')}</div>`; }
  const ic=(n,t)=>{ try{ return U().ic(n,t); }catch(e){ return ''; } };
  /* estado vazio que ensina o caminho */
  const vazioPassos=()=>`<div class="ag-vz"><h3>Nenhum agendamento ainda</h3><ol><li>O faturamento <b>monta a carga no Focco</b>: ela aparece em "Para decidir" em até um minuto (robô das cargas).</li><li><b>Analise</b> e escolha o dia: o painel mostra os paletes do dia e o estoque.</li><li><b>Confirme</b>: a solicitação do representante fica liberada e ele é avisado.</li></ol>${pode()?`<p class="ag-impl">Sem o robô? <label class="lnk">Importar PDF do Focco<input type="file" class="ag-file2" accept=".pdf,application/pdf" multiple hidden></label></p>`:''}</div>`;
  function vTela(){ setTimeout(()=>{ focVigia().catch(()=>{}); },1500); setTimeout(()=>{ try{ agBusca(); }catch(e){} },0); const u=U(); if(!u) return '<section class="card"><div class="empty">Carregando…</div></section>';
    /* 02/12/2026 ("ainda está aparecendo aqui as cargas"): agendamento esperando data cuja carga sumiu do Focco ou já foi faturada
       inteira no Focco, e sem solicitação de representante, sai de "Esperando data" e do Quadro e vai para "Saíram do Focco" */
    const solOk=!P.bordoSolPronto||P.bordoSolPronto();
    const saiuFoc=x=>{ if(!solOk||x.status!=='aguardando'||!x.carga||x.semCarga) return ''; const fi=focInfo(String(x.carga),x); if(!fi) return '';
      const fat=/fatur/i.test(fi.fat||'')&&!/n[ãa]o|parcial|pendente/i.test(fi.fat||''); const m=fi.naoEnc?'não está mais no Focco':fat?'já faturada no Focco ('+fi.fat+')':''; if(!m) return ''; return solInfo(pedList(x))?'':m; };
    const h=hoje(), ab=fE(A.abertos), ag0=ab.filter(x=>x.status!=='agendado'), fora=ag0.filter(x=>saiuFoc(x)), ag=ag0.filter(x=>!saiuFoc(x)), agd=ab.filter(x=>x.status==='agendado');
    A._fora=fora.map(x=>x._id);
    const atr=agd.filter(x=>x.data<h), velhos=ag.filter(x=>x.criadoEm&&(Date.now()-new Date(x.criadoEm).getTime())>3*864e5);
    const car=fE(A.fechados).filter(x=>x.status==='carregado'), can=fE(A.fechados).filter(x=>x.status==='cancelado');
    const eo=empOpcoes(); if(A.emp&&!eo.includes(A.emp)) A.emp='';
    const head=`<div class="head ag-head"><div><div class="eyebrow">EXPEDIÇÃO · ${esc(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}).toUpperCase())}</div><h1 title="A carga montada no Focco chega sozinha. Decida o dia, confirme e acompanhe até carregar.">Agendamentos</h1>
        <div class="ag-hl">${roboHtml()}${saldoHtml()}${ag.length||atr.length?`<span class="ag-alt">${ag.length?`<button type="button" class="ag-al1 warn" data-act="ag-aba" data-v="aguardando">${ag.length} esperando data${velhos.length?' ('+velhos.length+' há mais de 3 dias)':''}</button>`:''}${atr.length?`<button type="button" class="ag-al1 crit" data-act="ag-aba" data-v="agendado">${atr.length} com a data passada</button>`:''}</span>`:''}</div></div>
      <div class="ag-acts ag-acts2">${pode()?`${comSaldo()?'':'<!--'}<button type="button" class="btn sec ag-hb" data-act="ag-analise" title="O que produzir, cargas sem material e o que já dá para agendar, com o saldo mais novo">Análise</button>${comSaldo()?'':'-->'}<button type="button" class="btn sec ag-hb" data-act="ag-ajustes" title="Limite de paletes por dia, veículos, sábado, telefones">Ajustes</button>
        <span class="ag-impl" title="O normal é a carga chegar sozinha do Focco. O PDF é só para quando precisar."><label class="lnk">PDF<input type="file" id="ag-file" accept=".pdf,application/pdf" multiple hidden></label> · <button type="button" class="lnk" data-act="ag-colar">colar texto</button></span>`:''}</div></div>
      ${A.lendo?`<div class="ag-lendo" id="ag-drop"><span class="ag-spin"></span>${esc(A.lendo)}</div>`:`<div class="ag-drop" id="ag-drop" aria-hidden="true"><div><b>Solte o PDF do Focco aqui</b><span>Pode ser mais de um</span></div></div>`}`;
    /* barra (25/11, "melhorar o layout"): linha 1 = abas + busca; linha 2 = filtros (empresa, produto, dias, diário) + limpar + copiar */
    autoCompleta();
    const cl=classesOpc(), pr=A.per||{}, visiveis=()=>{ if(A.aba==='aguardando') return filtra(ag); if(A.aba==='agendado') return filtra(agd).filter(naPer).filter(x=>!A.dia||x.data===A.dia); if(A.aba==='carregado') return filtra(car).filter(naPer); if(A.aba==='cancelado') return filtra(can).filter(naPer); return []; };
    A._vis=visiveis;
    const barra=`<div class="ag-bar"><div class="ag-br1">${u.chips([['quadro','Quadro',null,A.aba==='quadro'],['aguardando','Esperando data',ag.length,A.aba==='aguardando'],['agendado','Agendados',agd.length,A.aba==='agendado'],['carregado','Carregados',car.length,A.aba==='carregado'],['cancelado','Cancelados',can.length,A.aba==='cancelado'],...(A.foc||A.ger?[['focco','Do Focco',focLivres().ab.length,A.aba==='focco']]:[]),['indic','Indicadores',null,A.aba==='indic']],'ag-aba')}
        ${A.aba==='indic'?'':`<input type="search" id="ag-q" class="txt ag-q" aria-label="Buscar agendamento" autocomplete="off" placeholder="Buscar pedido, cliente, carga, item…  ( / )" value="${esc(A.q)}">`}</div>
      <div class="ag-br2" role="group" aria-label="Filtros"><span class="ag-brl">Filtros</span>
        ${eo.length>1||A.emp?`<select id="ag-emp" class="txt ag-fs${A.emp?' on':''}" aria-label="Empresa"><option value="">Todas as empresas</option>${eo.map(e=>`<option value="${esc(e)}"${A.emp===e?' selected':''}>${esc(e)}</option>`).join('')}</select>`:''}
        ${cl.length>1||A.cls?`<select id="ag-cls" class="txt ag-fs${A.cls?' on':''}" aria-label="Tipo de produto"><option value="">Todos os produtos</option>${cl.map(c=>`<option value="${esc(c)}"${A.cls===c?' selected':''}>${esc(c)}</option>`).join('')}</select>`:''}
        ${A.aba==='aguardando'||A.aba==='indic'||A.aba==='quadro'?'':`<select id="ag-per" class="txt ag-fs${A.per?' on':''}" aria-label="Dias"><option value="">Todos os dias</option>${[['hoje','Hoje'],['amanha','Amanhã'],['semana','Esta semana'],['prox7','Próximos 7 dias'],['datas','Escolher datas…']].map(([v,t])=>`<option value="${v}"${pr.t===v?' selected':''}>${t}</option>`).join('')}</select>${pr.t==='datas'?`<span class="ag-fdt"><input type="date" id="ag-pde" class="txt" value="${esc(pr.de||'')}" aria-label="De"><span>até</span><input type="date" id="ag-pate" class="txt" value="${esc(pr.ate||'')}" aria-label="Até"></span>`:''}`}
        <button type="button" class="ag-fdb${A.soDiario?' on':''}" data-act="ag-sodiario" aria-pressed="${!!A.soDiario}">${A.soDiario?'✓ ':''}Só do diário</button>
        ${A.aba==='carregado'||A.aba==='cancelado'||A.aba==='indic'?'':`<button type="button" class="ag-fdb${A.soFat?' on':''}" data-act="ag-sofat" aria-pressed="${!!A.soFat}" title="Pedidos já faturados que ainda não carregaram">${A.soFat?'✓ ':''}Faturado, falta carregar${(()=>{ const n=A.abertos.filter(x=>x.fat).length; return n?' ('+n+')':''; })()}</button>`}
        ${temFiltro()?'<button type="button" class="lnk ag-limpa" data-act="ag-limpar">Limpar filtros</button>':''}
        <span class="ag-cesp"></span>${A.aba==='indic'?'':`<button type="button" class="ag-bt sec ag-cpb" data-act="ag-copiar" title="Copia os números dos pedidos da lista (com os filtros), separados por vírgula, para colar no Focco">Copiar pedidos</button>`}</div></div>`;
    let corpo='';
    if(!A.lido.a) corpo='<div class="empty">Carregando…</div>';
    else if(A.aba==='indic') corpo=vIndic();
    else if(A.aba==='focco') corpo=vFocco();
    else if(A.aba==='quadro') corpo=vQuadro(ag,agd,car);
    else if(!todos().length) corpo=vazioPassos();
    else if(A.aba==='aguardando'){ const xs=filtra(ag).sort((a,b)=>String(a.criadoEm||'').localeCompare(String(b.criadoEm||'')));
      corpo=(xs.length?'<div class="ag-grp">'+xs.map(x=>linha(x,{bt:['Agendar','ag-abrir'],ck:true})).join('')+'</div>':u.vazio({tom:A.q?'':'ok',tit:A.q?'Nada com essa busca':'Nenhum pedido esperando data',txt:A.q?'':'Quando o faturamento mandar um pedido, importe o PDF do Focco.'}))
        +(fora.length?`<details class="ag-fld ag-fora"><summary>Saíram do Focco (${fora.length})</summary><p class="ag-dm">Estavam esperando data, mas a carga não está mais no Focco ou já foi faturada inteira, e ninguém pediu agendamento. Não entram mais na lista nem nos totais.${pode()?` <button type="button" class="ag-bt sec" data-act="ag-foracanc">Cancelar todas (${fora.length})</button>`:''}</p><div class="ag-grp">${fora.map(x=>linha(x,{bt:['Abrir','ag-abrir',1]}).replace('<div class="ag-sub">','<div class="ag-sub"><span class="ag-stx warn">'+esc(saiuFoc(x))+'</span> · ')).join('')}</div></details>`:''); }
    else if(A.aba==='agendado'){ let xs=filtra(agd).filter(naPer); if(A.dia) xs=xs.filter(x=>x.data===A.dia); const g={}; xs.forEach(x=>(g[x.data]=g[x.data]||[]).push(x));
      const ds=Object.keys(g).sort();
      corpo=(A.dia?`<div class="ag-fil">Mostrando só <b>${esc(atl(A.dia))} · ${esc(br(A.dia))}</b> <button type="button" class="lnk" data-act="ag-dia" data-v="">Ver todos os dias</button></div>`:'')
        +(ds.length?ds.map(d=>grupoDia(d,g[d])).join(''):u.vazio({tit:A.q?'Nada com essa busca':A.dia?'Nada agendado neste dia':'Nenhum pedido agendado'}))
        +(ds.length?'<p class="ag-dica">Os itens, o total e o que falta carregar de cada dia estão na aba Calendário.</p>':''); }
    else { const xs=filtra(A.aba==='carregado'?car:can).filter(naPer);
      corpo=xs.length?'<div class="ag-grp">'+xs.map(x=>linha(x,{st:true,bt:['Reabrir','ag-reabrir',1]})).join('')+'</div>':u.vazio({tit:A.q?'Nada com essa busca':'Nenhum pedido '+(A.aba==='carregado'?'carregado':'cancelado')+' ainda'});
      if(xs.length) corpo+=`<p class="ag-dica">Mostrando os últimos ${A.fechados.length>=80?'80 ':''}pedidos fechados. Os do mês inteiro estão em Indicadores.</p>`; }
    [...A.sel].forEach(id=>{ const x=deId(id); if(!x||!x.aberto) A.sel.delete(id); });
    const ms=[...A.sel].map(deId).filter(Boolean), rm=soma(ms);
    const marc=ms.length&&(A.aba==='aguardando'||A.aba==='agendado')?`<div class="ag-mk" role="region" aria-label="Pedidos marcados"><span><b>${ms.length} pedido${ms.length>1?'s':''} marcado${ms.length>1?'s':''}</b> · ${esc(ms.map(pedCurto).join(', '))}</span><span class="ag-mkt">${esc(unTxt(rm))} · <b>${esc(totDia(rm))}</b>${rm.kg?' · '+esc(fKg(rm.kg)):''}</span>
      <span class="ag-mkb"><button type="button" class="lnk" data-act="ag-selnada">Desmarcar</button><button type="button" class="ag-bt sec" data-act="ag-copiarsel">Copiar pedidos</button><button type="button" class="btn" data-act="ag-montar">Montar carga</button></span></div>`:'';
    const dicaM=pode()&&(A.aba==='aguardando'||A.aba==='agendado')&&!ms.length&&A.abertos.length>1?`<p class="ag-dm">Marque os pedidos do mesmo caminhão para montar a carga.</p>`:'';
    if(A.tq) setTimeout(tqFiltra,0);
    if(A.rolar){ const d=A.rolar; A.rolar=''; setTimeout(()=>{ const s=document.getElementById('ag-d-'+d); if(s){ s.scrollIntoView({behavior:'smooth',block:'start'}); s.classList.add('ag-pisca'); setTimeout(()=>s.classList.remove('ag-pisca'),1600); } },60); }
    if(A.aba==='quadro'&&A.lido.a) return head+faixaSaldo()+(A._kpi||'')+`<div class="ag-main ag-full ag-q2">${u.cartao({cls:'ag-lista ag-barc',corpo:barra+faixaDiario()+`<div id="ag-comp">${comp()}</div>`})}<div id="ag-corpo">${corpo}</div></div>`;
    return head+faixaSaldo()+`<div class="ag-main ag-full">${u.cartao({cls:'ag-lista',corpo:barra+faixaDiario()+(A.aba==='indic'?'':`<div id="ag-comp">${comp()}</div>`)+dicaM+`<div id="ag-corpo">${corpo}</div>`+marc})}</div>`; }

  /* ---------- montar carga: vários pedidos no mesmo caminhão ---------- */
  function janCarga(ids){ const u=U(); if(A.jan) A.jan.fechar(); const xs=ids.map(deId).filter(Boolean); if(!xs.length) return;
    const um=k=>{ const v=[...new Set(xs.map(x=>x[k]||''))]; return v.length===1?v[0]:''; };
    const c0={carga:um('carga'),diario:um('diario'),transp:um('transp'),placa:um('placa'),veiculo:um('veiculo'),hora:um('hora'),data:um('data'),semCarga:xs.every(x=>x.semCarga&&!x.carga)};
    const r=soma(xs), cap=capCarga(xs), atrasado=xs.some(x=>x.status==='agendado'&&x.data&&x.data<hoje());
    A.ed={carga:ids};
    const corpo=`<div class="ag-jg"><div class="pc-form ag-fm">${empCampo(null,true)}${camposCarga(c0,{carga:true,atrasado,agendado:xs.some(x=>x.status==='agendado')})}</div>
      <aside class="ag-res"><div id="ag-totp"><div class="ag-rl">Total da carga</div><div class="ag-pbig">${esc(!(r.pal>0)&&r.semPal.length?unTxt(r):palTxt(r))}</div><div class="ag-run">${esc(!(r.pal>0)&&r.semPal.length?'sem palete cadastrado':unTxt(r))}${r.kg?' · '+esc(fKg(r.kg)):''}</div>${fora(r).length?`<div class="ag-rw">Sem palete (ficam na unidade): ${esc(foraTxt(r))}</div>`:''}<div class="ag-rs"><span>${xs.length} pedidos</span>${cap.palOver||cap.kgOver?`<b class="ag-f">${esc(capTxt(cap).replace(/^p/,'P'))}</b>`:''}</div></div></aside></div>
      <h3 class="ag-h3">Pedidos desta carga</h3><div class="ag-cpl">${xs.map(x=>{ const rx=soma([x]); return `<div><b title="${esc(pedTodos(x))}">${esc(pedCurto(x))}</b><span>${esc(x.cliente||'sem cliente')}</span><span>${esc(unTxt(rx))}</span><b class="ag-q1">${esc(palTxt(rx))}</b></div>`; }).join('')}</div>
      <h3 class="ag-h3">Paletes por item</h3>${porItem(r)}`;
    A.jan=u.janela({tit:'Montar carga · '+xs.length+' pedido'+(xs.length>1?'s':''),sub:xs.map(pedTodos).join(', '),corpo,rodape:`<span style="flex:1"></span>${u.bt('Salvar carga','ag-cgsalvar')}`,larga:true,aoFechar:()=>{ A.jan=null; A.ed=null; }});
    A.jan.el.classList.add('ag-jan'); }
  async function salvarCarga(){ const ids=(A.ed&&A.ed.carga)||[]; const emp=empLida(); if(emp===false) return;
    const c=Object.assign({...(emp!==undefined?{empresa:emp}:{})},lerCarga()), h=hoje();
    const atr=ids.map(deId).filter(x=>x&&x.status==='agendado'&&x.data&&x.data<h&&x.data!==c.data); let motivo='';
    if(atr.length){ motivo=val('#ag-motivo'); if(!motivo){ P.toast('Escolha o motivo do atraso.'); return; } }
    const st=c.data?'agendado':'aguardando', peds=ids.map(deId).filter(Boolean).map(x=>x.pedido).join(', ');
    try{ for(const id of ids){ const x=deId(id); if(!x) continue; const fech=x.status==='carregado'||x.status==='cancelado';
        const o=Object.assign({},c,fech?{}:{status:st,aberto:true}); const mud=[];
        const rg=reagDe(x,c.data,motivo||val('#ag-motivo')); if(rg){ Object.assign(o,rg); mud.push((rg.antecip?'Antecipado (era ':'Reagendado de ')+br(x.data)+(rg.antecip?')':'')+(rg.reag[rg.reag.length-1].motivo?' · Motivo: '+rg.reag[rg.reag.length-1].motivo:'')); }
        if((x.carga||'')!==c.carga) mud.push(c.carga?'Carga '+c.carga:'Sem carga');
        if(emp!==undefined&&empTxt({empresa:emp})!==empTxt(x)) mud.push(emp?'Empresa: '+empTxt({empresa:emp})+' (à mão)':'Empresa tirada'); if((x.data||'')!==c.data) mud.push(c.data?'Agendado para '+br(c.data):'Data tirada');
        CAMPOS_CARGA.forEach(([k,r])=>{ if((x[k]||'')!==(c[k]||'')&&c[k]) mud.push(r+': '+(k==='veiculo'?(veicDe(c[k])||{}).nome||c[k]:c[k])); });
        await grava(id,o,mud.length?mud.join(' · ')+' (carga montada com '+peds+')':null); }
      if(c.transp&&!(A.cfg.transps||[]).includes(c.transp)) salvarCfg({transps:(A.cfg.transps||[]).concat([c.transp]).sort((a,b)=>a.localeCompare(b,'pt-BR')).slice(-300)});
      const r=soma(ids.map(deId).filter(Boolean)); A.sel.clear(); if(A.jan) A.jan.fechar(); if(c.data) A.aba='agendado';
      P.toast((c.carga?'Carga '+c.carga:'Carga')+(c.diario?' · diário nº '+c.diario:'')+' · '+ids.length+' pedidos · '+palTxt(r)+(c.data?' · '+br(c.data):'')+'.'); P.rerender(); }
    catch(e){ P.erro(e); } }
  /* ordem de carregamento do dia: troca a carga com a vizinha e renumera 1, 2, 3… */
  async function mudaOrdem(ids,dir){ const x0=deId(ids[0]); if(!x0||!x0.data) return; const gs=gruposDia(fE(A.abertos).filter(x=>x.status==='agendado'&&x.data===x0.data)).filter(g=>g.k!=='sem');
    const i=gs.findIndex(g=>g.ys.some(y=>y._id===ids[0])), j=i+dir; if(i<0||j<0||j>=gs.length) return; const t=gs[i]; gs[i]=gs[j]; gs[j]=t;
    for(let k=0;k<gs.length;k++) for(const y of gs[k].ys) if(+y.ordemDia!==k+1) await grava(y._id,{ordemDia:k+1},null);
    P.rerender(); }
  /* colar o texto do "Mapa de Itens" (copiado do PDF ou da tela do Focco) */
  function janColar(){ const u=U(); if(A.jan) A.jan.fechar(); A.ed={colar:true};
    A.jan=u.janela({tit:'Colar texto do Focco',sub:'Copie o "Mapa de Itens" (Ctrl+A, Ctrl+C no PDF) e cole aqui',corpo:`<textarea id="ag-txt" class="txt ag-txt" rows="12" placeholder="Empresa.........: 9 - FIXCOL…&#10;Pedido..........: 169992&#10;AC0005  ARGAMASSA CINZA AC3 EMB PAPEL 20 KG  SC  576,000  0,000  0,000  576,000  702,000  9.918,070"></textarea><p class="ag-dica" id="ag-txtv"></p>`,rodape:`<span style="flex:1"></span>${u.bt('Ler e salvar','ag-colarok')}`,larga:true,foco:true,aoFechar:()=>{ A.jan=null; A.ed=null; }}); A.jan.el.classList.add('ag-jan'); }
  /* texto → as mesmas "linhas" do PDF (pedaços com x), sem o cabeçalho das colunas */
  function linhasTexto(t){ return String(t||'').split(/\r?\n/).map(l=>l.replace(/ /g,' ').trim()).filter(l=>l&&!(/Descri/i.test(l)&&/\bUn\.?\b/i.test(l)))
    .map(l=>/^\S[^:]*?\.{2,}\s*:/.test(l)?[{x:0,t:l}]:l.split(/\s+/).map((t,k)=>({x:k*10,t}))); }
  async function salvarColado(){ const R=lerMapa(linhasTexto(val('#ag-txt'))), v=A.jan&&A.jan.el.querySelector('#ag-txtv');
    if(!R.itens.length){ if(v) v.textContent='Não achei os itens no texto. Copie o "Mapa de Itens" inteiro, com a linha "Pedido....: número".'; return; }
    if(!R.pedido){ A.jan.fechar(); abrirNovo(R,'texto colado'); return; }
    try{ const x=await salvarLido(R,'texto colado'); A.jan.fechar(); editar(x._id); }catch(e){ P.erro(e); } }

  /* ---------- avisos no Meu dia ---------- */
  if(P.registrarAviso) P.registrarAviso(()=>{ if(!A.lido.a) return []; const h=hoje(), out=[];
    const atr=A.abertos.filter(x=>x.status==='agendado'&&x.data&&x.data<h), hj=A.abertos.filter(x=>x.status==='agendado'&&x.data===h), ag=A.abertos.filter(x=>x.status==='aguardando');
    if(atr.length) out.push({nivel:'crit',rotulo:'Agendamento',titulo:atr.length+' pedido'+(atr.length>1?'s':'')+' com a data já passada',texto:'Sem marcar "Carregou": '+atr.slice(0,4).map(x=>x.pedido+(x.cliente?' ('+x.cliente+')':'')).join(', ')+(atr.length>4?'…':''),go:'agendamentos'});
    if(hj.length) out.push({nivel:'warn',rotulo:'Agendamento',titulo:hj.length+' pedido'+(hj.length>1?'s':'')+' para carregar hoje · '+palTxt(soma(hj)),texto:unTxt(soma(hj))+' · '+hj.slice(0,4).map(x=>x.pedido+(x.cliente?' ('+x.cliente+')':'')).join(', ')+(hj.length>4?'…':''),go:'agendamentos'});
    const velhos=ag.filter(x=>x.criadoEm&&(Date.now()-new Date(x.criadoEm).getTime())>3*864e5);
    if(ag.length) out.push({nivel:velhos.length?'crit':'warn',rotulo:'Agendamento',titulo:ag.length+' pedido'+(ag.length>1?'s':'')+' esperando data'+(velhos.length?' ('+velhos.length+' há mais de 3 dias)':''),texto:velhos.length?'Mais antigos: '+velhos.slice(0,4).map(x=>pedCurto(x)+(x.cliente?' ('+x.cliente+')':'')).join(', '):'Confira o estoque e escolha quando agendar.',go:'agendamentos'});
    if(A.foc){ const ab=[...new Set(A.abertos.filter(x=>x.status==='agendado'&&x.carga).map(x=>cgN(x.carga)))].map(k=>focDe(k)).filter(Boolean);
      const fsa=ab.filter(o=>focFechada(o)&&o.at<=0&&o.q>0), fok=ab.filter(focOk);
      if(fsa.length) out.push({nivel:'crit',rotulo:'Agendamento',titulo:fsa.length+(fsa.length>1?' cargas fechadas':' carga fechada')+' no Focco sem nada atendido',texto:'Carga '+fsa.slice(0,4).map(o=>o.num+' ('+fN(o.q)+')').join(', '),go:'agendamentos'});
      if(fok.length) out.push({nivel:'warn',rotulo:'Agendamento',titulo:fok.length+(fok.length>1?' cargas atendidas':' carga atendida')+' no Focco e ainda abertas no painel',texto:'Marque "Carregou": carga '+fok.slice(0,5).map(o=>o.num).join(', '),go:'agendamentos'});
      const dfs=ab.filter(o=>focDif(o,A.abertos.filter(x=>x.status==='agendado'&&cgN(x.carga)===o.num)).length);
      if(dfs.length) out.push({nivel:'warn',rotulo:'Agendamento',titulo:dfs.length+(dfs.length>1?' cargas diferentes':' carga diferente')+' no Focco e no agendamento',texto:'Carga '+dfs.slice(0,5).map(o=>o.num).join(', ')+': confira os itens no cartão da carga.',go:'agendamentos'});
      const lv=focLivres().ab; if(lv.length) out.push({nivel:'info',rotulo:'Agendamento',titulo:lv.length+(lv.length>1?' cargas do Focco sem agendamento':' carga do Focco sem agendamento'),texto:'Carga '+lv.slice(0,5).map(o=>o.num).join(', ')+' · aba "Do Focco"',go:'agendamentos'}); }
    const prox=[h,proxUtil(h,1)].filter((d,k,a)=>a.indexOf(d)===k), fal=prox.map(d=>({d,f:diaFaltas(d)})).filter(o=>o.f.length);
    if(fal.length) out.push({nivel:'crit',rotulo:'Agendamento',titulo:'Falta material para carregar '+fal.map(o=>o.d===h?'hoje':brC(o.d)).join(' e '),texto:fal.map(o=>o.f.slice(0,3).map(i=>i.cod+' '+fN(i.falta)).join(', ')).join(' · '),go:'agendamentos'});
    if(novoSaldo()){ const an=analise(); out.push({nivel:an.cargas.length?'crit':'info',rotulo:'Agendamento',titulo:'Saldo novo: veja a análise dos agendamentos',texto:(an.cargas.length?an.cargas.length+' carga(s) sem material · ':'Todas as cargas com material · ')+an.pode.length+' pedido(s) já podem ser agendados',go:'agendamentos'}); }
    const lim=limiteDia(); if(lim){ const ov=prox.filter(d=>soma(A.abertos.filter(x=>x.status==='agendado'&&x.data===d)).pal>lim); if(ov.length) out.push({nivel:'warn',rotulo:'Agendamento',titulo:'Passa do limite de '+fN(lim)+' paletes: '+ov.map(d=>d===h?'hoje':brC(d)).join(' e '),texto:'Mude a data de algum pedido ou aumente o limite nos Ajustes.',go:'agendamentos'}); }
    return out; });

  /* ---------- ações ---------- */
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-act^="ag-"]'); if(!b) return; const act=b.dataset.act, v=b.dataset.v||'';
    if(act==='ag-aba'){ A.aba=v; A.dia=''; P.rerender(); return; }
    if(act==='ag-qdia'){ A.qd=v; P.rerender(); return; }
    if(act==='ag-sofal'){ A.soFal=!A.soFal; A.aba='quadro'; P.render(); if(A.soFal) P.toast('Mostrando só as cargas sem material. Toque de novo no número para ver todas.'); return; }
    if(act==='ag-sepdia'){ pdfSepDia(v); return; }
    if(act==='ag-semdia'){ A.aba='agendado'; A.dia=v; A.per=null; P.rerender(); return; }
    if(act==='ag-focag'){ if(!pode()) return; focAgendar(v); return; }
    if(act==='ag-devolver'){ devolverFoc(v); return; }
    if(act==='ag-vadd'){ const tb=A.jan&&A.jan.el.querySelector('.ag-vt tbody'); if(tb){ tb.insertAdjacentHTML('beforeend',vLinha({})); const i=tb.lastElementChild.querySelector('input'); i&&i.focus(); } return; }
    if(act==='ag-vdel'){ const tr=b.closest('tr'); if(tr) tr.remove(); return; }
    if(act==='ag-focusar'){ if(!pode()) return; const [id,num]=v.split('|'); focUsar(id,num); return; }
    if(act==='ag-focign'||act==='ag-focvolta'){ if(!pode()) return; const ig=Object.assign({},A.cfg.focIgn||{}); if(act==='ag-focign') ig[v]={em:new Date().toISOString(),por:eu()}; else delete ig[v];
      A.cfg.focIgn=ig; P.db().doc('config/agendamentos').update({focIgn:ig}).catch(()=>P.db().doc('config/agendamentos').set({focIgn:ig},{merge:true})); P.rerender(); return; }
    if(act==='ag-sel'){ if(b.checked) A.sel.add(v); else A.sel.delete(v); P.render(); return; } /* render: o rerender espera o campo em foco sair */
    if(act==='ag-selnada'){ A.sel.clear(); P.render(); return; }
    if(act==='ag-montar'){ janCarga([...A.sel]); return; }
    if(act==='ag-cgedit'){ janCarga(v.split(',').filter(Boolean)); return; }
    if(act==='ag-cgsalvar'){ salvarCarga(); return; }
    if(act==='ag-pdfdia'){ pdfDia(v); return; }
    if(act==='ag-sofat'){ A.soFat=!A.soFat; P.render(); return; }
    if(act==='ag-diafoc'){ A.aba='focco'; A.q=v; P.render(); return; }
    if(act==='ag-sodiario'){ A.soDiario=!A.soDiario; A._pl=null; P.render(); return; }
    if(act==='ag-analise'){ janAnalise(); return; }
    if(act==='ag-anok'){ if(A.jan) A.jan.fechar(); return; }
    if(act==='ag-limpar'){ A.emp=''; A.soDiario=false; A.soFat=false; A.soFal=false; A.cls=''; A.per=null; A.q=''; A.dia=''; A.tq=''; A._pl=null; P.render(); return; }
    if(act==='ag-copiar'){ copiar(A._vis?A._vis():[],'da lista'); return; }
    if(act==='ag-copiarsel'){ copiar([...A.sel].map(deId).filter(Boolean),'marcados'); return; }
    if(act==='ag-copiarids'){ copiar(v.split(',').map(deId).filter(Boolean)); return; }
    if(act==='ag-trf'){ const i=v.lastIndexOf('|'), k=v.slice(0,i), q=+v.slice(i+1); salvarCfg({trfFeito:{[k]:{q,em:new Date().toISOString(),por:eu()}}}).then(()=>{ P.toast('Transferência marcada como feita.'); P.rerender(); }); return; }
    if(act==='ag-trfdesf'){ const tf=Object.assign({},A.cfg.trfFeito||{}); Object.keys(tf).forEach(k=>{ if(k.startsWith(v+'|')) tf[k]=null; }); P.db().doc('config/agendamentos').set({trfFeito:tf},{merge:true}).then(()=>{ Object.keys(tf).forEach(k=>{ if(tf[k]===null) delete tf[k]; }); A.cfg.trfFeito=tf; P.rerender(); }).catch(e=>P.erro(e)); return; }
    if(act==='ag-cal'){ A.cal=v; A.mes=v.slice(0,7); A.tq=''; P.rerender(); return; }
    if(act==='ag-verdia'){ A.dia=v; A.aba='agendado'; A.rolar=v; P.go('agendamentos'); return; }
    if(act==='ag-reag'){ if(A.ed&&A.ed.analise&&A.jan) A.jan.fechar(); janReagendar(v.split(',').filter(Boolean)); return; }
    if(act==='ag-reagok'){ const d=val('#ag-data'), m=val('#ag-motivo'), ids=(A.ed&&A.ed.reag)||[]; if(!d){ P.toast('Escolha a nova data.'); return; } const h=hoje(); if(!m&&ids.some(id=>{ const x=deId(id); return x&&x.data&&x.data<h; })){ P.toast('A data já passou: escolha o motivo.'); return; } A.jan.fechar(); moverPara(ids,d,'reagendou',m||'-'); return; }
    if(act==='ag-etapa'){ const [k,ids]=v.split('|'); etapa(ids.split(',').filter(Boolean),k); return; }
    if(act==='ag-cgcarregou'){ etapa(v.split(',').filter(Boolean),'carregou'); return; }
    if(act==='ag-ord'){ const [ids,dir]=v.split('|'); mudaOrdem(ids.split(',').filter(Boolean),+dir); return; }
    if(act==='ag-adiar'){ const h=hoje(); moverPara(v.split(',').filter(Boolean),diaUtil(h)?h:proxUtil(h,0),'passou para o próximo dia útil'); return; }
    if(act==='ag-motok'){ const m=val('#ag-motivo'); if(!m){ P.toast('Escolha o motivo.'); return; } const cb=A.ed&&A.ed.cb; A.jan.fechar(); if(cb) cb(m); return; }
    if(act==='ag-dividir'){ janDividir(v); return; }
    if(act==='ag-dvsalvar'){ salvarDividir(v); return; }
    if(act==='ag-pdfsep'){ pdfSep(v.split(',').filter(Boolean)); return; }
    if(act==='ag-itens'){ itensAg(v); return; }
    if(act==='ag-foracanc'){ const ids=(A._fora||[]).slice(); if(!ids.length) return; if(!confirm('Cancelar '+ids.length+' agendamento(s) que saíram do Focco? Ficam em "Cancelados" com o motivo.')) return;
      (async()=>{ for(const id of ids){ try{ await mudaStatus(id,'cancelado','Cancelado: a carga saiu do Focco ou já foi faturada, sem solicitação'); }catch(e){ console.warn(e); } } P.toast(ids.length+' cancelado(s).'); P.rerender(); })(); return; }
    if(act==='ag-caltab'){ A.calTab=v; P.render(); return; }
    if(act==='ag-focit'){ const L=focLivres(), o=[].concat(L.ab||[],L.ok||[],L.ign||[],L.sum||[]).find(x=>String(x.fid||x.num)===String(v)); if(o) itensFoc(o); return; }
    if(act==='ag-pdfsem'){ pdfSemana(v); return; }
    if(act==='ag-csv'){ planilha(); return; }
    if(act==='ag-imes'){ const [y,m]=((A.ind&&A.ind.mes)||hoje().slice(0,7)).split('-').map(Number), x=new Date(y,m-1+(+v),1,12); lerIndic(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')); return; }
    if(act==='ag-ajustes'){ janAjustes(); return; }
    if(act==='ag-ajsalvar'){ salvarAjustes(); return; }
    if(act==='ag-colar'){ janColar(); return; }
    if(act==='ag-colarok'){ salvarColado(); return; }
    if(act==='ag-tab'){ const j=A.jan&&A.jan.el; if(!j) return; j.querySelectorAll('.ag-tabs button').forEach(x=>x.classList.toggle('on',x===b)); j.querySelectorAll('.ag-sec').forEach(x=>x.classList.toggle('on',x.dataset.tab===v)); return; }
    if(act==='ag-mes'){ const [y,m]=(A.mes||hoje().slice(0,7)).split('-').map(Number), x=new Date(y,m-1+(+v),1,12); A.mes=x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'); P.rerender(); return; }
    if(act==='ag-dia'){ A.dia=v&&A.dia!==v?v:''; if(v){ A.cal=v; A.mes=v.slice(0,7); } A.aba='agendado'; P.rerender(); return; }
    if(act==='ag-abrir'){ if(A.ed&&A.ed.analise&&A.jan) A.jan.fechar(); editar(v); return; } /* closest() pega o botão antes da linha: Carregou/Reabrir não abrem a janela */
    if(act==='ag-dt'){ const i=A.jan&&A.jan.el.querySelector('#ag-data'); if(i){ i.value=v; janAtualiza(); } return; }
    if(act==='ag-salvar'){ salvar(v); return; }
    if(act==='ag-ehcarga'){ const on=!b.classList.contains('on'); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); b.textContent=(on?'✓ ':'')+b.textContent.replace(/^✓ /,''); return; }
    if(act==='ag-semcarga'){ const on=!b.classList.contains('on'), i=A.jan&&A.jan.el.querySelector('#ag-carga'); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); b.textContent=(on?'✓ ':'')+'Sem carga por enquanto';
      if(i){ if(on) i.value=''; i.disabled=on; i.placeholder=on?'Sem carga por enquanto':'Nº da carga no Focco'; if(!on) i.focus(); } return; }
    if(act==='ag-carregou'){ const x=deId(v); if(x&&confirm('Marcar o pedido '+x.pedido+' como carregado?')) mudaStatus(v,'carregado','Carregado'); return; }
    if(act==='ag-cancelar'){ const x=deId(v); if(!x) return; const m=prompt('Cancelar o pedido '+x.pedido+'? Escreva o motivo (opcional):',''); if(m===null) return; mudaStatus(v,'cancelado','Cancelado'+(m.trim()?': '+m.trim():'')); return; }
    if(act==='ag-reabrir'){ const x=deId(v); if(!x) return; mudaStatus(v,x.data?'agendado':'aguardando','Reaberto'); return; }
    if(act==='ag-apagar'){ const x=deId(v); if(!x||!confirm('Apagar o pedido '+x.pedido+' dos agendamentos? Não dá para desfazer.')) return;
      P.db().collection(COL).doc(v).delete().then(()=>{ A.abertos=A.abertos.filter(y=>y._id!==v); A.fechados=A.fechados.filter(y=>y._id!==v); if(A.jan) A.jan.fechar(); P.toast('Pedido apagado.'); P.rerender(); }).catch(er=>P.erro(er)); return; }
  });
  document.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.classList&&d.classList.contains('ag-dpe')) A.dpe=d.open; },true);
  document.addEventListener('change',e=>{ if(e.target&&e.target.id==='ag-empsel'){ const n=A.jan&&A.jan.el.querySelector('#ag-empnova'); if(n){ n.hidden=e.target.value!=='__outra'; if(!n.hidden) n.focus(); } } });
  document.addEventListener('change',e=>{ const t=e.target; if(!t) return;
    if(t.id==='ag-cls'){ A.cls=t.value; A.cal=''; P.render(); }
    else if(t.id==='ag-per'){ A.per=t.value?Object.assign({},A.per||{},{t:t.value}):null; if(t.value&&t.value!=='datas') A.dia=''; P.render(); }
    else if(t.id==='ag-pde'||t.id==='ag-pate'){ A.per=Object.assign({t:'datas'},A.per||{},{[t.id==='ag-pde'?'de':'ate']:t.value}); P.render(); } });
  document.addEventListener('change',e=>{ if(e.target&&e.target.id==='ag-emp'){ A.emp=e.target.value; A.cal=''; P.render(); } });
  document.addEventListener('change',e=>{ if(e.target&&(e.target.id==='ag-file'||e.target.classList.contains('ag-file2'))){ const fs=e.target.files; importar(fs); e.target.value=''; } });
  /* telefone da transportadora aparece ao escolher */
  document.addEventListener('input',e=>{ if(e.target&&e.target.id==='ag-transp'&&e.target.tagName==='INPUT'){ const t=A.jan&&A.jan.el.querySelector('#ag-teltx'), tel=(A.cfg.tels||{})[e.target.value.trim()]; if(t&&tel) t.textContent='Telefone: '+tel; } });
  /* busca filtra sem redesenhar (o campo não perde o foco) e guarda o texto para o próximo desenho */
  document.addEventListener('input',e=>{ if(e.target&&(e.target.classList.contains('ag-pp')||e.target.id==='ag-data')&&e.target.closest('dialog.ag-jan')) janAtualiza(); });
  document.addEventListener('change',e=>{ if(e.target&&(e.target.id==='ag-data'||e.target.id==='ag-veic')&&e.target.closest('dialog.ag-jan')) janAtualiza();
    if(e.target&&e.target.id==='ag-transp'&&e.target.closest('dialog.ag-jan')){ if(e.target.value==='__nova') novaTransp(e.target); const t=A.jan&&A.jan.el.querySelector('#ag-teltx'); if(t) t.innerHTML=telLinks(e.target.value); } });
  /* busca dos itens do dia: filtra na tela, sem redesenhar */
  const tqFiltra=()=>{ const ps=norm(A.tq).split(/\s+/).filter(Boolean); let n=0; document.querySelectorAll('.ag-tl>li,.ag-tl>tr').forEach(l=>{ const ok=ps.every(p=>(l.dataset.b||'').includes(p)); l.style.display=ok?'':'none'; if(ok) n++; }); const v=document.querySelector('.ag-tqv'); if(v) v.hidden=!!n; };
  document.addEventListener('input',e=>{ if(e.target&&e.target.id==='ag-tq'){ A.tq=e.target.value; tqFiltra(); } });
  /* 30/11/2026 · "pesquisar a carga não está funcionando": a busca filtrava só a lista de pedidos (.ag-ln). Agora vale também na aba
     Do Focco (.ag-fl) e nos cartões do quadro (.agq-c), por carga, pedido, cliente, item; e, se não achar nada na aba, diz onde está. */
  function agBusca(){ const ps=norm(A.q).split(/\s+/).filter(Boolean), V=document.getElementById('view'); if(!V||!V.querySelector('#ag-corpo')) return;
    let n=0; V.querySelectorAll('#ag-corpo .ag-ln, #ag-corpo .ag-fl, #ag-corpo .agq-c[data-b]').forEach(l=>{ const t=l.dataset.b||'', ok=ps.every(p=>t.includes(p)); l.style.display=ok?'':'none'; if(ok) n++; });
    V.querySelectorAll('#ag-corpo .ag-dia').forEach(d=>{ d.style.display=[...d.querySelectorAll('.ag-ln')].some(l=>l.style.display!=='none')?'':'none'; });
    let nt=document.getElementById('ag-qonde'); if(!nt){ nt=document.createElement('div'); nt.id='ag-qonde'; const c=V.querySelector('#ag-corpo'); c.parentNode.insertBefore(nt,c); }
    nt.innerHTML=ps.length&&!n?ondeHtml(A.q):''; }
  function ondeHtml(q){ const ps=norm(q).split(/\s+/).filter(Boolean), bate=t=>ps.every(p=>norm(t).includes(p)), out=[];
    todos().filter(x=>x.status!=='devolvido'&&bate([pedList(x).join(' '),x.cliente,x.carga,cargaTxt(x),(x.itens||[]).map(i=>i.cod).join(' ')].join(' '))).slice(0,6)
      .forEach(x=>out.push(`<li><b>${esc(x.carga&&!x.semCarga?'Carga '+x.carga:pedCurto(x))}</b> · ${esc(x.cliente||'')} · <span>${esc(STN[x.status]||x.status)}${x.data?' para '+esc(brC(x.data)):''}</span> <button type="button" class="lnk" data-act="ag-abrir" data-v="${esc(x._id)}">abrir</button></li>`));
    const L=focLivres(); L.ok.filter(o=>bate(o.num+' '+(o.peds||[]).map(p=>p.n+' '+p.cli).join(' '))).forEach(o=>out.push(`<li><b>Carga ${esc(o.num)}</b> · já atendida no Focco e sem agendamento (Do Focco › "Já atendidas")</li>`));
    L.ign.filter(o=>bate(o.num+' '+(o.peds||[]).map(p=>p.n+' '+p.cli).join(' '))).forEach(o=>out.push(`<li><b>Carga ${esc(o.num)}</b> · marcada para não agendar (Do Focco › "Marcadas para não agendar")</li>`));
    if(!out.length) out.push(`<li>Não achei em nenhum lugar. ${/^\d{6,}$/.test(q.trim())?'Confira o número: o robô lê as cargas dos últimos 7 dias (e as não faturadas dos últimos 30).':''}</li>`);
    return `<div class="ag-onde"><b>Nada com "${esc(q.trim())}" nesta aba.</b><ul>${out.join('')}</ul></div>`; }
  document.addEventListener('input',e=>{ if(!e.target||e.target.id!=='ag-q') return; A.q=e.target.value; agBusca();
    if(A.aba==='quadro'){ clearTimeout(A._qT); A._qT=setTimeout(()=>{ P.render(); const q=document.getElementById('ag-q'); if(q){ q.focus(); try{ q.setSelectionRange(q.value.length,q.value.length); }catch(e){} } },350); }
    clearTimeout(A._cpT); A._cpT=setTimeout(()=>{ const c=document.getElementById('ag-comp'); if(c) c.innerHTML=comp(); },180); });
  /* arrastar o PDF para a tela */
  const naTela=()=>P.S.view==='agendamentos';
  const naCal=()=>P.S.view==='agcal';
  let arrT=0; const arrOff=()=>{ document.body.classList.remove('ag-arr'); };
  document.addEventListener('dragover',e=>{ if(!naTela()||!pode()) return; if(!(e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files'))) return; e.preventDefault(); document.body.classList.add('ag-arr'); clearTimeout(arrT); arrT=setTimeout(arrOff,400); });
  document.addEventListener('drop',e=>{ if(!naTela()||!pode()) return; const fl=e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files');
    if(!fl) return; e.preventDefault(); arrOff(); importar(e.dataTransfer.files); });
  /* atalhos de teclado: / busca · n importa PDF · ← → muda o dia do calendário */
  document.addEventListener('keydown',e=>{ if(!(naTela()||naCal())||e.ctrlKey||e.metaKey||e.altKey) return; const t=e.target, tag=(t&&t.tagName)||''; if(/INPUT|TEXTAREA|SELECT/.test(tag)||(t&&t.isContentEditable)||document.querySelector('dialog[open]')) return;
    if(e.key==='/'){ const q=document.getElementById('ag-q'); if(q){ e.preventDefault(); q.focus(); } }
    else if((e.key==='n'||e.key==='N')&&pode()){ const f=document.getElementById('ag-file'); if(f){ e.preventDefault(); f.click(); } }
    else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&A.cal&&naCal()){ e.preventDefault(); A.cal=addD(A.cal,e.key==='ArrowLeft'?-1:1); A.mes=A.cal.slice(0,7); A.tq=''; P.rerender(); } });

  /* 28/11/2026 · visual novo (protótipo aprovado): números com ícone, quadro em duas colunas, etapas em cartões */
  document.head.insertAdjacentHTML('beforeend',`<style id="ag-css-v2">
  .ag-head .ag-hb{height:38px;padding:0 14px;font-size:13.5px}
  .ag-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:4px 0 0!important}.ag-q2{margin-top:0!important}
  .ag-kpi{display:flex;gap:14px;align-items:flex-start;text-align:left;padding:15px 16px;background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:0 1px 2px rgba(15,47,64,.05),0 8px 24px -14px rgba(15,47,64,.18);font:inherit;color:inherit;cursor:default;transition:transform .15s,border-color .15s}
  button.ag-kpi{cursor:pointer}button.ag-kpi:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--teal) 40%,var(--line))}
  .ag-kic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;background:color-mix(in srgb,var(--muted) 12%,transparent);color:var(--muted)}
  .ag-kpi.warn .ag-kic{background:color-mix(in srgb,var(--warn) 16%,transparent);color:var(--warn)}.ag-kpi.crit .ag-kic{background:color-mix(in srgb,var(--crit) 14%,transparent);color:var(--crit)}
  .ag-kpi.ok .ag-kic{background:color-mix(in srgb,var(--ok) 15%,transparent);color:var(--ok)}.ag-kpi.info .ag-kic{background:color-mix(in srgb,var(--teal) 14%,transparent);color:var(--teal)}
  .ag-kt{display:flex;flex-direction:column;min-width:0}.ag-kr{font-size:12.5px;color:var(--muted)}.ag-kt b{font-size:28px;font-weight:300;letter-spacing:-.02em;line-height:1.15;font-variant-numeric:tabular-nums}
  .ag-kt small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ag-q2 .ag-barc{margin-bottom:16px}
  .agq.agq2{display:grid;grid-template-columns:minmax(0,1fr) minmax(340px,430px);gap:18px;align-items:start}
  .agq2-l,.agq2-r{display:flex;flex-direction:column;gap:16px;min-width:0}
  .agq2 .agq-col{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:0;gap:0;box-shadow:0 1px 2px rgba(15,47,64,.05),0 8px 24px -14px rgba(15,47,64,.18);overflow:hidden}
  .agq2 .agq-coh{padding:13px 18px;border-bottom:1px solid var(--line);font-size:14px;font-weight:600;letter-spacing:0;text-transform:none;align-items:center}
  .agq2 .agq-coh span:last-child{font-size:12px;font-weight:500;color:var(--muted);background:var(--surface-2,#F6F8FA);border:1px solid var(--line);border-radius:99px;padding:0 8px}
  .agq2-l .agq-col{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;padding:0 16px 16px}
  .agq2-l .agq-col>.agq-coh{grid-column:1/-1;margin:0 -16px}.agq2-l .agq-col>.agq-dh,.agq2-l .agq-col>.agq-bar,.agq2-l .agq-col>.agq-vz,.agq2-l .agq-col>.agq-mais{grid-column:1/-1}
  .agq2-l .agq-col>.agq-dh{margin-top:6px;padding-top:6px}
  .agq2 .agq-c{border:1px solid var(--line);box-shadow:none}.agq2 .agq-c[role=button]:hover{border-color:color-mix(in srgb,var(--teal) 45%,var(--line))}
  .agq2 .agq-c.warn{box-shadow:inset 3px 0 0 var(--warn)}.agq2 .agq-c.crit{box-shadow:inset 3px 0 0 var(--crit)}
  .agq2-r .agq-col{display:flex;flex-direction:column}.agq2-r .agq-col>*:not(.agq-coh){margin:0 16px}.agq2-r .agq-col>.agq-c{border:0;border-bottom:1px solid var(--line);border-radius:0;padding:11px 0}
  .agq2-r .agq-col>.agq-c:last-of-type{border-bottom:0}.agq2-r .agq-col>.agq-vz,.agq2-r .agq-col>.agq-mais{margin:12px 16px}
  .agq2-cd{background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:0 1px 2px rgba(15,47,64,.05),0 8px 24px -14px rgba(15,47,64,.18);padding-bottom:14px}
  .agq2-h{display:flex;align-items:center;gap:10px;padding:13px 18px;border-bottom:1px solid var(--line)}.agq2-h b{font-size:14px;font-weight:600}
  .agq2-ic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:color-mix(in srgb,var(--teal) 13%,transparent);color:var(--teal)}
  .agq2-n{margin-left:auto;font-size:12px;color:var(--muted)}
  .agq2 .agq-sem{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 16px 0}.agq2 .agq-d{padding:8px 10px}
  .agq2-r .agq-ti{border-radius:16px;box-shadow:0 1px 2px rgba(15,47,64,.05),0 8px 24px -14px rgba(15,47,64,.18)}
  .agq2-r .agq-tih{flex-wrap:wrap;gap:6px 10px}.agq2-r .ag-pit{font-size:12.5px}.agq2-r .ag-pit th{white-space:normal;line-height:1.2}.agq2-r .ag-pit th,.agq2-r .ag-pit td{padding-left:6px;padding-right:6px}.agq2-r .ag-pit td span{display:block;font-size:11.5px;color:var(--muted)}
  @media (max-width:1180px){.agq.agq2{grid-template-columns:minmax(0,1fr)}.agq2-r{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))}.agq2 .agq-sem{grid-template-columns:repeat(6,minmax(0,1fr))}}
  @media (max-width:900px){.ag-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.agq2 .agq-sem{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media (max-width:560px){.ag-kpi{flex-direction:column;gap:8px;padding:12px}.ag-kic{width:34px;height:34px}.ag-kt b{font-size:24px}.agq2-l .agq-col{grid-template-columns:minmax(0,1fr)}.agq2-r{display:flex}}
  </style>`);
  document.head.insertAdjacentHTML('beforeend',`<style>
  /* visual leve (24/11, 4ª: "muito grotesco, deixar mais leve"): sem caixas pesadas, poucas cores, o destaque é a semana em paletes */
  .ag-head{align-items:flex-end}.ag-acts{display:flex;gap:8px}.ag-imp{cursor:pointer;display:inline-flex;align-items:center;gap:8px}
  .ag-alt{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px}
  .ag-al1{all:unset;cursor:pointer;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px}
  .ag-al1::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}.ag-al1:hover{text-decoration:underline}
  .ag-al1.warn{color:var(--warn)}.ag-al1.crit{color:var(--crit)}.ag-al1:focus-visible{outline:2px solid var(--teal);outline-offset:3px;border-radius:4px}
  .ag-drop{display:none}
  body.ag-arr .ag-drop{display:grid;place-items:center;position:fixed;inset:0;z-index:60;background:color-mix(in srgb,var(--ground) 85%,transparent)}
  body.ag-arr .ag-drop>div{display:flex;flex-direction:column;align-items:center;gap:4px;padding:36px 56px;border:2px dashed var(--teal);border-radius:18px;background:var(--surface);color:var(--teal-strong);pointer-events:none}
  .ag-drop b{font-size:18px;font-weight:600}.ag-drop span{color:var(--muted);font-size:14px}
  .ag-lendo{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:14px;color:var(--teal-strong)}
  .ag-spin{width:14px;height:14px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:agsp .8s linear infinite}@keyframes agsp{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){.ag-spin{animation:none}}
  /* semana */
  .ag-sem{margin:22px 0 18px}
  .ag-st{font-size:14px;font-weight:600;margin:0 0 8px}.ag-st span{font-weight:400;color:var(--muted);margin-left:6px}
  .ag-fx{display:grid;grid-template-columns:repeat(7,minmax(84px,1fr));gap:2px;overflow-x:auto;background:var(--surface);border-radius:14px;padding:6px}
  .ag-fxd{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:3px;padding:10px 12px 9px;border-radius:10px;min-width:0}
  .ag-fxd:hover{background:color-mix(in srgb,var(--teal) 6%,transparent)}.ag-fxd:focus-visible{outline:2px solid var(--teal);outline-offset:-2px}
  .ag-fxd small{font-size:12px;color:var(--muted);text-transform:capitalize;white-space:nowrap}
  .ag-fxd b{font-size:24px;line-height:1.1;font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
  .ag-fxd em{font-size:11px;font-style:normal;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ag-fxd.vz b{color:color-mix(in srgb,var(--muted) 55%,transparent);font-weight:400}
  .ag-fxd.hj small{color:var(--teal-strong);font-weight:600}
  .ag-fxd.on{background:color-mix(in srgb,var(--teal) 11%,transparent)}
  .ag-bar1{display:block;height:3px;border-radius:2px;background:color-mix(in srgb,var(--muted) 14%,transparent);overflow:hidden}.ag-bar1>i{display:block;height:100%;border-radius:2px;background:var(--teal)}
  /* lista + bloco do lado */
  .ag-lay{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:20px;align-items:start;margin-top:18px}
  .ag-main{min-width:0}
  .ag-side{position:sticky;top:76px;display:flex;flex-direction:column;gap:14px}
  .ag-cal,.ag-tot2{background:var(--surface);border-radius:16px;padding:14px}
  .ag-ch{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}.ag-ch b{font-size:14px;font-weight:600}
  .ag-mv{all:unset;cursor:pointer;width:30px;height:30px;display:grid;place-items:center;border-radius:8px;font-size:18px;color:var(--muted)}.ag-mv:hover{background:color-mix(in srgb,var(--teal) 8%,transparent)}.ag-mv:focus-visible{outline:2px solid var(--teal)}
  .ag-cg7{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
  .ag-cw{font-size:11px;color:var(--muted);text-align:center;padding:2px 0 4px}
  .ag-cd{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:5px 1px 3px;gap:1px}
  .ag-cd.vz{cursor:default}.ag-cd b{font-size:13px;font-weight:500;color:var(--muted)}
  .ag-cd small{font-size:10.5px;font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.02em}
  .ag-cd.tem b{color:inherit}.ag-cd.tem{background:color-mix(in srgb,var(--teal) 7%,transparent)}
  .ag-cd.atr small,.ag-cd.atr b{color:var(--crit)}.ag-cd.atr{background:color-mix(in srgb,var(--crit) 8%,transparent)}
  .ag-cd.hj b{color:var(--teal-strong);font-weight:700;text-decoration:underline;text-underline-offset:3px}
  .ag-cd:not(.vz):hover{background:color-mix(in srgb,var(--teal) 12%,transparent)}.ag-cd:focus-visible{outline:2px solid var(--teal);outline-offset:-1px}
  .ag-cd.on,.ag-cd.on:hover{background:var(--teal-strong)}.ag-cd.on b,.ag-cd.on small{color:#fff}
  .ag-th h3{margin:0;font-size:16px;font-weight:600}.ag-th h3 span{font-weight:400;font-size:13px;color:var(--muted);margin-left:4px}.ag-th p{margin:2px 0 0;font-size:13px;color:var(--muted)}
  .ag-tl{list-style:none;margin:12px 0 0;padding:0}
  .ag-tl li{display:flex;padding:9px 0;border-top:1px solid color-mix(in srgb,var(--line) 60%,transparent)}
  .ag-ti{min-width:0;display:flex;flex-direction:column}.ag-ti b{font-size:13px;font-weight:600}.ag-ti span{font-size:12px;color:var(--muted);line-height:1.3}
  .ag-tv{text-align:right;white-space:nowrap;display:flex;flex-direction:column}.ag-tv b{font-size:16px;font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums}.ag-tv b small{font-size:11px;font-weight:500;color:var(--muted)}
  .ag-tv span{font-size:12px;color:var(--muted)}
  .ag-tf{display:flex;flex-direction:column;gap:1px;margin-top:6px;padding:12px 14px;border-radius:12px;background:color-mix(in srgb,var(--teal) 9%,transparent)}
  .ag-tf span{font-size:12.5px;color:var(--muted)}.ag-tf b{font-size:24px;font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums;line-height:1.2}
  .ag-tf em{font-style:normal;font-size:15px;font-weight:600;color:var(--teal-strong)}.ag-tf small{font-size:12px;color:var(--muted);margin-top:2px}
  .ag-vd{font-size:13px}.ag-tb{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px}
  .ag-tq{width:100%;height:36px;margin-top:12px}.ag-tqv{font-size:13px;color:var(--muted);margin:10px 0 0}
  .ag-tl li{flex-direction:column;gap:4px}.ag-li{display:flex;justify-content:space-between;gap:12px}
  .ag-te{display:flex;flex-direction:column;gap:2px;padding:6px 8px;border-radius:8px;background:color-mix(in srgb,var(--muted) 7%,transparent)}
  .ag-te div{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;font-size:12px;align-items:baseline;padding:2px 0}.ag-te span:first-child{grid-column:1/-1;color:var(--muted)}
  .ag-te span{font-variant-numeric:tabular-nums}.ag-te b{color:var(--crit);font-weight:600;white-space:nowrap}.ag-te i{color:var(--ok);font-style:normal}.ag-emp{color:var(--text,inherit);font-weight:600}.ag-semp{color:var(--warn)}
  .ag-tfe{margin-top:8px;display:flex;flex-direction:column;gap:3px}.ag-tfe div{display:flex;justify-content:space-between;gap:10px;font-size:13px}.ag-tfe span{color:var(--muted)}.ag-tfe b{font-size:13.5px;font-weight:600;color:var(--teal-strong);line-height:1.4}.ag-tvl{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
  .ag-tfv{display:flex;justify-content:space-between;align-items:baseline;margin-top:8px;padding-top:8px;border-top:1px solid color-mix(in srgb,var(--teal) 25%,transparent)}.ag-tfv span{font-size:12.5px;color:var(--muted)}.ag-tfv b{font-size:17px;font-weight:600;color:inherit;font-variant-numeric:tabular-nums}
  @media (max-width:1180px){.ag-lay{grid-template-columns:minmax(0,1fr) 300px}}
  @media (max-width:980px){.ag-lay{grid-template-columns:1fr}.ag-side{position:static;order:-1}}
  /* lista */
  .ag-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.ag-q{flex:1;min-width:200px;max-width:320px;height:38px;margin-left:auto}.ag-esel+.ag-q{margin-left:0}.ag-esel{height:38px;margin-left:auto;max-width:220px;padding:0 10px}.ag-esel.on{border-color:var(--teal);color:var(--teal-strong);font-weight:600}
  .ag-dm{margin:4px 2px 4px;font-size:12px;color:var(--muted)}
  .ag-fil{margin:8px 0;font-size:13px;color:var(--muted)}.ag-fil b{color:var(--teal-strong);font-weight:600}
  .ag-ln{display:grid;grid-template-columns:118px minmax(0,1fr) 120px 104px;gap:14px;align-items:center;padding:11px 10px;border-radius:10px;cursor:pointer}
  .ag-ln+.ag-ln{box-shadow:0 -1px 0 color-mix(in srgb,var(--line) 70%,transparent)}
  .ag-ln:hover{background:color-mix(in srgb,var(--teal) 4%,transparent)}.ag-ln.sel{background:color-mix(in srgb,var(--teal) 8%,transparent)}
  .ag-ln.atr .ag-pd b{color:var(--crit)}
  .ag-pd{display:flex;gap:10px;align-items:center;min-width:0}.ag-pd b{white-space:nowrap;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
  .ag-ck{width:18px;height:18px;accent-color:var(--teal-strong);cursor:pointer;flex:none;opacity:.55}.ag-ck:checked,.ag-ln:hover .ag-ck,.ag-ck:focus-visible{opacity:1}
  .ag-cl{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ag-cl i{color:var(--muted);font-weight:400}
  .ag-sub{color:var(--muted);font-size:12.5px;margin-top:1px;overflow-wrap:anywhere}.ag-pls{color:var(--text,inherit)}
  .ag-wn{color:var(--warn);font-weight:600}.ag-wn.c{color:var(--crit)}
  .ag-stx{font-weight:600}.ag-stx.ok{color:var(--ok)}.ag-stx.crit{color:var(--crit)}
  .ag-obs{font-size:12.5px;margin-top:3px;color:var(--muted);font-style:italic}
  .ag-qt{text-align:right;font-size:13.5px;color:var(--muted);font-variant-numeric:tabular-nums}
  .ag-pa{text-align:right;white-space:nowrap}.ag-pa b{font-size:16px;font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums}.ag-pa small{font-size:11px;color:var(--muted)}
  .ag-ac{text-align:right}
  .ag-bt{all:unset;box-sizing:border-box;cursor:pointer;font-size:13px;font-weight:600;color:var(--teal-strong);padding:7px 12px;border-radius:8px;border:1px solid color-mix(in srgb,var(--teal) 35%,transparent);white-space:nowrap}
  .ag-bt:hover{background:color-mix(in srgb,var(--teal) 9%,transparent)}.ag-bt:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
  .ag-bt.sec{border-color:var(--line);color:var(--muted)}
  .ag-dia{margin-top:22px}
  .ag-dh{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;padding:0 10px 8px;border-bottom:1px solid var(--line)}
  .ag-dh h3{margin:0;font-size:16px;font-weight:600}.ag-dh h3 span{font-weight:400;color:var(--muted);font-size:13px;margin-left:4px}
  .ag-dia.hj .ag-dh h3{color:var(--teal-strong)}.ag-dia.atr .ag-dh h3{color:var(--crit)}
  .ag-dt2{font-size:13px;color:var(--muted)}.ag-tp{color:var(--teal-strong);font-weight:600}
  .ag-atx{margin:6px 10px 0;font-size:12px;color:var(--crit)}
  .ag-sp{font-size:12px;color:var(--warn)}
  .ag-pid{margin:8px 10px 2px}.ag-pih{font-size:12.5px;color:var(--muted);font-weight:500}
  .ag-qi{margin:0 0 20px}
  .ag-qit{width:100%;border-collapse:collapse;font-size:13px;background:var(--surface);border-radius:14px;overflow:hidden}
  .ag-qit th{font-size:12px;font-weight:500;color:var(--muted);text-align:left;padding:10px 12px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
  .ag-qit th small{display:block;font-weight:400}.ag-qit th.atr{color:var(--crit)}
  .ag-qit td{padding:8px 12px;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent);vertical-align:top}
  .ag-qit td:first-child,.ag-qit th:first-child{min-width:200px;width:42%}.ag-qit th.dir,.ag-qit td.dir{min-width:84px}.ag-qit td:first-child b{font-weight:600;margin-right:6px}.ag-qit td:first-child span{color:var(--muted)}
  .ag-qit .dir{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .ag-qit td.dir b{display:block;font-weight:600;color:var(--teal-strong)}.ag-qit td.dir small{display:block;font-size:11px;color:var(--muted)}
  .ag-qtt{background:color-mix(in srgb,var(--teal) 6%,transparent)}.ag-qit td.ag-qtt b{font-size:15px}
  .ag-qit tfoot td{border-bottom:0;font-weight:600}.ag-qit tfoot td.dir b{color:var(--teal-strong)}
  .ag-cgb{margin-top:10px}
  .ag-cgh{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;padding:4px 10px;font-size:12.5px;color:var(--muted)}
  .ag-cgt b{color:var(--text,inherit);font-weight:600}.ag-cgb.sem .ag-cgt b{font-weight:500;color:var(--muted)}
  .ag-dnum{color:var(--teal-strong);font-weight:600}
  .ag-cgs{display:flex;gap:10px;align-items:baseline}.ag-cge{font-size:12.5px}
  .ag-dica{color:var(--muted);font-size:12px;margin:8px 4px 0}
  .ag-pit{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}
  .ag-pit th{font-size:12px;font-weight:500;color:var(--muted);text-align:left;padding:4px 8px;border-bottom:1px solid var(--line)}
  .ag-pit td{padding:5px 8px;border-bottom:1px solid color-mix(in srgb,var(--line) 55%,transparent)}.ag-pit td span{color:var(--muted)}
  .ag-pit .dir{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.ag-pit td b{font-weight:600}.ag-pit td:last-child b{color:var(--teal-strong)}
  .ag-pit em{color:var(--warn);font-style:normal}.ag-pit tfoot td{border-bottom:0;font-weight:600;padding-top:7px}
  /* marcados */
  .ag-mk{position:sticky;bottom:12px;z-index:5;display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:16px;padding:10px 12px 10px 16px;border-radius:14px;background:var(--surface);border:1px solid color-mix(in srgb,var(--teal) 35%,transparent);box-shadow:0 10px 28px -16px rgba(10,30,40,.45)}
  .ag-mk>span:first-child{flex:1;min-width:200px;font-size:13.5px}.ag-mk>span:first-child b{font-weight:600}.ag-mkt{font-size:13.5px;color:var(--muted)}.ag-mkt b{color:var(--teal-strong);font-weight:600}
  .ag-mkb{display:flex;gap:14px;align-items:center}
  /* janela */
  dialog.pc-jan.ag-jan{max-width:1000px}
  .ag-jg{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(240px,1fr);gap:28px;align-items:start}
  .ag-fm{gap:14px}
  .ag-sc{align-self:flex-start;margin-top:6px;border:0;background:transparent;padding:2px 0;font-size:12.5px;cursor:pointer;color:var(--teal-strong);text-decoration:underline;text-underline-offset:2px}
  .ag-sc.on{text-decoration:none;font-weight:600}.ag-ec{display:block}.ag-sn{font-weight:400;color:var(--muted)}
  .ag-dtw{display:flex;flex-direction:column;gap:6px}.ag-lb{font-size:13px;font-weight:600}
  .ag-dtl{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ag-dtl>input{width:160px}
  .ag-atl{display:flex;gap:4px;flex-wrap:wrap}
  .ag-atb{display:inline-flex;gap:5px;align-items:baseline;padding:6px 10px;border-radius:8px;border:1px solid transparent;background:transparent;cursor:pointer;color:inherit;font:inherit}
  .ag-atb b{font-size:13px;font-weight:500}.ag-atb small{font-size:12px;color:var(--muted)}.ag-atb:hover{background:color-mix(in srgb,var(--teal) 7%,transparent)}
  .ag-atb.on{border-color:color-mix(in srgb,var(--teal) 45%,transparent);background:color-mix(in srgb,var(--teal) 9%,transparent)}.ag-atb.on b{color:var(--teal-strong);font-weight:600}
  .ag-res{position:sticky;top:0;display:flex;flex-direction:column;gap:18px;padding-left:22px;border-left:1px solid var(--line)}
  .ag-rl{font-size:12.5px;color:var(--muted)}
  .ag-pbig{font-size:30px;font-weight:600;line-height:1.15;color:var(--teal-strong);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
  .ag-run{font-size:14px;margin-top:2px}
  .ag-rw{margin-top:6px;font-size:12px;color:var(--warn)}
  .ag-rs{display:flex;flex-direction:column;gap:2px;margin-top:10px;font-size:13px;color:var(--muted)}
  .ag-f{color:var(--crit);font-weight:600}.ag-okt{color:var(--ok);font-weight:600}.ag-estt{width:100%;border-collapse:collapse;font-size:11.5px;margin:4px 0 2px;table-layout:fixed}.ag-estt small.fl{display:block;font-size:10px;font-weight:500}.ag-estt th{text-align:right;font-weight:600;color:var(--muted,#5d6e77);padding:2px 4px;white-space:normal;line-height:1.15;border-bottom:1px solid rgba(0,0,0,.12)}.ag-estt th:first-child,.ag-estt td:first-child{text-align:left}.ag-estt td{text-align:right;padding:3px 4px;border-bottom:1px solid rgba(0,0,0,.06);vertical-align:top;overflow-wrap:anywhere}.ag-estt td small{opacity:.75}.ag-estt tr.f td{color:var(--crit,#b3261e)}.ag-estt td.lv{font-weight:700}.ag-estn{font-size:11px;opacity:.8}.ag-estf{display:flex;flex-direction:column;gap:2px;margin:8px 0 4px;padding:8px 10px;border-radius:8px;background:#fbe9e8;color:#7d1d18;font-size:12.5px}.ag-estf.ok{background:#eaf5ee;color:#1f5c3a}.ag-estf span{font-size:12px}
  .ag-dv{margin:4px 0 0;font-size:13px;color:var(--muted)}.ag-dv b{color:var(--teal-strong);font-weight:600}
  .ag-jan .pc-jb>*{flex-shrink:0}.ag-jan .ag-h3{margin:8px 0 0;font-size:14px;font-weight:600}
  .ag-it td,.ag-it th{font-size:13px;padding-top:7px;padding-bottom:7px}
  .ag-prod{display:flex;flex-direction:column;min-width:220px}.ag-prod b{font-size:12px;color:var(--muted);font-weight:500}.ag-codbt{font:inherit;font-size:12.5px;font-weight:800;color:var(--teal-strong);background:color-mix(in srgb,var(--teal-strong) 9%,transparent);border:0;border-radius:6px;padding:2px 8px;align-self:flex-start;cursor:pointer;margin-bottom:2px}.ag-codbt:hover{background:color-mix(in srgb,var(--teal-strong) 18%,transparent)}.ag-prod span{line-height:1.3}
  .ag-nq{white-space:nowrap;font-variant-numeric:tabular-nums}.ag-qx{display:block;font-size:11px;color:var(--muted)}.ag-nq small{color:var(--muted)}
  .ag-pp{width:66px;height:30px;text-align:right;padding:3px 8px}.ag-pp.vz{border-color:color-mix(in srgb,var(--warn) 60%,transparent)}
  .ag-it .ag-pl{font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums}
  .ag-cpl{display:flex;flex-direction:column}.ag-cpl>div{display:grid;grid-template-columns:90px minmax(0,1fr) auto 100px;gap:12px;padding:8px 2px;border-top:1px solid color-mix(in srgb,var(--line) 60%,transparent);font-size:13px;align-items:center}
  .ag-cpl>div:first-child{border-top:0}.ag-cpl>div>b{font-weight:600}.ag-cpl>div>b:last-child{text-align:right}.ag-q1{color:var(--teal-strong)}
  .ag-hist summary{cursor:pointer;color:var(--muted);font-size:13px}.ag-apg{color:var(--crit)}
  @media (max-width:1100px){.ag-ln{grid-template-columns:104px minmax(0,1fr) 110px 96px;gap:10px}}
  @media (max-width:900px){.ag-jg{grid-template-columns:1fr}.ag-res{position:static;padding-left:0;border-left:0;border-top:1px solid var(--line);padding-top:14px}}
  @media (max-width:760px){.ag-ln{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"pd mid ac" ". qt qt";row-gap:4px}
    .ag-pd{grid-area:pd}.ag-mid{grid-area:mid}.ag-qt{grid-area:qt;text-align:left}.ag-ac{grid-area:ac}
    .ag-cl{white-space:normal;overflow-wrap:anywhere}.ag-q{max-width:none;margin-left:0}.ag-esel{margin-left:0;max-width:none;flex:1 1 100%}.ag-fx{grid-template-columns:repeat(7,92px)}
    .ag-pit th:nth-child(3),.ag-pit td:nth-child(3){display:none}.ag-pit td span{display:block;font-size:12px}
    .ag-cpl>div{grid-template-columns:70px minmax(0,1fr) 90px}.ag-cpl>div>span:nth-of-type(2){display:none}}
  /* 25/11: cartão da carga, situação, capacidade */
  .ag-acts2{align-self:flex-start;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}.ag-acts2 .ag-bt{padding:7px 12px}.ag-impl{font-size:12.5px;color:var(--muted);white-space:nowrap}.ag-impl .lnk{font-size:12.5px;cursor:pointer}
  .ag-hl{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:6px}.ag-hl .ag-alt{display:inline-flex;gap:10px;margin:0}
  .agq-nums{margin-bottom:12px}.agq-nums .pc-nums{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
  .agq-nums .pc-num{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:12px;row-gap:0;align-items:center;padding:9px 14px}
  .agq-nums .pc-num b{grid-row:1/3;grid-column:1;font-size:26px;font-weight:300;line-height:1}.agq-nums .pc-num span{grid-column:2;font-size:13px;font-weight:600}.agq-nums .pc-num small{grid-column:2;font-size:12px}
  @media (max-width:640px){.agq-nums .pc-nums{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .ag-robo{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--muted)}.ag-robo.ok{color:var(--ok)}.ag-robo.warn{color:var(--warn);font-weight:600}.ag-robo.crit{color:var(--crit);font-weight:600}.ag-robol{margin-top:4px}.agq-top{display:flex;justify-content:flex-end;margin:-4px 0 8px}
  .agq-d.sel{background:color-mix(in srgb,var(--teal) 9%,var(--surface));border-color:var(--teal)}.agq-ti{background:var(--surface);border:1px solid var(--line,#D5DEE4);border-radius:12px;padding:12px 14px;margin:-2px 0 14px}.agq-tih{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:8px}.agq-tih>span:first-of-type{color:var(--muted);font-size:13px}.agq-tia{margin-left:auto;display:flex;gap:8px}
  .ag-solj{padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--warn) 10%,transparent);border:1px solid color-mix(in srgb,var(--warn) 40%,transparent);font-size:13px}.ag-solj.ok{background:color-mix(in srgb,var(--ok) 9%,transparent);border-color:color-mix(in srgb,var(--ok) 35%,transparent)}.ag-solj small{display:block;color:var(--muted);margin-top:2px}
  .agq-sem{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin:14px 0}.agq-d{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#D5DEE4);background:var(--surface);color:inherit;font:inherit;text-align:left;cursor:pointer}
  .agq-d:hover{border-color:var(--teal)}.agq-d.hj{box-shadow:inset 0 0 0 2px var(--teal-strong)}.agq-d.ov{border-color:color-mix(in srgb,var(--warn) 55%,transparent)}.agq-dl{font-size:11.5px;font-weight:700;color:var(--muted);letter-spacing:.02em}.agq-d b{font-size:20px;font-weight:400}
  .agq-d small{font-size:12px;color:var(--muted)}.agq-d small.f{color:var(--crit);font-weight:600}.agq-d small.w{color:var(--warn);font-weight:600}.agq-bar{display:block;height:6px;border-radius:9px;background:color-mix(in srgb,var(--muted) 18%,transparent);overflow:hidden}.agq-bar i{display:block;height:100%;border-radius:9px;background:var(--teal)}.agq-d.ov .agq-bar i{background:var(--warn)}
  .agq{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;align-items:start}.agq-col{background:color-mix(in srgb,var(--muted) 10%,var(--ground));border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;min-width:0}
  .agq-coh{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase}.agq-vz{color:var(--muted);font-size:13px;margin:4px 2px}
  .agq-cc{gap:7px}
  .ag-est{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;padding:10px 12px;border-radius:10px;background:var(--teal-wash,#EEF4F6);margin:0 0 10px}.ag-est span{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}.ag-est b{font-size:18px}.ag-est small{flex-basis:100%;color:var(--muted)}
  .ag-nag{border:1px dashed #d9a35c;background:#fff8ee;border-radius:10px;padding:10px 12px;margin:0 0 12px;font-size:13px}.ag-nag b{color:#8a4a08;margin-right:8px}.ag-nag ul{margin:6px 0 0;padding-left:18px}.ag-cd .nag{color:#8a4a08;font-size:10px}:root[data-theme=dark] .ag-nag{background:rgba(217,163,92,.12)}
  .ag-dxl{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px;width:100%}.ag-dxl li{padding:6px 10px;border-radius:8px;background:var(--surface);font-size:13px;line-height:1.4}.ag-dxl small{color:var(--muted)}.ag-dxs{display:inline-block;margin-left:6px;font-size:11px;font-weight:700;padding:1px 8px;border-radius:999px;background:#fdecd6;color:#8a4a08}.ag-dxs.ok{background:#e6f4ea;color:#1d6b3f}.ag-dxs.cz{background:var(--surface-2);color:var(--muted)}
  .ag-onde{margin:8px 0 12px;padding:12px 14px;border:1px solid var(--line);border-left:4px solid var(--teal);border-radius:10px;background:var(--surface);font-size:13.5px}
  .ag-onde ul{margin:6px 0 0;padding-left:18px}.ag-onde li{margin:3px 0}.ag-onde li span{color:var(--muted)}
  .agq-ch2{display:flex;align-items:center;justify-content:space-between;gap:8px}
  .agq-cg{display:inline-flex;align-items:baseline;gap:6px;font-weight:700;font-size:15.5px;color:var(--teal-strong,var(--teal));font-variant-numeric:tabular-nums;letter-spacing:.01em;white-space:nowrap}
  .agq-cg small{font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
  .agq-cg.sem{color:var(--muted);font-weight:600;font-size:13.5px}
  .agq-clis{display:flex;flex-direction:column;gap:2px;min-width:0}
  .agq-cli{font-weight:650;font-size:14px;line-height:1.3;color:var(--ink,inherit);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}
  .agq-clis .agq-cli+.agq-cli{-webkit-line-clamp:1}
  .agq-cli.nl{color:var(--muted);font-weight:500;font-style:italic}
  .agq-mais{font-size:12px;color:var(--muted);font-weight:600}
  .agq-pl{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap}
  .agq-plr{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);padding-top:3px;white-space:nowrap}
  .agq-pds{display:inline-flex;flex-wrap:wrap;gap:4px;min-width:0}
  .agq-pd{display:inline-block;padding:2px 7px;border-radius:6px;background:var(--surface-2,#F2F4F6);border:1px solid var(--line);font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.35}
  .agq-pd.mais{background:transparent;color:var(--muted)}
  .agq-cc .agq-l1{font-size:12px}
  .ag-jcab{border:1px solid var(--line);border-radius:12px;padding:6px 12px 8px;margin:0 0 12px;max-height:210px;overflow:auto;background:var(--surface-2,#F7F8FA)}
  .ag-jcr{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;font-size:10.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);padding:4px 0}
  .ag-jcl{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}
  .ag-jcl b{font-weight:600;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  @media (max-width:640px){.ag-jcr{display:none}.ag-jcl{grid-template-columns:1fr;gap:4px}}
  .agq-c{background:var(--surface);border-radius:12px;padding:11px 13px;display:flex;flex-direction:column;gap:5px;box-shadow:0 1px 2px rgba(20,63,84,.08),0 2px 8px rgba(20,63,84,.05);min-width:0}.agq-c[role=button]{cursor:pointer}.agq-c[role=button]:hover{box-shadow:0 0 0 1px var(--teal),0 2px 8px rgba(20,63,84,.08)}
  .agq-c.warn{box-shadow:inset 3px 0 0 var(--warn),0 1px 2px rgba(20,63,84,.08)}.agq-c.crit{box-shadow:inset 3px 0 0 var(--crit),0 1px 2px rgba(20,63,84,.08)}.agq-c.mn{gap:2px}
  .agq-ch{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}.agq-ch b{font-size:14px}.agq-l1{font-size:13px;overflow-wrap:anywhere}.agq-l2{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
  .agq-s{flex-shrink:0;font-size:11.5px;font-weight:600;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--muted) 14%,transparent);color:var(--muted)}.agq-s.ok{background:color-mix(in srgb,var(--ok) 15%,transparent);color:var(--ok)}.agq-s.c{background:color-mix(in srgb,var(--crit) 13%,transparent);color:var(--crit)}.agq-s.w{background:color-mix(in srgb,var(--warn) 15%,transparent);color:var(--warn)}.agq-s.i{background:color-mix(in srgb,var(--teal) 14%,transparent);color:var(--teal-strong)}
  .agq-sol{font-size:11.5px;color:var(--teal);margin:2px 0 4px}.agq-cf{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:2px}.agq-cf b{font-size:14.5px}.agq-bt{padding:6px 11px!important;min-height:0!important;font-size:13px!important}
  .agq-dh{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-top:4px}.agq-dh.at{color:var(--crit)}.agq-pas{display:flex;flex-wrap:wrap;gap:4px 8px;font-size:12px;color:var(--muted)}.agq-pas .on{color:var(--ok);font-weight:600}.agq-fok{font-size:12px;color:var(--teal-strong);font-weight:600}.agq-mais{align-self:flex-start;font-size:13px}
  .ag-atb.op{display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-width:118px}.ag-opn{font-size:12.5px;font-weight:600;color:var(--ink,inherit)}.ag-opt{font-size:11.5px;color:var(--muted)}.ag-atb.op.ok .ag-opt{color:var(--ok)}.ag-atb.op.f .ag-opt{color:var(--crit);font-weight:600}.ag-atb.op.w .ag-opt{color:var(--warn);font-weight:600}
  @media (max-width:1100px){.agq{grid-template-columns:repeat(2,minmax(0,1fr))}.agq-sem{grid-template-columns:repeat(3,minmax(0,1fr))}}@media (max-width:640px){.agq{grid-template-columns:1fr}.agq-sem{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .ag-fdif{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:-2px 14px 8px;padding:7px 10px;border-radius:8px;border:1px solid color-mix(in srgb,var(--warn) 45%,transparent);background:color-mix(in srgb,var(--warn) 9%,transparent);font-size:12.5px}
  .ag-fdif b{color:var(--warn)}.ag-fdif span{flex:1 1 260px}.ag-fdif small{color:var(--muted)}
  .ag-fls{display:flex;flex-direction:column;gap:8px}.ag-fl{display:grid;grid-template-columns:minmax(140px,190px) 1fr auto auto;gap:8px 14px;align-items:center;padding:10px 12px;border:1px solid var(--line,#dde4e9);border-radius:10px;background:var(--surface)}
  .ag-fln b{display:block}.ag-fln small,.ag-fli small,.ag-flp small{display:block;color:var(--muted);font-size:12px}.ag-fli{font-size:13px}.ag-flp{text-align:right}.ag-fla{display:flex;gap:8px;align-items:center}
  .ag-flc{margin-bottom:2px}.ag-flj{color:var(--teal-strong)!important;font-weight:600}.ag-fl.jt{border-color:color-mix(in srgb,var(--teal) 45%,transparent)}
  .ag-fld{margin-top:10px}.ag-fld summary{cursor:pointer;color:var(--muted);font-size:13px}.ag-fsa summary b{color:var(--teal-strong)}
  @media (max-width:760px){.ag-fl{grid-template-columns:1fr auto}.ag-fli{grid-column:1/-1}.ag-fla{grid-column:1/-1}}
  .ag-foc{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;margin:0 14px 8px;padding:7px 10px;border-radius:10px;background:var(--teal-wash,#EEF4F6);font-size:12.5px;color:var(--ink)}.ag-foc.nada{color:var(--muted);background:transparent;border:1px dashed var(--line)}
  .ag-foc.ok{background:color-mix(in srgb,var(--ok) 14%,var(--surface))}.ag-foc.crit{background:color-mix(in srgb,var(--crit) 14%,var(--surface))}
  .ag-focb{display:inline-block;width:90px;height:6px;border-radius:99px;background:var(--line);overflow:hidden}.ag-focb i{display:block;height:100%;background:var(--teal,#1B5C7A)}.ag-foc.ok .ag-focb i{background:var(--ok)}
  .ag-focw{font-weight:700;color:var(--crit-ink,#A2453D)}.ag-foco{font-weight:700;color:var(--ok-ink,#3F7D5C)}
  .ag-cc{margin-top:12px;border:1px solid var(--line);border-radius:14px;background:var(--surface);overflow:hidden}
  .ag-cc.atr{border-color:color-mix(in srgb,var(--crit) 40%,transparent)}.ag-cc.over{border-color:color-mix(in srgb,var(--warn) 60%,transparent)}
  .ag-cch{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 12px;background:color-mix(in srgb,var(--teal) 5%,transparent)}
  .ag-cco{display:flex;flex-direction:column;align-items:center;gap:0;min-width:34px}.ag-ord{font-size:15px;font-weight:700;color:var(--teal-strong);line-height:1.2}
  .ag-ob{all:unset;cursor:pointer;font-size:10px;line-height:1;color:var(--muted);padding:2px 6px;border-radius:5px}.ag-ob:hover{background:color-mix(in srgb,var(--teal) 12%,transparent)}.ag-ob:disabled{opacity:.25;cursor:default}.ag-ob:focus-visible{outline:2px solid var(--teal)}
  .ag-cct{min-width:0}.ag-cct b{font-weight:600}.ag-cct small{display:block;color:var(--muted);font-size:12.5px;margin-top:1px}
  .ag-ccs{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:2px}.ag-ccs small{font-size:12px;color:var(--muted)}
  .ag-cap{display:block;width:120px;height:4px;border-radius:2px;background:color-mix(in srgb,var(--muted) 15%,transparent);overflow:hidden}.ag-cap>i{display:block;height:100%;background:var(--teal)}.ag-cc.over .ag-cap>i{background:var(--warn)}
  .ag-cce{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-top:1px solid color-mix(in srgb,var(--line) 60%,transparent);font-size:12.5px}.ag-cce .lnk{font-size:12.5px}.ag-cesp{flex:1}
  .ag-et{all:unset;box-sizing:border-box;cursor:pointer;padding:5px 10px;border-radius:999px;border:1px solid var(--line);font-size:12.5px;color:var(--muted)}.ag-et:hover{border-color:var(--teal)}.ag-et:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
  .ag-et.on{border-color:color-mix(in srgb,var(--ok) 50%,transparent);background:color-mix(in srgb,var(--ok) 10%,transparent);color:var(--ok);font-weight:600}
  .ag-et.fim{border-color:color-mix(in srgb,var(--teal) 45%,transparent);color:var(--teal-strong);font-weight:600}
  .ag-cc .ag-ln{margin:0 4px}.ag-cc .ag-ln:last-child{margin-bottom:4px}
  .ag-lm{color:var(--muted)}.ag-fdia{margin:6px 10px 0;font-size:12.5px;color:var(--crit)}.ag-fdia b{font-weight:600}
  .ag-dia.ag-pisca .ag-dh{animation:agpisca 1.6s ease}@keyframes agpisca{0%,60%{background:color-mix(in srgb,var(--teal) 16%,transparent)}100%{background:transparent}}
  /* 02/12/2026 · layout: cartão da carga mais enxuto, empresa colorida, "Ver itens" */
  .ag-emp{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:1px 8px;margin-left:4px;vertical-align:middle}.ag-emp.cf{background:#fdecea;color:#b0322a}.ag-emp.fx{background:#e3f1ea;color:#1f6f43}
  .ag-cc{border-radius:12px;box-shadow:0 1px 2px rgba(22,60,82,.05)}.ag-cc .ag-cch{padding:8px 12px}.ag-cc .ag-cce{padding:6px 12px;gap:6px 8px}.ag-cc .ag-ln{padding:7px 10px}
  .ag-cct b{font-size:15px}.ag-ccs .ag-tp{font-size:16px}
  .ag-itb.ag-bt{padding:4px 11px!important;min-height:0!important;font-size:12.5px!important;font-weight:700}
  .agq-it{font-size:12.5px;font-weight:700;margin-left:auto}.agq-cf .agq-it+.agq-bt{margin-left:6px}
  .ag-mot select.txt{width:100%;max-width:420px;padding:8px 10px;font-size:14px}.ag-rs .ag-itb{margin-left:8px;font-weight:700}
  .ag-fnl{font-size:11.5px;font-weight:600;color:var(--muted);background:color-mix(in srgb,var(--line) 55%,transparent);border-radius:999px;padding:1px 8px;margin-left:4px;vertical-align:middle}
  .ag-fla{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
  /* 02/12/2026 (noite) · "difícil de identificar as informações" na aba Agendados: cliente em destaque no cabeçalho, detalhes em
     linha miúda, Focco numa faixa fina (vermelho só no dia), etapas numeradas, "Ver itens" à vista e o resto em "Mais" */
  .ag-cc .ag-cch{align-items:flex-start;padding:10px 14px}.ag-cct>div:first-child{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ag-cct>div:first-child b{font-size:14px;color:var(--muted);font-weight:700}
  .ag-ccl{font-size:17px;font-weight:800;color:var(--ink,#16323f);line-height:1.25;margin:2px 0 1px;overflow-wrap:anywhere}.ag-ccm{font-size:12px;font-weight:800;color:#1f5f99;background:#e8f0f8;border-radius:999px;padding:1px 8px;vertical-align:middle}
  .ag-ccd{display:block;font-size:12.5px;color:var(--muted)}.ag-ccd b{color:var(--ink,#16323f)}.ag-ccd span{font-weight:700}
  .ag-cc .ag-foc{margin:0 14px 2px;padding:5px 10px;font-size:12.5px;border-radius:8px;gap:8px;min-height:0}.ag-cc .ag-foc .ag-focb{max-width:110px}
  .ag-focw{font-size:12px!important}.ag-focn{font-size:12px;font-weight:700;color:#1f5f99;background:#e8f0f8;border-radius:999px;padding:1px 8px}
  .ag-stp{display:flex;gap:4px;flex-wrap:wrap}.ag-stp .ag-et{display:inline-flex;align-items:center;gap:6px;border-radius:999px}.ag-stp .ag-et i{font-style:normal;font-size:11px;font-weight:800;width:18px;height:18px;border-radius:50%;display:inline-grid;place-items:center;background:color-mix(in srgb,var(--line) 70%,transparent);color:var(--muted)}
  .ag-stp .ag-et.on i{background:#17694a;color:#fff}.ag-stp .ag-et small{font-weight:600;opacity:.8}.ag-stp .ag-et.on{border-color:#17694a;color:#17694a;background:#e9f6ef}
  .ag-mais{position:relative}.ag-mais summary{list-style:none;cursor:pointer;font-weight:700;font-size:13px;padding:5px 10px;border-radius:8px;border:1px solid var(--line);background:var(--card,#fff);color:var(--ink,#16323f)}.ag-mais summary::-webkit-details-marker{display:none}
  .ag-maisl{position:absolute;right:0;top:calc(100% + 4px);z-index:30;min-width:210px;background:var(--card,#fff);border:1px solid var(--line);border-radius:10px;box-shadow:0 8px 24px rgba(22,60,82,.16);padding:4px;display:flex;flex-direction:column}
  .ag-maisl button{font:inherit;font-size:13.5px;text-align:left;background:none;border:0;padding:8px 10px;border-radius:7px;cursor:pointer;color:var(--ink,#16323f)}.ag-maisl button:hover,.ag-maisl button:focus-visible{background:color-mix(in srgb,var(--teal) 8%,transparent)}
  .ag-cc .ag-ln .ag-cl{font-weight:700}.ag-cc .ag-ln{padding:9px 10px}
  /* 02/12/2026 (noite 3) · Do Focco no mesmo desenho do cartão da carga */
  .ag-fl.ag-fl2{display:grid;grid-template-columns:minmax(0,1fr) 130px auto;gap:6px 16px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card,#fff);box-shadow:0 1px 2px rgba(22,60,82,.05)}
  .ag-fls{display:flex;flex-direction:column;gap:10px}.ag-fl2m{min-width:0;display:flex;flex-direction:column;gap:2px}
  .ag-fl2t{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ag-fl2t>b{font-size:14px;color:var(--muted);font-weight:700}.ag-fl2d{font-size:12px;font-weight:700;color:var(--ink,#16323f);background:color-mix(in srgb,var(--line) 55%,transparent);border-radius:999px;padding:1px 8px}
  .ag-fl2s{font-size:12px;font-weight:600;color:var(--muted)}.ag-fl2s.ab{color:#9a5b00;font-weight:700}.ag-fl2x{font-size:13px;font-weight:600;color:var(--muted)}
  .ag-fl2i{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.ag-fl2i span{font-size:12px;border:1px solid var(--line);border-radius:6px;padding:1px 7px;color:var(--muted)}.ag-fl2i span b{color:var(--ink,#16323f)}.ag-fl2i .mais{border-style:dashed}
  .ag-fl2 .ag-flp{text-align:right}.ag-fl2 .ag-fla{display:flex;flex-direction:column;align-items:stretch;gap:6px;min-width:120px}.ag-fl2n{font-size:12.5px;color:var(--muted)!important;text-align:center}
  .ag-dm2{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.ag-dm2 details summary{cursor:pointer;color:var(--teal-strong,#1f5f99);font-weight:700}.ag-dm2 details p{margin:4px 0 0;max-width:90ch}
  @media (max-width:760px){.ag-fl.ag-fl2{grid-template-columns:1fr auto}.ag-fl2 .ag-fla{grid-column:1/-1;flex-direction:row;flex-wrap:wrap}}
  /* 02/12/2026 (noite 4) · "veio assim": nº de carga comprido (2711202616) passava por cima do cliente */
  @media (min-width:1101px){.ag-ln{grid-template-columns:minmax(118px,190px) minmax(0,1fr) 120px 104px}}.ag-pd{min-width:0}.ag-pd b{overflow-wrap:anywhere;line-height:1.2}
  .ag-scl{font-size:14px;font-weight:600;color:var(--muted)}
  @media (min-width:761px) and (max-width:1100px){.ag-ln{grid-template-columns:minmax(104px,170px) minmax(0,1fr) 110px 96px}}
  /* 02/12/2026 (noite 8) · Calendário: calendário mais estreito e painel do dia mais largo; hoje com contorno e dia escolhido
     preenchido; paletes em destaque; cargas com cliente, empresa e Ver itens; abas Cargas | Itens do dia */
  @media (min-width:1101px){.ag-cl2{grid-template-columns:minmax(340px,.8fr) minmax(0,1.2fr)!important}}
  .ag-calg .ag-cd.hj:not(.on){box-shadow:inset 0 0 0 2px var(--teal-strong,#1f5f99)}.ag-calg .ag-cd.on{box-shadow:0 0 0 3px color-mix(in srgb,var(--teal-strong,#1f5f99) 35%,transparent)}
  .ag-calg .ag-cd small.nag{font-size:10.5px;font-weight:800;color:#9a5b00}.ag-leg{font-size:12.5px!important;gap:6px 14px!important}.ag-leg i.l5{background:#f6e7c8}
  .ag-bt2{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.ag-bt2 span{font-size:12.5px;font-weight:700;border:1px solid var(--line);border-radius:6px;padding:1px 7px;color:var(--muted);background:var(--card,#fff)}
  .ag-dtab{display:flex;gap:4px;border-bottom:1px solid var(--line);margin:14px 0 8px}.ag-dtab button{font:inherit;font-size:14.5px;font-weight:700;background:none;border:0;border-bottom:3px solid transparent;padding:8px 12px;cursor:pointer;color:var(--muted)}
  .ag-dtab button[aria-selected=true]{color:var(--ink,#16323f);border-bottom-color:var(--teal-strong,#1f5f99)}.ag-dtab button span{font-size:12px;background:color-mix(in srgb,var(--line) 60%,transparent);border-radius:999px;padding:0 7px;margin-left:4px}
  .ag-dc.ag-dc2{display:grid;grid-template-columns:34px minmax(0,1fr) auto auto;grid-template-areas:none;gap:4px 12px;align-items:center;padding:10px 4px;border-bottom:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
  .ag-dct{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;color:var(--muted);font-weight:700}.ag-dct .ag-stx{font-size:11.5px}
  .ag-dccl{display:block;font-size:15.5px;color:var(--ink,#16323f);line-height:1.25;overflow-wrap:anywhere}.ag-dc2 .ag-dcn small{display:block;font-size:12px;color:var(--muted)}
  .ag-dc2 .ag-dcp{font-weight:800;text-align:right;white-space:nowrap}.ag-dc2 .ag-dcp small{display:block;font-weight:600;font-size:11.5px;color:var(--muted)}
  .ag-dc2>*{grid-area:auto!important}.ag-dc2 .ag-dcn b.ag-dccl{font-weight:800}.ag-dca{display:flex;gap:6px;align-items:center}.ag-dca .ag-bt{padding:5px 11px}
  @media (max-width:760px){.ag-dc.ag-dc2{grid-template-columns:28px minmax(0,1fr) auto}.ag-dc2 .ag-dca{grid-column:2/-1!important}}
  @media (prefers-reduced-motion:reduce){.ag-dia.ag-pisca .ag-dh{animation:none}}
  /* calendário: intensidade, limite, falta, feriado, alvo do arrastar */
  .ag-cd.tem{background:color-mix(in srgb,var(--teal) var(--ag-al,10%),transparent)}
  .ag-cd.over{background:color-mix(in srgb,var(--warn) 26%,transparent)}.ag-cd.over small{color:var(--warn)}
  .ag-cd{position:relative}.ag-cd.fal::after{content:"";position:absolute;top:4px;right:5px;width:6px;height:6px;border-radius:50%;background:var(--crit)}
  .ag-cd.nu:not(.tem) b{opacity:.45}.ag-cd small.fer{color:var(--muted);font-weight:500}
    .ag-leg{display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:11px;color:var(--muted)}.ag-leg span{display:inline-flex;align-items:center;gap:5px}.ag-leg i{width:10px;height:10px;border-radius:3px;display:inline-block}
  .ag-leg .l1{background:color-mix(in srgb,var(--teal) 40%,transparent)}.ag-leg .l2{background:color-mix(in srgb,var(--warn) 30%,transparent)}.ag-leg .l3{background:var(--crit);border-radius:50%;width:7px;height:7px}
  .ag-tfl{font-size:12px;color:var(--warn);font-weight:500}.ag-tfl.c{color:var(--crit)}
  .ag-tb{flex-wrap:wrap;justify-content:flex-start}.ag-tb .ag-bt{padding:6px 10px;font-size:12.5px}
  /* janela: produção, horário, motivo, abas no celular */
  .ag-prq{color:var(--teal-strong)!important}
  .ag-hr{width:130px}.ag-mot{display:flex;flex-direction:column;gap:4px;margin-top:8px;font-size:13px;color:var(--crit)}.ag-mot select{max-width:320px}
  .ag-tabs{display:none}.ag-sec{display:block}
  .ag-chk{display:flex;gap:8px;align-items:center;font-size:13.5px;margin-bottom:6px;cursor:pointer}.ag-chk input{width:18px;height:18px;accent-color:var(--teal-strong)}.ag-ajc small{color:var(--muted);font-size:12px}
  .ag-vt input{height:32px}.ag-vt td.dir input{width:90px;text-align:right}.ag-dvq{width:96px;height:32px;text-align:right}
  .ag-txt{width:100%;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;min-height:220px}
  /* estado vazio */
  .ag-vz{padding:28px 10px;max-width:520px}.ag-vz h3{margin:0 0 10px;font-size:17px;font-weight:600}.ag-vz ol{margin:0 0 16px;padding-left:20px;color:var(--muted);line-height:1.7}.ag-vz ol b{color:var(--text,inherit);font-weight:600}
  /* indicadores */
  .ag-ich{display:flex;align-items:center;gap:6px;margin:4px 0 12px}.ag-ich b{font-size:15px;font-weight:600;min-width:150px;text-align:center}
  .ag-ibs{display:flex;align-items:flex-end;gap:2px;height:110px;margin:16px 0 6px;padding:0 2px}.ag-ib{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:3px}
  .ag-ib i{display:block;width:100%;max-width:18px;background:color-mix(in srgb,var(--teal) 55%,transparent);border-radius:3px 3px 0 0}.ag-ib small{font-size:9px;color:var(--muted)}
  .ag-ig{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin-top:10px}
  /* TV da expedição */
  .ag-xp{max-width:1400px}.ag-xph{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:18px;text-align:left}.ag-xpc{text-align:left;min-width:0}.ag-xpr{display:flex;gap:12px;align-items:center}.ag-xpk{font-size:34px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--teal-strong)}
  .ag-xpl{display:grid;grid-template-columns:60px minmax(0,1fr) auto 190px;gap:18px;align-items:center;padding:16px 18px;margin-bottom:10px;border-radius:16px;background:var(--surface);border:1px solid var(--line)}
  .ag-xpl.atr{border-color:color-mix(in srgb,var(--crit) 50%,transparent)}.ag-xpo{font-size:26px;color:var(--teal-strong)}
  .ag-xpc b{display:block;font-size:20px;font-weight:600}.ag-xpc span{font-size:15px;color:var(--muted)}.ag-xpp{font-size:20px;font-weight:600;color:var(--teal-strong);text-align:right}
  .ag-xps{text-align:center;padding:10px 12px;border-radius:12px;font-weight:600;font-size:16px}.ag-xps.warn{background:color-mix(in srgb,var(--warn) 14%,transparent);color:var(--warn)}.ag-xps.ok{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}.ag-xps.info{background:color-mix(in srgb,var(--teal) 16%,transparent);color:var(--teal-strong)}
  .ag-xpa{font-size:16px;font-weight:500;color:var(--muted);margin:22px 0 0}.ag-xpe{font-size:18px;padding:40px}
  body.tv .ag-xpc b{font-size:26px}body.tv .ag-xpc span{font-size:18px}body.tv .ag-xpp{font-size:26px}body.tv .ag-xps{font-size:20px}
  @media (max-width:760px){.ag-cch{grid-template-columns:auto minmax(0,1fr)}.ag-ccs{grid-column:1/-1;align-items:flex-start;text-align:left}
    .ag-jan .ag-tabs{display:flex;gap:4px;margin:-4px 0 12px;position:sticky;top:0;z-index:2;background:var(--surface);padding:4px 0}.ag-jan .ag-tabs button{all:unset;cursor:pointer;flex:1;text-align:center;padding:8px;border-radius:8px;font-size:13.5px;color:var(--muted)}.ag-jan .ag-tabs button.on{background:color-mix(in srgb,var(--teal) 12%,transparent);color:var(--teal-strong);font-weight:600}
    .ag-jan .ag-sec{display:none}.ag-jan .ag-sec.on{display:block}
    .ag-xpl{grid-template-columns:40px minmax(0,1fr);gap:8px}.ag-xpp,.ag-xps{grid-column:2}.ag-xpp{text-align:left}}
  /* 25/11 (ajuste): aba Calendário — calendário grande à esquerda, painel do dia (carregado × pendente) à direita */
  .ag-full{margin-top:18px}
  .ag-cl2{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(380px,1fr);gap:20px;align-items:start;margin-top:18px}
  .ag-calg{padding:18px;border-radius:18px;position:sticky;top:76px}
  .ag-calg .ag-ch b{font-size:16px}.ag-calg .ag-cg7{gap:4px}
  .ag-calg .ag-cd{min-height:70px;padding:7px 3px 6px;border-radius:12px;gap:3px}.ag-calg .ag-cd b{font-size:14px}.ag-calg .ag-cd small{font-size:13px;font-weight:700}
  .ag-cd.ok{background:color-mix(in srgb,var(--ok) 14%,transparent)}.ag-cd.ok small{color:var(--ok)}
  .ag-cbar{display:block;width:70%;height:3px;border-radius:2px;background:color-mix(in srgb,var(--muted) 18%,transparent);overflow:hidden;margin-top:auto}.ag-cbar>i{display:block;height:100%;background:var(--ok)}
  .ag-cd.on .ag-cbar{background:rgba(255,255,255,.3)}.ag-cd.on .ag-cbar>i{background:#fff}
  .ag-leg .l4{background:color-mix(in srgb,var(--ok) 30%,transparent)}
  .ag-dp{background:var(--surface);border-radius:18px;padding:18px 20px;display:flex;flex-direction:column;gap:14px}
  .ag-dph{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}.ag-dph h2{margin:0;font-size:20px;font-weight:600}.ag-dph h2 span{font-size:14px;font-weight:400;color:var(--muted);margin-left:4px}.ag-dph p{margin:2px 0 0;font-size:13px;color:var(--muted)}
  .ag-dpa{display:flex;gap:6px;flex-wrap:wrap}
  .ag-prog{padding:14px 16px;border-radius:14px;background:color-mix(in srgb,var(--teal) 7%,transparent)}
  .ag-pgl{display:flex;justify-content:space-between;gap:12px}.ag-pgl span{display:block;font-size:12.5px;color:var(--muted)}.ag-pgl b{font-size:22px;font-weight:600;color:var(--teal-strong);font-variant-numeric:tabular-nums;line-height:1.25}.ag-pgl .dir{text-align:right}.ag-pgl .dir b{font-size:17px}
  .ag-pgb{display:block;height:8px;border-radius:4px;background:color-mix(in srgb,var(--muted) 16%,transparent);overflow:hidden;margin:10px 0}.ag-pgb>i{display:block;height:100%;border-radius:4px;background:var(--ok)}
  .ag-pgk{display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;color:var(--muted)}.ag-pgk b{color:var(--text,inherit);font-weight:600}
  .ag-dcs{display:flex;flex-direction:column}
  .ag-dc{display:grid;grid-template-columns:30px minmax(0,1fr) auto auto;grid-template-areas:"o n n n" "o p s b";column-gap:10px;row-gap:4px;align-items:center;padding:10px 2px;border-top:1px solid color-mix(in srgb,var(--line) 60%,transparent)}.ag-dc:first-child{border-top:0}.ag-dc>.ag-dco{grid-area:o;align-self:start;padding-top:2px}.ag-dc>.ag-dcn{grid-area:n}.ag-dc>.ag-dcp{grid-area:p}.ag-dc>.ag-stx{grid-area:s;justify-self:end}.ag-dc>.ag-bt{grid-area:b}
  .ag-dco{color:var(--teal-strong)}.ag-dcn b{font-weight:600;font-size:14px}.ag-dcn small{display:block;font-size:12px;color:var(--muted)}.ag-dcp{font-weight:600;color:var(--teal-strong);font-size:13.5px;white-space:nowrap}
  .ag-dcok{margin:8px 0 0;font-size:12.5px;color:var(--ok)}
  .ag-h3r{display:flex;justify-content:space-between;align-items:center;gap:10px}.ag-h3r .ag-tq{margin:0;max-width:200px}
  .ag-dit{table-layout:fixed;width:100%}.ag-dit th:first-child{width:40%}.ag-dit td{vertical-align:top}.ag-dit td:first-child b{font-weight:600;display:block}.ag-dit td:first-child span{color:var(--muted);display:block;font-size:12px;line-height:1.3}.ag-dit .dir{white-space:normal}.ag-dit td small{display:block;font-size:11px;color:var(--muted)}
  .ag-dit tr.feito td{opacity:.55}.ag-dit .ag-cq{color:var(--ok)}.ag-dit .ag-pq b{color:var(--teal-strong);font-weight:700}
  .ag-dpe summary{cursor:pointer;font-size:13px;color:var(--teal-strong);font-weight:500}.ag-dpe .ag-pit{margin-top:8px}
  /* 25/11 (ajustes): filtro do diário, limpar filtros, transferido */
  .ag-fdb{all:unset;box-sizing:border-box;cursor:pointer;height:38px;display:inline-flex;align-items:center;padding:0 12px;border-radius:999px;border:1px solid var(--line);font-size:13.5px;color:var(--muted);white-space:nowrap}
  .ag-fdb:hover{border-color:var(--teal)}.ag-fdb.on{border-color:var(--teal);background:color-mix(in srgb,var(--teal) 12%,transparent);color:var(--teal-strong);font-weight:600}.ag-fdb:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
  .ag-limpa{font-size:13px;white-space:nowrap}
  .ag-fdx{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline;padding:10px 14px;margin:6px 0 10px;border-radius:12px;background:color-mix(in srgb,var(--ok) 9%,transparent);font-size:13.5px}.ag-fdx.c{background:color-mix(in srgb,var(--crit) 8%,transparent)}.ag-fdx b{font-weight:600}
  .ag-head+.ag-fdx{margin-top:16px}.ag-trb{padding:4px 10px;font-size:12px}
  /* análise com o saldo novo */
  .ag-sn2{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:16px 0 0;padding:12px 16px;border-radius:14px;background:color-mix(in srgb,var(--teal) 10%,transparent);border:1px solid color-mix(in srgb,var(--teal) 30%,transparent);font-size:14px}.ag-sn2 b{font-weight:600}
  .ag-ans{margin-top:14px}.ag-ann{font-size:12px;font-weight:600;color:var(--muted);background:color-mix(in srgb,var(--muted) 12%,transparent);padding:1px 8px;border-radius:999px;margin-left:4px}
  .ag-anl{list-style:none;margin:6px 0 0;padding:0}.ag-anl li{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;padding:7px 0;border-top:1px solid color-mix(in srgb,var(--line) 60%,transparent);font-size:13.5px}.ag-anl li:first-child{border-top:0}
  .ag-anl li>span:last-of-type{margin-left:auto}.ag-and{font-weight:600;min-width:90px}.ag-anok td{opacity:.6}
  /* reagendado */
  .ag-fat{color:#1d5f8a;font-weight:600;background:color-mix(in srgb,#2b7bb9 13%,transparent);padding:0 6px;border-radius:5px;white-space:nowrap}.ag-dc .ag-fat{font-size:12px;padding:2px 8px;border-radius:999px}
  .ag-et.fat.on{border-color:color-mix(in srgb,#2b7bb9 50%,transparent);background:color-mix(in srgb,#2b7bb9 11%,transparent);color:#1d5f8a}.ag-cc.fat{box-shadow:inset 3px 0 0 #2b7bb9}
  [data-theme=dark] .ag-fat,[data-theme=dark] .ag-et.fat.on{color:#8cc4ea}
  .ag-comp{margin:4px 0 14px;border:1px solid color-mix(in srgb,var(--teal) 30%,var(--line));border-radius:12px;background:color-mix(in srgb,var(--teal) 4%,transparent);padding:12px 14px}
  .ag-comp header{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;margin-bottom:8px}.ag-comp h3{margin:0;font-size:15px}.ag-comp header small{color:var(--muted)}
  .ag-cpw{overflow-x:auto}.ag-cpt{width:100%;border-collapse:collapse;font-size:13.5px}.ag-cpt th{font-size:12px;font-weight:600;color:var(--muted);text-align:left;padding:4px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
  .ag-cpt td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top}.ag-cpt tr:last-child td{border-bottom:0}.ag-cpt .dir{text-align:right;white-space:nowrap}
  .ag-cpt td>span{display:block;color:var(--muted);font-size:12.5px}.ag-cpt td small{display:block;color:var(--muted);font-size:12px}.ag-cpt td .lnk{font-size:12px;margin-top:2px}
  .ag-cpdias{display:flex;flex-wrap:wrap;gap:4px}.ag-cpdias span{font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid var(--line);white-space:nowrap}.ag-cpdias span.atr{border-color:color-mix(in srgb,var(--crit) 45%,transparent);color:var(--crit)}
  @media(max-width:760px){.ag-cpt thead{display:none}.ag-cpt tr{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--line)}.ag-cpt td{border:0;padding:2px 0}.ag-cpt td:first-child,.ag-cpt td:nth-child(3){grid-column:1/-1}.ag-cpt .dir{text-align:left}
    .ag-cpt td:nth-child(2)::before{content:'Agendado'}.ag-cpt td:nth-child(4)::before{content:'Faturado'}.ag-cpt td:nth-child(5)::before{content:'Esperando data'}.ag-cpt td:nth-child(6)::before{content:'Estoque'}.ag-cpt td:nth-child(7)::before{content:'Sobra'}.ag-cpt td::before{display:block;font-size:11.5px;color:var(--muted)}}
  .ag-rg{color:#8a5a00;font-weight:600;background:color-mix(in srgb,var(--warn) 14%,transparent);padding:0 6px;border-radius:5px}
  .ag-mot.op{color:var(--muted)}.ag-mt{margin-top:12px}
  @media (max-width:1100px){.ag-cl2{grid-template-columns:1fr}.ag-calg{position:static}}
  @media (max-width:760px){.ag-calg{padding:12px}.ag-calg .ag-cd{min-height:52px}.ag-calg .ag-cd small{font-size:11px}.ag-dc{grid-template-columns:26px minmax(0,1fr) auto;grid-template-areas:"o n n" "o p b" "o s b"}.ag-dc>.ag-stx{justify-self:start}.ag-dit th:first-child{width:36%}}
  /* 25/11 (ajustes, 3ª): barra em duas linhas, filtros compactos, cabeçalho do dia fixo, "Sem carga" com moldura */
  .ag-acts{flex-wrap:wrap;justify-content:flex-end}
  .ag-bar{display:block;margin-bottom:10px}
  .ag-br1{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.ag-br1 .ag-q{flex:1;min-width:220px;max-width:340px;margin-left:auto;height:38px}
  .ag-br2{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent)}
  .ag-brl{font-size:12px;color:var(--muted);margin-right:2px}
  .ag-fs{height:34px;padding:0 30px 0 12px;font-size:13px;max-width:210px;border-radius:999px}.ag-fs.on{border-color:var(--teal);color:var(--teal-strong);font-weight:600;background-color:color-mix(in srgb,var(--teal) 7%,var(--surface))}
  .ag-br2 .ag-fdb{height:34px;font-size:13px}
  .ag-fdt{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;color:var(--muted)}.ag-fdt input{height:34px;width:150px;padding:0 8px}
  .ag-cpb{padding:7px 12px}
  .ag-dm{margin:8px 2px 0}
  .ag-dia{margin-top:26px}.ag-dia:first-child{margin-top:14px}
  .ag-dh{position:sticky;top:64px;z-index:3;background:var(--surface);padding-top:8px}
  .ag-dh h3{font-size:17px}.ag-cpd{font-size:12.5px;margin-right:4px}
  .ag-cgb.sem{margin-top:12px;border:1px dashed var(--line);border-radius:14px;padding:4px 4px 6px}.ag-cgb.sem .ag-cgh{padding:8px 10px 4px}
  .ag-grp{margin-top:6px}
  @media (max-width:760px){.ag-head .ag-acts{width:100%;flex-wrap:wrap}.ag-head .ag-acts>*{flex:1 1 auto;justify-content:center}.ag-br1 .ag-q{max-width:none;margin-left:0}.ag-fs{max-width:none;flex:1 1 140px}.ag-dh{top:56px}.ag-cpb{flex:1 1 100%}}
  
  .ag-psep{margin-right:10px;white-space:nowrap}@media (max-width:760px){.ag-ln .ag-psep{display:none}}.ag-cgs{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
</style>`);

  /* ---------- resumo para o Início do diretor (js/95, 25/11): só leitura, nada grava ---------- */
  const infoDe=x=>({id:x._id,ped:pedList(x).join(', '),cliente:x.cliente||'',data:x.data||'',st:STN[x.status]||x.status||'',val:+x.total||0,carga:x.carga||'',diario:diarioDe(x),transp:x.transp||'',fat:x.fat||null,emp:empTxt(x),reag:reagTxt(x),pal:soma([x]).pal});
  function resumoDir(){ const h=hoje(), sd=A.soDiario; let an=null; A.soDiario=false; try{ an=analise(); }catch(e){} finally{ A.soDiario=sd; }
    const ag=A.abertos.filter(x=>x.status==='agendado'&&x.data), es=A.abertos.filter(x=>x.status==='aguardando'), atr=ag.filter(x=>x.data<h), fat=ag.filter(x=>x.fat);
    const ds=[...new Set(ag.map(x=>x.data))].filter(d=>d>=h).sort().slice(0,6);
    const car=A.fechados.filter(x=>x.status==='carregado'&&(x.carregadoDia||P.hojeStr(new Date(x.carregadoEm||x.fechadoEm||0)))===h);
    return { lido:!!A.lido.a, hoje:h,
      dias:ds.map(d=>{ const xs=ag.filter(x=>x.data===d), r=soma(xs); return {d,n:xs.length,ped:xs.reduce((t,x)=>t+pedList(x).length,0),pal:r.pal,val:r.val,kg:r.kg||0,semMat:xs.filter(x=>{ try{ return faltasDe(x).length>0; }catch(e){ return false; } }).length,fat:xs.filter(x=>x.fat).length}; }),
      atrasados:{n:atr.length,val:soma(atr).val,lista:atr.map(infoDe)},
      faturado:{n:fat.length,val:soma(fat).val,pal:soma(fat).pal,lista:fat.map(infoDe)},
      esperando:{n:es.length,val:soma(es).val,podem:an?an.pode.length:0,lista:es.map(infoDe)},
      carregadosHoje:{n:car.length,val:soma(car).val},
      semMaterial:an?an.cargas.map(c=>Object.assign(infoDe(c.x),{itens:c.f.map(o=>({cod:o.i.cod,desc:o.i.desc||'',un:o.i.un||'',falta:o.r.falta}))})):[],
      produzir:an?an.prodL.slice(0,10).map(p=>({cod:p.cod,desc:p.desc||'',un:p.un||'',falta:p.falta,dia:p.dia,pal:p.pp>0?p.falta/p.pp:null})):[] }; }
  function pedidoDir(n){ n=String(n||'').replace(/\D/g,''); if(!n) return []; return A.abertos.concat(A.fechados).filter(x=>pedList(x).some(p=>String(p).replace(/\D/g,'')===n)).map(x=>Object.assign(infoDe(x),{itens:(x.itens||[]).filter(i=>qtdDe(i)>0).map(i=>({cod:i.cod,desc:i.desc||'',q:qtdDe(i),un:i.un||''})),falta:(()=>{ try{ return x.aberto?faltasDe(x).map(i=>i.cod):[]; }catch(e){ return []; } })()})); }
  function clienteDir(q){ const ps=norm(q).split(/\s+/).filter(w=>w.length>1); if(!ps.length) return []; return A.abertos.filter(x=>{ const t=norm(x.cliente); return ps.every(p=>t.includes(p)); }).map(infoDe); }
  function materialDir(q){ return compDados(q,A.abertos).slice(0,6).map(o=>{ const sd=saldoTotal(o.cod); return {cod:o.cod,desc:o.desc,un:o.un,pp:o.pp,ag:o.ag,es:o.es,fat:o.fat,dias:o.dias,ped:o.ids.size,estoque:sd.fonte?sd.q:null,sobra:sd.fonte?sd.q-o.ag:null}; }); }
  P.agendResumo={ resumo:resumoDir, pedido:pedidoDir, cliente:clienteDir, material:materialDir, lido:()=>!!A.lido.a };
  /* 29/11/2026 (faturamento): Solicitações e Calendário na lateral, como as telas do Diário de bordo; as abas de cima somem no computador */
  /* 03/12/2026 ("o módulo agendamento pode ser só um, com o layout das Solicitações"): o quadro é a tela principal; fica também o Calendário.
     A tela antiga (agendamentos) continua existindo para os atalhos (Avaliar, Abrir) mas sai do menu. */
  const AG_SIDE=[['agsol','Agendamentos'],['agcal','Calendário']];
  function agSide(){ try{ const nl=document.getElementById('navlist'); if(!nl) return; const old=nl.querySelector('.ag-lat'); const b=nl.querySelector('[data-mod="agend"]');
      const vs=AG_SIDE.filter(([v])=>P.viewOk(v)), quer=!!b&&vs.length>1; document.body.classList.toggle('ag-side-on',quer);
      if(!quer){ if(old) old.remove(); return; }
      const h=vs.map(([v,n])=>`<button class="navbtn gxg-si" data-go="${v}"${P.S.view===v?' aria-current="page"':''}><span>${esc(n)}</span></button>`).join('');
      if(old&&old.previousElementSibling===b&&old.__h===h) return; if(old) old.remove(); b.insertAdjacentHTML('afterend',`<div class="gxg-sub ag-lat">${h}</div>`); const nv=b.nextElementSibling; if(nv) nv.__h=h; }catch(e){ console.warn('[agend] lateral',e); } }
  { let _t=0; const ag=()=>{ if(_t) return; _t=setTimeout(()=>{ _t=0; const nl=document.getElementById('navlist'); if(!nl) return; const sub=nl.querySelector('.ag-lat');
      const ok=sub&&[...sub.querySelectorAll('[data-go]')].every(x=>(x.getAttribute('aria-current')==='page')===(x.dataset.go===P.S.view)); if(!ok||!nl.querySelector('[data-mod="agend"]')!==!sub) agSide(); },0); };
    const liga=()=>{ const nl=document.getElementById('navlist'); if(!nl||!window.MutationObserver){ setTimeout(liga,500); return; } new MutationObserver(ag).observe(nl,{childList:true}); ag(); };
    liga(); window.__agSide=ag;
    document.head.insertAdjacentHTML('beforeend','<style id="ag-side-css">@media (min-width:901px){body.ag-side-on nav.tabs[aria-label="Agendamentos"]{display:none}}'
      +'body:not(.tv) #view .ag-head{margin-bottom:10px;align-items:center}body:not(.tv) #view .ag-head h1{font-size:22px;margin:2px 0 0}body:not(.tv) #view .ag-head .ag-hl{margin-top:4px}'
      +'body:not(.tv) #view .ag-sn2{padding:8px 12px!important;margin:0 0 12px!important;font-size:13.5px}body:not(.tv) #view .ag-sn2 .btn{min-height:34px;padding:6px 14px}'
      +'body:not(.tv) #view .ag-kpis{margin-bottom:12px}body:not(.tv) #view .ag-kpi{padding:10px 14px!important}'
      /* 29/11 21h26 ("esse espaço está muito grande, enxuga"): faixa do saldo numa linha fina, solicitações em avaliação compactas, sem os vãos */
      +'body:not(.tv) #view .ag-head{margin-bottom:0!important}body:not(.tv) #view .ag-impl{font-size:12px;opacity:.7}'
      +'body:not(.tv) #view .ag-sn2{padding:4px 6px 4px 12px!important;margin:-8px 0 -6px!important;border-radius:10px;font-size:13px;gap:8px}'
      +'body:not(.tv) #view .ag-sn2 .btn{min-height:28px!important;height:28px;padding:0 12px!important;font-size:12.5px;border-radius:8px}'
      +'body:not(.tv) #view .ag-main.ag-full{margin-top:0!important}'
      +'body:not(.tv) #view .ag-main .bd-fx{padding:8px 14px!important;margin-bottom:10px!important;border-width:1px!important}'
      +'body:not(.tv) #view .ag-main .bd-fxh{margin-bottom:2px;font-size:13.5px}'
      +'body:not(.tv) #view .ag-main .bd-fxi{padding:5px 0;gap:8px}'
      +'body:not(.tv) #view .ag-main .bd-fxi .bd-avl{padding:4px 10px;font-size:12.5px;margin:0}'
      +'@media (min-width:900px){body:not(.tv) #view .ag-main .bd-fxi{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)!important}}'
      +'.ag-fbx{display:grid;gap:3px;padding:8px 10px;margin-bottom:10px;border:1px solid var(--line);border-radius:10px;font-size:12px;color:var(--muted)}.ag-fbx b{color:var(--ink);font-size:12.5px}.ag-fbx.w{border-color:color-mix(in srgb,var(--warn) 45%,var(--line));background:color-mix(in srgb,var(--warn) 6%,var(--surface))}'
      +'.ag-vnv{font-size:12.5px;color:var(--warn-ink,var(--warn))}.ag-dxp{display:block;margin-top:2px;color:var(--muted)}.ag-vc{margin-top:6px}.agq-cf{flex-wrap:wrap;gap:6px}</style>'); }
  const comAgSide=f=>function(){ const h=f.apply(this,arguments); try{ window.__agSide&&window.__agSide(); }catch(e){} return h; };
  P.registrarModulo({ id:'agend', nome:'Agendamentos', ic:'agendar',
    telas:{ agsol:{ nome:'Agendamentos', mob:'Agendamentos', render:comAgSide(()=>P.bordoSol?P.bordoSol():'<section class="card"><div class="empty">Carregando…</div></section>') }, agcal:{ nome:'Calendário', mob:'Calendário', render:comAgSide(vCal) }, agendamentos:{ nome:'Lista de agendamentos', mob:'Lista', render:comAgSide(vTela) } },
    iniciar:carregar });
})();
