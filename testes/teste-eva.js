/* EVA no painel (28/11/2026): botão em todos os logins com menu, responde com os números do painel, respeita o login. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const D=d.docs; const ago=m=>new Date(Date.now()-m*6e4).toISOString();
 D['config/eva']={docs:{equipe:{txt:'# Equipe (teste, dados inventados)\n## Financeiro\n### Joana Teste — Cobrança e crédito (contas a receber)\n- Cobra os boletos vencidos e libera o crédito dos clientes.\n- Usa o programa FXYZ0101 para a cobrança.\n### Carlos Teste — Contas a pagar\n- Paga os fornecedores e faz as conciliações bancárias.'}}};
 D['chamados/os-00031']={numero:31,linha:'Linha 1',defeito:'Motor esquentando',impacto:'parou',nome:'Ana',status:'Aberta',criado:ago(20)};
 { const now=new Date(), pp=n=>String(n).padStart(2,'0'), cp=now.getFullYear()+'-'+pp(now.getMonth()+1), t=now.toISOString();
   D['pcpbase/itens']={l:{IP0001:{d:'IMPERMEABILIZANTE TESTE 18 KG',a3:420,a30:0,sal:1,trep:6,ln:['Linha 3']}},atual:{SALDO:t},em:t}; D['pcpbase/meta']={em:t,hist:[]}; D['pcpbase/perfil']={atual:t,l:[]};
   D['pcpbase/vendas']={mensal:{IP0001:{[cp]:[150,300]}}}; D['pcpbase/prev']={mes:{[cp]:{IP0001:1200}},est:{[cp]:{IP0001:500}},mesEm:{[cp]:cp+'-01'}}; }
 const erros=[]; const B=await H.abrir({viewport:{width:1366,height:860}}); const p=B.page; p.on('pageerror',e=>erros.push(e.message));
 await p.addInitScript(()=>{ window.__evaTeste=true; window.speechSynthesis&&(window.speechSynthesis.speak=u=>{ window.__falou=(window.__falou||[]).concat(u.text); }); });
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3500);
 let v=await p.evaluate(()=>{ const b=document.getElementById('eva-bt'); return b&&!b.hidden; }); ok('Botão da EVA aparece no painel', v);
 await p.click('#eva-bt'); await H.dorme(400);
 let t=await p.evaluate(()=>document.getElementById('eva-p').innerText); ok('Abre com a saudação e as sugestões', /Eu sou a EVA/.test(t)&&/Em que posso ajudar/.test(t)&&/Chamados abertos/.test(t), t.replace(/\s+/g,' '));
 await p.fill('#eva-q','chamados abertos'); await p.keyboard.press('Enter'); await H.dorme(800);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Responde chamados com os números do painel', /hamad/i.test(t)&&/\d/.test(t), t.replace(/\s+/g,' '));
 let f=await p.evaluate(()=>window.__falou||[]); ok('Fala a resposta (voz ligada)', f.length>=2, JSON.stringify(f).slice(0,200)); ok('Ao abrir, ela se apresenta', /Eu sou a EVA, a assistente do painel da Colafix/.test(f.slice(0,3).join(' ')), f.slice(0,3).join(' '));
 await p.fill('#eva-q','qual a cor do céu em marte'); await p.keyboard.press('Enter'); await H.dorme(700);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Pergunta fora do painel: diz que não entendeu e sugere', /Não entendi|Produção/i.test(t), t.replace(/\s+/g,' '));
 await p.click('[data-eva="voz"]'); await H.dorme(200); const n0=(await p.evaluate(()=>window.__falou||[])).length;
 await p.fill('#eva-q','tem linha parada?'); await p.keyboard.press('Enter'); await H.dorme(700);
 const n1=(await p.evaluate(()=>window.__falou||[])).length; ok('Voz desligada não fala', n1===n0, n0+'→'+n1);
 await p.keyboard.press('Escape'); await H.dorme(300); v=await p.evaluate(()=>({p:document.getElementById('eva-p').hidden,b:document.getElementById('eva-bt').hidden})); ok('Esc fecha e o botão volta', v.p&&!v.b, JSON.stringify(v));
 await p.evaluate(()=>{ __T.S().cfg.eva={desligada:true}; }); await H.dorme(1800); v=await p.evaluate(()=>document.getElementById('eva-bt').hidden); ok('config/geral.eva.desligada esconde para todos', v);
 await p.evaluate(()=>{ __T.S().cfg.eva={}; document.body.classList.add('tv'); }); await H.dorme(1800); v=await p.evaluate(()=>document.getElementById('eva-bt').hidden); ok('No modo TV não aparece', v);
 await p.evaluate(()=>document.body.classList.remove('tv'));
 /* login sem acesso ao gestor/RH: pessoas não liberado */
 const r=await p.evaluate(()=>{ const old=Painel.viewOk, od=Painel.dono; Painel.viewOk=()=>false; Painel.dono=()=>false; const x=Painel.eva._local('quem faltou hoje'); Painel.viewOk=old; Painel.dono=od; return x; });
 ok('Login sem acesso: pessoas não são mostradas', /não está liberado/i.test(r.t)||!r.pessoas&&!(r.rows||[]).length, JSON.stringify(r).slice(0,200));
 const r2=await p.evaluate(()=>{ const old=Painel.viewOk, od=Painel.dono; Painel.viewOk=t=>t==='programacao'; Painel.dono=()=>false; const x=Painel.eva._local('como está a produção hoje'); Painel.viewOk=old; Painel.dono=od; return x; });
 ok('Quem tem só a Programação vê a produção (tela do gestor troca pela dele)', /Produção de hoje/.test(r2.t), JSON.stringify(r2).slice(0,160));
 let rs=await p.evaluate(()=>{ Painel.eva.abrir(); return [...document.querySelectorAll('svg.eva-rosto image')].map(i=>i.getAttribute('href')); }); ok('O rosto da EVA aparece (cabeçalho e saudação)', rs.length>=1&&rs.every(h=>/eva-rosto\.webp/.test(h)), JSON.stringify(rs));
 await p.evaluate(()=>{ Painel.eva.abrir(); });
 await p.fill('#eva-q','quem cuida da cobrança?'); await p.keyboard.press('Enter'); await H.dorme(900);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Equipe e processos (do banco): quem cuida da cobrança', /Joana Teste/.test(t)&&/boletos/i.test(t), t.replace(/\s+/g,' '));
 await p.fill('#eva-q','quais produtos de rejunte a colafix tem?'); await p.keyboard.press('Enter'); await H.dorme(900);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Produtos (catálogo): rejuntes', /Rejunte Flexível/.test(t)&&/ficha técnica/.test(t), t.replace(/\s+/g,' '));
 await p.fill('#eva-q','encerrar as atividades'); await p.keyboard.press('Enter'); await H.dorme(500);
 v=await p.evaluate(()=>({p:document.getElementById('eva-p').hidden,f:(window.__falou||[]).slice(-1)[0]})); ok('"Encerrar as atividades" fecha (sem perguntas)', v.p, JSON.stringify(v));
 await p.evaluate(()=>{ Painel.eva.abrir(); }); await H.dorme(300);
 v=await p.evaluate(()=>!!document.querySelector('[data-eva="ensinar"]')); ok('Administradora tem "Ensinar a EVA"', v);
 await p.click('[data-eva="ensinar"]'); await H.dorme(700);
 await p.fill('#eva-teq','## Expedição\n### Pedro Teste — Expedição\n- Monta as cargas no programa FPLC9999.'); await p.click('[data-eva="salvarK"]'); await H.dorme(900);
 const ce=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['config/eva']); ok('Salvar grava em config/eva', ce&&/FPLC9999/.test(ce.docs.equipe.txt)&&/Rejunte/.test(ce.docs.produtos.txt), JSON.stringify(ce).slice(0,160));
 await p.fill('#eva-q','como funciona a montagem de cargas?'); await p.keyboard.press('Enter'); await H.dorme(900);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Responde com o que acabou de aprender', /FPLC9999/.test(t), t.replace(/\s+/g,' '));
 if(process.env.SHOT){ await p.screenshot({path:'/tmp/eva-proc.png',clip:{x:940,y:230,width:426,height:630}}); await p.click('[data-eva="ensinar"]'); await H.dorme(700); await p.screenshot({path:'/tmp/eva-ens.png',clip:{x:940,y:230,width:426,height:630}}); await p.click('[data-eva="voltar"]'); }
 await p.fill('#eva-q','me ensina a usar os agendamentos'); await p.keyboard.press('Enter'); await H.dorme(900);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Ensina o módulo (Agendamentos) com o botão de abrir', /Agendamentos/.test(t)&&/Para decidir/.test(t)&&/Abrir Agendamentos/.test(t)&&/Modo treinamento/.test(t), t.replace(/\s+/g,' '));
 await p.fill('#eva-q','como eu marco as férias?'); await p.keyboard.press('Enter'); await H.dorme(900);
 t=await p.evaluate(()=>[...document.querySelectorAll('#eva-c .eva-r')].pop().innerText); ok('Ensina férias (RH)', /Férias/.test(t), t.replace(/\s+/g,' '));
 const gr=await p.evaluate(()=>{ const old=Painel.viewOk, od=Painel.dono; Painel.viewOk=t=>t==='programacao'; Painel.dono=()=>false; const x=Painel.eva._busca('como usar o pagamento dos pj'); Painel.viewOk=old; Painel.dono=od; return x; });
 ok('Não ensina módulo que o login não tem', !gr||!/Pagamento dos PJ/.test(gr.t), JSON.stringify(gr).slice(0,140));
 const vg=await p.evaluate(()=>!!document.querySelector('[data-eva="vigia"]')===!!(window.SpeechRecognition||window.webkitSpeechRecognition)); ok('Botão "Chamar pelo nome" aparece quando o navegador ouve', vg);
 ok('Sem erros no console', !erros.length, erros.join(' | '));
 if(process.env.SHOT){ await p.screenshot({path:'/tmp/eva-bt.png',clip:{x:1180,y:700,width:186,height:160}}); await p.evaluate(()=>{ Painel.eva.fechar(); Painel.eva._E.msgs=[]; Painel.eva.abrir(); }); await H.dorme(500); await p.screenshot({path:'/tmp/eva-oi.png'}); await p.evaluate(()=>{ Painel.eva._E.falando=true; }); await H.dorme(300); await p.screenshot({path:'/tmp/eva-fala.png',clip:{x:940,y:230,width:420,height:330}}); await p.evaluate(()=>{ Painel.eva._E.falando=false; }); await p.evaluate(()=>{ Painel.eva.abrir(); }); await H.dorme(300); await p.fill('#eva-q','como está a produção hoje?'); await p.keyboard.press('Enter'); await H.dorme(800); await p.screenshot({path:'/tmp/eva-pc.png'}); }
 { await p.evaluate(()=>{ Painel.eva.abrir&&Painel.eva.abrir(); }); await H.dorme(300); await p.evaluate(()=>Painel.eva.perguntar('qual previsão de venda do ip0001')); await H.dorme(1500);
   const v=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#eva-c .eva-r')].pop(); const c=document.getElementById('eva-c'); return {t:r?r.textContent:'',sw:c.scrollWidth,cw:c.clientWidth}; });
   ok('Pergunta pelo código do item: responde a previsão daquele item', /IP0001/.test(v.t)&&/1\.200/.test(v.t)&&/Faturado/.test(v.t), v.t.slice(0,240));
   ok('A resposta não passa da largura do quadro', v.sw<=v.cw+1, v.sw+' > '+v.cw);
   const fl=await p.evaluate(()=>(window.__falou||[]).slice(-6).join(' | ')); ok('Fala em frases curtas, sem "sc"', !/\bsc\b/.test(fl), fl.slice(0,200)); }
 { await H.preparar(p,JSON.parse(await p.evaluate(()=>localStorage.getItem('__srv')))); await p.goto(H.BASE); await H.entrar(p,'tecnico','tec123'); await H.dorme(3500);
   await p.evaluate(()=>{ Painel.eva.abrir(); }); await H.dorme(800);
   const sg=await p.evaluate(()=>[...document.querySelectorAll('#eva-p .eva-sug button')].map(b=>b.textContent));
   ok('Sugestões só do login (técnico: chamados sim, cargas e silos não)', sg.includes('Chamados abertos')&&!sg.some(x=>/Cargas|silos|produção/i.test(x)), sg.join(' | '));
   const bt=await p.evaluate(()=>{ Painel.eva.fechar(); const b=document.getElementById('eva-bt'); const r=b&&b.getBoundingClientRect(); return r?Math.round(r.width):0; }); ok('Botão discreto (46 px)', bt>0&&bt<=48, bt); }
 await B.browser.close(); const f2=res.filter(x=>!x.ok).length; console.log(f2?f2+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(f2?1:0); })();
