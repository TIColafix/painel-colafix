/* 04/12/2026 · Transferência Colafix → Fixcol: carga com tudo em estoque fica levemente verde; falta na Fixcol que a Colafix tem = "transferir";
   Totais do dia mostra quanto enviar e gera o PDF. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 const gi=(c,q,es,um)=>({c,d:'ARGAMASSA CINZA '+c+' EMB PAPEL 20 KG COM DESCRICAO BEM COMPRIDA',q,ca:0,at:0,um:um||'SC',es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '0477777701':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'770001',cli:'FIXCOL TRANSF',it:[gi('AC0005',960,675)]}]},
   '0477777702':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',sit:'Fechada',fat:'Pendente',peds:[{n:'770002',cli:'FIXCOL FALTA',it:[gi('AC0001',96,0),gi('RS0007',3,0,'FD'),gi('AC0099',48,0)]}]},
   '0477777703':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'670003',cli:'COLAFIX OK',it:[gi('AC0005',96,2200),gi('AC0001',10,50),gi('RS0007',1,78,'FD')]}]}}};
 const ent=(id,o,pl,ped,cli)=>D['bordo/'+id]={dia:HJ,ord:o,placa:pl,mot:'MOT '+cli,cli,peds:[ped],cheg:T(30),et:{},agKind:'sem',veic:'carreta',tipo:'carrega'};
 ent('e1',1,'TRA1A11','770001','FIXCOL TRANSF'); ent('e2',2,'TRA2B22','770002','FIXCOL FALTA'); ent('e3',3,'TRA3C33','670003','COLAFIX OK');
 D['config/agendamentos']=Object.assign({},D['config/agendamentos']||{},{pp:{AC0001:48,AC0005:96}});
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1800,height:1000}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-tvaba"][data-v="diario"]'); await H.dorme(800);
 const cel=pl=>p.evaluate(pl=>{ const r=[...document.querySelectorAll('.bd-tvtab tbody tr')].find(x=>x.innerText.includes(pl)); const c=r&&r.querySelector('td.cg'); return c?{t:c.innerText.replace(/\s+/g,' '),ok:!!c.querySelector('.bd-tvcgb.estok')}:null; },pl);
 let c=await cel('TRA3C33'); ok('Carga com todos os itens em estoque fica levemente verde', c&&c.ok&&!/estoque|transferir/.test(c.t), JSON.stringify(c));
 c=await cel('TRA1A11'); ok('Falta na Fixcol que a Colafix tem: "transferir"', c&&/Fixcol · transferir/.test(c.t)&&!c.ok, JSON.stringify(c));
 c=await cel('TRA2B22'); ok('Falta que nem a Colafix cobre: "sem estoque"', c&&/sem estoque/.test(c.t), JSON.stringify(c));
 await p.click('[data-act="bd-tot"]'); await H.dorme(700);
 const tr=await p.evaluate(()=>{ const x=document.querySelector('.bd-transf'); return x?x.innerText.replace(/\s+/g,' '):''; });
 ok('Totais: "Enviar da Colafix para a Fixcol" com o total e o que falta produzir', /Transferência Colafix → Fixcol 3 materiais para enviar Enviar 325 sc · 3 fd 2 paletes fechados/.test(tr)&&/Falta produzir 104 sc/.test(tr), tr);
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:8000}).catch(()=>null),p.click('[data-act="bd-transfpdf"]')]);
 ok('Gera o PDF da transferência', dl&&/transferencia-colafix-fixcol-.*\.pdf/.test(dl.suggestedFilename()), dl&&dl.suggestedFilename());
 if(dl){ await dl.saveAs('/tmp/transf.pdf'); }
 await p.screenshot({path:'/tmp/transf-totais.png'});
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
