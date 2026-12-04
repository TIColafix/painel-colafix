/* 03/12/2026 · Nova solicitação: digitar/colar o nº da carga puxa os pedidos e o cliente (Focco ou agendamento); mesma carga nas 2 empresas pergunta qual. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date()), t=new Date().toISOString();
 D['cargasfocco/gerenciar']={lido:t,em:t,cargas:{'0312202306':{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',peds:[{n:'170384',cli:'DAISA'},{n:'170385',cli:'DAISA'}]},
   '0212202604':{dia:HJ,emp:'Empresa 1 - COLAFIX',peds:[{n:'600001',cli:'CLIENTE COLAFIX'}],outras:[{dia:HJ,emp:'Empresa 9 - FIXCOL ARGAMASSAS',peds:[{n:'700001',cli:'CLIENTE FIXCOL'}]}]}}};
 D['agendamentos/a1']={pedido:'555001',carga:'2122601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'JAQUELINE NUNES',status:'agendado',aberto:true,data:HJ,itens:[],hist:[]};
 D['config/bordo']={reps:[{id:'r1',nome:'Mateus',ativo:true,tok:'tk1'}],lim:{mix:60,fat:30,carr:60,fim:30}};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'faturamento'}; D['perfis/uFAT']={nome:'faturamento',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 const B=await H.abrir({viewport:{width:1500,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'fat','fat123'); await H.dorme(2500);
 await p.evaluate(()=>__T.go('agsol')); await H.dorme(1500);
 await p.click('[data-act="bd-n-abre"]'); await H.dorme(400);
 const chips=()=>p.evaluate(()=>[...document.querySelectorAll('#bd-n-chips .bd-chip')].map(c=>c.innerText.replace('×','').trim()));
 await p.fill('#bd-n-ped','312202306 '); await H.dorme(500);
 let c=await chips(), cli=await p.inputValue('#bd-n-cli');
 ok('Carga (sem o 0 da frente) puxa os 2 pedidos e o cliente', c.join()==='170384,170385'&&cli==='DAISA', c.join()+' · '+cli);
 ok('Mostra o aviso "Carga … 2 pedidos puxados"', /2 pedidos puxados/.test(await p.textContent('.bd-ninfo')));
 await p.click('[data-act="bd-n-px"]'); await p.click('[data-act="bd-n-px"]'); await H.dorme(300); await p.fill('#bd-n-cli','');
 await p.fill('#bd-n-ped','2122601 '); await H.dorme(500); c=await chips(); cli=await p.inputValue('#bd-n-cli');
 ok('Carga de 7 dígitos que está num agendamento puxa o pedido dele', c.join()==='555001'&&cli==='JAQUELINE NUNES', c.join()+' · '+cli);
 await p.click('[data-act="bd-n-px"]'); await H.dorme(300); await p.fill('#bd-n-cli','');
 await p.fill('#bd-n-ped','212202604 '); await H.dorme(500);
 ok('Mesma carga nas duas empresas: pergunta qual', (await p.$$('[data-act="bd-n-cgesc"]')).length===2);
 await p.click('[data-act="bd-n-cgesc"][data-v="1"]'); await H.dorme(400); c=await chips();
 ok('Escolhendo a Fixcol entra o pedido dela', c.join()==='700001', c.join());
 await p.fill('#bd-n-ped','170999 '); await H.dorme(300); c=await chips(); ok('Pedido comum continua entrando como pedido', c.includes('170999'), c.join());
 await p.selectOption('#bd-n-rep','r1'); await p.click('[data-act="bd-n-ok"]').catch(()=>{}); await H.dorme(1000);

 const sv=await p.evaluate(()=>Object.entries(JSON.parse(localStorage.getItem('__srv')).docs).filter(([k])=>k.startsWith('bordosol/')).map(([,v])=>v));
 ok('A solicitação grava os pedidos e o nº da carga', sv.some(x=>(x.peds||[]).includes('700001')&&x.carga==='212202604'), JSON.stringify(sv.map(x=>({p:x.peds,c:x.carga}))));
 if(process.env.SHOT){ await p.click('[data-act="bd-n-abre"]'); await H.dorme(500); await p.fill('#bd-n-ped','312202306 '); await H.dorme(400); await p.screenshot({path:'/tmp/solnova.png'}); }
 ok('Sem erros', !er.length, er.join('|'));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
