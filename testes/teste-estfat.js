/* 04/12/2026 · "se já foi faturado não precisa mais contar estoque": caminhão com Faturado no diário e carga "Faturada total" no Focco
   ficam fora da conta de estoque (janela, TV, Totais, transferência). Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es)=>({c,d:'ARGAMASSA '+c,q,ca:0,at:0,um:'SC',es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '02122602':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'146592',cli:'CLIENTE FATURADO DIARIO',it:[gi('AC0005',1360,1312)]}]},
   '02122603':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Faturada total',peds:[{n:'146593',cli:'CLIENTE FATURADO FOCCO',it:[gi('AC0001',192,0)]}]}}};
 D['bordo/e1']={dia:HJ,ord:1,placa:'FAT1A11',mot:'ROUGET TESTE',cli:'CLIENTE FATURADO DIARIO',peds:['146592'],cheg:T(90),et:{mix:T(60),fat:T(60)},agKind:'sem',veic:'carreta',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:2,placa:'FAT2B22',mot:'OUTRO TESTE',cli:'CLIENTE FATURADO FOCCO',peds:['146593'],cheg:T(50),et:{},agKind:'sem',veic:'carreta',tipo:'carrega'};
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:96,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1800,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 const cel=pl=>p.evaluate(pl=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>x.innerText.includes(pl)); const c=r&&r.querySelector('td.cg'); return c?c.innerText.replace(/\s+/g,' '):''; },pl);
 ok('TV: caminhão já faturado não mostra "sem estoque"', !/sem estoque|transferir/.test(await cel('FAT1A11')), await cel('FAT1A11'));
 ok('TV: carga "Faturada total" no Focco não mostra "sem estoque"', !/sem estoque|transferir/.test(await cel('FAT2B22')), await cel('FAT2B22'));
 await p.click('[data-act="bd-tvit"][data-v="e1"]'); await H.dorme(600);
 const lin=await p.evaluate(()=>[...document.querySelectorAll('.bd-tvit tbody tr')].map(r=>r.innerText.replace(/\s+/g,' ')).join(' | '));
 ok('Janela da carga: estoque aparece como "faturado", sem "faltam"', /faturado/.test(lin)&&!/faltam|−48/.test(lin), lin);
 await p.click('.bd-tvit .bd-tvitc'); await H.dorme(300); await p.click('[data-act="bd-tot"]'); await H.dorme(700);
 const tot=await p.evaluate(()=>{ const x=document.querySelector('.bd-tvit[aria-label="Totais do dia"]'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Totais: sem "sem estoque suficiente" e sem transferência para o que já foi faturado', !/sem estoque suficiente/.test(tot)&&!/Transferência/.test(tot)&&/faturado/.test(tot), tot.slice(0,500));
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
