/* Carros (01/12/2026): "o login do motorista aparece que precisa de liberação do adm" e "só deixar a portaria liberar o carro quando
   estiver todo o checklist pronto". Dados inventados. SHOT=1 salva /tmp/carchk-*.png */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
const SHOT=!!process.env.SHOT;
(async()=>{ const {d}=H.seed(); const D=d.docs;
 d.users['portaria@painel-colafix.app']={uid:'uPORT',pass:'por123',nome:'Seu Zé Porteiro'}; D['perfis/uPORT']={nome:'Seu Zé Porteiro',usuario:'portaria'}; D['acessos/uPORT']={perfil:'portaria',mods:['portaria'],locais:[],ativo:true};
 d.users['carlosb@painel-colafix.app']={uid:'uMOT',pass:'mot123',nome:'Carlos Bento'}; D['perfis/uMOT']={nome:'Carlos Bento',usuario:'carlosb'}; D['acessos/uMOT']={perfil:'motorista',mods:['motorista'],locais:[],ativo:true};
 d.users['ze@painel-colafix.app']={uid:'uZE',pass:'ze1234',nome:'Zé'}; D['perfis/uZE']={nome:'Zé',usuario:'ze'}; D['acessos/uZE']={perfil:'motorista',mods:['motorista'],locais:[],ativo:true};
 D['carros/cad']={carros:[{id:'c1',placa:'ABC1D23',modelo:'Fiat Strada',km:45230,frota:'12',ativo:true},{id:'c2',placa:'QWE4567',modelo:'VW Saveiro',km:38904,frota:'7',ativo:true}],
   mot:[{id:'m1',nome:'Carlos Bento',ok:true},{id:'m2',nome:'José Pereira',ok:true}]};
 D['carrost/uuMOT-v1']={uid:'uMOT',motId:'m1',nome:'Carlos Bento',versao:1,em:'2026-11-26T10:00:00Z'}; D['carrost/uuZE-v1']={uid:'uZE',motId:'m2',nome:'José Pereira',versao:1,em:'2026-11-26T10:00:00Z'};
 const ag=new Date().toISOString();
 D['carrosv/vA']={carro:'c2',placa:'QWE4567',modelo:'VW Saveiro',mot:'m2',motNome:'José Pereira',motUid:'uX',precisaAceite:true,aceite:{em:ag,pegou:true,limpo:true,termo:true},kmS:38910,emS:ag,diaS:ag.slice(0,10),pedida:true,aberta:false,pedS:{em:ag},fotoPS:null};
 const erros=[]; const abrir=async(w,h,u,pw)=>{ const X=await H.abrir({viewport:{width:w,height:h}}); X.page.on('pageerror',e=>erros.push(u+': '+e.message)); X.page.on('dialog',x=>x.accept()); await H.preparar(X.page,d); await X.page.goto(H.BASE); await H.entrar(X.page,u,pw); await H.dorme(2600); return X; };
 const tx=p=>p.evaluate(()=>document.body.innerText);
 /* 1. motorista sem login ligado no cadastro, com o mesmo nome da conta */
 const M=await abrir(390,844,'carlosb','mot123'); const pm=M.page; const t1=await tx(pm);
 ok('Motorista com o mesmo nome do cadastro entra sem o adm ligar o login', /Retirar carro/.test(t1)&&!/não está ligado|Quem é você/.test(t1), t1.slice(0,200).replace(/\n/g,' | '));
 /* 2. login sem nenhum cadastro com o nome dele: o login basta, não pergunta quem é */
 const Z=await abrir(390,844,'ze','ze1234'); const pz=Z.page; let tz=await tx(pz);
 ok('Login de motorista sem cadastro com o mesmo nome entra direto (não pergunta quem é)', /Retirar carro/.test(tz)&&/Ou escolha o carro/.test(tz)&&!/Quem é você|não está ligado|administrador da frota ligar/.test(tz), tz.slice(0,200).replace(/\n/g,' | '));
 if(SHOT) await pz.screenshot({path:'/tmp/carchk-quem.png'});
 await pz.click('[data-act="cv-mcar"][data-v="c1"]'); await H.dorme(400); await pz.fill('#cv-mr-km','45270'); await pz.setInputFiles('[data-cvfoto="mrp"]',__dirname+'/foto-a.png'); await H.dorme(800);
 await pz.click('#cv-mr [data-act="cv-sn"][data-v="limpo|1"]'); await H.dorme(150); await pz.click('#cv-mr [data-act="cv-sn"][data-v="avaria|0"]'); await H.dorme(150);
 await pz.evaluate(()=>{ const c=document.querySelector('#cv-mr input[type=checkbox]'); if(c&&!c.checked) c.click(); }); await H.dorme(150); await pz.click('[data-act="cv-mr-ok"]'); await H.dorme(1500);
 const zv=await pz.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__srv')).docs).concat([]).length?Object.entries(JSON.parse(localStorage.getItem('__srv')).docs).filter(([k,v])=>k.startsWith('carrosv/')&&v.motUid==='uZE').map(([k,v])=>v):[]);
 ok('Esse motorista pede a saída com o próprio login', zv.length===1&&zv[0].pedida===true&&zv[0].motNome==='Zé', JSON.stringify(zv).slice(0,200));
 /* 3. portaria: pedido sem foto do painel e sem a resposta da avaria */
 const B=await abrir(390,844,'portaria','por123'); const pb=B.page; await pb.evaluate(()=>{ if(__T.S().view!=='portaria') __T.go('portaria'); }); await H.dorme(1200);
 let tb=await tx(pb); const dis=await pb.evaluate(()=>{ const b=document.querySelector('[data-act="cv-pd-lib"][data-v="vA"]'); return b?b.disabled:null; });
 ok('Checklist incompleto: a portaria vê o que falta e não consegue liberar', /Checklist incompleto/.test(tb)&&/foto do painel/.test(tb)&&/se tem avaria/.test(tb)&&dis===true, tb.slice(0,300).replace(/\n/g,' | '));
 if(SHOT) await pb.screenshot({path:'/tmp/carchk-portaria.png'});
 /* 4. Carlos pede a saída com o checklist completo */
 await pm.click('[data-act="cv-mcar"][data-v="c1"]'); await H.dorme(400); await pm.fill('#cv-mr-km','45260');
 await pm.setInputFiles('[data-cvfoto="mrp"]',__dirname+'/foto-a.png'); await H.dorme(800);
 await pm.click('#cv-mr [data-act="cv-sn"][data-v="limpo|1"]'); await H.dorme(150); await pm.click('#cv-mr [data-act="cv-sn"][data-v="avaria|0"]'); await H.dorme(150);
 await pm.evaluate(()=>{ const c=document.querySelector('#cv-mr input[type=checkbox]'); if(c&&!c.checked) c.click(); }); await H.dorme(150);
 await pm.click('[data-act="cv-mr-ok"]'); await H.dorme(1500); 
 const docs=await pm.evaluate(()=>JSON.parse(localStorage.getItem('__srv')).docs); await H.preparar(pb,{users:d.users,docs}); await pb.goto(H.BASE); await H.entrar(pb,'portaria','por123'); await H.dorme(2600);
 await pb.evaluate(()=>{ if(__T.S().view!=='portaria') __T.go('portaria'); }); await H.dorme(1500); tb=await tx(pb); if(SHOT) await pb.screenshot({path:'/tmp/carchk-ok.png'});
 const v1=await pb.evaluate(()=>{ const b=[...document.querySelectorAll('[data-act="cv-pd-lib"]')].find(x=>x.dataset.v!=='vA'); return b?{dis:b.disabled}:null; });
 ok('Checklist completo: "✓ Checklist completo" e Liberar saída habilitado', /Checklist completo/.test(tb)&&v1&&v1.dis===false, JSON.stringify(v1));
 /* 5. portaria não registra saída direto para quem usa o celular */
 await pb.evaluate(()=>{ __carros.sel='c2'; __carros.f={mot:'m2',km:'38910'}; __T.go('portaria'); }); await H.dorme(400);
 const bloq=await pb.evaluate(async()=>{ const b=document.querySelector('[data-act="cv-saida"]'); if(!b) return 'sem botão'; b.click(); await new Promise(r=>setTimeout(r,400)); return document.body.innerText; });
 ok('Portaria não registra a saída direto de quem usa o celular', /usa o painel no celular/.test(bloq), String(bloq).slice(0,200));
 ok('Sem erros', !erros.length, erros.join(' | '));
 console.log(res.every(Boolean)?'TODOS PASSARAM ('+res.length+')':'FALHARAM '+res.filter(x=>!x).length);
 for(const X of [M,Z,B]) await X.browser.close(); process.exit(0);
})().catch(e=>{ console.error(e); process.exit(1); });
