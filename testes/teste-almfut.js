/* 23/12: folha de um dia futuro (ex.: segunda), preparada antes, sem Face ID; e a conta da folha vinda da lista, com o Face ID só como conferência. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,260):'')); };
const iso=x=>x.toISOString().slice(0,10), hj=iso(new Date()), m=hj.slice(0,7), lista=require('./lista-ficticia.json');
(async()=>{ const {d}=seedManut(x=>x); const D=d.docs;
 const F=(id,nome,cpf)=>{ D['rh/dados/funcionarios/'+id]={nome,cpf,tipo:'CLT',status:'Ativo',admissao:'2020-01-01'}; };
 F('a','ALBERTO RAMOS DA SILVA','11111111111'); F('i','IASMYN CAVALCANTE','44444444444'); F('s','ARTHUR SALES','55555555555');
 D['rh/config']=Object.assign({},D['rh/config']||{},{almoco:{listaFolha:lista,fora:{'55555555555':{em:new Date().toISOString(),por:'RH'}},ausencias:[{id:'au1',cpf:'44444444444',nome:'IASMYN CAVALCANTE',tipo:'semana',dias:[0,1,2,3,4,5,6],de:'2026-01-01'}]}});
 D['rh/dados/almoco/'+m]={mes:m,pessoas:{'11111111111':{n:'ALBERTO RAMOS DA SILVA'}},dias:{[hj]:{'11111111111':{a:'11:40'}}},imp:[]};
 const B=await H.abrir({viewport:{width:1440,height:1000}}); const p=B.page; let erros=[]; p.on('pageerror',e=>erros.push(e.message)); await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(2000);
 await p.evaluate(()=>__T.go('rhalmoco')); await H.dorme(800); await p.evaluate(x=>{ const a=window.RHAlmoco._A; a.vis='dia'; a.dia=x; },hj); await p.evaluate(()=>__T.go('rhalmoco')); await H.dorme(1200);
 const fut=await p.$$eval('.alm-dias .alm-fut',xs=>xs.map(x=>x.dataset.v));
 ok('A tira dos dias tem os próximos 5 dias úteis para preparar a folha', fut.length===5&&fut.every(x=>x>new Date().toISOString().slice(0,10))&&!fut.some(x=>x.slice(5)==='12-25')&&fut.every(x=>{ const w=new Date(x+'T12:00').getDay(); return w!==0&&w!==6; }), fut.join(','));
 const ct=await p.evaluate(()=>((document.querySelector('.alm-conta')||{}).innerText||'').replace(/\s+/g,' ')+' | '+((document.querySelector('.alm-ctf')||{}).innerText||'').replace(/\s+/g,' '));
 ok('A conta da folha vem da lista (na lista − marcados); o Face ID fica só como conferência', /Folha para assinar \d+ = \d+ na lista − \d+ marcados/.test(ct)&&/Conferência pelo Face ID:/.test(ct)&&!/para marcar/.test(ct), ct);
 await p.click(`.alm-dias .alm-fut[data-v="${fut[0]}"]`); await H.dorme(1500);
 const t=await p.evaluate(()=>(document.querySelector('#view')||document.body).innerText.replace(/\s+/g,' '));
 ok('Escolher o dia abre a folha dele (almoço e café), dizendo que não depende do Face ID', /Folha de .*-feira|Folha de (sábado|domingo)/.test(t)&&/Não depende do Face ID/.test(t)&&/Folha de assinatura do almoço · /.test(t)&&/Folha de assinatura do café · /.test(t)&&!/Almoçaram até agora/.test(t), t.slice(0,400));
 await p.screenshot({path:'/tmp/almfut.png'});
 const ab=await p.$('[data-act="alm-fabre"]'); if(ab){ await ab.click(); await H.dorme(800); }
 const fm=await p.evaluate(()=>(document.querySelector('.alm-fm')||{}).innerText||'');
 ok('A folha do dia futuro abre com a lista e já marca quem tem ausência programada e quem não almoça na empresa', /Iasmyn/i.test(fm)&&/Arthur/i.test(fm)&&/(Não almoça|programado)/i.test(fm), fm.replace(/\s+/g,' ').slice(0,300));
 const dv=await p.evaluate(()=>window.RHAlmoco._A.fut); ok('Marcar e imprimir nesse modo usam o dia escolhido (A.fut)', dv===fut[0], dv);
 const fx=await p.$('[data-act="alm-fx"]'); await p.keyboard.press('Escape').catch(()=>{}); await H.dorme(300);
 await p.evaluate(()=>{ const x=document.querySelector('[data-act="alm-fx"],.alm-fm [data-act="alm-ffecha"]'); }); await p.evaluate(()=>{ window.RHAlmoco._A.folhaAb=false; window.RHAlmoco._A.fut=''; }); await p.evaluate(()=>__T.go('rhalmoco')); await H.dorme(800);
 ok('Voltar para hoje mostra o dia normal', !!(await p.$('.alm-v2k')), '');
 ok('Sem erros', !erros.length, erros.join(' | '));
 await B.browser.close(); const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHARAM':'TODOS PASSARAM'); process.exit(f?1:0); })();
