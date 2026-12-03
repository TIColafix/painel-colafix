/* Comercial · previsão nova (02/12/2026, protótipo "Comercial · protótipo" + planilha "previsão ABRIL 26"):
   tipos da planilha, colunas da planilha, sugestão por dia útil, resumo por tipo, gestor por cartões e barra de aprovar,
   mês fechado e "Como foi o mês". Códigos reais da planilha; números inventados. SHOT=1 grava fotos em /tmp/sh. */
const H=require('./harness'); const fs=require('fs'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs;
  d.users['ana@painel-colafix.app']={uid:'uANA',pass:'ana123',nome:'Ana Comercial'}; D['perfis/uANA']={nome:'Ana Comercial',usuario:'ana'}; D['acessos/uANA']={perfil:'comercial',mods:['comercial'],locais:[],ativo:true};
  d.users['gil@painel-colafix.app']={uid:'uGIL',pass:'gil123',nome:'Gil Gestor'}; D['perfis/uGIL']={nome:'Gil Gestor',usuario:'gil'}; D['acessos/uGIL']={perfil:'comgestor',mods:['comercial'],locais:[],ativo:true};
  const hj=new Date(), add=k=>{ const x=new Date(hj.getFullYear(),hj.getMonth()+k,1); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'); };
  const cur=add(0), bm=add(-1), m2=add(-2), ly=add(-12), lyb=add(-13);
  D['pcpbase/itens']={l:{AC0001:{d:'ARGAMASSA CINZA AC1 EMB PAPEL 20 KG',a3:3000,a30:366},AC0002:{d:'ARGAMASSA CINZA AC1 EMB PLASTICA 20 KG',a3:800,a30:15},RF0001:{d:'REJUNTE FLEXIVEL BRANCO 20X1',a3:90},XX9999:{d:'ARGAMASSA TESTE NOVA 20 KG',a3:10}}};
  D['pcpbase/vendas']={mensal:{AC0001:{[bm]:[17284,17744],[m2]:[16000,17000]},AC0002:{[bm]:[9030,9689],[m2]:[9100,9000]},RF0001:{[bm]:[800,200],[m2]:[300,210]},XX9999:{[bm]:[0,400]}},ate:bm+'-28'};
  D['pcpbase/prev']={mes:{[m2]:{AC0001:8000,AC0002:18000,RF0001:210},[bm]:{AC0001:8000,AC0002:18000,RF0001:210}}};
  D['comercial/hist']={l:{AC0001:{[lyb]:15000,[ly]:16000},AC0002:{[lyb]:10000,[ly]:9500}},d:{},imp:[],em:'x'};
  if(process.env.SHOT) fs.mkdirSync('/tmp/sh',{recursive:true});
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept('Volta o motivo'));
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'ana','ana123'); await H.dorme(3000);
  await p.evaluate(()=>__T.go('comprev')); await H.dorme(2500);
  const h1=await p.evaluate(()=>(document.querySelector('#view .head')||{}).innerText||''); /* 02/12 noite: o mês fica no seletor ‹ › do título */
  const esperadoMes=await p.evaluate(m=>{ const M=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']; return M[+m.slice(5,7)-1]; },cur);
  const dia=+new Date().getDate();
  ok('Abre na previsão do mês que ainda falta montar (o atual, até o dia 20)', dia>20||h1.toLowerCase().includes(esperadoMes), h1);
  const lin=c=>p.evaluate(c=>{ const r=[...document.querySelectorAll('.cm3-it tbody tr[data-b]')].find(t=>t.dataset.b.startsWith(c.toLowerCase())); return r?r.innerText.replace(/\s+/g,' '):''; },c);
  const grupo=c=>p.evaluate(c=>{ let r=[...document.querySelectorAll('.cm3-it tbody tr[data-b]')].find(t=>t.dataset.b.startsWith(c.toLowerCase())); while(r&&!r.classList.contains('cm2-fh')) r=r.previousElementSibling; return r?r.innerText.trim().split('\n')[0]:''; },c);
  const g1=await grupo('AC0001'), g2=await grupo('AC0002'), g3=await grupo('RF0001'), g4=await grupo('XX9999');
  ok('Tipos da planilha: AC0001 e AC0002 em ARG CINZA, RF0001 em REJ FLEX; item novo na família do PCP', /ARG CINZA/.test(g1)&&/ARG CINZA/.test(g2)&&/REJ FLEX/.test(g3)&&g4&&!/ARG CINZA|REJ FLEX/.test(g4), [g1,g2,g3,g4].join(' | '));
  const r1=await lin('AC0001');
  ok('Colunas da planilha: previsto 8.000, realizado 17.744, 222%, produção, estoque', /8\.000/.test(r1)&&/17\.744/.test(r1)&&/222%/.test(r1)&&/17\.284/.test(r1)&&/3\.366/.test(r1), r1);
  const esp=await p.evaluate(([bm,cp,ly,lyb])=>{ const du=window.__comercial.duM; const fat=Math.max(.5,Math.min(2,(16000/du(ly))/(15000/du(lyb)))); return Math.round(17744/du(bm)*fat*du(cp)); },[bm,cur,ly,lyb]).catch(()=>null);
  ok('Sugestão do AC0001 = venda por dia útil × como o mês vendeu no ano passado × dias úteis', esp&&r1.includes(esp.toLocaleString('pt-BR'))&&/\/dia em/.test(r1), r1+' · esperado '+esp);
  const resumo=await p.evaluate(()=>{ const c=[...document.querySelectorAll('.cm3 .card, .cm3 section')].find(x=>/Por tipo de produto/.test(x.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
  ok('Por tipo de produto (barras) com toneladas e unidades', /ARG CINZA/.test(resumo)&&/\d t · [\d.]+ unid/.test(resumo)&&/REJ FLEX/.test(resumo), resumo.slice(0,200));
  const herói=await p.evaluate(()=>(document.querySelector('.cm3-hero')||{}).innerText||'');
  ok('Herói com o total, os dias úteis e o acerto do mês passado', /dias úteis/.test(herói)&&/acertou/.test(herói)&&/Preencher com a sugestão/.test(herói)&&/Enviar ao gestor/.test(herói), herói.replace(/\s+/g,' '));
  await p.click('tr.cm3-gh[data-v="ARG CINZA"]'); await H.dorme(400);
  const fechado=!(await lin('AC0001'));
  await p.click('tr.cm3-gh[data-v="ARG CINZA"]'); await H.dorme(400);
  ok('Tocar no tipo fecha e abre os itens', fechado&&!!(await lin('AC0001')));
  if(process.env.SHOT) await p.screenshot({path:'/tmp/sh/com4-analista.png',fullPage:true});
  await p.click('[data-act=cm2-usavaz]'); await H.dorme(1500);
  await p.fill('.cm2-in[data-c="AC0002"]','14000'); await p.press('.cm2-in[data-c="AC0002"]','Tab'); await H.dorme(1500);
  const temOb=await p.evaluate(()=>!!document.querySelector('.cm2-ob[data-c="AC0002"]')&&document.querySelector('.cm2-in[data-c="AC0002"]').classList.contains('aj'));
  await p.fill('.cm2-ob[data-c="AC0002"]','Plástico caiu, papel subiu'); await p.press('.cm2-ob[data-c="AC0002"]','Tab'); await H.dorme(1500);
  let S=JSON.parse(await p.evaluate(()=>localStorage.getItem('__srv'))).docs, pv=S['comercial/prev-'+cur]||{};
  ok('Ajustar mostra o campo do motivo e grava valor e motivo', temOb&&pv.itens&&pv.itens.AC0002&&pv.itens.AC0002.v===14000&&pv.itens.AC0002.o==='Plástico caiu, papel subiu', JSON.stringify(pv.itens||{}).slice(0,200));
  await p.click('[data-act=cm2-env]'); await H.dorme(1500);
  S=JSON.parse(await p.evaluate(()=>localStorage.getItem('__srv'))).docs; pv=S['comercial/prev-'+cur]||{};
  ok('Enviar ao gestor', pv.st==='enviada', pv.st);
  /* mês fechado */
  await p.click(`[data-act="cm2-mesv"][data-v="${bm}"]`); await H.dorme(1200);
  const fch=await p.evaluate(()=>(document.querySelector('.cm3-hero')||{}).innerText+' || '+((document.querySelector('.cm3-it')||{}).innerText||''));
  ok('Mês fechado: vendido × previsão, com o acerto de cada item', /vendido · a previsão era/.test(fch)&&/Mês fechado/.test(fch)&&/222%/.test(fch), fch.replace(/\s+/g,' ').slice(0,260));
  /* Como foi o mês */
  await p.evaluate(()=>__T.go('comfech')); await H.dorme(1500);
  await p.click(`[data-act="cm3-fm"][data-v="${m2}"]`); await H.dorme(1200);
  const fe=await p.evaluate(()=>document.getElementById('view').innerText.replace(/\s+/g,' '));
  ok('Como foi o mês: acerto, no total × item, previsão repetida mesmo errando (AC0001 e AC0002)', /Acerto/.test(fe)&&/erro médio por item/.test(fe)&&/Previsão repetida mesmo errando/.test(fe)&&/previsto 8\.000 de novo/.test(fe)&&/previsto 18\.000 de novo/.test(fe), fe.slice(0,300));
  if(process.env.SHOT) await p.screenshot({path:'/tmp/sh/com4-fech.png',fullPage:true});
  const docs=JSON.parse(await p.evaluate(()=>localStorage.getItem('__srv'))).docs; await B.browser.close();
  /* gestor no celular */
  d.docs=docs; const B2=await H.abrir({viewport:{width:390,height:844}}); const p2=B2.page; p2.on('pageerror',e=>er.push(e.message)); p2.on('dialog',x=>x.accept());
  await H.preparar(p2,d); await p2.goto(H.BASE); await H.entrar(p2,'gil','gil123'); await H.dorme(3000);
  await p2.evaluate(()=>__T.go('comprev')); await H.dorme(2500);
  const gc=await p2.evaluate(()=>[...document.querySelectorAll('button.cm3-gc')].map(b=>b.innerText.split('\n')[0]));
  const ajTipo=await p2.evaluate(()=>{ const b=[...document.querySelectorAll('button.cm3-gc')].find(x=>/ARG CINZA/.test(x.innerText)); return b?b.className+' '+b.innerText.replace(/\s+/g,' '):''; });
  ok('Gestor vê os tipos em cartões (ARG CINZA com 1 ajustado)', gc.includes('ARG CINZA')&&/aj/.test(ajTipo)&&/1 ajustado/.test(ajTipo), gc.join(',')+' · '+ajTipo.slice(0,120));
  await p2.click('button.cm3-gc[data-v="ARG CINZA"]'); await H.dorme(800);
  const itg=await p2.evaluate(()=>[...document.querySelectorAll('article.cm3-gc')].map(a=>a.innerText.replace(/\s+/g,' ')).join(' | '));
  ok('Dentro do tipo: cartão do item com o "por quê" e o ajustado com o motivo', /Por quê:/.test(itg)&&/Ajustado: Plástico caiu, papel subiu/.test(itg), itg.slice(0,300));
  const barra=await p2.evaluate(()=>{ const b=document.querySelector('.cm3-bf'); if(!b) return null; const r=b.getBoundingClientRect(); return {txt:b.innerText,vis:r.bottom<=innerHeight+1&&r.top<innerHeight}; });
  const hs=await p2.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  ok('Celular: barra Devolver/Aprovar presa embaixo e sem rolar para o lado', barra&&barra.vis&&/Aprovar/.test(barra.txt)&&/Devolver/.test(barra.txt)&&!hs, JSON.stringify(barra)+' rolagem '+hs);
  if(process.env.SHOT) await p2.screenshot({path:'/tmp/sh/com4-gestor-cel.png'});
  await p2.click('.cm3-bf [data-act=cm2-apr]'); await H.dorme(1500);
  const S2=JSON.parse(await p2.evaluate(()=>localStorage.getItem('__srv'))).docs, pv2=S2['comercial/prev-'+cur]||{};
  ok('Gestor aprova pela barra', pv2.st==='aprovada'&&/Gil/.test((pv2.aprovada||{}).por||''), pv2.st);
  ok('Sem erros', !er.length, er.join(' | '));
  await B2.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
