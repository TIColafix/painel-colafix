/* RH · Almoço (28/12): o dia de hoje sempre aparece na faixa de dias, mesmo antes da primeira passagem do Face ID, e a tela abre nele. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,240):'')); };
const f=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'), hj=f(new Date()), m=hj.slice(0,7);
(async()=>{ const {d}=seedManut(x=>x); const D=d.docs; const ant=m+'-01'===hj?null:m+'-01';
  D['rh/dados/almoco/'+m]={mes:m,pessoas:{'11111111111':{n:'ANA ALVES'}},dias:ant?{[ant]:{'11111111111':{p:1,a:'11:40',t:['07:00:00 Portaria','11:40:00 REFEITÓRIO']}}}:{},imp:[]};
  const B=await H.abrir({viewport:{width:1440,height:1000}}); const p=B.page; const erros=[]; p.on('pageerror',e=>erros.push(e.message)); await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2000);
  await p.evaluate(()=>__T.go('rhalmoco')); await H.dorme(1500);
  const t=await p.evaluate(h=>{ const b=document.querySelector('.alm-dias [data-act="alm-dia"][data-v="'+h+'"]'); return {tem:!!b,sel:b&&b.getAttribute('aria-pressed'),txt:b&&b.innerText.replace(/\n/g,' '),av:!!document.querySelector('.alm-hj0av')}; },hj);
  ok('Hoje ('+hj+') aparece na faixa sem nenhuma passagem, marcado "sem Face ID", e a tela abre nele', t.tem&&t.sel==='true'&&/hoje/.test(t.txt)&&/Face ID/.test(t.txt)&&t.av, JSON.stringify(t));
  if(ant){ await p.click('.alm-dias [data-act="alm-dia"][data-v="'+ant+'"]'); await H.dorme(800);
    ok('Clicar num dia com passagens continua funcionando (1 almoçou)', await p.evaluate(a=>document.querySelector('.alm-dias [data-v="'+a+'"]').getAttribute('aria-pressed')==='true'&&/1 almoçaram/.test(document.getElementById('view').innerText),ant));
    await p.click('.alm-dias [data-act="alm-dia"][data-v="'+hj+'"]'); await H.dorme(800); }
  ok('A faixa da folha de hoje continua lá (dá para preparar e imprimir)', await p.evaluate(()=>!!document.querySelector('.alm-fbar [data-act="alm-fabre"]')));
  await p.click('.alm-fbar:not(.cf-bar) [data-act="alm-fabre"]'); await H.dorme(800);
  ok('Folha de hoje sem Face ID: o botão "Marcar à mão quem não veio"', await p.evaluate(()=>/Marcar à mão quem não veio/.test((document.querySelector('.alm-fm')||{}).innerText||'')));
  await p.click('.alm-fm [data-act="alm-fsem"]'); await H.dorme(700);
  ok('Clicando, aparece a busca para marcar quem não veio', await p.evaluate(()=>!!document.querySelector('.alm-fm #alm-fbusca')));
  ok('Sem erros na página', !erros.length, erros.join(' | '));
  await p.screenshot({path:'/home/claude/hoje.png',clip:{x:230,y:60,width:1210,height:620}});
  await B.browser.close(); process.exit(0); })().catch(e=>{ console.error('ERRO',e); process.exit(1); });
