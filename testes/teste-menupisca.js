/* Lateral (30/11, vídeo "viu o jeito que a lateral pisca?"): login com Agendamentos + Diário de bordo; redesenhar a tela não pode
   tirar e pôr de novo as telas embaixo de cada módulo. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs;
 d.users['juliana@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Juliana'}; D['perfis/uFAT']={nome:'Juliana',usuario:'juliana'}; D['acessos/uFAT']={perfil:'outro',mods:['agend','bordo'],locais:[],ativo:true};
 const B=await H.abrir({viewport:{width:1440,height:900}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'juliana','fat123'); await H.dorme(3000);
 await p.evaluate(()=>__T.go('agendamentos')); await H.dorme(1500);
 const r=await p.evaluate(async()=>{ const nl=document.getElementById('navlist'); let tirou=0; const mo=new MutationObserver(ms=>ms.forEach(m=>m.removedNodes.forEach(n=>{ if(n.classList&&(n.classList.contains('gxg-sub')||n.classList.contains('navbtn'))) tirou++; }))); mo.observe(nl,{childList:true});
   for(let i=0;i<10;i++){ window.Painel.render(); await new Promise(r=>setTimeout(r,30)); } mo.disconnect(); return {tirou,subs:nl.querySelectorAll('.gxg-sub').length}; });
 ok('10 redesenhos sem tirar nada da lateral', r.tirou===0&&r.subs===2, JSON.stringify(r));
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(800);
 const c=await p.evaluate(()=>({mod:[...document.querySelectorAll('#navlist [data-mod]')].map(b=>b.dataset.mod+':'+(b.getAttribute('aria-current')||'')),sub:[...document.querySelectorAll('#navlist .gxg-sub [aria-current="page"]')].map(b=>b.dataset.go)}));
 ok('Trocar de módulo ainda marca o módulo e a tela certos', c.mod.includes('bordo:page')&&c.sub.join()==='bordo', JSON.stringify(c));
 await p.evaluate(()=>__T.go('agcal')); await H.dorme(800);
 const c2=await p.evaluate(()=>[...document.querySelectorAll('#navlist .gxg-sub [aria-current="page"]')].map(b=>b.dataset.go).join());
 ok('Trocar de tela dentro do módulo marca a tela', c2==='agcal', c2);
 ok('Sem erros', !er.length, er.join(' | '));
 const fl=res.filter(x=>!x.ok).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(fl?1:0); })();
