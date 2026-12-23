/* Pagamento dos PJ · aba "Presença × Face ID" (23/12): marcar quem veio por dia e comparar com o Face ID; motivo provável por pessoa. Dados inventados. */
const H=require('./harness'); const {seedManut}=require('./manut-seed'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=seedManut(); const D=d.docs;
  d.users['rh@painel-colafix.app']={uid:'uRH',pass:'rh1234',nome:'Stefani RH'}; D['perfis/uRH']={nome:'Stefani RH',usuario:'rh'}; D['acessos/uRH']={perfil:'rh',mods:['rh'],locais:[],ativo:true};
  D['rh/config']={setores:['Expedição'],pjPag:{ini:'08:00',fim:'18:00',intv:72}};
  D['rh/dados/funcionarios/f2']={nome:'ANA LIMA TESTE',tipo:'PJ',empresa:'NEXUS',cpf:'55566677788',cnpj:'11222333000181',salario:4400,pjPag:{vh:20.45},setor:'Expedição',status:'Ativo',admissao:'2025-01-10'};
  D['rh/dados/funcionarios/f3']={nome:'JOAO SEM FACE TESTE',tipo:'PJ',empresa:'ZENITH',cpf:'12312312312',cnpj:'12345678000190',salario:4400,setor:'Expedição',status:'Ativo',admissao:'2025-01-10'};
  const dO={}; ['26','27','28','29','30'].forEach(x=>{ dO['2026-10-'+x]={'55566677788':{p:1,a:1,t:['08:00:00 PORTARIA','18:00:00 PORTARIA']}}; });
  D['rh/dados/almoco/2026-10']={mes:'2026-10',dias:dO,pessoas:{'55566677788':{n:'ANA LIMA TESTE',e:'NEXUS'}},imp:[]};
  const B=await H.abrir({viewport:{width:1440,height:950}}); const p=B.page; const er=[]; p.on('pageerror',e=>er.push(e.message));
  await H.preparar(p,d); await p.goto(H.BASE); await H.entrar(p,'rh','rh1234'); await H.dorme(3000);
  await p.evaluate(()=>{ const J=window.RHPJPag._J; J.per='2026-10-2'; J.aba='pres'; __T.go('rhpjpag'); window.Painel.render(); }); await H.dorme(2500);
  const t0=await p.evaluate(()=>(document.querySelector('.pjp-pres')||{}).innerText||''); if(process.env.DBG) console.log(t0.slice(0,1500), await p.evaluate(()=>Object.keys((window.RHAlmoco&&window.RHAlmoco._A&&window.RHAlmoco._A.dados)||{})));
  const hd=await p.$$eval('.pjp-pt thead th',xs=>xs.map(x=>x.innerText.replace(/\s+/g,' ')));
  ok('Aba Presença × Face ID: uma linha por PJ, R$/hora, e uma coluna por dia útil do período (16 a 30/10, sem fim de semana)', /ANA LIMA/i.test(t0)&&/JOAO SEM FACE/i.test(t0)&&/20,45/.test(t0)&&hd.length===3+11&&!hd.some(x=>/sáb|dom/.test(x)), hd.join('|'));
  ok('Motivo provável: quem não está no Face ID aparece como "Não achado no Face ID"', /JOAO SEM FACE[^]*Não achado no Face ID/i.test(t0), t0.slice(0,300));
  const cel=async(f,dd)=>p.click(`.pjp-pk[data-f="${f}"][data-d="${dd}"]`);
  await cel('f2','2026-10-26'); await H.dorme(500); await cel('f2','2026-10-23'); await H.dorme(500); await cel('f3','2026-10-26'); await H.dorme(1200);
  const st=await p.evaluate(()=>({ok:!!document.querySelector('.pjp-pk[data-f="f2"][data-d="2026-10-26"]').closest('td.ok'),fa1:!!document.querySelector('.pjp-pk[data-f="f2"][data-d="2026-10-23"]').closest('td.fa'),fa2:!!document.querySelector('.pjp-pk[data-f="f3"][data-d="2026-10-26"]').closest('td.fa'),
    so:!!document.querySelector('.pjp-pk[data-f="f2"][data-d="2026-10-27"]').closest('td.so'),tot:(document.querySelector('.pjp-ptot')||{}).innerText||'',hr:(document.querySelector('.pjp-pk[data-f="f2"][data-d="2026-10-26"]').parentElement.innerText||'')}));
  ok('Marcar: veio + Face ID = verde; veio sem Face ID = amarelo (falha); só Face ID = azul; conta 2 dias com falha', st.ok&&st.fa1&&st.fa2&&st.so&&/2 dias com falha/.test(st.tot)&&/08:00–18:00/.test(st.hr), JSON.stringify(st));
  const sv=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['rh/dados/pjpres/2026-10-2']);
  ok('Grava em rh/dados/pjpres/{período}', sv&&sv.m&&sv.m.f2&&sv.m.f2['2026-10-23']===true&&sv.m.f3['2026-10-26']===true, JSON.stringify(sv&&sv.m));
  await cel('f2','2026-10-23'); await H.dorme(1000);
  const sv2=await p.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs['rh/dados/pjpres/2026-10-2']);
  ok('Tocar de novo desmarca', sv2.m.f2['2026-10-23']===false&&/1 dia com falha/.test(await p.evaluate(()=>(document.querySelector('.pjp-ptot')||{}).innerText||'')), JSON.stringify(sv2.m));
  /* sem internet aqui para o ExcelJS: um ExcelJS de mentira que guarda o que a planilha recebeu */
  await p.evaluate(()=>{ const L=n=>{ let s=''; while(n>0){ const m=(n-1)%26; s=String.fromCharCode(65+m)+s; n=Math.floor((n-1)/26); } return s; };
    const mkWs=(nome)=>{ const cells={}, cols={}; const cell=k=>cells[k]||(cells[k]={}); const ws={nome,cells,rowsAdd:[],mergeCells(){},getCell:k=>cell(k),getColumn:n=>cols[n]||(cols[n]={letter:L(n)}),
      getRow:r=>({getCell:k=>cell(L(k)+r),set values(v){ v.forEach((x,i)=>{ cell(L(i+1)+r).value=x; }); },eachCell(fn){ Object.keys(cells).filter(k=>k.replace(/[A-Z]+/,'')===String(r)).forEach(k=>fn(cells[k])); },set height(h){}}),
      addRow(v){ ws.rowsAdd.push(v); },set columns(v){}}; return ws; };
    window.ExcelJS={Workbook:function(){ const W=this; W.ws=[]; W.addWorksheet=(n)=>{ const w=mkWs(n); W.ws.push(w); return w; }; W.xlsx={writeBuffer:async()=>{ window.__xlsMock=W.ws.map(w=>({nome:w.nome,cells:w.cells,rows:w.rowsAdd})); return new ArrayBuffer(8); }}; }}; });
  await p.click('[data-act="pjp-presxls"]'); await H.dorme(1500);
  const xm=await p.evaluate(()=>{ const W=window.__xlsMock; if(!W) return null; const c=W[0].cells; const r=Object.keys(c).filter(k=>/^A\d+$/.test(k)&&/Ana/.test(c[k].value||''))[0].slice(1);
    return {abas:W.map(w=>w.nome),tit:c.A1.value,cab:c.E5&&c.E5.value,ana:[c['A'+r].value,c['C'+r].value,c['D'+r].value,c['J'+r].value,c['K'+r].value],fillK:c['K'+r].fill&&c['K'+r].fill.fgColor.argb,notaK:c['K'+r].note,fillJ:c['J'+r].fill&&c['J'+r].fill.fgColor.argb,mot:W[1].rows,arq:window.__pjpUltimoXls}; });
  ok('Excel: aba Presença com PJ, R$/hora, falhas e ☑/☐ por dia (cor e horário do Face ID no comentário) + aba "Por que falha"', xm&&xm.abas.join()==='Presença,Por que falha'&&/Presença × Face ID/.test(xm.tit)&&xm.ana[1]===20.45&&xm.ana[4]==='☑'&&xm.fillK==='FFD3EEDD'&&/Face ID: 08:00/.test(xm.notaK)&&xm.ana[3]==='☐'&&xm.mot.some(r=>/JOAO|Joao/.test(r[0])&&/Não achado/.test(r[3]))&&xm.arq==='Presenca-FaceID-PJ-2026-10-2.xlsx', JSON.stringify(xm).slice(0,400));
  await p.click('[data-act="pjp-prespdf"]'); await H.dorme(2500);
  const tst=await p.evaluate(()=>[...document.querySelectorAll('.toast,[role="status"]')].map(x=>x.innerText).join(' | '));
  ok('PDF: gera sem erro', !/não carregou|Nenhum PJ|erro/i.test(tst), tst.slice(0,200));
  await p.screenshot({path:'/tmp/pjpres.png'});
  ok('Sem erros', !er.length, er.join(' | '));
  await B.browser.close(); const f=res.filter(x=>!x).length; console.log(f?f+' FALHARAM':'TODOS PASSARAM'); process.exit(f?1:0); })();
