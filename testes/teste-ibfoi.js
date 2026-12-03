/* 03/12/2026 · Buscar item (TV): separa o que já saiu do que ainda falta sair. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), T0=new Date().toISOString();
 const it=(c,q)=>({cod:c,desc:'ARGAMASSA '+c+' 20 KG',un:'SC',qtd:q,pend:q});
 D['agendamentos/a1']={pedido:'600001',carga:'1111111',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE UM',status:'agendado',aberto:true,data:HJ,itens:[it('AC0001',100)],hist:[]};
 D['agendamentos/a2']={pedido:'600002',carga:'2222222',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLIENTE DOIS',status:'agendado',aberto:true,data:HJ,itens:[it('AC0001',30)],hist:[]};
 D['bordo/e1']={dia:HJ,ord:1,placa:'AAA1A11',mot:'AINDA AQUI',cli:'CLIENTE UM',peds:['600001'],agIds:['a1'],cheg:T0,et:{},agKind:'agendado',veic:'truck',tipo:'carrega'};
 D['bordo/e2']={dia:HJ,ord:2,placa:'BBB2B22',mot:'JA SAIU',cli:'CLIENTE DOIS',peds:['600002'],agIds:['a2'],cheg:T0,et:{mix:T0,fat:T0,carr:T0,fim:T0},agKind:'agendado',veic:'truck',tipo:'carrega'};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1600,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1200); await p.click('[data-act="bd-ib"]'); await H.dorme(400); await p.keyboard.type('ac0001'); await H.dorme(500);
 const r=await p.evaluate(()=>({tot:(document.querySelector('.bd-ibtot')||{}).innerText||'', rows:[...document.querySelectorAll('.bd-ibtab tbody tr')].map(t=>(t.className||'-')+':'+t.children[1].innerText)}));
 ok('Mostra "Falta sair 100 sc" e "já saiu 30 sc · total 130 sc"', /Falta sair 100 sc/.test(r.tot)&&/já saiu 30 sc/.test(r.tot)&&/total 130 sc/.test(r.tot), r.tot.replace(/\n/g,' | '));
 ok('Quem falta vem primeiro; quem saiu fica por último, em cinza', r.rows.join()==='-:AINDA AQUI,foi:JA SAIU', r.rows.join());
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
