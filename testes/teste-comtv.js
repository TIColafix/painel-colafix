/* 03/12/2026 · TV Comercial (layout de teste) · 08/12: layout novo aprovado no canvas (Representante · Meta · Pedidos dia/projeção · Faturamento dia/mês/projeção · % da meta). */
const H=require('./harness'); const res=[]; const ok=(n,c,d)=>{ res.push(!!c); console.log((c?'PASSOU ':'FALHOU ')+n+(d?' — '+String(d).slice(0,300):'')); };
(async()=>{ const {d}=H.seed(); const D=d.docs;
 d.users['ana@painel-colafix.app']={uid:'uANA',pass:'ana123',nome:'Ana Comercial'}; D['perfis/uANA']={nome:'Ana Comercial',usuario:'ana'}; D['acessos/uANA']={perfil:'comercial',mods:['comercial'],locais:[],ativo:true};
 d.users['gil@painel-colafix.app']={uid:'uGIL',pass:'gil123',nome:'Gil Gestor'}; D['perfis/uGIL']={nome:'Gil Gestor',usuario:'gil'}; D['acessos/uGIL']={perfil:'comgestor',mods:['comercial'],locais:[],ativo:true};
 const er=[];
 for(const [u,s,w] of [['ana','ana123',1920],['gil','gil123',390]]){ const B=await H.abrir({viewport:{width:w,height:w>800?1000:844}}); const p=B.page; p.on('pageerror',e=>er.push(u+': '+e.message));
  await H.preparar(p,JSON.parse(JSON.stringify(d))); await p.goto(H.BASE); await H.entrar(p,u,s); await H.dorme(2500);
  const lk=await p.evaluate(()=>{ const a=[...document.querySelectorAll('#navlist a')].find(x=>/TV Comercial/.test(x.innerText)); return a?{h:a.getAttribute('href'),t:a.target}:null; });
  ok(u+': "TV Comercial" no menu abre numa aba nova (?tv=comercial)', lk&&/\?tv=comercial$/.test(lk.h)&&lk.t==='_blank', JSON.stringify(lk));
  await p.evaluate(()=>__T.go('comtv')); await H.dorme(1200);
  const r=await p.evaluate(()=>({teste:!!document.querySelector('.ctv-teste'), linhas:document.querySelectorAll('.ctv-tab tbody tr, .ctv-cd').length, txt:document.querySelector('.ctv')?document.querySelector('.ctv').innerText.replace(/\s+/g,' '):'', hs:document.documentElement.scrollWidth>innerWidth+1}));
  ok(u+': aviso de "Layout de teste" com valores inventados', r.teste&&/inventados/.test(r.txt));
  ok(u+': 10 representantes com meta, pedidos hoje, faturado e projeção', r.linhas===10&&/Meta/i.test(r.txt)&&/Pedidos hoje/i.test(r.txt)&&/Faturado/i.test(r.txt)&&/Projeção/i.test(r.txt), r.linhas);
  if(w>800){ const hd=await p.evaluate(()=>[...document.querySelectorAll('.ctv-tab thead tr:last-child th')].map(x=>x.innerText.trim().toUpperCase())); const gr=await p.evaluate(()=>[...document.querySelectorAll('.ctv-tab thead tr.gr th.g')].map(x=>x.innerText.trim().toUpperCase()));
   ok('Colunas: # · Representante · Meta · Pedidos (Dia · Projeção mês) · Faturamento (Dia · Mês · Projeção) · % da meta', hd.join('|').replace(/ \(R\$\)/g,'').replace(/ · ESCURO.*$/,'')==='#|REPRESENTANTE|META|DIA|PROJEÇÃO MÊS|DIA|MÊS|PROJEÇÃO|% DA META'&&gr.join('|')==='PEDIDOS (R$)|FATURAMENTO (R$)', hd.join('|')+' / '+gr.join('|')); }
  if(w>800){ const ord=await p.evaluate(()=>[...document.querySelectorAll('.ctv-tab tbody tr .ctv-pc b')].map(x=>+x.innerText.match(/(\d+)%/)[1])); ok('Ordenado da melhor projeção para a pior', ord.every((v,i)=>!i||ord[i-1]>=v), ord.join(','));
    ok('Linha de total', await p.$('.ctv-tab tfoot'));
    const vi=await p.evaluate(()=>({hero:!!document.querySelector('.ctv-hero .ctv-bl.xbig'),dc:[...document.querySelectorAll('.ctv-dc span')].map(x=>x.innerText.trim().toUpperCase()),bl:document.querySelectorAll('.ctv-tab tbody .ctv-bl').length,corte:document.querySelectorAll('.ctv-tab tr.corte .ctv-lm').length,semRS:![...document.querySelectorAll('.ctv-tab tbody td')].some(td=>/R\$/.test(td.innerText)),pcts:[...document.querySelectorAll('.ctv-tab tbody tr')].map(r=>+(r.querySelector('.ctv-pc b').innerText.replace('%','')))}));
    const ci=vi.pcts.findIndex(x=>x<100);
    ok('Visual: barra grande do mês, destaques (Melhor projeção · Mais pedidos hoje · Mais perto de bater), barra em cada linha, sem R$ nas células', vi.hero&&vi.dc.join('|')==='MELHOR PROJEÇÃO|MAIS PEDIDOS HOJE|MAIS PERTO DE BATER'&&vi.bl===10&&vi.semRS, JSON.stringify(vi));
    ok('Linha da meta logo antes do primeiro abaixo de 100%', ci<0?vi.corte===0:vi.corte===1&&await p.evaluate(i=>document.querySelectorAll('.ctv-tab tbody tr')[i].classList.contains('corte'),ci), JSON.stringify(vi.pcts));
    await p.goto(H.BASE+'?tv=comercial'); await H.dorme(3500);
    const so=await p.evaluate(()=>({v:__T.S().view,side:!!document.querySelector('.side')&&document.querySelector('.side').checkVisibility(),cheia:!!document.querySelector('.ctv.cheia')}));
    ok('Aba ?tv=comercial abre direto na TV, em tela inteira, sem o menu', so.v==='comtv'&&!so.side&&so.cheia, JSON.stringify(so)); await p.screenshot({path:'/tmp/comtv.png'});
    const ex=await p.evaluate(()=>({hero:!!document.querySelector('.ctv-hero .ctv-term'),tk:!!document.querySelector('.ctv-tk'),kp:[...document.querySelectorAll('.ctv-kp span')].map(x=>x.innerText.trim().toUpperCase())}));
    ok('Cabeçalho: Meta do mês · Pedidos hoje · Faturado hoje · Faturado no mês · Projeção do mês (sem termômetro e sem faixa)', !ex.hero&&!ex.tk&&ex.kp.join('|')==='META DO MÊS|PEDIDOS HOJE|FATURADO HOJE|FATURADO NO MÊS|PROJEÇÃO DO MÊS', JSON.stringify(ex));
    await p.click('.ctv-tab tbody tr:nth-child(3)'); await H.dorme(500);
    const sh=await p.evaluate(()=>{ const a=document.querySelector('.ctv-sh'); return a?a.innerText.replace(/\s+/g,' '):''; });
    ok('Tocar no representante abre o painel com detalhes (pedidos, faturamento, falta por dia, pedidos de hoje)', /PEDIDOS/i.test(sh)&&/Projeção do mês/.test(sh)&&/Precisa por dia útil/.test(sh)&&/Pedidos de hoje/i.test(sh), sh.slice(0,200));
    await p.screenshot({path:'/tmp/comtv-sh.png'}); await p.click('.ctv-shg'); await H.dorme(300); ok('Clicar dentro do painel não fecha', !!(await p.$('.ctv-sh')));
    await p.keyboard.press('Escape'); await H.dorme(300); ok('Esc fecha o painel', !(await p.$('.ctv-sh')));
    await p.evaluate(()=>window.ComTV.dados([{rep:'Fulano Real',reg:'Sul',meta:100000,pedHoje:5000,pedMes:60000,fatHoje:4000,fatMes:50000}])); await H.dorme(400);
    const cel=await p.evaluate(()=>[...document.querySelectorAll('.ctv-tab tbody tr:first-child td')].map(x=>x.innerText.replace(/\s+/g,' ').trim()));
    const du=await p.evaluate(()=>{ const h=new Date(), a=h.getFullYear(), m=h.getMonth(), ult=new Date(a,m+1,0).getDate(); let t=0,ps=0; for(let d=1;d<=ult;d++){ const w=new Date(a,m,d).getDay(); if(w===0||w===6) continue; t++; if(d<=h.getDate()) ps++; } return {t,ps:Math.max(1,ps)}; });
    const ab=v=>v>=1e6?(v/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi':v>=1e4?Math.round(v/1e3).toLocaleString('pt-BR')+' mil':(v/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil', pj=50000/du.ps*du.t;
    ok('Dados reais: valores nas colunas certas e projeções calculadas', cel[2]==='100 mil'&&cel[3]==='5 mil'&&cel[4]===ab(60000/du.ps*du.t)&&cel[5]==='4 mil'&&cel[6]==='50 mil'&&cel[7]===ab(pj)&&cel[8].startsWith(Math.round(pj/100000*100)+'%'), JSON.stringify(cel));
    const r2=await p.evaluate(()=>({teste:!!document.querySelector('.ctv-teste'),n:document.querySelectorAll('.ctv-tab tbody tr').length}));
    ok('Com dados de verdade (ComTV.dados) o aviso some', !r2.teste&&r2.n===1, JSON.stringify(r2)); }
  else { ok('Celular: cartões, sem rolar para o lado', !r.hs&&await p.$('.ctv-cd'), r.hs); await p.screenshot({path:'/tmp/comtv-cel.png',fullPage:true}); }
  await B.browser.close(); }
 ok('Sem erros', !er.length, er.join('|'));
 const fl=res.filter(x=>!x).length; console.log(fl?fl+' FALHOU de '+res.length:'TODOS PASSARAM ('+res.length+')'); process.exit(fl?1:0); })();
