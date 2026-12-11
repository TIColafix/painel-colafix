/* 11/12/2026 · coluna Separ. e aviso da separação só para o cargo Faturamento (e a administradora); TV sem a coluna Entrada. Dados inventados. */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
(async()=>{ const {d}=H.seed(); const D=d.docs, HJ=ymd(new Date());
 D['bordo/p1']={dia:HJ,ord:1,placa:'AAA1A11',mot:'UM',cli:'CLI',cheg:new Date().toISOString(),et:{},tipo:'carrega'};
 d.users['fat@painel-colafix.app']={uid:'uFAT',pass:'fat123',nome:'Fátima'}; D['perfis/uFAT']={nome:'Fátima',usuario:'fat'}; D['acessos/uFAT']={perfil:'faturamento',mods:['bordo','agend'],ativo:true};
 d.users['rob@painel-colafix.app']={uid:'uROB',pass:'rob123',nome:'Roberta'}; D['perfis/uROB']={nome:'Roberta',usuario:'rob'}; D['acessos/uROB']={perfil:'outro',mods:['bordo'],ativo:true};
 const cab=async(u,s)=>{ const B=await H.abrir({viewport:{width:1600,height:900}}); const p=B.page; await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,u,s); await H.dorme(2500);
   await p.evaluate(()=>__T.go('bordotv')); await H.dorme(1500); const r=await p.evaluate(()=>({th:[...document.querySelectorAll('.bd-tvtab thead th')].map(t=>t.innerText.trim()),fat:!!(window.Painel.ehFatCargo&&Painel.ehFatCargo())})); await B.browser.close(); return r; };
 const f=await cab('fat','fat123'), r=await cab('rob','rob123');
 ok('Faturamento vê a coluna Separ.', f.th.includes('Separ.'), f.th.join('|'));
 ok('Outro login que grava no diário (Roberta) não vê a coluna Separ.', !r.th.includes('Separ.')&&!r.fat, r.th.join('|'));
 ok('TV sem as colunas Entrada e Mix', !f.th.includes('Entrada')&&!f.th.includes('Mix')&&!r.th.includes('Entrada'));
 const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
