/* 29/11/2026: todo .csv baixado pelo painel vira Excel no padrão (PainelXls); sem o gerador, continua .csv */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push({n,ok:!!c}); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const erros=[]; const B=await H.abrir(); const p=B.page; p.on('pageerror',e=>erros.push(e.message));
 await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'iasmyn','senha123'); await H.dorme(3000);
 const csv='﻿Ordem;Motorista;Cliente;Chegada;No pátio (min)\r\n1;ENIO TESTE;"CLIENTE; COM PONTO E VÍRGULA";07:10;45\r\n2;"JOSE ""ZE"" TESTE";OUTRO;07:26;30\r\n';
 const baixa=(nome)=>p.evaluate(([t,n])=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'})); a.download=n; document.body.appendChild(a); a.click(); },[csv,nome]);
 /* 1) sem o gerador (aqui não tem internet): sai o .csv igual */
 let dl=p.waitForEvent('download',{timeout:15000}).catch(()=>null); await baixa('diario-de-bordo-2026-11-27.csv'); let x=await dl;
 ok('Sem o gerador de Excel: continua baixando o .csv', x&&x.suggestedFilename()==='diario-de-bordo-2026-11-27.csv', x&&x.suggestedFilename());
 /* 2) com o gerador: vira Excel com título, data, cabeçalho e linhas certas */
 await p.evaluate(()=>{ window.__xlsForcaPronto=true; window.__xg=null; PainelXls.gerar=async(arq,abas,info)=>{ window.__xg={arq,abas,info}; return arq+'.xlsx'; }; });
 await baixa('diario-de-bordo-2026-11-27.csv'); await H.dorme(800);
 const g=await p.evaluate(()=>window.__xg);
 ok('Com o gerador: o .csv vira Excel (mesmo nome, .xlsx)', g&&g.arq==='diario-de-bordo-2026-11-27', JSON.stringify(g).slice(0,200));
 ok('Título e dia pelo nome do arquivo', g&&g.info.tit==='Diário de bordo da expedição'&&/27\/11\/2026/.test(g.info.sub), g&&JSON.stringify(g.info));
 ok('Cabeçalho e linhas lidos certo (aspas e ponto e vírgula dentro do texto)', g&&g.abas[0].cab.join('|')==='Ordem|Motorista|Cliente|Chegada|No pátio (min)'&&g.abas[0].linhas.length===2&&g.abas[0].linhas[0][2]==='CLIENTE; COM PONTO E VÍRGULA'&&g.abas[0].linhas[1][1]==='JOSE "ZE" TESTE', g&&JSON.stringify(g.abas[0]).slice(0,240));
 ok('Sem erros', !erros.length, erros.join(' | '));
 await B.browser.close(); const f=res.filter(x=>!x.ok).length; console.log(f?f+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(f?1:0); })();
