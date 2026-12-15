/* 15/12/2026 · "algumas cargas eu gostaria de separar antecipadamente: um botão que crie um PDF para separar e deixe avisado que está separado".
   Cartões dos Agendamentos (Do Focco e agendados com carga) → "📦 Separar antes" baixa o PDF e grava sepantes/<carga>; o cartão passa a
   mostrar "✓ Separada antecipadamente"; Desfazer. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString(), AM=ymd(new Date(Date.now()+864e5));
 const gi=(c,q)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC'});
 D['cargasfocco/gerenciar']={lido:T(1),em:T(1),cargas:{'16122604':{dia:AM,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',transp:'TRANSPORTES TESTE',peds:[{n:'146877',cli:'PISOCENTER TESTE',it:[gi('AC0005',200),gi('AC0001',48)]},{n:'146878',cli:'PISOCENTER TESTE',it:[gi('AC0005',100)]}]}}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1700,height:1000},acceptDownloads:true}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message)); p.on('dialog',x=>x.accept());
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(4000);
 const card=()=>p.evaluate(()=>{ const c=[...document.querySelectorAll('.bd-cdfoc')].find(x=>/16122604/.test(x.innerText)); return c?c.innerText.replace(/\s+/g,' '):''; });
 ok('Cartão do Focco tem o botão "Separar antes"', /Separar antes/.test(await card()), await card());
 const dl=p.waitForEvent('download',{timeout:20000}).catch(()=>null);
 await p.click('[data-act="bd-sepa"][data-v="16122604"]'); const f=await dl; await H.dorme(1500);
 ok('Baixa o PDF de separação da carga', !!f&&/separacao-antecipada-16122604\.pdf/.test(f.suggestedFilename()), f&&f.suggestedFilename());
 if(f&&process.env.JSPDF_REAL){ await f.saveAs('/tmp/sepant.pdf'); const tx=require('child_process').execSync('pdftotext -layout /tmp/sepant.pdf -').toString().replace(/\s+/g,' ');
  ok('PDF: título, paletes fechados (3 de AC0005 + 12 sc soltos), itens, pedidos e campos de assinatura', /Separação antecipada · Carga 16122604/.test(tx)&&/AC0005.*300 sc/.test(tx)&&/AC0001.*48 sc/.test(tx)&&/146877.*PISOCENTER/.test(tx)&&/Separado por/.test(tx), tx.slice(0,600)); }
 const doc=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['sepantes/16122604']);
 ok('Grava sepantes/16122604 com os itens somados (AC0005 300, AC0001 48), quem e quando', !!doc&&doc.its.length===2&&doc.its.find(i=>i.c==='AC0005').q===300&&doc.its.find(i=>i.c==='AC0001').q===48&&doc.por==='faturamento'&&!!doc.em&&doc.dia===HJ, JSON.stringify(doc));
 await p.evaluate(()=>__T.go('agcal')); await H.dorme(400); await p.evaluate(()=>__T.go('agsol')); await H.dorme(1500);
 const c2=await card();
 ok('O cartão passa a avisar "✓ Separada antecipadamente" com dia, hora e quem', /✓ Separada antecipadamente \d\d\/\d\d \d\d:\d\d · faturamento · 2 itens/.test(c2)&&!/📦 Separar antes/.test(c2), c2);
 ok('P.sepAntes acha pela carga com ou sem zero à esquerda', await p.evaluate(()=>!!window.Painel.sepAntes('016122604')&&!window.Painel.sepAntes('999')));
 const dl2=p.waitForEvent('download',{timeout:20000}).catch(()=>null); await p.click('[data-act="bd-sepapdf"]'); const f2=await dl2;
 ok('"PDF de novo" baixa outra vez', !!f2);
 await p.click('[data-act="bd-sepax"]'); await H.dorme(1500);
 const c3=await card(), doc3=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['sepantes/16122604']);
 ok('Desfazer: volta o botão e o registro fica como desfeito', /Separar antes/.test(c3)&&doc3.desfeito===true&&doc3.desfeitoPor==='faturamento', c3.slice(0,200));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
