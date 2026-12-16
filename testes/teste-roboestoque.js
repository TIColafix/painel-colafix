/* 16/12/2026 · "não está puxando o saldo em estoque": o robô volta a pedir o Gerenciar cargas com o almoxarifado 3 e lê a coluna Estoque (es) pelo cabeçalho. Página inventada. */
const fs=require('fs'), path=require('path'), os=require('os'), dir=fs.mkdtempSync(path.join(os.tmpdir(),'rbe-')); fs.copyFileSync(path.join(__dirname,'..','robo-cargas.js'),path.join(dir,'robo-cargas.js')); fs.writeFileSync(path.join(dir,'config.json'),'{"url":"http://x","usuario":"u","senha":"s"}');
const R=require(path.join(dir,'robo-cargas.js')); let ok=0,f=0; const T=(n,c,d)=>{c?ok++:f++; console.log((c?'PASSOU ':'FALHOU ')+n+(c?'':' — '+JSON.stringify(d)));};
const card=(num,emp,badges,head,rows)=>`<article class="carga-card"><header class="carga-card__header"><h2>Carga ${num}</h2>${badges}</header><span class="carga-company">${emp}</span>
<div><span>Data da carga</span><strong>16/12/2026</strong></div><details class="carga-order"><summary><span class="carga-order__number"><strong>790001</strong></span><span class="carga-order__client"><strong>123 - CLIENTE X</strong></span></summary>
<table>${head}<tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></details></article>`;
const H1=card('1612202601','Empresa 9 - FIXCOL','<span class="carga-badge carga-badge--closed">Fechada</span><span class="carga-badge carga-badge--pending">Pendente</span><span class="carga-badge carga-badge--complete" title="Estoque nos almoxarifados selecionados">Sem estoque: 1 item</span>',
 '<thead><tr><th>Código</th><th>Descrição</th><th>UM</th><th>Quantidade</th><th>Atendida</th><th>Saldo</th><th>Na carga</th><th>Estoque</th><th>Peso (kg)</th></tr></thead>',
 [['AC0005','ARGAMASSA AC3','SC','960','0','960','960','675','19.200'],['AC0003','ARGAMASSA AC2','SC','48','0','48','48','1.072','960']]);
const H2=card('1612202602','Empresa 1 - COLAFIX','<span class="carga-badge carga-badge--open">Aberta</span><span class="carga-badge carga-badge--partial">Faturada parcial</span>',
 '<thead><tr><th>Código</th><th>Descrição</th><th>UM</th><th>Quantidade</th><th>Atendida</th><th>Saldo</th><th>Na carga</th><th>Peso (kg)</th></tr></thead>',[['AC0001','X','SC','10','0','10','10','200']]);
const H3=card('1612202603','Empresa 1 - COLAFIX','<span class="carga-badge carga-badge--open">Aberta</span>','',[['AC0009','Y','SC','5','1','4','4','80','—']]);
const g=R.lerGer(H1+H2+H3), a=g['1612202601'], b=g['1612202602'], c=g['1612202603'];
T('Com a coluna Estoque: AC0005 es 675, AC0003 es 1072', a.peds[0].it[0].es===675&&a.peds[0].it[1].es===1072, a.peds[0].it);
T('Peso continua certo mesmo com Estoque no meio (AC0005 kg 19200)', a.peds[0].it[0].kg===19200&&a.peds[0].it[0].ca===960, a.peds[0].it[0]);
T('Selo de estoque vira "est", não situação/faturamento', a.est==='Sem estoque: 1 item'&&a.sit==='Fechada'&&a.fat==='Pendente', a);
T('Sem a coluna Estoque: sem "es", resto igual', !('es' in b.peds[0].it[0])&&b.peds[0].it[0].kg===200&&b.sit==='Aberta'&&b.fat==='Faturada parcial', b);
T('Sem cabeçalho: ordem de sempre', c.peds[0].it[0].q===5&&c.peds[0].it[0].sd===4&&c.peds[0].it[0].kg===80, c.peds[0].it[0]);
console.log(f?f+' FALHOU':'TODOS PASSARAM ('+ok+')'); process.exit(f?1:0);
