/* EVA (30/11): "Como funciona X?" (as sugestões da própria EVA) responde o guia do módulo, não um número. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,240):'')); };
(async()=>{ const {d}=H.seed(); const B=await H.abrir({viewport:{width:1440,height:900}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 const pr=async q=>{ await p.evaluate(q=>Painel.eva.perguntar(q),q); await H.dorme(700); return p.evaluate(()=>{ const m=Painel.eva._E.msgs.filter(x=>x.r).pop(); return m?m.r:null; }); };
 let r=await pr('Como funciona Agendamentos?'); ok('"Como funciona Agendamentos?" explica o módulo', r&&/Agendamentos/.test(r.t)&&!/Cargas de hoje/.test(r.t), JSON.stringify(r&&{t:r.t,s:r.s}));
 r=await pr('Como funciona Diário de bordo da expedição?'); ok('"Como funciona Diário de bordo da expedição?" explica o diário', r&&/Diário de bordo/.test(r.t), JSON.stringify(r&&{t:r.t,s:r.s}));
 r=await pr('como funciona o agendamento'); ok('Escrito do jeito da pessoa também acha', r&&/Agendamentos/.test(r.t), JSON.stringify(r&&{t:r.t}));
 r=await pr('cargas de hoje'); ok('Pergunta de número continua indo para os dados', r&&/Cargas de hoje/.test(r.t), JSON.stringify(r&&{t:r.t}));
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
