/* 21/12/2026 · Tablet do supervisor de produção (login "supprod"): todas as linhas, sem crachá; abas Linhas · Pátio agora · Sai hoje.
   Linhas: Apontar (sem bipar folha), Parou/Voltou, Material, Manutenção. Pátio: um cartão por caminhão com itens e estoque.
   Sai hoje: ranking por produto com estoque e produzir. Dados inventados. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const D=d.docs, t=new Date().toISOString(), hj=(x=>new Date(x.getTime()-x.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date()), T=m=>new Date(Date.now()-m*60000).toISOString();
 D['config/geral'].paletes={'Linha 1':88,'Linha 2':88}; D['config/geral'].linhasOrdem=['Linha 1','Linha 2','Linha 3','Fixcol']; D['config/geral'].motivos=['Falta de cimento','Falta de areia','Manutenção','Outros'];
 D['ordens/5001'].rancho='4471230'; D['ordens/5001'].data=hj; D['ordens/5002'].data=hj;
 D['ordens/5003']={num:'5003',produto:'AC3001 - ARGAMASSA AC3 20KG',linha:'Linha 3',data:hj,turno:'Dia todo',total:500,status:'aberta',criadaEm:t};
 D['ordens/5005']={num:'5005',produto:'FX0001 - ARGAMASSA FIXCOL 20KG',linha:'Fixcol',data:hj,turno:'Dia todo',total:300,status:'aberta',criadaEm:t};
 D['ordens/5004']={num:'5004',produto:'AC0011 - ARGAMASSA CHAPISCO 20KG',linha:'Linha 1',data:hj,turno:'Dia todo',total:800,status:'aberta',criadaEm:t};
 D['ranchos/4471230']={numero:'4471230',criadoEm:t,ordens:[{num:'5001'}],itens:[{c:'CIM01',d:'CIMENTO CINZA',um:'kg',q:500},{c:'SAC01',d:'SACO VALVULADO AC3',um:'un',q:1000}]};
 D['entregas/e1']={ordem:'5001',num:'5001',linha:'Linha 1',em:T(200),por:'uDONA',qtd:100};
 /* pátio e agendados */
 const gi=(c,d,q,es)=>({c,d,um:'SC',q,at:0,sd:q,ca:0,kg:q*20,es});
 D['cargasfocco/gerenciar']={lido:T(2),em:T(2),cargas:{
   '2112202608':{dia:hj,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',pl:19200,peds:[{n:'170841',cli:'JR COM DE CIMENTO',it:[gi('AC0005','ARGAMASSA AC3 CINZA EMB PAPEL 20 KG',480,300),gi('RA0003','REJUNTE BEGE 4X1,3KG',20,50)]},{n:'170842',cli:'JR COM DE CIMENTO',it:[gi('AC0005','ARGAMASSA AC3 CINZA EMB PAPEL 20 KG',480,300)]}]} /* 23/12: o mesmo produto em 2 pedidos da carga */,
   '2112202699':{dia:hj,emp:'Empresa 9 - FIXCOL',sit:'Fechada',fat:'Pendente',peds:[{n:'170999',cli:'CLIENTE FIXCOL',it:[gi('FX0001','ARGAMASSA FIXCOL 20 KG',500,0)]}]},
   '2112202601':{dia:hj,emp:'Empresa 1 - COLAFIX',sit:'Fechada',fat:'Pendente',pl:9600,peds:[{n:'146932',cli:'SCHIRMANN MATERIAIS',it:[gi('AC0007','ARGAMASSA MULTIPLO USO 20 KG',480,2000)]}]}}};
 D['agendamentos/a1']={pedido:'170841',pedidos:['170841'],carga:'2112202608',empresa:{cod:'1',nome:'COLAFIX'},cliente:'JR COM DE CIMENTO',status:'agendado',aberto:true,data:hj,hora:'07:00',itens:[],hist:[]};
 D['agendamentos/a2']={pedido:'146932',pedidos:['146932'],carga:'2112202601',empresa:{cod:'1',nome:'COLAFIX'},cliente:'SCHIRMANN MATERIAIS',status:'agendado',aberto:true,data:hj,hora:'08:00',itens:[],hist:[]};
 D['bordo/e1']={dia:hj,ord:1,placa:'IUO2003',mot:'INACIO',cli:'JR COM DE CIMENTO',peds:['170841'],carga:'2112202608',cheg:T(95),et:{},agKind:'agendado',agData:hj,veic:'CARRETA',tipo:'car'};
 D['bordo/e2']={dia:hj,ord:2,placa:'IMB7H27',mot:'RODRIGO',cli:'SCHIRMANN',peds:['146932'],carga:'2112202601',cheg:T(30),et:{fat:T(10)},agKind:'agendado',agData:hj,veic:'TRUCK',tipo:'car'};
 D['agendamentos/a9']={pedido:'170999',pedidos:['170999'],carga:'2112202699',empresa:{cod:'9',nome:'FIXCOL'},cliente:'CLIENTE FIXCOL',status:'agendado',aberto:true,data:hj,hora:'09:00',itens:[],hist:[]};
 D['bordo/e10']={dia:hj,ord:10,placa:'IML0898',mot:'ROGERIO',cli:'ELEIDE KONIG',peds:['188399'],fora:'Nop Cimento',cheg:T(14),et:{},agKind:'sem',veic:'CAMIONETE',tipo:'pit'};
D['bordo/e9']={dia:hj,ord:9,placa:'FIX0001',mot:'MOTORISTA FIXCOL',cli:'CLIENTE FIXCOL',peds:['170999'],carga:'2112202699',cheg:T(60),et:{},agKind:'agendado',agData:hj,veic:'TRUCK',tipo:'car'};
 D['bordo/e3']={dia:hj,ord:3,placa:'AAA1111',mot:'JA FOI',cli:'X',peds:[],carga:'',cheg:T(300),et:{fim:T(100)},agKind:'sem',veic:'TOCO',tipo:'car'};

 D['config/agendamentos']=Object.assign({transps:[]},D['config/agendamentos']||{},{pp:{AC0005:96,RA0003:20}});
 D['itens/AC0007']={codigo:'AC0007',descricao:'ARGAMASSA MULTIPLO USO 20KG',palete:96}; /* 22/12: paletes pelo cadastro do item */
D['itemfotos/AC0005']={f:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAADwCAIAAACxN37FAAAKB0lEQVR4Xu3df2yU9QHH8e9z12uv116hK6XNEC2ICET5NXAGGIh1sMB+UARN+BXAHxtbtphIop1GTIwrBKMkxqgLmgCCpNCymG0G3dSA/JLyo4AUmaROEkchLYUr7dFre0tz7LxdjxZCafl+7v1K/4DyPM89933e/d73GvKcEw6HDaDCpfJEgHYEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkEDSkpUs/GmDeLi8SeUQ9YVrKtBx6lZzgat9Ol424hULb1QZNyt7M6a7uDTljzyLGju/0aCzty8HDHZ2dv0xYHHVczHd+guLItbdrWoGNrJuVuFJu1jU1b+Ws7ar55YmcHG9+f2DdDR0eZifmmik7Vds3Tls3QNs4ZtrNrzG0KmpVGT7J07WFT0FEsNnqGjeNsTdB2vfDpsWX8rQma6blXWDdJ2xc00Ak7grbl9U6bFVfBjqBZb/Qiu1YdlgUNdI6gIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIcWOG55/O3y41Khb6/aqqlv83JmhIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgIYWgISW5gs6cOze/vDxvw4bct9925+dHrmTG7Nn5ZWV5mzfnl5VlzJoV+eZtX3zR8Tpnzpkz8MgRd05O5J8GHjqUt3595Mu/eHF0L++kSf1efz2yjWfIkPzSUuN2R48Wd5COp+R4vf1efTVv/fr8srL0KVOkcrv5Um7+Q9wqvBMm+GbOrJk3LxwMpk+enFNScnbJEu+kSZkPP3x28eK2QMDl9+e+9VZrTU1wz56EJ50+dWpgwwbvlCmXysuNMeFQqGbRoo5bBj//3L9gQdq4cZcrKrKLi8+//LJpbY1uFnuQhKfknz+/+dixi+++687Nzdu8uamw8FYZQRsk0QydtXTphddeCweDxpimHTtaTp92UlKyHnusfvXqtkDAGNMWCNS/8krWE08kvHCO1+v4fJe2bk1/4IEur2z9qlV9ly/3TZvW8t13lysro9vHHSThKTVs2RLYsCEyu5uWli4fC7GSaIb2DBnSHPOJCnUvvNAezeDBsd9sPn7cc+ediafnSZOCO3eGqqtTBgxwPJ5wKJRws4hQdXVzZWV2cfF/iopiN4s7SMJTCl+8aIzJWbXKN23auWXLOnkUdJREQccuZK/KcUw4nDjowkLPsGG+6dPd/funjR8f3L3b8Xjy1q+PbFy3YkWoujp2R1dmZrilxeXztdXXf7/e+P+DdHJKtc880/jRRxlFRcG9e69+uoiXREuOlm++8QwbdmUAHCdn5cr2qfTUqdQRI6KjkjpiROjrrxNk4nanFBScKSo68+ijtcXFkVVHZA0d+YqrOW3sWMfvr1uxIvu5574/WoeDJDyl7Oefj4Te9NlnvCm8XkkUdGDTpr5PPeWkphpjfDNmRP5w8Z13+i5f7vL7jTEuv7/v009fXLu24yCmjRkTOnEi8v3LFRXeiRM7G2i3O/vZZ+tXrw7u3h1ubU3/37u6jgdJeEouv9/30EPGmLTRo+N+TtClJFpyNH74oaegIL+srLWurq22tu6ll4wxwV27UvLz+69bF25udjyewHvvRV7i25cTGzdeKfjQIcftDu7bF/lrOBhsq6u72lLbGONfuDC4Z0/L6dPGmPqSkty1a9vLbmryFRbGHSR08uTl/fvjTunCmjU/WLnSv2BBOBSqi53gcQ34nEJcBz6nEOhRSbSGRjIgaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEghaEix45Nk/zbrymd0jxw7Wmr4LXHk4OHImS675U+YGRpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpS7LhzUi+qOHi84lDV5cuhGdMm3DXk9mCwubT840uNwQyf95HZP/V6U6Pn9uKf/vziH580xly40LBu41+XLPpl1YnqLw586XK50r1ps381tU9WZi8+kSTBDN2ZS5eaDhw+8euls+c9Mv2Dv+80xnyyo2JQwYBljz886I4ffrqzouPOLS2tm7Zsn/WLB87U1B6rOrXs8Tm/fWLO4IIBW//ySZIk1bsIujONTcEJPx7pOE6frMzGpqAx5quT34y69y5jzKh7h5746t8dd972wafjxgy/fWD+jl2Hpj14v9vdPsL333ePJ8Xd1hbu3YudDFhydCa3X3Zuv2xjzNHjp4bfPcgY09DQ6M/0GWP8fl/Dpca4nXftrUzxpIz/0QhjTM3Z2vy8nMgGaWmpi+bNTIaeeh1Bd6227sKOzw8+uaSo801bW9v27DvaP7f9B8AYE52Pd+4+XHWiOtDQ+PQf5nf9YLgxLDm60Nwc2lS6fc6swoyMdGNMZqYv0NA+MQcCjZkZ7VN1lOM4v//NI82hln37jxlj+uX0OVNTa4z5yYTRC+fNOF9/sauHQjcg6M6Ew6a0/B+TJ44eeFteZLu7hxZUHv2XMaby6MlhQ++I3dnlctLSUucWFf7zs/1nz52/b9w9H32yt7W1zRizZ99Rl4uh7gksOTpz4HDVya+/bWwM7tv/ZWqqZ/GCnz84eVxp+cfHjp+K/Nqu4859sjJn/mzi+1u2/+7JuefO1a154/2srIwxo+52uZyeuJ5JzwmHLXjr/WbxlfUrd/DvFd/fwb9kW6+cwLXjdRBSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSCBpSLAs6+h9z0WPsGnM7gr71/195MrDiKtgRNHCN7AvarldA21k32tYEbcXrnTBbxt+aoGNZN21YysZxtino2EnCxrG2S+wI2zI9G2NV0MbYNLIyLKrZGEvuyxEnepsOY7hTR/ezdG6OsGnJEcXa4+axumZbZ+iI2HmaqfrGxb0tsWulEWXHrcCuJq7pCG4Xdl0Svr22tGa7Z+iE8zRunL01KwRN1t3I6pQj7F5ydJRwEYLOCXQssoYG4lj5azvgaggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUggaUv4LWP0bvPGUPw4AAAAASUVORK5CYII=',cod:'AC0005',em:t};
 d.users['supervisor@painel-colafix.app']={uid:'uSP',pass:'sp1234',nome:'Carlos'}; D['perfis/uSP']={nome:'Carlos',usuario:'supervisor'}; D['acessos/uSP']={perfil:'supprod',mods:['tablet'],locais:[],ativo:true};
 const B=await H.abrir({viewport:{width:1280,height:800}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'supervisor','sp1234'); await H.dorme(3500);
 const st=()=>p.evaluate(()=>{ const S=__T.S(), T=S.tt; return {v:S.view,f:T.fase,n:(T.p||{}).nome,msg:T.msg,txt:(document.querySelector('.cq')||document.body).innerText}; });
 let s=await st();
 ok('O login do supervisor abre direto a tela dele (abas Linhas · Pátio agora · Sai hoje) sem pedir crachá', s.v==='mantotem'&&!!(await p.$('.cq.spv'))&&/Pátio agora/.test(s.txt)&&/Sai hoje/.test(s.txt)&&!/crachá no leitor/i.test(s.txt), s.txt.slice(0,200));
 ok('Sem câmera no tablet do supervisor', await p.evaluate(()=>!document.getElementById('tt-video')||!(window.ttCam&&ttCam.stream)));
 const nl=await p.$$eval('.spv-ln',xs=>xs.map(x=>x.querySelector('h2').innerText));
 ok('Um cartão para cada linha (1, 2 e 3) e sem a Fixcol', ['Linha 1','Linha 2','Linha 3'].every(l=>nl.includes(l))&&!nl.includes('Fixcol'), JSON.stringify(nl));
 await p.screenshot({path:'/tmp/sp-linhas.png'});
 await p.setViewportSize({width:1280,height:520}); await H.dorme(400);
 const rol=await p.evaluate(async()=>{ const sc=document.scrollingElement, m=document.querySelector('.cq .cq-main'); const alvo=(m&&m.scrollHeight>m.clientHeight)?m:sc; alvo.scrollTop=260; const a=alvo.scrollTop; (window.__T&&__T.render?__T.render():Painel.rerender()); await new Promise(r=>setTimeout(r,500)); const n=(alvo===sc)?sc:document.querySelector('.cq .cq-main'); return [a,n.scrollTop]; });
 ok('Arrastar para baixo: a tela não volta para cima quando chega dado novo (redesenho)', rol[0]>0&&Math.abs(rol[1]-rol[0])<2, JSON.stringify(rol));
 await p.setViewportSize({width:1280,height:800}); await H.dorme(300);
 const casa=async()=>{ await p.click('[data-act="spv-aba"][data-v="linhas"]').catch(()=>{}); await H.dorme(400); };
const naLinha=async(l,act)=>{ await casa(); await p.click(`.spv-ln:has(h2:text-is("${l}")) .spv-lnab`); await H.dorme(500); await p.click(`.spv-dt [data-act="${act}"]`); };
/* trocar a ordem que está rodando */
 await naLinha('Linha 1','spv-troca'); await H.dorme(700);
 const tr=await p.$$eval('.spv-tro',xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ')));
 ok('Trocar ordem da Linha 1: lista as ordens abertas da linha (5001 rodando, 5004)', tr.length===2&&tr.some(x=>/5001.*rodando agora/.test(x))&&tr.some(x=>/5004/.test(x)), tr.join(' | '));
 await p.screenshot({path:'/tmp/sp-troca.png'});
 await p.click('.spv-tro:has-text("5004")'); await H.dorme(1500); await casa();
 const c1=await p.evaluate(()=>{ const x=[...document.querySelectorAll('.spv-ln')].find(c=>/Linha 1/.test(c.querySelector('h2').innerText)); return x?x.innerText.replace(/\s+/g,' '):''; });
 const sg=await p.evaluate(()=>{ const d=JSON.parse(localStorage.getItem('__srv')).docs['ordens/5004']; return d&&d.prodSeg; });
 ok('Escolhida a 5004: começa agora (no nome do supervisor) e o cartão da Linha 1 mostra a 5004', /OP 5004/.test(c1)&&sg&&sg.length===1&&!sg[0].fim&&/supervisor/.test(sg[0].por)&&!(await p.$('.spv-tr')), c1.slice(0,120)+' '+JSON.stringify(sg));
 /* apontar sem folha */
 await naLinha('Linha 3','spv-ap'); await H.dorme(1000); s=await st();
 if(s.f==='poini'){ await p.keyboard.press('Enter'); await H.dorme(1200); s=await st(); }
 ok('Apontar na Linha 3: abre "Quanto saiu agora?" da ordem 5003 direto (sem bipar folha)', s.f==='poap'&&/5003/.test(s.txt)&&/Quanto saiu agora/.test(s.txt), s.f+' '+s.msg);
 const kp=await p.evaluate(()=>{ const i=document.getElementById('po-av'); return {kp:!!document.querySelector('.spv-kp'),ro:i&&i.readOnly&&i.getAttribute('inputmode')==='none',foco:document.activeElement&&document.activeElement.tagName}; });
 ok('Apontar no tablet: teclado numérico na tela, campo sem teclado do Android e sem foco automático', kp.kp&&kp.ro&&kp.foco!=='INPUT', JSON.stringify(kp));
 await p.click('[data-act="spv-kp"][data-k="4"]'); await p.click('[data-act="spv-kp"][data-k="0"]'); await H.dorme(500); await p.screenshot({path:'/tmp/sp-ap.png'}); await p.evaluate(()=>{ const m=document.querySelector('.cq-main'); m.scrollTop=9999; }); await H.dorme(200); await p.screenshot({path:'/tmp/sp-ap2.png'}); await p.click('[data-act="po-ap-ok"]'); await H.dorme(1500); s=await st();
 const ap=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__srv')).docs).filter(x=>x&&x.origem==='posto'&&x.num==='5003'));
 ok('Apontamento vai para o PCP conferir no nome do supervisor', ap.length===1&&ap[0].qtd===40&&/Carlos · supervisor/.test(ap[0].operador), JSON.stringify(ap));
 await p.click('[data-act="po-fim"]').catch(()=>{}); await H.dorme(800); s=await st();
 ok('"Pronto" volta para a tela do supervisor', s.f==='espera'&&!!(await p.$('.cq.spv')), s.f);
 /* parou / voltou */
 await p.click('.spv-ln:has(h2:text-is("Linha 2")) [data-act="spv-par"]'); await H.dorme(800); s=await st();
 ok('Parou na Linha 2: pergunta o motivo', s.f==='popar'&&/Por que a Linha 2 parou/.test(s.txt), s.f);
 await p.click('[data-act="po-mot"][data-v="Falta de areia"]'); await H.dorme(1500); s=await st();
 if(s.f!=='espera'){ await p.click('[data-act="po-fim"]').catch(()=>{}); await H.dorme(800); }
 const par=await p.evaluate(()=>(__T.S().paradas||[]).filter(x=>x.linha==='Linha 2'&&!x.fim));
 const c2=await p.evaluate(()=>{ const x=[...document.querySelectorAll('.spv-ln')].find(c=>/Linha 2/.test(c.querySelector('h2').innerText)); return x?x.className+' | '+x.innerText.replace(/\s+/g,' '):''; });
 ok('Linha 2 parada: cartão vermelho, primeiro da lista, com o motivo e o botão "Voltou"', par.length===1&&/crit/.test(c2)&&/Falta de areia/.test(c2)&&/Voltou/.test(c2)&&(await p.$eval('.spv-ln',x=>x.querySelector('h2').innerText))==='Linha 2', c2.slice(0,200));
 /* material e manutenção abrem as telas do posto */
 await naLinha('Linha 1','spv-pm'); await H.dorme(900); s=await st();
 ok('Material na Linha 1: abre o pedido de material da ordem que está rodando (5004)', (s.f==='popm'||s.f==='poini')&&/5004/.test(s.txt), s.f);
 await p.click('[data-act="po-volta"]').catch(()=>{}); await H.dorme(600); if((await st()).f!=='espera'){ await p.keyboard.press('Escape'); await H.dorme(600); }
 await naLinha('Linha 1','spv-ch'); await H.dorme(800); s=await st();
 ok('Manutenção na Linha 1: abre o chamado da Linha 1', s.f==='poch'&&/Abrir chamado da\s*Linha 1/.test(s.txt), s.f);
 await p.click('[data-act="po-volta"]'); await H.dorme(600); s=await st(); ok('Voltar do chamado: tela do supervisor', s.f==='espera', s.f);
/* 22/12: faixa Agora, +1 palete com Desfazer, detalhe da linha, registrar volta direto */
await casa(); let ag=await p.$eval('.spv-ag',x=>x.innerText.replace(/\s+/g,' '));
ok('Faixa "Agora": a Linha 2 parada aparece primeiro', /^Agora Linha 2 parada/i.test(ag)&&/Falta de areia/.test(ag), ag.slice(0,160));
const rs=await p.$eval('.spv-rs',x=>x.innerText.replace(/\s+/g,' ')); ok('Resumo no topo: produzindo, paradas e feito hoje (+ a conferir)', /2 produzindo/.test(rs)&&/1 parada/.test(rs)&&/a conferir/.test(rs), rs);
await p.screenshot({path:'/tmp/sp-home.png'});
await p.setViewportSize({width:800,height:1280}); await H.dorme(500); await p.screenshot({path:'/tmp/sp-retrato.png'});
const cab=await p.evaluate(()=>{ const n=document.querySelector('nav.spv-abas').getBoundingClientRect(), m=document.querySelector('.cq-main'); return {fundo:Math.round(n.bottom),alt:innerHeight,lado:document.documentElement.scrollWidth<=innerWidth}; });
ok('Tablet em pé: abas embaixo, sem rolar para o lado', cab.fundo===cab.alt&&cab.lado, JSON.stringify(cab));
await p.click('[data-act="cq-tema"]'); await H.dorme(500); await p.setViewportSize({width:1280,height:800}); await H.dorme(400); await p.screenshot({path:'/tmp/sp-escuro.png'}); await p.click('[data-act="cq-tema"]'); await H.dorme(500);
await p.click('.spv-ln:has(h2:text-is("Linha 1")) [data-act="spv-p1"]'); await H.dorme(1200);
let p1=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__srv')).docs).filter(x=>x&&x.rapido&&x.num==='5004'));
const ok1=await p.$eval('.spv-ok',x=>x.innerText.replace(/\s+/g,' ')).catch(()=>'');
const c1b=await p.$eval('.spv-ln:has(h2:text-is("Linha 1"))',x=>x.innerText.replace(/\s+/g,' '));
ok('+1 palete no cartão: 1 toque grava 1 palete (88 sc) para o PCP conferir e mostra Desfazer', p1.length===1&&p1[0].qtd===88&&p1[0].pal===1&&p1[0].status==='pendente'&&/Carlos · supervisor/.test(p1[0].operador)&&/Desfazer/.test(ok1)&&/88 a conferir/.test(c1b), ok1+' | '+c1b.slice(0,120));
await p.screenshot({path:'/tmp/sp-p1.png'});
await p.click('[data-act="spv-desfaz"]'); await H.dorme(1000);
p1=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__srv')).docs).filter(x=>x&&x.rapido&&x.num==='5004'));
ok('Desfazer: o apontamento fica como desfeito e sai da barra', p1.length===1&&p1[0].status==='desfeito'&&!/a conferir/.test(await p.$eval('.spv-ln:has(h2:text-is("Linha 1"))',x=>x.innerText)), JSON.stringify(p1.map(x=>x.status)));
await p.click('.spv-ln:has(h2:text-is("Linha 1")) .spv-lnab'); await H.dorme(600);
const dt=await p.$eval('.spv-dt',x=>x.innerText.replace(/\s+/g,' ')).catch(()=>'');
ok('Tocar no cartão abre a linha: ordem atual, próximas ordens, apontado hoje e as ações', /Rodando agora/i.test(dt)&&/OP 5004/.test(dt)&&/Próximas ordens/i.test(dt)&&/OP 5001/.test(dt)&&/Apontado hoje/i.test(dt)&&/Material/.test(dt)&&/Manutenção/.test(dt)&&/Trocar ordem/.test(dt), dt.slice(0,220));
await p.screenshot({path:'/tmp/sp-det.png'});
await p.click('.spv-dt [data-act="spv-ap"]'); await H.dorme(900); s=await st(); if(s.f==='poini'){ await p.keyboard.press('Enter'); await H.dorme(1000); }
await p.click('[data-act="spv-kp"][data-k="5"]'); await p.click('[data-act="po-ap-ok"]'); await H.dorme(1500); s=await st();
const flv=await p.$eval('.spv-ok',x=>x.innerText.replace(/\s+/g,' ')).catch(()=>'');
ok('Registrou → volta direto para todas as linhas com aviso verde (sem a tela "Pronto")', s.f==='espera'&&!!(await p.$('.spv-lns'))&&!(await p.$('.spv-dt'))&&flv.length>3, s.f+' | '+flv);
 /* ranchos */
 await p.click('[data-act="spv-aba"][data-v="ranchos"]'); await H.dorme(1500); await p.screenshot({path:'/tmp/sp-ranchos.png'});
 const rt=await p.evaluate(()=>{ const m=document.querySelector('.spv-mon'); return m?m.innerText.replace(/\s+/g,' ').slice(0,300):''; });
 ok('Aba Ranchos: o monitor do rancho dentro do tablet (rancho 4471230 da ordem 5001), sem a Fixcol', /4471230|5001/.test(rt)&&!/5005|Fixcol/i.test(rt), rt);
 /* pátio */
 await p.click('[data-act="spv-aba"][data-v="patio"]'); await H.dorme(1800);
 const pt=await p.evaluate(()=>[...document.querySelectorAll('.spv-cam')].map(c=>c.innerText.replace(/\s+/g,' ')));
 ok('Pátio agora: 4 caminhões (o finalizado sai; a carga da Fixcol e o pedido Nop Cimento aparecem), pela ordem de chegada', pt.length===4&&/INACIO/.test(pt[0])&&/FIXCOL/.test(pt[1])&&/RODRIGO/.test(pt[2])&&/ROGERIO/.test(pt[3])&&/Nop Cimento · pedido 188399/.test(pt[3])&&/fora do Focco/.test(pt[3]), pt.map(x=>x.slice(0,90)).join(' | '));
 ok('INACIO: AC0005 960 sc e 10 paletes; RA0003; sem estoque/produzir (por enquanto sem saldo)', /AC0005/.test(pt[0])&&/960\s*sc\s*10\s*paletes/.test(pt[0])&&/RA0003/.test(pt[0])&&!/estoque|produzir/i.test(pt[0]), pt[0]);
 ok('RODRIGO: selo Faturado e o tempo no pátio', /✓ Faturado/.test(pt[2]||'')&&/no pátio/.test(pt[2]||''), pt[2]);
 await p.screenshot({path:'/tmp/sp-patio.png',fullPage:true});
 ok('Sem os botões Colafix/Fixcol no pátio', !(await p.$('[data-act="spv-pf"][data-v="Fixcol"]')));
const c1it=await p.$$eval('.spv-cam',xs=>{ const c=xs.find(x=>/INACIO/.test(x.innerText)); return c?[...c.querySelectorAll('.spv-it')].map(x=>x.innerText.replace(/\s+/g,' ')):[]; });
ok('Por caminhão: o produto que vem em 2 pedidos da carga aparece uma vez, somado (AC0005 960 sc, 10 paletes)', c1it.filter(x=>/AC0005/.test(x)).length===1&&/960/.test(c1it.find(x=>/AC0005/.test(x))||'')&&/10/.test(c1it.find(x=>/AC0005/.test(x))||''), c1it.join(' | '));
await p.click('[data-act="spv-pg"][data-v="mat"]'); await H.dorme(600);
const mt=await p.$$eval('.spv-mt',xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ')));
ok('Pátio por material: AC0005 960 sc e 10 paletes no nº 1 INACIO; FX0001 da Fixcol; nota do ROGERIO sem itens', /AC0005.*960 sc.*10 paletes.*nº 1 INACIO · 960 sc · 10 pal\./.test(mt[0]||'')&&mt.some(x=>/FX0001.*nº 9/.test(x))&&/sem itens/.test(await p.$eval('.spv-mts',x=>x.innerText)), mt.map(x=>x.slice(0,110)).join(' | '));
await p.screenshot({path:'/tmp/sp-patiomat.png'});
await p.click('[data-act="spv-pg"][data-v="cam"]'); await H.dorme(400);
 /* sai hoje */
 await p.click('[data-act="spv-aba"][data-v="sai"]'); await H.dorme(1500);
 const rk=await p.evaluate(()=>[...document.querySelectorAll('.spv-rk .spv-rr')].map(r=>r.innerText.replace(/\s+/g,' ')));
 ok('Sai hoje: ranking por produto (AC0005 960 primeiro, 10 paletes), sem estoque, com a carga da Fixcol', /AC0005/.test(rk[0]||'')&&/960/.test(rk[0]||'')&&/10\s*paletes/.test(rk[0]||'')&&rk.length===4&&/FX0001/.test(rk.join(' '))&&!/estoque|produzir/i.test(rk.join(' ')), rk.join(' | '));
await p.evaluate(()=>__T.S().db.doc('agendamentos/a2').update({status:'carregado'})); await H.dorme(5000); await p.evaluate(()=>Painel.rerender()); await H.dorme(600);
const rj=await p.$$eval('.spv-rr',xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ')));
const r7=rj.find(x=>/AC0007/.test(x))||'';
ok('Sai hoje: "já saiu" ao lado da quantidade (carga do RODRIGO carregada: AC0007 480 de 480, 5 paletes pelo cadastro do item)', /480 sc 480 já saiu · 5 pal\.[^0-9]*5 paletes/.test(r7)&&/AC0005.*960 sc 0 já saiu 10 paletes/.test(rj[0]||''), r7+' || '+(rj[0]||''));
await p.screenshot({path:'/tmp/sp-sai2.png'});
 ok('Foto do produto (AC0005) no pátio e no Sai hoje; sem foto, o quadro da embalagem', await p.evaluate(()=>!!document.querySelector('.spv-rr img[alt*="AC3"]')&&!!document.querySelector('.spv-ft.vz'))); 
 await p.screenshot({path:'/tmp/sp-sai.png',fullPage:true});
 await p.click('#spv-q'); await p.keyboard.type('rejunte',{delay:40}); await H.dorme(500);
 const rk2=await p.$$eval('.spv-rk .spv-rr',xs=>xs.length), foco=await p.evaluate(()=>document.activeElement&&document.activeElement.id);
 ok('Pesquisar material filtra e mantém o cursor na pesquisa', rk2===1&&foco==='spv-q', rk2+' '+foco);
 /* conversa */
 await p.fill('#spv-q',''); await H.dorme(300);
 await p.click('[data-act="spv-aba"][data-v="conversa"]'); await H.dorme(1500);
 await p.click('#scs-txt'); await p.keyboard.type('Linha 2 parada por falta de areia',{delay:15}); await p.keyboard.press('Enter'); await H.dorme(1500);
 const cv=await p.evaluate(()=>document.querySelector('.scs-msgs')?document.querySelector('.scs-msgs').innerText.replace(/\s+/g,' '):'');
 const dm=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__srv')).docs).filter(x=>x&&x.txt&&x.nome&&/areia/.test(x.txt)));
 ok('Aba Conversa: mensagem enviada aparece e é gravada no nome do supervisor', /falta de areia/.test(cv)&&dm.length===1&&/supervisor/.test(dm[0].nome), cv+' '+JSON.stringify(dm));
 await p.screenshot({path:'/tmp/sp-conversa.png'});
 /* a administradora responde pelo painel */
 const B2=await H.abrir({viewport:{width:1400,height:900}}); const q=B2.page; const sv=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv'))); d.docs=sv.docs;
 await H.preparar(q,d); await q.goto(H.BASE); await H.entrar(q,'iasmyn','senha123'); await H.dorme(3500);
 const bt=await q.evaluate(()=>{ const b=document.getElementById('pch-bt'); return b?b.innerText.replace(/\s+/g,' '):''; });
 ok('Painel da administradora: botão "Produção" com 1 não lida', /Produção\s*1/.test(bt), bt);
 await q.click('#pch-bt'); await H.dorme(800); await q.click('#pch-txt'); await q.keyboard.type('Ok, já peço a areia',{delay:15}); await q.keyboard.press('Enter'); await H.dorme(1200);
 const jq=await q.evaluate(()=>document.getElementById("pch-msgs").innerText.replace(/\s+/g,' ')); ok('Janela da conversa mostra a do supervisor e a resposta', /falta de areia/.test(jq)&&/já peço a areia/.test(jq), jq);
 await q.click('[data-act="pch-part"]'); await H.dorme(500); const pt2=await q.evaluate(()=>document.querySelector('.pch-part')?document.querySelector('.pch-part').innerText:''); ok('Participantes: a administradora escolhe quem entra no grupo', /Quem participa/.test(pt2), pt2.slice(0,120));
 await q.screenshot({path:'/tmp/sc-painel.png'}); await B2.browser.close();
 ok('Sem erros', !er.length, er.join(' | '));
 await B.browser.close(); const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
