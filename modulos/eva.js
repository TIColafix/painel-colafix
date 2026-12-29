/* ===================== EVA NO PAINEL (28/11/2026) =====================
   Pedido: "implantar a EVA no painel para os usuários" (escolha: "as duas: começar sem IA").
   - Botão "EVA" em todos os logins com menu (não aparece nas TVs, totens, postos e apps de tela inteira).
   - Ouve pela voz do navegador (Chrome/Edge: toque no microfone e fale), ou escreve.
   - Responde com os números que ESTE login já tem carregados, pelo mesmo motor do "Pergunte ao painel"
     da diretoria (Painel.diretor.responder, js/95). Sem servidor e sem custo.
   - Fala a resposta com voz feminina do aparelho (pode desligar a voz).
   - Só mostra assunto de tela que o login pode abrir (resposta com `go` fora do viewOk vira "não liberado").
   - IA depois: com config/geral.eva.iaUrl preenchido (servidor próprio, ex.: Cloud Function com a chave da
     Anthropic), a pergunta que o painel não entende vai para lá com o login da pessoa (Bearer idToken).
     Sem iaUrl, nada sai do navegador.
   - Desligar para todos: config/geral.eva.desligada = true. Por aparelho: o "×" do painel some com o botão
     só nesta sessão. Prefixo `eva-`. */
(function(){
  const P=window.Painel; if(!P) return;
  const esc=t=>{ try{ return P.esc(t); }catch(e){ return String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); } };
  const E={ab:false,msgs:[],ouvindo:false,rec:null,falando:false,fechadaSessao:false,saudou:false};
  const LS='colafix.eva.voz';
  const vozLigada=()=>{ try{ return localStorage.getItem(LS)!=='0'; }catch(e){ return true; } };
  const cfg=()=>{ try{ return (P.S.cfg&&P.S.cfg.eva)||{}; }catch(e){ return {}; } };
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  /* sugestões e assuntos só do que o login enxerga (29/11/2026) */
  const SUG_T=[['Como está a produção hoje?',['programacao','prodpainel','gxprod','gxinicio'],'a produção'],['Tem linha parada?',['paradas','prodpainel','gxpar','gxinicio'],'as paradas'],
    ['Chamados abertos',['manch','manpainel','gxch'],'os chamados'],['Cargas de amanhã',['agendamentos','bordo'],'as cargas'],['Nível dos silos',['geral','silos','silosver'],'os silos'],
    ['Ordens atrasadas',['programacao','calendario'],''],['Quem faltou hoje?',['gxpres','rhpres'],'quem veio e quem faltou'],['Previsão de venda de um item',['anlest','anlcom'],'o estoque e a previsão de cada item'],
    ['Férias vencendo',['rhferias'],''],['Fila do almoxarifado',['dbfila','diario'],'os ranchos']];
  const okT=ts=>{ try{ return P.dono()||ts.some(t=>P.viewOk(t)); }catch(e){ return false; } };
  function sugs(){ const xs=SUG_T.filter(x=>okT(x[1])).map(x=>x[0]); if(xs.length<6){ const g=[...GUIA.matchAll(/^### ([^{\n]+)\{([^}]+)\}/gm)].filter(m=>okT(m[2].split('|'))).map(m=>'Como funciona '+m[1].trim().replace(/^RH · /,'')+'?'); xs.push(...g.slice(0,6-xs.length)); }
    if(!xs.length) xs.push('Como funciona o modo treinamento?'); return xs.slice(0,6); }
  function assuntos(){ const a=SUG_T.filter(x=>x[2]&&okT(x[1])).map(x=>x[2]); const f=a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:a[0]||''; return f?'Posso dizer como estão '+f+', e':'Posso'; }
  const SUG={map:f=>sugs().map(f)};

  /* ---------- onde a EVA não aparece ---------- */
  function pode(){ const S=P.S, b=document.body; if(!S||!S.uid||!S.acs) return false; if(cfg().desligada||E.fechadaSessao) return false;
    if(/[?&](tela|janela|totem|linhas)=/.test(location.search)) return false;
    try{ if(navigator.webdriver&&!window.__evaTeste) return false; }catch(e){} /* testes automáticos: o botão flutuante não atrapalha os cliques (teste-eva liga) */
    if(b.classList.contains('tv')||b.classList.contains('jan-solo')||b.classList.contains('cv-solo')||b.classList.contains('inv-solo')||b.classList.contains('bd-tvon')||b.classList.contains('tt-on')||b.classList.contains('po-on')) return false;
    if(S.view==='mantotem'||S.view==='bdsep'||b.classList.contains('psep-on')) return false; /* 10/12: o tablet da separação não tem EVA */
    try{ if(!P.dono()&&['consulta','comgestor'].includes((S.acs.doc||{}).perfil)) return false; /* 29/12: "sem a EVA pra ele" (gestor comercial) */ }catch(e){} /* 14/12: "pode tirar a EVA" do login do Fernando (cargo Silos e calendário, só consulta) */
    return true; }
  const nome=()=>{ try{ const n=(P.nomeDe&&P.nomeDe(P.S.uid))||(P.S.nomes&&P.S.nomes[P.S.uid])||''; return String(n).trim().split(/\s+/)[0]||''; }catch(e){ return ''; } };
  const saud=()=>{ const h=new Date().getHours(); return h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'; };

  /* ---------- voz ---------- */
  let vozEscolhida=null;
  function voz(){ if(vozEscolhida) return vozEscolhida; const vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[]; const pt=vs.filter(v=>/^pt(-|_)BR/i.test(v.lang)||/portugu/i.test(v.name));
    let esc0=''; try{ esc0=localStorage.getItem('colafix.eva.vozNome')||''; }catch(e){} const fixa=esc0&&pt.find(v=>v.name===esc0); if(fixa) return (vozEscolhida=fixa);
    /* as naturais (Edge: "Online (Natural)") e a do Google soam como gente; a "Microsoft Maria" do Windows é a robótica: fica por último */
    const nota=v=>{ const n=v.name; return (/natural|neural|online/i.test(n)?100:0)+(/google/i.test(n)?60:0)+(/francisca|thalita|luciana|vit[oó]ria|fernanda|raquel|leila|camila|brenda|elza|giovanna|yara|manuela/i.test(n)?25:0)+(/^pt-BR$/i.test(v.lang)?5:0)-(/maria|daniel|desktop/i.test(n)?40:0)-(v.localService===false?0:2); };
    vozEscolhida=pt.slice().sort((a,b)=>nota(b)-nota(a))[0]||null; return vozEscolhida; }
  function vozes(){ const vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[]; return vs.filter(v=>/^pt(-|_)BR/i.test(v.lang)||/portugu/i.test(v.name)); }
  /* texto para falar: sem símbolos e abreviações que a voz lê de um jeito estranho */
  function praFalar(t){ return String(t).replace(/\s+·\s+/g,'. ').replace(/×/g,' por ').replace(/\bsc\b/gi,'sacos').replace(/\bpal\./gi,'paletes').replace(/\bt\b(?=[\s.,;]|$)/g,'toneladas').replace(/\bmin\b/g,'minutos').replace(/\bh\b(?=[\s.,;]|$)/g,'horas').replace(/(\d)\.(\d{3})\b/g,'$1$2').replace(/[()]/g,', ').replace(/\s*[—–]\s*/g,', ').replace(/\s{2,}/g,' ').trim(); }
  if(window.speechSynthesis) try{ speechSynthesis.onvoiceschanged=()=>{ vozEscolhida=null; }; }catch(e){}
  function falar(txt){ if(!vozLigada()||!window.speechSynthesis||!txt) return; try{ speechSynthesis.cancel();
    /* uma frase por vez: soa mais natural e o Chrome não corta falas longas */
    const fr=(praFalar(txt).slice(0,700).match(/[^.!?;]+[.!?;]*/g)||[]).map(x=>x.trim()).filter(Boolean); if(!fr.length) return; const v=voz();
    fr.forEach((f,i)=>{ const u=new SpeechSynthesisUtterance(f); u.lang='pt-BR'; if(v) u.voice=v; u.rate=v&&/natural|online|google/i.test(v.name)?1:0.95; u.pitch=1.05;
      if(i===0) u.onstart=()=>{ E.falando=true; marca(); }; if(i===fr.length-1) u.onend=()=>{ E.falando=false; marca(); }; u.onerror=()=>{ E.falando=false; marca(); }; speechSynthesis.speak(u); }); }catch(e){} }
  function calar(){ try{ window.speechSynthesis&&speechSynthesis.cancel(); }catch(e){} E.falando=false; }

  /* ---------- ouvir ---------- */
  function ouvir(){ if(!SR){ P.toast('Este navegador não ouve pela voz. Use o Chrome ou o Edge, ou escreva a pergunta.'); return; }
    if(E.ouvindo){ try{ E.rec&&E.rec.stop(); }catch(e){} return; }
    calar(); vigiaPara(); const r=new SR(); E.rec=r; r.lang='pt-BR'; r.interimResults=true; r.maxAlternatives=1; let final='';
    r.onresult=ev=>{ let t=''; for(let i=ev.resultIndex;i<ev.results.length;i++){ const x=ev.results[i]; if(x.isFinal) final+=x[0].transcript; else t+=x[0].transcript; } const inp=document.getElementById('eva-q'); if(inp) inp.value=(final+t).trim(); };
    r.onerror=ev=>{ E.ouvindo=false; marca(); if(ev.error==='not-allowed'||ev.error==='service-not-allowed') P.toast('O navegador não deixou usar o microfone. Libere o microfone para o painel e tente de novo.'); else if(ev.error!=='no-speech'&&ev.error!=='aborted') P.toast('Não consegui ouvir. Tente de novo ou escreva.'); };
    r.onend=()=>{ E.ouvindo=false; marca(); const q=final.trim(); if(q) perguntar(q,'voz'); setTimeout(vigiaLiga,800); };
    try{ r.start(); E.ouvindo=true; marca(); }catch(e){ E.ouvindo=false; marca(); } }

  /* ---------- conhecimento: produtos (público) e equipe/processos (só no banco, config/eva) ---------- */
  const PRODUTOS_PADRAO=`# Colafix — produtos para construção civil
Colafix: fabricante de materiais de construção em Cachoeirinha/RS (argamassas, rejuntes e produtos especiais). Catálogo oficial: colafix.com/produtos.
## Argamassas e assentamento
- AC-I – Argamassa Colante
- AC-II – Argamassa Colante
- Supercola AC-III Branco
- Supercola AC-III Cinza
- Grandes Formatos – AC-III-E
- Porcelanato Interno Branco
- Porcelanato Interno Cinza
- Argamassa Múltiplo Uso
- Argamassa Autonivelante
- Super Chapisco
- Secagem Rápida
## Revestimentos e acabamento
- Base Coat Flex
- Skin Coat Ultra Flex
- Massa Lisa
- Massa Niveladora
- Primer
- Nivelamais
## Impermeabilização
- ColafixTop
- ColafixTop Flex
- Imper Parede
- Manta Líquida
## Rejuntes
- Rejunte Acrílico
- Rejunte Flexível
- Rejunte Siliconizado
## Produtos especiais
- Refrafix
- Cola Vinílica`;
  /* como usar o painel, módulo por módulo (público: é sobre o próprio painel). {telas} = só aparece para quem abre uma delas */
  const GUIA=`# Como usar o painel
### Meu dia {meudia}
- É a primeira tela do dia: avisos, as coisas que mais importam hoje e a rotina (silos, produção, ranchos, folhas).
- O que está pendente fica em amarelo; o que precisa de atenção, em vermelho. Toque no cartão para ir direto.
- Personalizar, no alto, escolhe quais quadros aparecem e a ordem.
### Programação {programacao}
- Lista as ordens de produção por dia e linha. Filtre por linha, período, rancho, família ou busque pelo número da ordem.
- Nova ordem cria uma ordem; Lançar apontamento registra o que foi produzido em várias ordens de uma vez.
- Em cada ordem: mudar a data, prioridade, Folha (folha do operador) e Rancho (anexar e mandar para o almoxarifado).
### Calendário {calendario}
- Mostra a semana de cada linha. Arraste as ordens para mudar a ordem ou o dia.
- Sugerir sequência junta os itens da mesma família para ter menos trocas de produto.
### Conferir apontamentos {apconf}
- O que o operador apontou no posto chega aqui antes de valer. Confira a quantidade e toque em Confirmar, ou Recusar.
### Ranchos e fila do almoxarifado {dbfila|diario}
- A fila mostra os ranchos do dia da entrega: separar, conferir e entregar na linha.
- No celular do almox: leia a folha (QR), confira item por item com OK e depois o crachá de quem recebe.
### Silos {geral|silos}
- Nova medição registra o nível medido dos silos; a medição acerta o saldo e os apontamentos descontam a partir dela.
- Receber no silo registra a nota de areia ou cimento que chegou (dá para dividir entre silos).
### Manutenção {manch|manpainel}
- Chamados: abra um chamado com a linha, a máquina e o problema; o técnico começa e termina pelo computador da manutenção.
- Preventivas e Plano preventivo: o calendário das preventivas e o checklist de cada roteiro.
- Pedidos de peça: o que os técnicos pediram; o gestor manda para o compras.
### Agendamentos {agendamentos}
- A carga montada no Focco chega sozinha em Para decidir. Toque em Analisar, escolha o dia e salve: o representante é avisado.
- O Quadro mostra o que está para decidir, agendado, na expedição e carregado hoje, e os paletes de cada dia.
- Separação do dia (PDF) e Planilha (Excel) saem pelos botões do dia e da lista.
### Diário de bordo da expedição {bordo}
- A portaria registra a chegada do caminhão (placa, motorista, pedidos). O escritório marca Mix, Faturado, Carregado e Finalizado.
- Chamar motorista mostra ENTRADA LIBERADA na TV dos motoristas.
### RH · Funcionários {rhfunc}
- Nova admissão cadastra a pessoa; Novo desligamento registra a saída. Tocar no nome abre a ficha ao lado.
- Filtros mostram quem está em experiência, de férias, PJ ou com pendência no cadastro.
### RH · Férias e prazos {rhferias|rhprazos}
- Mostra o período de cada pessoa e até quando dar as férias. Marcar férias e Gerar aviso estão na própria linha.
- Experiência 45 + 45, troca dos PJ e exames ficam nas outras abas.
### RH · Fichas do mês {rhfichas}
- Imprimir as fichas de EPI e uniforme do mês; marcar impressas e assinadas.
### RH · Almoço e café {rhalmoco}
- Importe o CSV do Face ID (ou o robô importa sozinho). Por dia: quem almoçou e quem não; a folha de assinatura sai daqui.
### Pagamento dos PJ {rhpjpag}
- Confira as horas de cada PJ, feche o valor, peça a nota (link ou Conectwork) e marque pago.
### Inventário {inventario}
- Contagem do dia: conte o que está no lugar; a diferença com o Focco vai para o PCP fechar.
### Análise PCP {anlest|anlbase}
- O que precisa produzir: itens que acabam hoje ou nesta semana. Importar dados atualiza o saldo, perfil e extrato do Focco.
### Telas de TV {tvapres}
- Escolha as telas e o tempo de cada uma e toque em começar; a TV passa sozinha.
### Frota {frota}
- Abastecimentos, tanque de diesel, caminhões e manutenções da frota, com relatórios em PDF e Excel.
### Pedir ajuste
- O botão Pedir ajuste, no alto, manda um pedido de melhoria com a foto da tela. Em Meus pedidos você acompanha.
### Modo treinamento
- No menu do seu nome, Modo treinamento: dá para praticar à vontade, nada é gravado de verdade. O Fix ensina passo a passo.
### Personalizar o visual
- No menu do seu nome, Personalizar o visual: cor, fundo, tema claro ou escuro, letra e tamanho do texto.`;
  const K={carregado:false,docs:{},em:null};
  async function carregaK(forca){ if(K.carregado&&!forca) return; K.carregado=true; try{ const d=await P.db().doc('config/eva').get(); const x=d&&d.exists?d.data():{}; K.docs=(x&&x.docs)||{}; K.em=x&&x.em; }catch(e){ K.docs={}; } }
  const N=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const PARADA=new Set('a o as os de da do das dos e em no na nos nas um uma uns umas para pra por com que qual quais quem como onde quando eu voce me te se ser e ta esta estao isso isto esse essa aquele aquela faz fazer feito sobre la aqui eva sabe saber diga dizer fala falar pode poderia quero queria me tem tenho vai cuida responsavel colafix fixcol produto produtos empresa voces tem temos fabrica funciona funcionamento modulo modulos tela usar uso painel ensina ensinar explica explicar mim gente onde fica vejo ver eu'.split(' '));
  const raiz=w=>w.length>=6?w.slice(0,5):w;
  const toks=t=>N(t).replace(/[^a-z0-9]+/g,' ').split(' ').filter(w=>w&&!PARADA.has(w)&&(w.length>2||/\d/.test(w)));
  /* parte o texto em trechos (cada item com o título da seção), para achar o que responde */
  function trechos(txt,fonte){ const out=[]; let h1='',h2='',sec=null;
    String(txt||'').split(/\r?\n/).forEach(l=>{ const t=l.trim(); if(!t) return; let m;
      if((m=/^#{1,2}\s+(.*)/.exec(t))&&!/^###/.test(t)){ h1=m[1]; h2=''; sec={tit:h1,linhas:[],fonte}; out.push(sec); return; }
      if((m=/^###\s+(.*)/.exec(t))){ let tit=m[1], tl=null; const tg=/\s*\{([a-z0-9|]+)\}\s*$/.exec(tit); if(tg){ tl=tg[1].split('|'); tit=tit.slice(0,tg.index).trim(); } h2=tit; sec={tit:h2,pai:h1,linhas:[],fonte,telas:tl}; out.push(sec); return; }
      if(!sec){ sec={tit:'',linhas:[],fonte}; out.push(sec); } sec.linhas.push(t.replace(/^[-*]\s+|^\d+\.\s+/,'').replace(/\*\*/g,'')); });
    return out; }
  const USO=/\b(usar|uso|ensina|ensinar|tela|modulo|painel|botao|onde fica|como eu|no painel|aprender)\b/;
  function buscaK(q){ const qs=toks(q); if(!qs.length) return null; const qr=qs.map(raiz);
    const docs=[['painel',GUIA],['equipe',K.docs.equipe&&K.docs.equipe.txt],['produtos',(K.docs.produtos&&K.docs.produtos.txt)||PRODUTOS_PADRAO]];
    const podeT=sec=>{ if(!sec.telas) return true; try{ if(P.dono()) return true; }catch(e){} return sec.telas.some(vOk); };
    let best=null;
    docs.forEach(([f,txt])=>{ if(!txt) return; trechos(txt,f).forEach(sec=>{ if(!podeT(sec)) return; const tt=N(sec.tit+' '+(sec.pai||'')), corpo=N(sec.linhas.join(' '));
      let sc=0; qr.forEach(w=>{ if(tt.includes(w)) sc+=3; else if(corpo.includes(w)) sc+=1; });
      /* 30/11/2026 · "Como funciona Agendamentos?" (a sugestão da própria EVA) caía em "Cargas de hoje": o nome exato da seção vale muito mais */
      const alvo=N(String(q).replace(/^\s*(como\s+(funciona|funcionam|uso|usar)|o\s+que\s+e|para\s+que\s+serve|me\s+explica|explica)\s+(?:(?:o|a|os|as)\s+)?/i,'').replace(/[?!.]+$/,'')), ti=N(sec.tit.replace(/^RH · /,''));
      if(alvo&&ti&&(alvo===ti||alvo===N(sec.tit))) sc+=20; else if(alvo&&ti&&alvo.length>3&&(ti.startsWith(alvo)||alvo.startsWith(ti))) sc+=8;
      const linhaBoa=sec.linhas.map(l=>{ const n=N(l); return {l,sc:qr.filter(w=>n.includes(w)).length}; }).sort((a,b)=>b.sc-a.sc)[0];
      if(linhaBoa&&linhaBoa.sc>=2) sc+=linhaBoa.sc;
      if(f==='painel') sc+=USO.test(N(q))?2:-1; /* pergunta de processo da empresa: o texto da equipe vem antes do guia do painel */
      if(sc>(best?best.sc:0)) best={sc,sec,linha:linhaBoa}; }); });
    if(!best||best.sc<3) return null;
    const sec=best.sec, foco=best.linha&&best.linha.sc>=2&&!qr.some(w=>N(sec.tit).includes(w))?best.linha.l:null;
    const linhas=foco?[foco]:sec.linhas.slice(0,8);
    const go=sec.telas?(sec.telas.find(vOk)||sec.telas[0]):null;
    return {t:sec.tit||'O que sei sobre isso',s:linhas[0]||'',go,goTxt:go?'Abrir '+sec.tit.replace(/^RH · /,''):'',rows:linhas.slice(foco?1:1).map(l=>[l]),c:'neu',fonte:sec.fonte,
      fala:[sec.tit,linhas[0]].filter(Boolean).join('. ').replace(/[*_`#]/g,'').slice(0,320),
      nota:sec.fonte==='produtos'?'Dados técnicos (consumo, tempo em aberto, cura) ficam na ficha técnica do produto.':sec.fonte==='painel'?'Para praticar sem gravar nada, use o Modo treinamento (menu do seu nome).':''}; }
  const INTENCAO=/\b(quem (cuida|faz|e responsavel|responde|lidera|trata)|o que (o|a) \w+ faz|como (se )?(faz|fazer|funciona|e feito|lanca|implanta|cancela)|processo|programa|tela do focco|codigo do programa|organograma|responde a|setor de|catalogo|que produtos|quais produtos|linha de produtos|produtos da colafix|o que e o|o que e a|para que serve|ensina|ensinar|me explica|explica|como (eu )?(uso|usar|abro|abrir|lanco|lancar|registro|registrar|cadastro|cadastrar|imprimo|imprimir|mando|mandar|marco|marcar|confiro|conferir|vejo|ver)|onde fica|onde vejo|modulo|tela de)\b/;

  /* ---------- chamar pelo nome: fica atenta e só responde quando ouve "EVA" (por aparelho, só no Chrome/Edge) ---------- */
  const LSV='colafix.eva.vigia';
  const vigiaLigada=()=>{ try{ return localStorage.getItem(LSV)==='1'; }catch(e){ return false; } };
  const V={rec:null,ativo:false};
  const NOME_RE=/\b(eva|eba|elva|heva|e va)\b/;
  function vigiaPara(){ V.ativo=false; try{ V.rec&&V.rec.abort(); }catch(e){} V.rec=null; marcaBt(); }
  function vigiaLiga(){ if(!SR||!vigiaLigada()||V.ativo||E.ouvindo||!pode()||document.visibilityState!=='visible') return;
    const r=new SR(); V.rec=r; r.lang='pt-BR'; r.continuous=true; r.interimResults=false;
    r.onresult=ev=>{ for(let i=ev.resultIndex;i<ev.results.length;i++){ if(!ev.results[i].isFinal) continue; const t=ev.results[i][0].transcript, n=N(t), m=NOME_RE.exec(n); if(!m) continue;
        const resto=t.slice(Math.min(t.length,(n.indexOf(m[0])+m[0].length))).replace(/^[\s,.!?:]+/,'').trim();
        if(!E.ab){ E.ab=true; desenha(); }
        if(resto.length>2) perguntar(resto,'nome'); else { E.saudou=true; falar('Pois não'+(nome()?', '+nome():'')+'?'); } } };
    r.onerror=ev=>{ if(ev.error==='not-allowed'||ev.error==='service-not-allowed'){ try{ localStorage.setItem(LSV,'0'); }catch(e){} P.toast('O navegador não deixou usar o microfone; "Chamar pelo nome" foi desligado.'); } };
    r.onend=()=>{ V.ativo=false; V.rec=null; marcaBt(); setTimeout(vigiaLiga,600); };
    try{ r.start(); V.ativo=true; marcaBt(); }catch(e){ V.ativo=false; } }
  function marcaBt(){ const b=document.getElementById('eva-bt'); if(b) b.classList.toggle('vigia',V.ativo); }
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') vigiaLiga(); else vigiaPara(); });

  /* ---------- responder ---------- */
  /* a resposta aponta para uma tela do gestor; quem não é gestor pode ver o mesmo assunto pela tela do módulo dele */
  const ALT={gxprod:['prodpainel','programacao','tvnprod'],gxdia:['prodind','prodpainel','programacao'],gxmes:['prodind','prodpainel'],gxpar:['paradas','prodpainel'],
    gxch:['manpainel','manch','mantotem'],gxpec:['manpecas','manpainel'],gxcal:['manprev','manplano'],agcal:['agendamentos'],silos:['silosver','geral'],
    gxpres:['rhpres'],gxhe:['rhfech'],gxseg:[],gxacoes:[],anlcom:[]};
  const vOk=t=>{ try{ return P.viewOk(t); }catch(e){ return false; } };
  function destino(r){ if(!r||!r.go) return ''; let d=false; try{ d=P.dono(); }catch(e){} if(d||vOk(r.go)) return r.go; return (ALT[r.go]||[]).find(vOk)||null; }
  function liberado(r){ return !r||!r.go||destino(r)!==null; }
  function local(q){ let r=null; try{ r=P.diretor&&P.diretor.responder?P.diretor.responder(q):null; }catch(e){ console.warn('[eva]',e); r={t:'Não consegui responder agora',s:'Algum dado ainda está carregando. Tente de novo em alguns segundos.',c:'neu'}; }
    if(!r) r={t:'Não entendi a pergunta',s:'Pergunte sobre produção, linhas, paradas, chamados, cargas, silos, estoque de um item ou o número de um pedido.',naoEntendi:true,c:'neu'};
    if(!liberado(r)) r={t:'Esse assunto não está liberado no seu login',s:'Peça para quem administra o painel, se precisar.',c:'neu'};
    if(r.pessoas&&!(P.dono()||P.viewOk('gxpres')||P.viewOk('rhpres'))) r={t:'Esse assunto não está liberado no seu login',s:'Dados de pessoas ficam com o RH e o gestor.',c:'neu'};
    return r; }
  async function ia(q){ const u=cfg().iaUrl; if(!u) return null;
    let tok=''; try{ const a=window.firebase&&firebase.auth&&firebase.auth(); if(a&&a.currentUser&&a.currentUser.getIdToken) tok=await a.currentUser.getIdToken(); }catch(e){}
    const ct=new AbortController(), tm=setTimeout(()=>ct.abort(),25000);
    try{ const resp=await fetch(u,{method:'POST',signal:ct.signal,headers:{'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:JSON.stringify({pergunta:q,nome:nome(),tela:P.S.view})});
      if(!resp.ok) return null; const d=await resp.json(); return d&&d.resposta?{t:String(d.resposta),s:'',c:'neu',ia:true}:null; }
    catch(e){ return null; } finally{ clearTimeout(tm); } }
  const ENCERRAR=/\bencerr(ar|a|e)\s+(as\s+)?atividades\b/;
  async function perguntar(q,origem){ q=String(q||'').trim(); if(!q) return;
    if(ENCERRAR.test(N(q))){ E.msgs=[]; falar('Certo, encerrado. Continuo por aqui; é só me chamar pelo nome.'); setTimeout(fechar,50); return; }
    E.msgs.push({eu:true,txt:q}); E.msgs=E.msgs.slice(-14); E.pensando=true; desenha();
    if(/de um item$/i.test(q.replace(/[?!.]/g,'').trim())){ E.pensando=false; const r={t:'Qual item?',s:'Escreva o código, por exemplo: "previsão de venda do AC0005" ou "estoque do IP0001".',c:'neu'}; E.msgs.push({r}); desenha(); falar(r.t+' '+r.s); setTimeout(()=>{ const i=document.getElementById('eva-q'); if(i){ i.value='previsão de venda do '; i.focus(); } },50); return; }
    await carregaK();
    const intento=INTENCAO.test(N(q)); let r=null;
    if(intento) r=buscaK(q);
    if(!r){ r=local(q); if(r.naoEntendi){ const k=buscaK(q); if(k) r=k; } }
    if(r.naoEntendi){ const x=await ia(q); if(x) r=x; }
    E.pensando=false; E.msgs.push({r}); E.msgs=E.msgs.slice(-14); desenha();
    falar(r.fala||[r.t,r.v,r.s].filter(Boolean).join('. ')); }

  /* ---------- rosto (o capacete da EVA do computador; olhos e barras de voz desenhados no visor) ---------- */
  let nR=0;
  function rosto(cls){ const k='evr'+(++nR);
    return `<svg class="eva-rosto ${cls||''}" viewBox="0 0 640 608" aria-hidden="true"><defs><filter id="${k}n" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="${k}v"><path d="M62 230 Q60 150 160 128 Q320 100 480 128 Q580 150 578 230 L568 330 Q540 420 320 448 Q100 420 72 330 Z"/></clipPath></defs>
      <image href="icons/eva-rosto.webp" x="0" y="0" width="640" height="608"/>
      <g clip-path="url(#${k}v)" filter="url(#${k}n)"><path class="evr-e" d=""/><path class="evr-d" d=""/><ellipse class="evr-be" rx="0" ry="0"/><ellipse class="evr-bd" rx="0" ry="0"/><g class="evr-b">${Array.from({length:9},(_,i)=>`<rect width="10" rx="5" x="${320+(i-4)*17-5}" y="392" height="0"/>`).join('')}</g></g>
      <rect class="evr-q" x="282" y="556" width="76" height="12" rx="6" filter="url(#${k}n)"/></svg>`; }
  const CORES={pronta:'#4fc3ff',ouvindo:'#7ee8ff',pensando:'#ffc857',falando:'#4fc3ff'};
  const FACE={gx:0,gy:0,ax:0,ay:0,bola:0,proxO:0,proxP:performance.now()+2500,ini:0};
  const arcoD=(cx,cy,l,a,e)=>`M${cx-l} ${cy+a*.5} Q${cx} ${cy-a} ${cx+l} ${cy+a*.5} Q${cx} ${cy-a+e} ${cx-l} ${cy+a*.5}Z`;
  const calmo=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };
  function estadoR(){ return E.ouvindo?'ouvindo':E.pensando?'pensando':E.falando?'falando':'pronta'; }
  function anima(t){ const svgs=[...document.querySelectorAll('svg.eva-rosto')].filter(x=>x.getClientRects().length);
    if(svgs.length){ const e=estadoR(), cor=CORES[e], par=calmo();
      if(!par&&t>FACE.proxO){ if(e==='pensando'){ FACE.ax=14; FACE.ay=-12; } else if(e==='ouvindo'){ FACE.ax=0; FACE.ay=0; } else { FACE.ax=(Math.random()-.5)*26; FACE.ay=(Math.random()-.5)*12; } FACE.proxO=t+1000+Math.random()*2500; }
      FACE.gx+=(FACE.ax-FACE.gx)*.1; FACE.gy+=(FACE.ay-FACE.gy)*.1;
      let ab=1; if(!par){ if(t>FACE.proxP){ FACE.ini=t; FACE.proxP=t+2400+Math.random()*3500; } if(FACE.ini&&t-FACE.ini<160) ab=Math.max(.05,Math.abs(Math.cos((t-FACE.ini)/160*Math.PI))); }
      const alvo=(e==='ouvindo'||e==='pensando')?1:0; FACE.bola+=(alvo-FACE.bola)*.18;
      svgs.forEach(sv=>{ [['e',206,306],['d',436,305]].forEach(([k,cx,cy])=>{ const x=cx+FACE.gx, y=cy+FACE.gy, tr=`translate(${x} ${y}) scale(1 ${ab}) translate(${-x} ${-y})`;
          const a=sv.querySelector('.evr-'+k), b=sv.querySelector('.evr-b'+k); if(!a||!b) return;
          a.setAttribute('d',arcoD(x,y,66,44,26)); a.setAttribute('fill',cor); a.setAttribute('opacity',1-FACE.bola); a.setAttribute('transform',tr);
          const big=e==='ouvindo'?1.15:.9, ex=(e==='pensando'&&k==='e')?.6:1; b.setAttribute('cx',x); b.setAttribute('cy',y); b.setAttribute('rx',34*big); b.setAttribute('ry',42*big*ex); b.setAttribute('fill',cor); b.setAttribute('opacity',FACE.bola); b.setAttribute('transform',tr); });
        sv.querySelectorAll('.evr-b rect').forEach((r,i)=>{ let h=0,y=392,op=0;
          if(e==='falando'){ h=8+40*(.4+.6*Math.abs(Math.sin(t/80+i*1.6)))*(par?.5:1); op=1; } else if(e==='pensando'&&i>=3&&i<=5){ h=10; y=392+Math.sin(t/170-i*1.1)*7; op=1; }
          r.setAttribute('y',y-h/2); r.setAttribute('height',h); r.setAttribute('fill',cor); r.setAttribute('opacity',op); });
        const q=sv.querySelector('.evr-q'); if(q){ q.setAttribute('fill',cor); q.setAttribute('opacity',e==='falando'?.6+.3*Math.sin(t/90):e==='pensando'?.3+.3*Math.sin(t/150):.25); } }); }
    requestAnimationFrame(anima); }
  requestAnimationFrame(anima);

  /* ---------- tela ---------- */
  const IC={ouvido:'<path d="M6 8.5a6 6 0 1 1 12 0c0 3-2 4.2-3 5.6-1 1.4-1 3.4-3 3.9-1.5.4-2.6-.4-3-1.5"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0"/>',livro:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>',mic:'<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',som:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',mudo:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',env:'<path d="M4 12l16-8-6 16-2-7z"/>'};
  const svg=(n,s)=>`<svg viewBox="0 0 24 24" width="${s||18}" height="${s||18}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
  function respHtml(r){ const rows=(r.rows||[]).slice(0,6);
    return `<div class="eva-r ${esc(r.c||'neu')}"><b class="eva-rt">${esc(r.t)}</b>${r.v?`<div class="eva-rv">${esc(r.v)}</div>`:''}${r.s?`<p class="eva-rs">${esc(r.s)}</p>`:''}
      ${rows.length?`<table class="eva-tb"><tbody>${rows.map(x=>`<tr>${x.map(c=>`<td>${esc(c==null?'':String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table>${(r.rows||[]).length>6?`<small class="eva-mais">e mais ${(r.rows.length-6)}</small>`:''}`:''}
      ${r.nota?`<p class="eva-nota">${esc(r.nota)}</p>`:''}${r.go&&destino(r)?`<button type="button" class="eva-go" data-eva="go" data-v="${esc(destino(r))}">${esc(r.goTxt||'Abrir a tela')}</button>`:''}
      ${r.naoEntendi?`<div class="eva-sug">${SUG.map(s=>`<button type="button" data-eva="sug" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`:''}</div>`; }
  function podeEnsinar(){ try{ return P.dono()||(P.acsP&&(P.acsP()||[]).includes('gestor')); }catch(e){ return false; } }
  function ensinarHtml(){ const eq=(K.docs.equipe&&K.docs.equipe.txt)||'', pr=(K.docs.produtos&&K.docs.produtos.txt)||PRODUTOS_PADRAO;
    return `<div class="eva-h"><span class="eva-av">${rosto()}</span><div><b>Ensinar a EVA</b><small>O que ela sabe além dos números do painel</small></div><button type="button" class="eva-ib" data-eva="voltar" title="Voltar" aria-label="Voltar">${svg('x')}</button></div>
      <div class="eva-c eva-ens">
        <p class="eva-rs">Fica guardado no banco do painel (não no site) e qualquer pessoa com login pode perguntar. Use títulos com <b>##</b> e <b>###</b> e um item por linha com <b>-</b>, como no arquivo da EVA.</p>
        <label class="eva-lb">Equipe e processos <small>${eq?eq.length.toLocaleString('pt-BR')+' letras':'vazio'}${K.docs.equipe&&K.docs.equipe.em?' · salvo em '+esc(new Date(K.docs.equipe.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})):''}</small></label>
        <textarea id="eva-teq" rows="9" placeholder="Cole aqui o conteúdo de equipe-processos.md, ou use Importar arquivo">${esc(eq)}</textarea>
        <label class="eva-imp">Importar arquivo (.md ou .txt)<input type="file" accept=".md,.txt,text/plain,text/markdown" data-eva-imp="eq" hidden></label>
        <label class="eva-lb">Produtos <small>público (catálogo do site)</small></label>
        <textarea id="eva-tpr" rows="7">${esc(pr)}</textarea>
      </div>
      <div class="eva-f eva-fe"><button type="button" class="eva-go" data-eva="voltar">Cancelar</button><button type="button" class="eva-salvar" data-eva="salvarK">Salvar</button></div>`; }
  function painelHtml(){ if(E.tela==='ensinar') return ensinarHtml(); const vz=vozLigada();
    return `<div class="eva-h"><span class="eva-av">${rosto()}</span><div><b class="eva-marca">EVA</b><small>${E.ouvindo?'Ouvindo… fale agora':E.pensando?'Pensando…':E.falando?'Falando…':'Assistente do painel'}</small></div>
        ${SR?`<button type="button" class="eva-ib${vigiaLigada()?' on':''}" data-eva="vigia" aria-pressed="${vigiaLigada()}" title="${vigiaLigada()?'Chamar pelo nome: ligado neste aparelho (toque para desligar)':'Chamar pelo nome: fica atenta e responde quando ouvir EVA'}" aria-label="Chamar pelo nome">${svg('ouvido')}</button>`:''}
        ${podeEnsinar()?`<button type="button" class="eva-ib" data-eva="ensinar" title="Ensinar a EVA (equipe, processos e produtos)" aria-label="Ensinar a EVA">${svg('livro')}</button>`:''}
        <button type="button" class="eva-ib" data-eva="voz" aria-pressed="${vz}" title="${vz?'Desligar a voz':'Ligar a voz'}" aria-label="${vz?'Desligar a voz':'Ligar a voz'}">${svg(vz?'som':'mudo')}</button>
        <button type="button" class="eva-ib" data-eva="fechar" title="Fechar" aria-label="Fechar">${svg('x')}</button></div>
      <div class="eva-c" id="eva-c" aria-live="polite">${E.msgs.length?E.msgs.map(m=>m.eu?`<div class="eva-eu">${esc(m.txt)}</div>`:`<div class="eva-lin"><img class="eva-mini" src="icons/eva-rosto-p.webp" alt="">${respHtml(m.r)}</div>`).join(''):`<div class="eva-oi">${rosto('g')}</div><div class="eva-r neu"><b class="eva-rt">${esc(saud()+(nome()?', '+nome():''))}. Eu sou a EVA.</b><p class="eva-rs">Sou a assistente do painel da Colafix. ${esc(assuntos())} explicar como usar as telas do seu login, os processos e os produtos da empresa. Toque no microfone e fale, ou escreva. Em que posso ajudar?</p><div class="eva-sug">${SUG.map(s=>`<button type="button" data-eva="sug" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`}
        ${E.pensando?'<div class="eva-pen"><i></i><i></i><i></i></div>':''}</div>
      <form class="eva-f" data-eva-form><button type="button" class="eva-mic${E.ouvindo?' on':''}" data-eva="mic" aria-pressed="${E.ouvindo}" aria-label="${E.ouvindo?'Parar de ouvir':'Falar com a EVA'}" title="${SR?'Falar':'Este navegador não ouve pela voz'}"${SR?'':' disabled'}>${svg('mic',20)}</button>
        <input id="eva-q" type="text" autocomplete="off" placeholder="Pergunte para a EVA…" aria-label="Pergunta para a EVA"><button type="submit" class="eva-env" aria-label="Enviar">${svg('env')}</button></form>${vz&&vozes().length>1?`<label class="eva-vz">Voz <select data-eva-voz aria-label="Escolher a voz da EVA">${vozes().map(v=>`<option value="${esc(v.name)}"${voz()&&voz().name===v.name?' selected':''}>${esc(v.name.replace(/^Microsoft\s+/,'').replace(/\s*-\s*Portuguese.*$/i,'').replace(/\(Brazil\)/i,''))}</option>`).join('')}</select></label>`:''}`; }
  function garante(){ let b=document.getElementById('eva-bt'), p=document.getElementById('eva-p');
    if(!pode()){ if(b) b.hidden=true; if(p) p.hidden=true; return null; }
    if(!b){ b=document.createElement('button'); b.id='eva-bt'; b.type='button'; b.dataset.eva='abrir'; b.setAttribute('aria-label','Falar com a EVA, assistente do painel'); b.title='EVA · assistente do painel'; b.innerHTML=rosto('bt')+'<span class="eva-btn"><span class="eva-marca">EVA</span></span>'; document.body.appendChild(b); }
    if(!p){ p=document.createElement('section'); p.id='eva-p'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','EVA, assistente do painel'); p.hidden=true; document.body.appendChild(p); }
    b.hidden=E.ab; p.hidden=!E.ab; return p; }
  function desenha(){ const p=garante(); if(!p||!E.ab) return; const foco=document.activeElement&&document.activeElement.id==='eva-q', val=(document.getElementById('eva-q')||{}).value||'';
    p.innerHTML=painelHtml(); const inp=document.getElementById('eva-q'); if(inp){ inp.value=E.ouvindo?val:''; if(foco||!E.msgs.length) inp.focus(); }
    const c=document.getElementById('eva-c'); if(c) c.scrollTop=c.scrollHeight; }
  function marca(){ const p=document.getElementById('eva-p'); if(!p||p.hidden) return; const s=p.querySelector('.eva-h small'); if(s) s.textContent=E.ouvindo?'Ouvindo… fale agora':E.pensando?'Pensando…':E.falando?'Falando…':'Assistente do painel';
    const m=p.querySelector('.eva-mic'); if(m){ m.classList.toggle('on',E.ouvindo); m.setAttribute('aria-pressed',String(E.ouvindo)); } }
  /* ao abrir, ela se apresenta (uma vez por sessão); depois só pergunta em que pode ajudar */
  const APRES=()=>`${saud()}${nome()?', '+nome():''}. Eu sou a EVA, a assistente do painel da Colafix. ${assuntos()} explicar como usar as telas do seu login. Em que posso ajudar?`;
  function jaApres(){ try{ return sessionStorage.getItem('colafix.eva.apres')==='1'; }catch(e){ return E.saudou; } }
  function abrir(){ E.ab=true; desenha(); if(!E.saudou){ E.saudou=true; const pri=!jaApres(); try{ sessionStorage.setItem('colafix.eva.apres','1'); }catch(e){}
      falar(pri?APRES():saud()+(nome()?', '+nome():'')+'. Em que posso ajudar?'); } }
  function fechar(){ E.ab=false; calar(); try{ E.rec&&E.rec.stop(); }catch(e){} garante(); }

  document.addEventListener('change',ev=>{ const t=ev.target; if(!t||!t.matches||!t.matches('[data-eva-voz]')) return; try{ localStorage.setItem('colafix.eva.vozNome',t.value); }catch(e){} vozEscolhida=null; falar('Oi! Esta é a minha voz agora.'); });
  document.addEventListener('click',ev=>{ const t=ev.target.closest('[data-eva]'); if(!t) return; const a=t.dataset.eva;
    if(a==='abrir') return abrir(); if(a==='fechar') return fechar(); if(a==='mic') return ouvir();
    if(a==='voz'){ try{ localStorage.setItem(LS,vozLigada()?'0':'1'); }catch(e){} if(!vozLigada()) calar(); return desenha(); }
    if(a==='sug') return perguntar(t.dataset.v,'toque');
    if(a==='vigia'){ const lig=!vigiaLigada(); try{ localStorage.setItem(LSV,lig?'1':'0'); }catch(e){} if(lig){ vigiaLiga(); P.toast('Chamar pelo nome ligado neste aparelho: diga "EVA" e a pergunta.'); } else vigiaPara(); return desenha(); }
    if(a==='ensinar'){ carregaK(true).then(()=>{ E.tela='ensinar'; desenha(); }); return; }
    if(a==='voltar'){ E.tela=''; return desenha(); }
    if(a==='salvarK'){ const eq=(document.getElementById('eva-teq')||{}).value||'', pr=(document.getElementById('eva-tpr')||{}).value||'', em=new Date().toISOString(), por=nome();
      const docs={equipe:{txt:eq.trim(),em,por},produtos:{txt:pr.trim(),em,por}};
      P.db().doc('config/eva').set({docs,em},{merge:true}).then(()=>{ K.docs=docs; K.carregado=true; E.tela=''; desenha(); P.toast('A EVA aprendeu: equipe e processos e produtos salvos.'); }).catch(e=>{ try{ P.erro(e); }catch(_){ P.toast('Não consegui salvar.'); } }); return; }
    if(a==='go'){ try{ P.go(t.dataset.v); }catch(e){} if(window.innerWidth<700) fechar(); } });
  document.addEventListener('change',ev=>{ const i=ev.target.closest('[data-eva-imp]'); if(!i||!i.files||!i.files[0]) return; const f=i.files[0];
    if(f.size>400000){ P.toast('Arquivo grande demais (até 400 KB).'); return; } f.text().then(t=>{ const ta=document.getElementById('eva-teq'); if(ta) ta.value=t; P.toast('Arquivo lido: confira e toque em Salvar.'); }); });
  document.addEventListener('submit',ev=>{ const f=ev.target.closest('[data-eva-form]'); if(!f) return; ev.preventDefault(); const i=document.getElementById('eva-q'); const q=i&&i.value; if(i) i.value=''; perguntar(q,'texto'); });
  document.addEventListener('keydown',ev=>{ if(ev.key==='Escape'&&E.ab) fechar(); });
  setInterval(()=>{ garante(); if(!pode()) vigiaPara(); else vigiaLiga(); },1500);

  /* letra delicada do nome (Montserrat fina, do Google Fonts; sem internet usa a Poppins/Archivo) */
  if(!document.getElementById('eva-fonte')) document.head.insertAdjacentHTML('beforeend','<link id="eva-fonte" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@200;300&display=swap">');
  document.head.insertAdjacentHTML('beforeend',`<style id="eva-css">
  #eva-bt{position:fixed;right:20px;bottom:20px;z-index:60;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;color:#fff;font:600 14px/1 Archivo,system-ui,sans-serif;letter-spacing:.06em;
    background:radial-gradient(circle at 30% 25%,#2B7FA6,#143F54 70%);box-shadow:0 10px 26px -8px rgba(20,63,84,.65)}
  #eva-bt:hover{transform:translateY(-2px)}#eva-bt{width:66px;height:66px;padding:0;background:radial-gradient(circle at 50% 35%,#1f5f80,#0F2F40 72%);overflow:visible}
  #eva-bt .eva-rosto{width:58px;height:55px;display:block;margin:2px auto 0}
  .eva-marca{font-family:'Montserrat','Poppins','Archivo',system-ui,sans-serif;font-weight:200;letter-spacing:.22em;text-transform:uppercase;color:#eef8ff}
  .eva-btn{position:absolute;left:50%;bottom:-10px;transform:translateX(-50%);padding:2px 6px 2px 9px;border-radius:99px;background:#0F2F40;box-shadow:0 2px 6px rgba(6,20,28,.35);line-height:1.2;display:block}.eva-btn .eva-marca{font-size:10px;font-weight:300;color:#eef8ff}
  .eva-rosto .evr-q{fill:#4fc3ff;opacity:.25}
  .eva-oi{display:grid;place-items:center;padding:4px 0 0}.eva-oi .eva-rosto{width:132px;height:125px;filter:drop-shadow(0 10px 18px rgba(15,47,64,.25))}
  .eva-lin{display:flex;gap:8px;align-items:flex-end;max-width:100%}.eva-mini{width:28px;height:27px;flex:none;filter:drop-shadow(0 2px 3px rgba(15,47,64,.25))}
  .eva-lin .eva-r{max-width:calc(100% - 36px)}
  #eva-p{position:fixed;right:20px;bottom:20px;z-index:61;width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 110px));display:flex;flex-direction:column;background:var(--surface);color:var(--ink);
    border:1px solid var(--line);border-radius:18px;box-shadow:0 30px 70px -24px rgba(6,20,28,.55);overflow:hidden;font-family:Archivo,system-ui,sans-serif}
  #eva-p[hidden],#eva-bt[hidden]{display:none}
  .eva-h{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 14px;background:var(--nav,#143F54);color:#fff}.eva-h>div{flex:1;min-width:0}.eva-h b{display:block;font-size:15px}.eva-h b.eva-marca{font-size:17px;line-height:1.2;font-weight:200}.eva-h small{display:block;font-size:12px;color:#B9CCD6}
  .eva-av{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 50% 35%,#1f5f80,#0A1F2B 75%);flex:none}.eva-av .eva-rosto{width:38px;height:36px}
  .eva-ib{width:34px;height:34px;border-radius:10px;border:0;background:rgba(255,255,255,.08);color:#fff;display:grid;place-items:center;cursor:pointer}.eva-ib:hover{background:rgba(255,255,255,.16)}
  .eva-c{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--ground,#EFF2F5)}
  .eva-eu{align-self:flex-end;max-width:85%;background:var(--nav,#143F54);color:#fff;padding:8px 12px;border-radius:14px 14px 4px 14px;font-size:14px}
  .eva-r{align-self:flex-start;max-width:94%;background:var(--surface);border:1px solid var(--line);border-radius:14px 14px 14px 4px;padding:10px 12px;font-size:13.5px;box-shadow:0 1px 2px rgba(15,47,64,.05)}
  .eva-r.ok{border-left:3px solid var(--ok)}.eva-r.warn{border-left:3px solid var(--warn)}.eva-r.crit{border-left:3px solid var(--crit)}
  .eva-rt{display:block;font-weight:600}.eva-rv{font-size:24px;font-weight:300;letter-spacing:-.02em;margin-top:2px}.eva-rs{margin:4px 0 0;color:var(--muted)}
  .eva-c{overflow-x:hidden}.eva-r{min-width:0;overflow-wrap:anywhere}.eva-lin{min-width:0}.eva-vz{display:flex;align-items:center;gap:8px;padding:0 14px 10px;font-size:12px;color:var(--muted)}.eva-vz select{flex:1;min-width:0;font:inherit;font-size:12px;padding:4px 6px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}
  .eva-tb{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:8px;font-size:12.5px}.eva-tb td{padding:5px 4px;border-top:1px solid var(--line)}.eva-tb td{overflow-wrap:anywhere;vertical-align:top}.eva-tb td:last-child:not(:first-child){text-align:right;white-space:nowrap}.eva-tb td:only-child{text-align:left;white-space:normal}
  .eva-mais{color:var(--muted);font-size:12px}
  .eva-go{margin-top:8px;border:1px solid var(--line);background:var(--surface);color:var(--teal-strong,#143F54);border-radius:9px;padding:6px 10px;font:500 13px Archivo,system-ui;cursor:pointer}
  .eva-sug{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.eva-sug button{border:1px solid var(--line);background:var(--surface-2,#F6F8FA);color:var(--ink);border-radius:99px;padding:5px 10px;font:12.5px Archivo,system-ui;cursor:pointer}
  .eva-pen{display:flex;gap:4px;padding:6px 2px}.eva-pen i{width:7px;height:7px;border-radius:50%;background:var(--muted);animation:evaP 1s infinite}.eva-pen i:nth-child(2){animation-delay:.15s}.eva-pen i:nth-child(3){animation-delay:.3s}
  @keyframes evaP{0%,80%,100%{opacity:.25}40%{opacity:1}}
  .eva-f{display:flex;gap:8px;align-items:center;padding:10px;border-top:1px solid var(--line);background:var(--surface)}
  .eva-f input{flex:1;min-width:0;height:42px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:var(--surface);color:var(--ink);font:15px Archivo,system-ui}
  .eva-f input:focus{outline:none;border-color:var(--teal);box-shadow:0 0 0 3px color-mix(in srgb,var(--teal) 18%,transparent)}
  .eva-mic,.eva-env{width:42px;height:42px;border-radius:12px;border:0;display:grid;place-items:center;cursor:pointer;flex:none}
  .eva-mic{background:var(--nav,#143F54);color:#fff}.eva-mic.on{background:#D32F2F;animation:evaM 1.2s infinite}.eva-mic:disabled{opacity:.4;cursor:not-allowed}
  .eva-env{background:var(--surface-2,#F6F8FA);color:var(--muted)}
  @keyframes evaM{0%{box-shadow:0 0 0 0 rgba(211,47,47,.5)}70%{box-shadow:0 0 0 12px rgba(211,47,47,0)}100%{box-shadow:0 0 0 0 rgba(211,47,47,0)}}
  .eva-ib.on{background:#4fc3ff;color:#0F2F40}
  #eva-bt.vigia::after{content:"";position:absolute;top:4px;right:4px;width:11px;height:11px;border-radius:50%;background:#4fc3ff;box-shadow:0 0 0 2px #0F2F40;animation:evaV 2s infinite}
  @keyframes evaV{50%{opacity:.35}}
  .eva-nota{margin:6px 0 0;font-size:12px;color:var(--muted)}
  .eva-ens{gap:8px}.eva-lb{display:flex;justify-content:space-between;gap:8px;font-weight:600;font-size:13px;margin-top:6px}.eva-lb small{font-weight:400;color:var(--muted)}
  .eva-ens textarea{width:100%;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:12.5px/1.45 ui-monospace,Consolas,monospace;background:var(--surface);color:var(--ink);resize:vertical}
  .eva-imp{align-self:flex-start;font-size:13px;color:var(--teal-strong,#143F54);cursor:pointer;text-decoration:underline}
  .eva-fe{justify-content:flex-end}.eva-salvar{border:0;border-radius:10px;background:var(--nav,#143F54);color:#fff;padding:9px 16px;font:600 14px Archivo,system-ui;cursor:pointer}
  @media (max-width:860px){#eva-bt{bottom:86px;right:14px;width:56px;height:56px}#eva-bt .eva-rosto{width:48px;height:46px}#eva-p{right:12px;bottom:78px;height:min(560px,calc(100vh - 150px))}}
  @media (prefers-reduced-motion:reduce){.eva-mic.on,.eva-pen i{animation:none}}
  @media print{#eva-bt,#eva-p{display:none!important}}
  
  /* botão discreto (29/11/2026, "menos chamativo, ela tem que ser útil"): menor, sem a etiqueta, claro até passar o mouse */
  #eva-bt{width:46px!important;height:46px!important;background:var(--surface)!important;border:1px solid var(--line)!important;box-shadow:0 2px 8px rgba(15,47,64,.12)!important;opacity:.78;transition:opacity .15s,transform .15s}
  #eva-bt:hover,#eva-bt:focus-visible{opacity:1}
  #eva-bt .eva-rosto{width:40px!important;height:38px!important;margin:3px auto 0!important}
  #eva-bt .eva-btn{display:none!important}
  #eva-bt.vigia::after{animation:none!important;width:8px;height:8px;top:2px;right:2px}
</style>`);
  P.eva={perguntar,abrir,fechar,_E:E,_local:local,_busca:q=>buscaK(q)};
})();
