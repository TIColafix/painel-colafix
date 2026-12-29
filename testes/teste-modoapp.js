/* 29/12/2026 · Modo app no login do Fernando (js/102-modo-app.js): cabeçalho petróleo com a logo, hora, tema e avatar (Sair) em vez do
   topo do painel; conteúdo das telas igual; barra de baixo flutuante. Outros logins não mudam. Números inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs; const AM=ymd(new Date(Date.now()+864e5));
 D['config/geral'].siloConsumoAreia={'Linha 1':'a1','Linha 2':'a1'}; D['itens/AC3001'].kgAreia=15;
 D['silos/a1']={saldoKg:55000,medidoEm:new Date(Date.now()-3600e3).toISOString(),atualizadoEm:new Date(Date.now()-3600e3).toISOString(),origem:'medicao'};
 D['ordens/5101']={num:'5101',produto:'AC3001 - ARGAMASSA AC3 20KG',linha:'Linha 1',data:AM,turno:'Dia todo',total:1000,status:'aberta',criadaEm:'2026-12-01T10:00:00.000Z'};
 d.users['fernando@painel-colafix.app']={uid:'uFER',pass:'fer123',nome:'Fernando Teste'}; D['perfis/uFER']={nome:'Fernando Teste',usuario:'fernando'}; D['acessos/uFER']={perfil:'consulta',mods:['silosver','cal'],locais:[],ativo:true,blocos:[{t:'atalhos',s:'g',p:{views:['calendario','silosver']}}]};
 const B=await H.abrir({viewport:{width:390,height:844},ctx:{isMobile:true,hasTouch:true}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fernando','fer123'); await H.dorme(3500);
 const T={painel:/Boa (tarde|noite|dia|manhã), Fernando|Bom dia, Fernando/,areiaamanha:/Areia de amanhã/,silosver:/Nível dos silos/,calendario:/Programação|Produção|Calendário/};
 for(const v of Object.keys(T)){ await p.evaluate(v=>__T.go(v),v); await H.dorme(1400);
  const s=await p.evaluate(()=>({hero:(document.querySelector('#view > .apx-hero h1')||{}).innerText||'',logo:!!document.querySelector('#view > .apx-hero img[src*="logo-colafix-escuro"]'),top:getComputedStyle(document.querySelector('header.top')).display,head:[...document.querySelectorAll('#view > .head')].every(h=>getComputedStyle(h).display==='none'),tabs:[...document.querySelectorAll('#view > nav.tabs')].every(h=>getComputedStyle(h).display==='none'),nav:getComputedStyle(document.getElementById('cps-nav')).display}));
  ok(`${v}: cabeçalho petróleo com a logo e o título, sem o topo do painel, sem o cabeçalho e as abas antigas`, T[v].test(s.hero)&&s.logo&&s.top==='none'&&s.head&&s.tabs&&s.nav==='grid', JSON.stringify(s)); }
 await p.evaluate(()=>__T.go('silosver')); await H.dorme(1200);
 ok('O conteúdo continua igual (os silos com o Silo Verde)', await p.evaluate(()=>/Silo Verde/.test(document.getElementById('view').innerText)));
 await p.click('.apx-hero .cgx-av:not(.apx-tema)'); await H.dorme(600);
 ok('O avatar abre o menu da conta com Sair', await p.evaluate(()=>{ const m=document.getElementById('pf-menu'); return !!m&&/Sair/.test(m.innerText); }));
 await p.click('.apx-hero h1'); await H.dorme(300);
 const t0=await p.evaluate(()=>document.documentElement.outerHTML.length&&(document.documentElement.dataset.tema||document.documentElement.className||'')+'|'+(document.getElementById('tp-tema').getAttribute('aria-label')||''));
 await p.click('.apx-hero [data-act="apx-tema"]'); await H.dorme(600);
 const t1=await p.evaluate(()=>(document.documentElement.dataset.tema||document.documentElement.className||'')+'|'+(document.getElementById('tp-tema').getAttribute('aria-label')||''));
 ok('O botão ◐ do cabeçalho troca o tema, como o do topo', t0!==t1, t0+' → '+t1);
 await p.click('#cps-nav [data-go="areiaamanha"]'); await H.dorme(1200);
 ok('A barra de baixo dele continua levando às telas', await p.evaluate(()=>__T.S().view==='areiaamanha'&&!!document.querySelector('#view > .apx-hero')));
 ok('Sem erro na página', !er.length, er.join(' | ')); await B.browser.close();
 { const B2=await H.abrir({viewport:{width:390,height:844},ctx:{isMobile:true,hasTouch:true}}); const q=B2.page; await H.preparar(q,d); await q.goto(H.BASE); await H.entrar(q,'iasmyn','senha123'); await H.dorme(3000);
   ok('Outro login (a dona) não muda: topo do painel e sem o cabeçalho novo', await q.evaluate(()=>!document.body.classList.contains('apx-on')&&!document.querySelector('.apx-hero')&&getComputedStyle(document.querySelector('header.top')).display!=='none')); await B2.browser.close(); }
 console.log('teste-modoapp', res.filter(Boolean).length+'/'+res.length);
})();
