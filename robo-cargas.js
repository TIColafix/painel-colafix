/* Robô das cargas (28/11/2026; 29/11: não apaga carga sumida, não sobrescreve com leitura incompleta; 30/11: Gerenciar com as faturadas de 7 dias; 02/12: mesma carga nas duas empresas) · Painel Colafix
   Lê a tela "Produtos por carga" do AvisoRecebimento (rede interna da fábrica) e grava no banco do painel,
   um documento por dia de carga em cargasfocco/<AAAA-MM-DD>:
     { dia, em (quando mudou), lido (última leitura), cargas: { <nº da carga>: { emp, sit, pl, pb, it:[{c,d,um,q,at,sd,ca,pl,pb}] } } }
   "—" na tela (o Focco não informou) vira null, nunca 0. O mesmo produto duas vezes na carga fica nas duas linhas.
   Item tirado da carga some na próxima leitura (o dia é gravado inteiro).
   Node 18 ou mais novo, sem instalar nada. Roda no mesmo computador do robô do Face ID, com a mesma chave de serviço.
   Uso:  node robo-cargas.js          (fica rodando, lê a cada "intervaloSeg")
         node robo-cargas.js --uma    (lê uma vez, mostra o resumo e sai)
         node robo-cargas.js --html arquivo.html   (testa a leitura com uma página salva, sem gravar) */
'use strict';
/* 02/12/2026: a mesma carga (nº) pode existir na Colafix (empresa 1) e na Fixcol (empresa 9) no mesmo dia, porque o nº é data + sequência.
   Antes uma apagava a outra. Agora a 1ª fica em cargas[nº] e a da outra empresa vai em cargas[nº].outras:[{...mesma forma...}]. */
const empDe = e => (String(e || '').match(/Empresa\s*(\d+)/i) || [])[1] || String(e || '').trim();
function poeCarga(out, num, c, juntaItens) {
  const a = out[num]; if (!a) { out[num] = c; return; }
  if (empDe(a.emp) === empDe(c.emp)) { if (juntaItens) a.it = a.it.concat(c.it); else out[num] = Object.assign(c, a.outras ? { outras: a.outras } : {}); return; }
  const os = a.outras || (a.outras = []), j = os.findIndex(o => empDe(o.emp) === empDe(c.emp));
  if (j < 0) os.push(c); else if (juntaItens) os[j].it = os[j].it.concat(c.it); else os[j] = c;
}
const todasDe = c => c ? [c].concat(c.outras || []) : [];
function juntaGer(dest, src) { for (const [n, c] of Object.entries(src || {})) for (const x of todasDe(c)) { const y = Object.assign({}, x); delete y.outras; poeCarga(dest, n, y, false); } return dest; }
/* 30/11/2026 (tarde): também lê "Ordens por rancho" do sistema Estruturas (material das ordens) → ordensfocco/e1 e e9 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const PASTA = __dirname;
const CFG = Object.assign({ url: '', usuario: '', senha: '', intervaloSeg: 60, dias: 7, incluirFaturadas: true, chave: '', projeto: 'painel-colafix-2', banco: '(default)' },
  JSON.parse(fs.readFileSync(path.join(PASTA, 'config.json'), 'utf8').replace(/^﻿/, '')));
const LOG = path.join(PASTA, 'robo-cargas.log');
/* 02/12/2026 (tarde): a carga montada hoje com data de amanhã (ex.: 3122603 de 03/12) ficava de fora, porque as consultas iam só até hoje.
   Agora vão até "diasFrente" (7) dias para a frente. */
/* 15/12/2026 ("essa carga tem, por que não está puxando?"): carga 2312202601 com data 23/12 montada no dia 15 ficava de fora (só ia até +7 dias).
   Padrão agora 30 dias para a frente (dá para mudar com "diasFrente" no config.json). */
const DIAS_FRENTE = Math.max(0, CFG.diasFrente == null ? 30 : +CFG.diasFrente || 0);
const agora = () => new Date().toLocaleString('pt-BR');
function log(m) { const l = '[' + agora() + '] ' + m; console.log(l); try { fs.appendFileSync(LOG, l + '\n'); const st = fs.statSync(LOG); if (st.size > 2e6) fs.renameSync(LOG, LOG + '.antigo'); } catch (e) { } }
const isoDia = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------- leitura do AvisoRecebimento ---------- */
const COOK = {};
function guardaCookies(res) {
  const cs = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : (res.headers.get('set-cookie') ? res.headers.get('set-cookie').split(/,(?=\s*[^;=\s]+=)/) : []);
  cs.forEach(c => { const p = c.split(';')[0], i = p.indexOf('='); if (i > 0) COOK[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
}
const cookieTxt = () => Object.entries(COOK).map(([k, v]) => k + '=' + v).join('; ');
async function req(url, op) {
  op = op || {}; let u = url;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(u, { method: op.method || 'GET', body: op.body, redirect: 'manual', headers: Object.assign({ cookie: cookieTxt(), 'user-agent': 'robo-cargas-colafix' }, op.headers || {}), signal: AbortSignal.timeout(60000) });
    guardaCookies(r);
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location'), u).href; op = {}; continue; }
    return { status: r.status, url: u, text: await r.text() };
  }
  throw new Error('Muitos redirecionamentos em ' + url);
}
const temLogin = h => /name="credencial\.PASSWORD"/.test(h);
async function login() {
  for (const k of Object.keys(COOK)) delete COOK[k];
  const base = CFG.url.replace(/\/+$/, '');
  const g = await req(base + '/Account/Login');
  const m = g.text.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/) || g.text.match(/value="([^"]+)"[^>]*name="__RequestVerificationToken"/);
  if (!m) throw new Error('Não achei o token na página de login (a tela mudou?).');
  const body = new URLSearchParams({ 'credencial.LOGIN': CFG.usuario, 'credencial.PASSWORD': CFG.senha, __RequestVerificationToken: m[1] }).toString();
  const p = await req(base + '/Account/Login?handler=Logar', { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  if (temLogin(p.text) && /\/Account\/Login/i.test(p.url)) throw new Error('Login recusado: confira usuário e senha no config.json.');
}
async function buscar() {
  const base = CFG.url.replace(/\/+$/, ''), h = new Date(), ini = new Date(h); ini.setDate(ini.getDate() - (+CFG.dias || 7));
  const fim = new Date(h); fim.setDate(fim.getDate() + DIAS_FRENTE);
  const q = new URLSearchParams([['Pesquisar', 'true'], ['Inicio', isoDia(ini)], ['Fim', isoDia(fim)], ['Carga', ''], ['Pedido', ''], ['Item', ''], ['Situacao', '']]);
  if (CFG.incluirFaturadas) q.append('IncluirFaturadas', 'true'); q.append('IncluirFaturadas', 'false');
  for (let t = 0; t < 2; t++) {
    const r = await req(base + '/ProdutosCargas?' + q.toString());
    if (r.status >= 400) throw new Error('ProdutosCargas respondeu ' + r.status);
    if (temLogin(r.text)) { await login(); continue; }
    return r.text;
  }
  throw new Error('Não consegui abrir ProdutosCargas depois do login.');
}

/* 28/11/2026: também a tela "Gerenciar cargas" (pedidos e cliente de cada carga, transportadora, placa, motorista), só as que ainda
   não foram faturadas totalmente, dos últimos "diasGerenciar" (30) dias → cargasfocco/gerenciar */
async function buscarGer(comFaturadas, dias, diaUnico) {
  const base = CFG.url.replace(/\/+$/, ''), h = new Date(), ini = new Date(h); ini.setDate(ini.getDate() - (dias || +CFG.diasGerenciar || 30));
  const fim = new Date(h); fim.setDate(fim.getDate() + DIAS_FRENTE);
  const q = new URLSearchParams([['Pesquisar', 'true'], ['Inicio', diaUnico || isoDia(ini)], ['Fim', diaUnico || isoDia(fim)], ['Carga', ''], ['Numero', ''], ['Situacao', '']]);
  if (comFaturadas) q.append('IncluirFaturadas', 'true'); q.append('IncluirFaturadas', 'false');
  /* 04/12/2026 (refeito 16/12: o robô de 15/12 saiu sem isso e o estoque sumiu do painel): com o almoxarifado selecionado
     (padrão 3 = Expedição) o "Gerenciar cargas" mostra a coluna Estoque de cada item e o selo "Estoque suficiente / Sem estoque: N itens". */
  for (const al of [].concat(CFG.almoxEstoque == null ? [3] : CFG.almoxEstoque)) if (al !== '' && al != null) q.append('Almoxarifado', String(al));
  for (let t = 0; t < 2; t++) {
    const r = await req(base + '/GerenciamentoCargas?' + q.toString());
    if (r.status >= 400) throw new Error('GerenciamentoCargas respondeu ' + r.status);
    if (temLogin(r.text)) { await login(); continue; }
    return r.text;
  }
  throw new Error('Não consegui abrir GerenciamentoCargas depois do login.');
}

/* 30/11/2026 (opção B): duas consultas no "Gerenciar cargas": as não faturadas dos últimos 30 dias (como antes) e, com
   "Incluir cargas faturadas totalmente", as dos últimos "diasFaturadas" (7) dias. Assim a carga faturada continua com pedidos e
   cliente no painel. Se a 2ª consulta falhar, fica só a 1ª (como era). O documento passa de ~900 KB? tira os itens das faturadas. */
/* 30/11/2026 (2): com as faturadas, 7 dias de uma vez passam de 100 cargas e a tela responde "Mais de 100 cargas encontradas"
   (sem nenhuma carga). Então a consulta com as faturadas é feita DIA A DIA: hoje a cada leitura; os outros dias só uma vez por hora
   (carga faturada de dias anteriores quase não muda). Em média, pouco mais de 1 consulta a mais por minuto. */
const FATC = {};
async function faturadasDia(d) {
  const html = await buscarGer(true, 0, d);
  if (/Mais de 100 cargas encontradas/i.test(html)) { log('Gerenciar cargas (faturadas) ' + d + ': mais de 100 cargas no dia, a tela não mostrou.'); return null; }
  return lerGer(html);
}
async function lerGerTudo() {
  const non = lerGer(await buscarGer(false));
  const hoje = isoDia(new Date()), nd = +CFG.diasFaturadas || 7, fat = {};
  for (let i = 0; i < nd; i++) { const dt = new Date(); dt.setDate(dt.getDate() - i); const d = isoDia(dt), c = FATC[d];
    if (d === hoje || !c || Date.now() - c.t > 60 * 60000) { try { const r = await faturadasDia(d); if (r) FATC[d] = { t: Date.now(), g: r }; } catch (e) { log('Gerenciar cargas (faturadas) ' + d + ': ' + e.message); } }
    if (FATC[d]) Object.assign(fat, FATC[d].g); }
  for (const d of Object.keys(FATC)) { const lim = new Date(); lim.setDate(lim.getDate() - nd); if (d < isoDia(lim)) delete FATC[d]; }
  const out = juntaGer(juntaGer({}, fat), non);
  if (JSON.stringify(out).length > 900000) for (const n of Object.keys(out)) if (!non[n]) for (const x of todasDe(out[n])) x.peds = x.peds.map(p => Object.assign({}, p, { it: [] }));
  return out;
}

/* ---------- leitura da página (sem biblioteca) ---------- */
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", mdash: '—', ndash: '–', middot: '·' };
const txt = h => String(h || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, x) => String.fromCodePoint(parseInt(x, 16))).replace(/&#(\d+);/g, (_, x) => String.fromCodePoint(+x))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] != null ? ENT[n.toLowerCase()] : m).replace(/\s+/g, ' ').trim();
const vazio = t => !t || /^[—–-]+$/.test(t.trim());
function numBR(t) { t = String(t || '').trim(); if (vazio(t)) return null; const m = t.match(/-?[\d.]*\d(?:,\d+)?/); if (!m) return null; return +m[0].replace(/\./g, '').replace(',', '.'); }
function pesoKg(t) { t = String(t || '').trim(); if (vazio(t)) return null; const m = t.match(/([\d.,]+)\s*(t|kg)\b/i); if (!m) return numBR(t); const v = numBR(m[1]); return v == null ? null : Math.round((m[2].toLowerCase() === 't' ? v * 1000 : v) * 1000) / 1000; }
/* corta em blocos que começam com <tag ... class="...nome..." */
function blocos(h, tag, cls) {
  const re = new RegExp('<' + tag + '\\b[^>]*class="[^"]*\\b' + cls + '\\b[^"]*"[^>]*>', 'gi'), ix = []; let m;
  while ((m = re.exec(h))) ix.push(m.index);
  return ix.map((i, k) => h.slice(i, k + 1 < ix.length ? ix[k + 1] : undefined));
}
function ler(html) {
  const dias = {};
  for (const dia of blocos(html, 'article', 'produtos-dia')) {
    const hd = (dia.match(/class="[^"]*produtos-dia__header[^"]*"[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/i) || [])[1];
    const dt = txt(hd), md = dt.match(/(\d{2})\/(\d{2})\/(\d{4})/); if (!md) continue;
    const iso = md[3] + '-' + md[2] + '-' + md[1], D = dias[iso] || (dias[iso] = {});
    for (const sec of blocos(dia, 'section', 'produtos-carga')) {
      const cab = (sec.match(/class="[^"]*produtos-carga__cabecalho[^"]*"[^>]*>([\s\S]*?)(?:<table|<\/header>)/i) || [])[1] || '';
      const num = (txt((cab.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i) || [])[1]).match(/\d+/) || [])[0]; if (!num) continue;
      const info = txt((cab.match(/<span[^>]*>([\s\S]*?)<\/span>/i) || [])[1]).split('·').map(s => s.trim());
      const pesos = txt(cab).match(/([\d.,]+\s*(?:t|kg))\b/gi) || [];
      const c = { emp: info[0] || '', sit: info[1] || '', pl: pesos[0] ? pesoKg(pesos[0]) : null, pb: pesos[1] ? pesoKg(pesos[1]) : null, it: [] };
      const tb = (sec.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i) || [])[1] || '';
      for (const tr of tb.match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
        const td = (tr.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi) || []).map(x => txt(x.replace(/^<td\b[^>]*>|<\/td>$/gi, '')));
        if (td.length < 9 || !td[0]) continue;
        c.it.push({ c: td[0], d: td[1], um: td[2], q: numBR(td[3]), at: numBR(td[4]), sd: numBR(td[5]), ca: numBR(td[6]), pl: pesoKg(td[7]), pb: pesoKg(td[8]) });
      }
      poeCarga(D, num, c, true);
    }
  }
  return dias;
}

function lerGer(html) {
  const out = {}, info = (b, rot) => { const m = b.match(new RegExp('<span[^>]*>\\s*' + rot + '\\s*</span>\\s*<strong[^>]*>([\\s\\S]*?)</strong>', 'i')); const t = m ? txt(m[1]) : ''; return /^não informad/i.test(t) ? '' : t; };
  for (const a of blocos(html, 'article', 'carga-card')) {
    const num = (txt((a.match(/class="[^"]*carga-card__header[^"]*"[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/i) || [])[1]).match(/\d+/) || [])[0]; if (!num) continue;
    const bad = [...a.matchAll(/class="carga-badge carga-badge--([a-z-]+)"[^>]*>([\s\S]*?)<\/span>/gi)].map(m => ({ k: m[1], t: txt(m[2]) }));
    /* o selo do estoque (title "Estoque nos almoxarifados selecionados") não é situação nem faturamento */
    const bEst = [...a.matchAll(/<span[^>]*title="[^"]*[Ee]stoque[^"]*"[^>]*>([\s\S]*?)<\/span>/g)].map(m => txt(m[1])).find(t => /estoque/i.test(t)) || '';
    const bad2 = bad.filter(b => !(bEst && b.t === bEst) && !/^(estoque suficiente|sem estoque)/i.test(b.t));
    const ab = bad2.find(b => b.k === 'open' || b.k === 'closed'), ft = bad2.find(b => b.k !== 'open' && b.k !== 'closed');
    const dm = info(a, 'Data da carga').match(/(\d{2})\/(\d{2})\/(\d{4})/);
    const c = { emp: txt((a.match(/class="carga-company"[^>]*>([\s\S]*?)<\/span>/i) || [])[1]), sit: ab ? ab.t : '', fat: ft ? ft.t : '', dia: dm ? dm[3] + '-' + dm[2] + '-' + dm[1] : '',
      est: bEst || (bad.find(b => /^(estoque suficiente|sem estoque)/i.test(b.t)) || {}).t || '', transp: info(a, 'Transportadora'), frete: info(a, 'Tipo de frete'), mot: info(a, 'Motorista'), placa: info(a, 'Placa'), pl: pesoKg(info(a, 'Peso líquido da carga')), pb: pesoKg(info(a, 'Peso bruto da carga')), peds: [] };
    for (const d of blocos(a, 'details', 'carga-order')) {
      const n = (txt((d.match(/carga-order__number[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>/i) || [])[1]).match(/\d+/) || [])[0]; if (!n) continue;
      const cli = txt((d.match(/carga-order__client[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>/i) || [])[1]);
      const ws = [...d.matchAll(/carga-order__weight[\s\S]*?<strong[^>]*>([\s\S]*?)<\/strong>/gi)].map(m => pesoKg(txt(m[1])));
      const it = [], tb = (d.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i) || [])[1] || '';
      /* colunas pelo nome do cabeçalho (a coluna Estoque só vem com o almoxarifado na consulta); sem cabeçalho, a ordem de sempre */
      const ths = ((d.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i) || [])[1] || '').match(/<th\b[^>]*>[\s\S]*?<\/th>/gi) || [], hs = ths.map(x => txt(x).toLowerCase());
      const ix = (re, def) => { const k = hs.findIndex(h => re.test(h)); return k >= 0 ? k : def; }, iEs = hs.findIndex(h => /estoque/.test(h));
      const C = hs.length ? { c: ix(/^(c[oó]d|item|produto)/, 0), d: ix(/descri/, 1), um: ix(/^(um|un)/, 2), q: ix(/^quant|^qtd/, 3), at: ix(/atendid/, 4), sd: ix(/^saldo/, 5), ca: ix(/^carga|na carga/, 6), kg: ix(/peso|kg/, 7) } : { c: 0, d: 1, um: 2, q: 3, at: 4, sd: 5, ca: 6, kg: 7 };
      for (const tr of tb.match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
        const td = (tr.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi) || []).map(x => txt(x.replace(/^<td\b[^>]*>|<\/td>$/gi, '')));
        if (td.length < 7 || !td[0]) continue;
        const o = { c: td[C.c], d: td[C.d], um: td[C.um], q: numBR(td[C.q]), at: numBR(td[C.at]), sd: numBR(td[C.sd]), ca: numBR(td[C.ca]), kg: numBR(td[C.kg]) };
        if (iEs >= 0 && td[iEs] != null) { const e = numBR(td[iEs]); if (e != null) o.es = e; }
        it.push(o);
      }
      c.peds.push({ n, cli: cli.replace(/^\d+\s*-\s*/, ''), pl: ws[0] == null ? null : ws[0], pb: ws[1] == null ? null : ws[1], it });
    }
    poeCarga(out, num, c, false);
  }
  return out;
}


/* ====================================================================
   30/11/2026 · "Ordens por rancho" do sistema Estruturas (outra porta, mesmo tipo de login)
   O que o painel quer saber: na hora de apontar uma ordem, se o Focco tem o material (saldo no almox de destino)
   e se tem MAIS premix do que as ordens pedem (para conferir). Lê uma página por empresa a cada "ordensMin" (15) minutos
   e grava em ordensfocco/e<empresa>: { emp, em, lido, ordens: { <nº>: { r (rancho), tp, dt, c, ds, q, p, dm:[{c,d,p,um,a,s,w}] } } }
   Um erro aqui nunca atrapalha a leitura das cargas. */
const EST = Object.assign({ url: '', usuario: '', senha: '', empresas: [1, 9], ordensMin: 15 }, CFG.estruturas || {});
/* 30/11/2026 (2): também a lista "Ordens abertas" (ConsultaOrdem) do sistema Inventário, que tem TODAS as ordens abertas
   (a "Ordens por rancho" deixa de fora as que não têm material pendente). Com ela o painel substitui o "Importar ordens". */
const INV = Object.assign({ url: '', usuario: '', senha: '' }, CFG.inventario || {});
function site(cfg, nome) {
  const JAR = {}, base = () => (cfg.url || '').replace(/\/+$/, '');
  async function req(url, op) {
    op = op || {}; let u = url;
    const ck = () => Object.entries(JAR).map(([k, v]) => k + '=' + v).join('; ');
    for (let i = 0; i < 6; i++) {
      const r = await fetch(u, { method: op.method || 'GET', body: op.body, redirect: 'manual', headers: Object.assign({ cookie: ck(), 'user-agent': 'robo-cargas-colafix' }, op.headers || {}), signal: AbortSignal.timeout(60000) });
      const cs = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : (r.headers.get('set-cookie') ? r.headers.get('set-cookie').split(/,(?=\s*[^;=\s]+=)/) : []);
      cs.forEach(c => { const p = c.split(';')[0], k = p.indexOf('='); if (k > 0) JAR[p.slice(0, k).trim()] = p.slice(k + 1).trim(); });
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location'), u).href; op = {}; continue; }
      return { status: r.status, url: u, text: await r.text() };
    }
    throw new Error('Muitos redirecionamentos em ' + url);
  }
  async function login() {
    for (const k of Object.keys(JAR)) delete JAR[k];
    const g = await req(base() + '/Account/Login');
    const m = g.text.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/) || g.text.match(/value="([^"]+)"[^>]*name="__RequestVerificationToken"/);
    if (!m) throw new Error(nome + ': não achei o token na página de login.');
    /* os nomes dos campos vêm da própria página (no AvisoRecebimento: credencial.LOGIN / credencial.PASSWORD) */
    const ins = [...g.text.matchAll(/<input\b[^>]*>/gi)].map(x => x[0]);
    const nm = re => { const i = ins.find(x => re.test(x)); return i ? (i.match(/name="([^"]+)"/) || [])[1] : null; };
    const fu = nm(/type="(text|email)"/i) || 'credencial.LOGIN', fs_ = nm(/type="password"/i) || 'credencial.PASSWORD';
    const act = (g.text.match(/<form[^>]*method="post"[^>]*action="([^"]*Login[^"]*)"/i) || g.text.match(/<form[^>]*action="([^"]*Login[^"]*)"[^>]*method="post"/i) || [])[1];
    const alvo = act ? new URL(act.replace(/&amp;/g, '&'), g.url).href : base() + '/Account/Login?handler=Logar';
    const body = new URLSearchParams({ [fu]: cfg.usuario || CFG.usuario, [fs_]: cfg.senha || CFG.senha, __RequestVerificationToken: m[1] }).toString();
    const p = await req(alvo, { method: 'POST', body, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    if (/type="password"/i.test(p.text) && /Login/i.test(p.url)) throw new Error(nome + ': login recusado (confira usuário e senha).');
  }
  async function pagina(caminho, ok) {
    for (let t = 0; t < 2; t++) {
      const r = await req(base() + caminho);
      if (r.status >= 400) throw new Error(nome + ' ' + caminho + ' respondeu ' + r.status);
      if (/type="password"/i.test(r.text) && !ok.test(r.text)) { await login(); continue; }
      return r.text;
    }
    throw new Error(nome + ': não consegui abrir ' + caminho + ' depois do login.');
  }
  return { pagina, ligado: () => !!cfg.url };
}
const SEST = site(EST, 'Estruturas'), SINV = site(INV, 'Inventário');
const buscarOrdens = emp => SEST.pagina('/OrdensPorRancho?EmpresaId=' + emp, /print-ordem-bloco|rancho-fabrica-bloco/);
const buscarLista = () => SINV.pagina('/ConsultaOrdem', /data-label="Ordem"|Ordens abertas/);
function lerLista(html) {
  const out = [], tb = (html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i) || [])[1] || '';
  for (const tr of tb.match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
    const td = (tr.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi) || []).map(x => txt(x.replace(/^<td\b[^>]*>|<\/td>$/gi, '')));
    if (td.length < 5 || !/^\d+$/.test(td[0])) continue;
    const dm = td[4].match(/(\d{2})\/(\d{2})\/(\d{4})/);
    out.push({ n: td[0], c: td[1], d: td[2], q: numBR(td[3]), dt: dm ? dm[3] + '-' + dm[2] + '-' + dm[1] : '' });
  }
  return out;
}
function lerOrdens(html) {
  const out = {};
  for (const sec of blocos(html, 'section', 'rancho-fabrica-bloco')) {
    const rt = txt((sec.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) || [])[1]), r = (rt.match(/\d{5,}/) || [])[0] || '';
    for (const a of blocos(sec, 'article', 'print-ordem-bloco')) {
      const hd = txt((a.match(/class="[^"]*card-header[^"]*"[^>]*>([\s\S]*?)<div class="(?:no-print|card-body)/i) || [])[1] || '');
      const num = (hd.match(/Ordem\s+(\d+)/i) || [])[1]; if (!num) continue;
      const dm = hd.match(/(\d{2})\/(\d{2})\/(\d{4})/), tp = (hd.match(/\b(OF[A-Z]|OP[A-Z]?)\b/) || [])[1] || '';
      const it = (a.match(/Item da ordem[\s\S]*?<code[^>]*>([\s\S]*?)<\/code>\s*(?:—|&#x2014;|&mdash;|-)?\s*([^<]*)</i) || []);
      const qp = txt((a.match(/Qtd\. ordem \/ pendente[\s\S]*?<\/div>\s*<div[^>]*>([\s\S]*?)<\/div>/i) || [])[1]).split('/');
      const o = { r, tp, dt: dm ? dm[3] + '-' + dm[2] + '-' + dm[1] : '', c: txt(it[1]), ds: txt(it[2]).replace(/^[—–-]\s*/, ''), q: numBR(qp[0]), p: numBR(qp[1]), dm: [] };
      const tb = (a.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i) || [])[1] || '';
      for (const tr of tb.match(/<tr\b[\s\S]*?<\/tr>/gi) || []) {
        const td = (tr.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi) || []).map(x => txt(x.replace(/^<td\b[^>]*>|<\/td>$/gi, '')));
        if (td.length < 6 || !td[0]) continue;
        o.dm.push({ c: td[0], d: td[1], p: numBR(td[2]), um: td[3], a: td[4], s: numBR(td[5]), w: /table-warning|table-danger/.test(tr.slice(0, 80)) ? 1 : 0 });
      }
      out[num] = o;
    }
  }
  return out;
}
let ORD_T = 0; const ORD_H = {};
async function cicloOrdens(forcar) {
  if (!EST.url && !INV.url) return;
  if (!forcar && Date.now() - ORD_T < Math.max(5, +EST.ordensMin || 15) * 60000) return;
  ORD_T = Date.now();
  if (INV.url) {
    try {
      const html = await buscarLista(), l = lerLista(html), agoraIso = new Date().toISOString();
      if (!l.length && !/Ordens abertas/i.test(html)) log('Ordens abertas (Inventário): a página veio vazia, mantive a anterior.');
      else { const h = crypto.createHash('sha1').update(JSON.stringify(l)).digest('hex');
        if (!(ORD_H.l && ORD_H.l.h === h && Date.now() - ORD_H.l.t < 60 * 60000)) {
          const em = ORD_H.l && ORD_H.l.h === h ? ORD_H.l.em : agoraIso;
          await grava('ordensfocco', 'lista', { em, lido: agoraIso, ordens: l, origem: 'robo-cargas' }); ORD_H.l = { h, t: Date.now(), em };
          log('Ordens abertas (Inventário): ' + l.length + ' ordens'); } }
    } catch (e) { log('Ordens abertas (Inventário): ' + e.message); }
  }
  for (const emp of EST.url ? [].concat(EST.empresas || [1]) : []) {
    try {
      const html = await buscarOrdens(emp), ordens = lerOrdens(html), n = Object.keys(ordens).length;
      if (!n && !/Nenhuma|rancho-fabrica-bloco/i.test(html)) { log('Ordens por rancho (empresa ' + emp + '): a página veio sem ordens, mantive a anterior.'); continue; }
      const h = crypto.createHash('sha1').update(JSON.stringify(ordens)).digest('hex'), agoraIso = new Date().toISOString();
      if (ORD_H[emp] && ORD_H[emp].h === h && Date.now() - ORD_H[emp].t < 60 * 60000) continue;
      await grava('ordensfocco', 'e' + emp, { emp, em: ORD_H[emp] && ORD_H[emp].h === h ? ORD_H[emp].em : agoraIso, lido: agoraIso, ordens, origem: 'robo-cargas' });
      ORD_H[emp] = { h, t: Date.now(), em: ORD_H[emp] && ORD_H[emp].h === h ? ORD_H[emp].em : agoraIso };
      log('Ordens por rancho (empresa ' + emp + '): ' + n + ' ordens abertas, ' + Object.values(ordens).reduce((t, o) => t + o.dm.length, 0) + ' demandas');
    } catch (e) { log('Ordens por rancho (empresa ' + emp + '): ' + e.message); }
  }
}
function resumoOrdens(o) {
  const xs = Object.entries(o); console.log('\nOrdens por rancho · ' + xs.length + ' ordens abertas');
  for (const [n, x] of xs) { const f = x.dm.filter(d => d.s != null && d.p != null && d.s < d.p - 1e-6); console.log('  ordem ' + n + ' · rancho ' + (x.r || '-') + ' · ' + x.c + ' · pendente ' + x.p + ' · ' + x.dm.length + ' demandas' + (f.length ? ' · falta: ' + f.map(d => d.c).join(', ') : ' · tem tudo')); }
}

/* ---------- banco do painel (Firestore pela API, com a chave de serviço) ---------- */
let TOK = null;
async function token() {
  if (TOK && TOK.ate > Date.now() + 60000) return TOK.t;
  const k = JSON.parse(fs.readFileSync(path.resolve(PASTA, CFG.chave), 'utf8'));
  const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000);
  const ass = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 });
  const jwt = ass + '.' + crypto.createSign('RSA-SHA256').update(ass).sign(k.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const j = await r.json(); if (!j.access_token) throw new Error('Chave de serviço recusada: ' + JSON.stringify(j).slice(0, 200));
  TOK = { t: j.access_token, ate: Date.now() + (j.expires_in || 3600) * 1000 }; return TOK.t;
}
function val(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(val) } };
  if (typeof v === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } };
  return { stringValue: String(v) };
}
async function grava(col, id, obj) {
  const u = `https://firestore.googleapis.com/v1/projects/${CFG.projeto}/databases/${encodeURIComponent(CFG.banco)}/documents/${col}/${encodeURIComponent(id)}`;
  const r = await fetch(u, { method: 'PATCH', headers: { authorization: 'Bearer ' + await token(), 'content-type': 'application/json' }, body: JSON.stringify({ fields: val(obj).mapValue.fields }) });
  if (!r.ok) throw new Error('Gravar ' + col + '/' + id + ': ' + r.status + ' ' + (await r.text()).slice(0, 200));
}

/* ---------- ciclo ---------- */
/* 28/11/2026: hora real do carregamento. Guarda quando o robô viu a carga com algo atendido pela 1ª vez (iniEm)
   e atendida inteira (okEm). Fica num arquivo ao lado para não perder se o computador reiniciar. */
const TEMPOS = path.join(PASTA, 'robo-cargas-tempos.json');
let TP = {}; try { TP = JSON.parse(fs.readFileSync(TEMPOS, 'utf8')); } catch (e) { TP = {}; }
function marcaTempos(dias, agoraIso) {
  let mud = false;
  for (const D of Object.values(dias)) for (const [n0, c0] of Object.entries(D)) for (const [n, c] of todasDe(c0).map((x, i) => [i ? n0 + '~' + empDe(x.emp) : n0, x])) {
    const its = c.it.filter(i => (i.q || 0) > 0); if (!its.length) continue;
    const algum = its.some(i => (i.at || 0) > 0), tudo = its.every(i => (i.at || 0) + (i.ca || 0) >= (i.q || 0) - 1e-9) && its.some(i => (i.at || 0) > 0);
    const t = TP[n] || (TP[n] = {});
    if (algum && !t.ini) { t.ini = agoraIso; mud = true; } if (tudo && !t.ok) { t.ok = agoraIso; mud = true; } if (!tudo && t.ok) { delete t.ok; mud = true; }
    if (t.ini) c.iniEm = t.ini; if (t.ok) c.okEm = t.ok;
  }
  if (mud) { const lim = Date.now() - 40 * 864e5; for (const [n, t] of Object.entries(TP)) if (n !== '_vistaIni' && new Date(t.ini || t.ok || t.vistaReg || 0).getTime() < lim) delete TP[n]; try { fs.writeFileSync(TEMPOS, JSON.stringify(TP)); } catch (e) { } }
}
/* 15/12/2026 ("marcar o horário que foi montada a carga hoje"): a 1ª vez que o robô vê a carga no Gerenciar cargas = quando foi montada
   (o robô lê a cada minuto). Vai em cada carga como vistaEm. Na 1ª vez que esta versão roda, as cargas que já existiam ficam com
   vistaEm vazio (não sabemos a hora real), para não mostrar uma hora errada. */
function marcaVista(ger, agoraIso) {
  let mud = false; const ini = !TP._vistaIni;
  for (const [n0, c0] of Object.entries(ger || {})) for (const [n, c] of todasDe(c0).map((x, i) => [i ? n0 + '~' + empDe(x.emp) : n0, x])) {
    const t = TP[n] || (TP[n] = {});
    if (!t.vista) { t.vista = ini ? '?' : agoraIso; t.vistaReg = agoraIso; mud = true; }
    if (t.vista && t.vista !== '?') c.vistaEm = t.vista; }
  if (ini) { TP._vistaIni = agoraIso; mud = true; }
  if (mud) try { fs.writeFileSync(TEMPOS, JSON.stringify(TP)); } catch (e) { } }
const ULT = {}; let ultStatus = 0, ultLidoHoje = 0, okAntes = null, resAntes = '';
/* 29/11/2026 · confiabilidade da leitura:
   - carga que estava na leitura anterior e sumiu NÃO é apagada: fica com naoEnc (desde quando) por até 3 dias, para o faturamento conferir no Focco
     (carga que sumiu do "Gerenciar cargas" mas está em "Produtos por carga" só foi faturada: não marca);
   - leitura incompleta (a página veio vazia ou com bem menos cargas que a anterior) não sobrescreve a última leitura boa;
   - config/robocargas.res = 'ok' | 'incompleta' (e ok:false quando dá erro). A última leitura boa fica em robo-cargas-ultima.json. */
const ULTIMA = path.join(PASTA, 'robo-cargas-ultima.json');
let PV = { dias: {}, ger: null }; try { PV = Object.assign(PV, JSON.parse(fs.readFileSync(ULTIMA, 'utf8'))); } catch (e) { }
const SUMIDA_DIAS = 3;
function velhaDemais(iso) { return iso && Date.now() - new Date(iso).getTime() > SUMIDA_DIAS * 864e5; }
function juntaSumidas(novo, velho, agoraIso, existe) {
  const out = Object.assign({}, novo);
  for (const [n, c] of Object.entries(velho || {})) {
    if (out[n] || existe(n)) continue;
    const desde = c.naoEnc || agoraIso; if (velhaDemais(desde)) continue;
    out[n] = Object.assign({}, c, { naoEnc: desde });
  }
  return out;
}
function contaCargas(dias) { return Object.values(dias || {}).reduce((t, D) => t + Object.keys(D).filter(n => !D[n].naoEnc).reduce((s, n) => s + todasDe(D[n]).length, 0), 0); }
async function ciclo(soMostra) {
  const html = await buscar(), dias = ler(html), hoje = isoDia(new Date());
  const nC = Object.values(dias).reduce((t, D) => t + Object.values(D).reduce((s, c) => s + todasDe(c).length, 0), 0), nI = Object.values(dias).reduce((t, D) => t + Object.values(D).reduce((s, c) => s + todasDe(c).reduce((u, x) => u + x.it.length, 0), 0), 0);
  if (soMostra) { resumo(dias); try { resumoGer(await lerGerTudo()); } catch (e) { console.log('Gerenciar cargas: ' + e.message); } if (INV.url) { try { const l = lerLista(await buscarLista()); console.log('\nOrdens abertas (Inventário) · ' + l.length + ' ordens'); } catch (e) { console.log('Ordens abertas (Inventário): ' + e.message); } } if (EST.url) { try { for (const emp of [].concat(EST.empresas || [1])) resumoOrdens(lerOrdens(await buscarOrdens(emp))); } catch (e) { console.log('Ordens por rancho: ' + e.message); } } return; }
  const agoraIso = new Date().toISOString(); let n = 0; marcaTempos(dias, agoraIso);
  /* leitura incompleta: não sobrescreve a última boa */
  const nAntes = contaCargas(PV.dias), incompleta = nAntes >= 3 && (nC === 0 || (nAntes >= 6 && nC < nAntes * 0.5));
  if (incompleta) log('Leitura incompleta: ' + nC + ' cargas agora, ' + nAntes + ' na anterior. Mantive a última leitura boa.');
  const emAlgumDia = num => Object.values(dias).some(D => D[num]);
  if (!incompleta) for (const dia of new Set(Object.keys(dias).concat(Object.keys(PV.dias)))) {
    if (dia < isoDia(new Date(Date.now() - (CFG.dias || 7) * 864e5))) { delete PV.dias[dia]; continue; }
    dias[dia] = juntaSumidas(dias[dia] || {}, PV.dias[dia], agoraIso, num => Object.entries(dias).some(([d, D]) => d !== dia && D[num]));
  }
  for (const [dia, cargas] of incompleta ? [] : Object.entries(dias)) {
    const h = crypto.createHash('sha1').update(JSON.stringify(cargas)).digest('hex'), mudou = ULT[dia] !== h;
    const lidoHoje = dia === hoje && Date.now() - ultLidoHoje > 5 * 60000;
    if (!mudou && !lidoHoje) continue;
    await grava('cargasfocco', dia, { dia, em: mudou ? agoraIso : (ULT[dia + ':em'] || agoraIso), lido: agoraIso, cargas, origem: 'robo-cargas' });
    if (mudou) { ULT[dia] = h; ULT[dia + ':em'] = agoraIso; n++; } if (dia === hoje) ultLidoHoje = Date.now();
  }
  if (!incompleta) { PV.dias = dias; }
  let ger = null, nG = 0;
  let gerInc = false;
  try { ger = await lerGerTudo(); nG = Object.keys(ger).length;
    nG = Object.values(ger).reduce((t, c) => t + todasDe(c).length, 0);
    const gAntes = Object.values(PV.ger || {}).filter(c => !c.naoEnc).reduce((t, c) => t + todasDe(c).length, 0);
    if (gAntes >= 3 && (nG === 0 || (gAntes >= 6 && nG < gAntes * 0.5))) { gerInc = true; log('Gerenciar cargas incompleto: ' + nG + ' agora, ' + gAntes + ' na anterior. Mantive a última leitura boa.'); throw new Error('__inc'); }
    ger = juntaSumidas(ger, PV.ger, agoraIso, num => emAlgumDia(num)); PV.ger = ger;
    marcaVista(ger, agoraIso);
    const hg = crypto.createHash('sha1').update(JSON.stringify(ger)).digest('hex');
    if (ULT.ger !== hg || Date.now() - (ULT.gerT || 0) > 5 * 60000) { await grava('cargasfocco', 'gerenciar', { em: ULT.ger !== hg ? agoraIso : (ULT.gerEm || agoraIso), lido: agoraIso, cargas: ger, origem: 'robo-cargas' }); if (ULT.ger !== hg) { ULT.ger = hg; ULT.gerEm = agoraIso; n++; } ULT.gerT = Date.now(); } }
  catch (e) { if (e.message !== '__inc') log('Gerenciar cargas: ' + e.message); }
  try { fs.writeFileSync(ULTIMA, JSON.stringify(PV)); } catch (e) { }
  const res = incompleta || gerInc ? 'incompleta' : 'ok';
  if (Date.now() - ultStatus > 10 * 60000 || okAntes !== true || resAntes !== res) { await grava('config', 'robocargas', { ultima: agoraIso, ok: true, res, incEm: res === 'incompleta' ? agoraIso : '', cargas: nC, itens: nI, erro: '' }); ultStatus = Date.now(); okAntes = true; resAntes = res; }
  await cicloOrdens(false);
  log(nC + ' cargas, ' + nI + ' itens · ' + (ger ? nG + ' cargas no Gerenciar (com as faturadas de ' + (+CFG.diasFaturadas || 7) + ' dias)' : 'sem Gerenciar cargas') + (n ? ', ' + n + ' documento(s) gravado(s)' : ', nada mudou'));
}
function resumo(dias) {
  for (const [d, D] of Object.entries(dias).sort()) {
    console.log('\n' + d + ' · ' + Object.keys(D).length + ' cargas');
    for (const [n, c] of Object.entries(D).flatMap(([n, c]) => todasDe(c).map(x => [n, x]))) { const q = c.it.reduce((t, i) => t + (i.q || 0), 0), at = c.it.reduce((t, i) => t + (i.at || 0), 0); console.log('  carga ' + n + ' · ' + c.emp + ' · ' + c.sit + ' · ' + c.it.length + ' itens · atendido ' + at + ' de ' + q + (c.it.some(i => i.at == null) ? ' (algum sem informação)' : '')); }
  }
}
function resumoGer(g) {
  const tg = Object.values(g).flatMap(todasDe), nf = tg.filter(c => /fatur/i.test(c.fat || '') && !/n[ãa]o|parcial/i.test(c.fat || '')).length, nd = Object.values(g).filter(c => (c.outras || []).length).length; console.log('\nGerenciar cargas · ' + (tg.length - nf) + ' cargas ainda não faturadas totalmente · ' + nf + ' faturadas (últimos ' + (+CFG.diasFaturadas || 7) + ' dias)' + (nd ? ' · ' + nd + ' nº de carga nas duas empresas' : ''));
  for (const [n, c] of Object.entries(g).flatMap(([n, c]) => todasDe(c).map(x => [n, x]))) console.log('  carga ' + n + ' · ' + c.dia + ' · ' + c.emp + ' · ' + c.sit + ' / ' + c.fat + ' · ' + c.peds.map(p => p.n + ' ' + p.cli.slice(0, 25)).join(', '));
}
async function main() {
  const a = process.argv.slice(2);
  if (a[0] === '--html') { const h = fs.readFileSync(a[1], 'utf8'); if (/data-label="Ordem"/.test(h)) { const l = lerLista(h); console.log('Ordens abertas · ' + l.length); l.forEach(o => console.log('  ' + o.n + ' · ' + o.c + ' · ' + o.q + ' · ' + o.dt)); } else if (/print-ordem-bloco/.test(h)) resumoOrdens(lerOrdens(h)); else if (/carga-card/.test(h)) resumoGer(lerGer(h)); else resumo(ler(h)); return; }
  if (!CFG.url || !CFG.usuario || !CFG.senha) throw new Error('Preencha url, usuario e senha no config.json.');
  if (a[0] !== '--uma' && !CFG.chave) throw new Error('Preencha "chave" no config.json (a mesma chave de serviço do robô do Face ID).');
  await login(); log('Login OK no AvisoRecebimento');
  if (a[0] === '--uma') { await ciclo(!CFG.chave); return; }
  const seg = Math.max(30, +CFG.intervaloSeg || 60);
  for (;;) {
    try { await ciclo(false); }
    catch (e) {
      log('ERRO: ' + e.message);
      try { if (okAntes !== false) { await grava('config', 'robocargas', { ultima: new Date().toISOString(), ok: false, res: 'erro', erro: String(e.message).slice(0, 300) }); resAntes = 'erro'; okAntes = false; } } catch (e2) { log('Não consegui gravar o erro no painel: ' + e2.message); }
      try { await login(); } catch (e3) { log('Login falhou: ' + e3.message); }
    }
    await new Promise(r => setTimeout(r, seg * 1000));
  }
}
if (require.main === module) main().catch(e => { log('Parou: ' + e.message); process.exit(1); });
module.exports = { lerLista, lerOrdens, ler, lerGer, numBR, pesoKg, login, ciclo, CFG, juntaSumidas, poeCarga, juntaGer, todasDe, empDe };
