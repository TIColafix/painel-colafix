/* Diário de bordo (30/11): o menu ⋯ abre por cima da tela, sem rolar dentro da tabela. Dados inventados. */
process.env.DATA=process.env.DATA||'2026-11-28T09:30';
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs; const HJ='2026-11-28';
 d.users['juliana@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Juliana'}; D['perfis/uFAT']={nome:'Juliana',usuario:'juliana'}; D['acessos/uFAT']={perfil:'outro',mods:['bordo'],locais:[],ativo:true};
 D['config/bordo']={reps:[],lim:{mix:60,fat:30,carr:60,fim:30}};
 D['bordo/b1']={dia:HJ,ord:1,placa:'ABC1D23',mot:'MOTORISTA',cli:'CLIENTE',veic:'TRUCK',tipo:'carrega',peds:['170172'],cheg:'2026-11-28T10:00:00.000Z',et:{},al:{}};
 const B=await H.abrir({viewport:{width:1440,height:800}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'juliana','fat123'); await H.dorme(2600);
 await p.evaluate(()=>__T.go('bordo')); await H.dorme(1500);
 await p.click('[data-act="bd-mais"]'); await H.dorme(500);
 const r=await p.evaluate(()=>{ const m=document.querySelector('.bd-mnl'), w=document.querySelector('.bd-tw'), q=m.getBoundingClientRect(); return {pos:getComputedStyle(m).position,vis:getComputedStyle(m).visibility,t:q.top,b:q.bottom,l:q.left,r:q.right,iw:innerWidth,ih:innerHeight,rola:w.scrollHeight>w.clientHeight+2,n:m.querySelectorAll('button').length}; });
 ok('Menu ⋯ aparece inteiro na tela, por cima (fixo)', r.pos==='fixed'&&r.vis==='visible'&&r.t>=0&&r.b<=r.ih&&r.l>=0&&r.r<=r.iw&&r.n>0, JSON.stringify(r));
 ok('A tabela não ganha barra de rolagem para o lado de baixo', !r.rola, JSON.stringify(r));
 if(process.env.SHOT) await p.screenshot({path:'/tmp/sh/bd-menu.png'});
 for(const w of [1440,1366]){ await p.setViewportSize({width:w,height:800}); await H.dorme(400); const z=await p.evaluate(()=>{ const t=document.querySelector('.bd-tab'), w=document.querySelector('.bd-tw'), m=document.querySelector('.bd-mnb').getBoundingClientRect(); return {tw:t.getBoundingClientRect().width,cw:w.clientWidth,mr:m.right,iw:innerWidth}; });
   ok('Em '+w+' px a fila cabe na tela (Pedido e ⋯ à vista, sem rolar)', z.tw<=z.cw+1&&z.mr<=z.iw, JSON.stringify(z)); if(process.env.SHOT) await p.screenshot({path:'/tmp/sh/bd-'+w+'.png'}); }
 ok('Sem erros', !er.length, er.join(' | '));
 const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); await B.browser.close(); process.exit(f?1:0); })();
