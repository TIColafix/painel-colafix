/* 02/12/2026 · lateral: recolher/abrir as telas de cada módulo (setinha), lembrado no aparelho. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs; d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend','comercial'],ativo:true};
 const B=await H.abrir({viewport:{width:1500,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500); await p.evaluate(()=>__T.go('agcal')); await H.dorme(1000);
 const st=()=>p.evaluate(()=>({v:__T.S().view,ag:document.querySelector('.navbtn[data-mod="agend"]+.gxg-sub').hidden,bd:document.querySelector('.navbtn[data-mod="bordo"]+.gxg-sub').hidden,tg:document.querySelectorAll('.nf-tg').length}));
 let s=await st(); ok('Setinha nos módulos com telas embaixo, tudo aberto', s.tg===2&&!s.ag&&!s.bd, JSON.stringify(s));
 await p.click('.nf-tg[data-navtog="bordo"]'); await H.dorme(300); s=await st(); ok('Recolhe só o Diário de bordo, sem trocar de tela', s.bd&&!s.ag&&s.v==='agcal', JSON.stringify(s));
 await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(1200); s=await st(); ok('Continua recolhido depois de redesenhar o menu', s.bd, JSON.stringify(s));
 await p.reload(); await H.dorme(3500); s=await st(); ok('Lembrado depois de recarregar', s.bd&&!s.ag, JSON.stringify(s));
 await p.click('.nf-tg[data-navtog="bordo"]'); await H.dorme(300); s=await st(); ok('Toca de novo e abre', !s.bd, JSON.stringify(s));
 ok('Sem erros no console', !er.length, er.join(' | ')); await B.browser.close();
 const f=res.filter(r=>!r.ok).length; console.log('\n'+(res.length-f)+'/'+res.length+' passaram'); process.exit(f?1:0); })();
