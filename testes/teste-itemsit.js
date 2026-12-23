/* 22/12/2026 · Controle PCP: 🔎 Buscar item e a situação do item (veredito, números, próximos dias, o que fazer). Base do teste-tvpcp (14/12): "Controle PCP" (só a administradora) — por linha: agora/ordens de hoje, cargas hoje e amanhã, falta produzir com a ordem. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,400):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, now=new Date(), t=now.toISOString(), HJ=ymd(now);
 const ut=[HJ]; let x=new Date(now); while(ut.length<3){ x=new Date(x.getTime()+864e5); if(![0,6].includes(x.getDay())) ut.push(ymd(x)); }
 Object.keys(D).filter(k=>k.startsWith('ordens/')||k.startsWith('agendamentos/')).forEach(k=>delete D[k]);
 const IT={AC0005:{d:'ARGAMASSA AC3 20 KG',a3:100,ln:['Linha 2']},AC0003:{d:'ARGAMASSA AC2 20 KG',a3:5000,ln:['Linha 1']},AC0009:{d:'ARGAMASSA PIC 20 KG',a3:0,ln:['Linha 1']}};
 const l={}; for(const c in IT){ l[c]={sal:1,a30:0,d:IT[c].d,a3:IT[c].a3,seg:0}; D['itens/'+c]={codigo:c,descricao:IT[c].d,linhas:IT[c].ln,ativo:true}; }
 D['pcpbase/itens']={l,atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; D['pcpbase/vendas']={mensal:{}};
 D['config/agendamentos']={transps:[],pp:{AC0005:96,AC0003:96,AC0009:96}};
 const it=(c,q)=>({cod:c,desc:IT[c].d,un:'SC',qtd:q,pend:q});
 D['agendamentos/a1']={pedido:'1',carga:'0712202601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI A',status:'agendado',aberto:true,data:HJ,itens:[it('AC0005',300),it('AC0003',192)],hist:[]};
const addD=(x,n)=>{ const y=new Date(x+'T12:00'); y.setDate(y.getDate()+n); return y.toISOString().slice(0,10); };
 D['agendamentos/a3']={pedido:'3',carga:'0712202603',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLI C',status:'agendado',aberto:true,data:addD(HJ,15),itens:[it('AC0005',96)],hist:[]}; /* 23/12: carga de daqui a 2 semanas */
D['agendamentos/a4']={pedido:'4',carga:'',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI E',status:'aguardando',aberto:true,data:'',itens:[it('AC0005',120)],hist:[]}; /* 23/12: esperando data */
D['cargasfocco/gerenciar']={lido:new Date().toISOString(),em:new Date().toISOString(),cargas:{'0712202601':{dia:HJ,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'1',cli:'CLI A',it:[{c:'AC0005',d:'ARGAMASSA AC3 20 KG',q:300,at:0,ca:0}]}]},
  '2812202610':{dia:addD(HJ,5),emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',peds:[{n:'10',cli:'CLI D',it:[{c:'AC0005',d:'ARGAMASSA AC3 20 KG',q:400,at:0,ca:0}]}]}}}; /* 23/12: carga montada no Focco sem agendamento */
D['agendamentos/a2']={pedido:'2',carga:'0712202602',empresa:{cod:'1',nome:'COLAFIX'},cliente:'CLI B',status:'agendado',aberto:true,data:ut[1],itens:[it('AC0005',200),it('AC0009',96)],hist:[]};
 D['ordens/6001']={num:'6001',produto:'AC0003 - '+IT.AC0003.d,linha:'Linha 1',data:HJ,turno:'Dia todo',total:1000,status:'aberta',criadaEm:t};
 D['ordens/6002']={num:'6002',produto:'AC0005 - '+IT.AC0005.d,linha:'Linha 2',data:ut[1],turno:'Dia todo',total:300,status:'aberta',criadaEm:t};
 D['ordens/6003']={num:'6003',produto:'AC0003 - '+IT.AC0003.d,linha:'Linha 1',data:ut[1],turno:'Dia todo',total:500,status:'aberta',criadaEm:t,rancho:'R1',rdb:{ent:{em:new Date(Date.now()-1800e3).toISOString()}}};
 D['entregas/e1']={ordem:'6001',num:'6001',linha:'Linha 1',em:new Date(Date.now()-3600e3).toISOString(),por:'uDONA',qtd:400};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Fátima'}; D['perfis/uFAT']={nome:'Fátima',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1920,height:1080}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE+'?tv=bordo'); await H.entrar(p,'iasmyn','senha123'); await H.dorme(4000);
 await p.click('.bd-tvt [data-v="pcp"]'); await H.dorme(1500);
 ok('TV do Controle PCP tem o botão "Buscar item"', !!(await p.$('.tpc [data-act="isx-busca"]')));
 await p.click('.tpc [data-act="isx-busca"]'); await H.dorme(700);
 await p.keyboard.type('ac3',{delay:40}); await H.dorme(400);
 const rs=await p.$$eval('#isx-rs [data-act="isx-abre"]',xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ')));
 ok('Pesquisa por nome: "ac3" põe primeiro o AC0005 (que está na Análise) com a situação', /AC0005/.test(rs[0])&&/Vai faltar|Coberto|Abaixo|queda/.test(rs[0]), rs.join(' | '));
 await p.keyboard.press('Enter'); await H.dorme(900);
 const jn=await p.evaluate(()=>{ const j=document.querySelector('dialog#cgd-jan[open]'); return j?j.innerText.replace(/\s+/g,' '):'sem janela'; });
 ok('Enter abre a situação do AC0005: veredito "Falta já"/"Vai faltar" com produzir e a ação', /AC0005/.test(jn)&&/(Falta já|Vai faltar)/.test(jn)&&/Produzir \d/.test(jn), jn.slice(0,400));
 ok('Números que decidem: venda média, cobertura, est. segurança, feito hoje', /Venda média\/dia/.test(jn)&&/Cobertura/.test(jn)&&/Est\. segurança/.test(jn)&&/Feito hoje/.test(jn));
 ok('Próximos dias úteis com entra/sai/saldo e "O que fazer"', /Próximos \d+ dias úteis/i.test(jn)&&/O que fazer/i.test(jn), '');
ok('"Como chega nesses números": a conta de hoje escrita (saldo − sai = saldo do dia) e o aviso de que Cargas conta só o agendado', /Como chega nesses números/i.test(jn)&&/Hoje: saldo 100 .*= .*−?\d/.test(jn)&&/Só entram as cargas agendadas e o estoque de segurança/i.test(jn), (jn.match(/Como chega[^]*?Embaixo/i)||[""])[0].slice(0,300));
ok('Cargas com o item nas próximas 4 semanas: agendadas + montadas no Focco sem agendamento (na data do Focco) + esperando data; a carga agendada não conta 2 vezes', /Cargas com este item/i.test(jn)&&/996 sc/.test(jn)&&/em 4 cargas/.test(jn)&&/1 montada no Focco sem agendamento/.test(jn)&&/Carga 712202601.*CLI A.*300/.test(jn)&&!/Carga 712202601[^]*Carga 712202601/.test(jn)&&/Carga 2812202610.*CLI D.*Focco, sem agendamento.*400/.test(jn)&&/Carga 712202603.*CLI C.*Fixcol.*96/.test(jn)&&/Esperando data 120/.test(jn)&&/Pedido 4.*CLI E.*120/.test(jn), (jn.match(/Cargas com este item[^]*$/i)||[''])[0].slice(0,500));
 ok('Ainda mostra as cargas e as ordens abertas do item', /712202601/.test(jn)&&/6002/.test(jn));
 ok('Não se contradiz: a OP 6002 (amanhã) não "cobre" a falta de hoje', /só depois/.test(jn)&&!/cobre a falta\./.test(jn), (jn.match(/Falta produzir[^.]*\.[^.]*\.[^.]*\./)||[''])[0]);
 await p.screenshot({path:'/tmp/isx-jan.png'}); await p.evaluate(()=>{ const e=[...document.querySelectorAll('.cgw-h')].find(x=>/Cargas com este item/i.test(x.innerText)); if(e) e.scrollIntoView(); }); await H.dorme(300); await p.screenshot({path:'/tmp/isx-cgs.png'});
 await p.keyboard.press('Escape'); await H.dorme(400);
 /* tocar num item das decisões abre a mesma janela completa */
 const dc=await p.$('.tpc-dc[data-c="AC0005"],.tpc-fl[data-c="AC0005"]'); if(dc){ await dc.click(); await H.dorme(800); }
 const jn2=await p.evaluate(()=>{ const j=document.querySelector('dialog#cgd-jan[open]'); return j?j.innerText.replace(/\s+/g,' '):''; });
 ok('Tocar no item nas decisões abre a mesma situação completa', !dc||/Venda média\/dia/.test(jn2), dc?jn2.slice(0,120):'(item não está nas decisões desta linha)');
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
