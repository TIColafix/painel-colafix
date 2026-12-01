/* Relatório para o PJ (30/11): PDF com as horas de cada dia. Base do teste-pjpfds (11/11): conferido com a planilha de 16 a 30/10 — sábado e domingo valem ×1,5 e acréscimos (vale-transporte).
   Horários de uma pessoa da planilha (só as horas), nome inventado. Planilha: 81,57 h × 28,41 − 32,90 = R$ 2.284,60. */
const H=require('./harness'); const {seedManut}=require('./manut-seed');
const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const D=d.docs;
  d.users['rh@painel-colafix.app']={uid:'uRH',pass:'rh1234',nome:'Stefani RH'}; D['perfis/uRH']={nome:'Stefani RH',usuario:'rh'}; D['acessos/uRH']={perfil:'rh',mods:['rh'],locais:[],ativo:true};
  D['rh/config']={setores:['Manutenção'],pjPag:{ini:'08:00',fim:'18:00',intv:72,tol:5}};
  D['rh/dados/funcionarios/f1']={nome:'MARCOS TESTE DA SILVA',tipo:'PJ',empresa:'NEXUS',cpf:'11122233344',cnpj:'12345678000190',setor:'Manutenção',funcao:'Mecânico',status:'Ativo',admissao:'2025-01-10',pjPag:{vh:28.41}};
  const H0={'2026-10-19':['07:55:00','17:17:00'],'2026-10-20':['07:55:00','17:35:00'],'2026-10-21':['07:55:00','18:03:00'],'2026-10-23':['07:56:00','17:48:24'],'2026-10-24':['08:09:00','17:41:00'],'2026-10-27':['07:58:00','18:01:00'],'2026-10-28':['07:57:00','17:58:00'],'2026-10-29':['07:58:00','18:00:51'],'2026-10-30':['08:00:00','18:00:00']};
  const dias={}; Object.entries(H0).forEach(([k,[e,s]])=>{ dias[k]={'11122233344':{p:1,t:[e+' PORTARIA',s+' PORTARIA']}}; });
  D['rh/dados/almoco/2026-10']={mes:'2026-10',dias,pessoas:{'11122233344':{n:'MARCOS TESTE DA SILVA',e:'NEXUS'}},imp:[]};
  D['rh/dados/pjpag/2026-10-2']={pid:'2026-10-2',pes:{f1:{dsc:{x:[{id:'d1',t:'Uniforme',v:32.9}]}}}};
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'rh','rh1234'); await H.dorme(3000);
  await p.evaluate(()=>{ const J=window.RHPJPag._J; J.per='2026-10-2'; J.aba='lista'; __T.go('rhpjpag'); window.Painel.render(); }); await H.dorme(2500);
  await p.evaluate(()=>{ const J=window.RHPJPag._J; J.ab='f1'; J.tab='horas'; window.Painel.render(); }); await H.dorme(1200);
  const pegaPdf=async sel=>{ await p.evaluate(()=>{ window.__txt=[]; window.__pgs=[]; }); await p.click(sel); await H.dorme(1500);
    await p.evaluate(()=>{ const J=window.jspdf&&window.jspdf.jsPDF; if(J&&!J.prototype.__pt){ J.prototype.__pt=1; const t0=J.prototype.text; J.prototype.text=function(t){ window.__txt=(window.__txt||[]).concat([].concat(t)); return t0.apply(this,arguments); }; const s0=J.prototype.save; J.prototype.save=function(n){ window.__pgs=(this.pages||[]).map(c=>c.toDataURL('image/png')); return s0.apply(this,arguments); }; } window.__txt=[]; });
    await p.click(sel); await H.dorme(1800); return p.evaluate(()=>({t:(window.__txt||[]).join(' | '),arq:window.__pjpRelArq,pgs:window.__pgs||[]})); };
  const r=await pegaPdf('.pjp-g [data-act=pjp-relpj]');
  ok('Gaveta da pessoa tem "Acessos para o PJ" e baixa o PDF', /^Acessos-Marcos-Teste-2026-10-2\.pdf$/.test(r.arq||''), r.arq);
  ok('Cabeçalho: registro de acessos, prestador com CNPJ e período', /Registro de acessos às dependências/.test(r.t)&&/Marcos Teste da Silva · CNPJ 12\.345\.678\/0001-90/.test(r.t)&&/16\/10\/2026 a 31\/10\/2026/.test(r.t), r.t.slice(0,250));
  ok('Acessos e as horas do pagamento (sábado 24/10: 08:09 · 17:41 · 12h30; sexta 23/10: 8h36)', /24\/10 \| sábado \| 08:09 \| 17:41 \| 12h30/.test(r.t)&&/23\/10 \| sexta \| 07:56 \| 17:48 \| 8h36/.test(r.t), (r.t.match(/23\/10.{0,90}/)||[''])[0]);
  ok('Juridicamente enxuto: sem horário combinado, tolerância, hora extra, correções, valores nem CPF', !/combinado|toler|hora extra|× 1,5|Conta como|Corrigido|R\$|11122233344|111\.222/i.test(r.t), r.t.slice(0,300));
  ok('Só dias com registro (22/10 sem acesso não aparece) e o total igual ao pagamento (81h34)', !/22\/10/.test(r.t)&&/Dias com registro: 9/.test(r.t)&&/Total: 81h34 \(81,57 h\)/.test(r.t), (r.t.match(/Dias com registro.{0,60}/)||[''])[0]);
  ok('Linha de ciente do PJ', /Ciente: Marcos Teste da Silva/.test(r.t), '');
  const lg=await p.evaluate(()=>(window.__img||0)); 
  if(process.env.SHOT){ const fs=require('fs'); r.pgs.forEach((u,k)=>fs.writeFileSync('/tmp/pjrel-'+(k+1)+'.png',Buffer.from(u.split(',')[1],'base64'))); }
  await p.evaluate(()=>{ window.RHPJPag._J.ab=''; window.Painel.render(); }); await H.dorme(800);
  const dbg=await p.evaluate(()=>({n:document.querySelectorAll('[data-act=pjp-relpjs]').length,rs:(window.RHPJPag._J._rsT||[]).length}));
  const r2=await pegaPdf('[data-act=pjp-relpjs]');
  ok('"Acessos dos PJ" no topo baixa o relatório de todos da lista', /^Acessos-.*2026-10-2\.pdf$/.test(r2.arq||'')&&r2.pgs.length>=1&&/Marcos Teste da Silva/.test(r2.t), r2.arq);
  ok('Sem erros', !er.length, er.join(' | '));
  const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(fl?1:0); })();
