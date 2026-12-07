/* Painel de Operação Colafix — service worker (app instalável).
   Arquivos do próprio site: busca na rede primeiro (versão nova entra na hora) e usa a cópia guardada sem internet.
   Bibliotecas (Firebase, jsPDF, pdf.js...): usa a cópia guardada e atualiza por trás.
   O banco (Firestore) e o login não passam por aqui. */
const VERSAO = 'painel-v395';

const BASE = ['./', 'index.html', 'config.js', 'painel-firebase.js', 'css/painel.css', 'css/visual-novo.css', 'css/refino.css', 'css/componentes.css', 'css/toque.css', 'css/moldura.css', 'js/carregar.js', 'js/abertura.js', 'icons/logo-cola.png', 'icons/logo-fix-claro.png', 'icons/logo-fix-escuro.png', 'js/00-qrcode.js', 'js/01-base-producao.js', 'js/02-diario-calendario.js', 'js/03-analise.js', 'js/04-analise-paineis-acessos.js', 'js/05-almox-premix.js', 'js/06-manutencao-equipe.js', 'js/07-manutencao-coletor.js', 'js/08-tablet-acessos-avisos.js', 'js/09-silos-final.js', 'js/10-tablet-producao.js', 'js/11-meu-menu.js', 'js/12-organizacao.js', 'js/13-inventario.js', 'js/14-tv-melhor.js', 'js/15-tvs.js', 'js/16-tvs2.js', 'js/17-tvs3.js', 'js/18-cracha-adesivo.js', 'js/19-chamados.js', 'js/20-chamados-tela.js', 'js/21-avisos.js', 'js/22-manut.js', 'js/23-producao.js', 'js/24-silo-auto.js', 'js/25-silo-mais.js', 'js/26-ajustes.js', 'js/27-ajustes2.js', 'js/28-posto.js', 'js/29-gestor.js', 'js/30-monitor-man.js', 'js/31-trava.js', 'js/32-ordem-tempo.js', 'js/33-gestor-pessoas.js', 'js/34-gestor-pdf.js', 'js/35-crachas.js', 'js/36-topo-tema.js', 'js/37-gestor-chamados.js', 'js/38-plano-preventivo.js', 'js/39-oficina.js', 'js/40-trava-aparelho.js', 'js/41-nexus.js', 'js/42-ordem-pausa.js', 'js/43-pausa-auto.js', 'js/44-chamados-teclado.js', 'js/45-revisao-uso.js', 'js/46-melhorias-uso.js', 'js/47-silo-celular.js', 'js/48-posto-mais.js', 'js/49-sequencia.js', 'js/50-hora-extra.js', 'js/51-treino.js', 'js/52-chamado-editar.js', 'js/53-pedidos2610.js', 'js/54-pedidos-peca.js', 'js/55-gestor-menu.js', 'js/56-menus-grupos.js', 'js/57-producao-relatorio.js', 'js/58-medicao-nivel.js', 'js/59-pedidos2610b.js', 'js/60-estoques-semana.js', 'js/61-analise-org.js', 'js/62-prog-rancho.js', 'js/63-leituras.js', 'js/64-producao-ano.js', 'js/65-quadro-pessoas.js', 'js/66-refino.js', 'js/67-focco-fila.js', 'js/68-prod-linha.js', 'js/69-tv-ajuste.js', 'js/70-ajustes2810.js','js/71-comercial.js', 'js/72-ajustes2910.js', 'js/73-robo.js', 'js/74-itens-manut.js', 'js/75-maquinas-plano.js', 'js/76-bipe.js', 'js/77-antecipados.js', 'js/78-comercial-tendencia.js', 'js/79-pedidos0411.js', 'js/80-estoque-focco.js', 'js/81-inv-dia.js', 'js/82-comercial-dia.js', 'js/83-componentes.js', 'js/84-saidas-expediente.js', 'js/85-api-chatbot.js', 'js/86-email-contagem.js', 'js/87-pedidos1211.js', 'js/88-prog-visual.js', 'js/89-menu-lateral.js', 'js/90-revisao.js', 'js/91-senha.js', 'js/92-gestor-extras.js', 'js/93-meudia-personalizar.js', 'js/94-pedidos1811.js', 'js/95-diretor.js', 'js/96-ajustes0212.js', 'js/97-agendado-pronto.js', 'icons/login-produtos.webp', 'treino.js', 'icons/logo-colafix-escuro.png', 'modulos/lista.js', 'modulos/bordo.js', 'rep.html', 'atestado.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
const LIBS = ['https://www.gstatic.com/firebasejs/', 'https://cdnjs.cloudflare.com/', 'https://cdn.jsdelivr.net/npm/jsqr@'];
self.addEventListener('install', ev => { ev.waitUntil(caches.open(VERSAO).then(c => c.addAll(BASE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', ev => { ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', ev => {
  const r = ev.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    ev.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSAO).then(c => c.put(r, cp)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(x => x || (r.mode === 'navigate' ? caches.match('index.html') : undefined))));
    return;
  }
  if (LIBS.some(p => r.url.startsWith(p))) {
    ev.respondWith(caches.open(VERSAO).then(c => c.match(r).then(x => { const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => x); return x || net; })));
  }
});
