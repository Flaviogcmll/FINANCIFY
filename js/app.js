// APP: abre o app, rotas por #hash, cliques (data-act → ACTIONS), formulários (data-form → FORMS) e render().
// render() redesenha a tela inteira a partir dos dados (guarda o que estava sendo digitado e a rolagem).
import { S, carregar, copiaDoDia, gravarJa, ui, status, onStatus, trocarTudo } from './store.js';
import * as A from './acoes.js';
import * as R from './regras.js';
import { parseValor, thisMonth, isMes, addMes, esc, brl, uid } from './util.js';
import { openModal, closeModal, modalAberto, toast, ask, escolher } from './ui.js';
import { dadosNovos } from './padrao.js';
import { renderMes, janelaEditar, janelaCategoria } from './views/mes.js';
import { renderAno } from './views/ano.js';
import { renderAjustes, renderBoasVindas } from './views/ajustes.js';
import { janelaBusca, resultadosBusca } from './views/busca.js';
import { renderMetas, janelaMeta } from './views/metas.js';
import { sfx, musica, trocaSom, trocaMusica, somOn, musicaOn } from './som.js';
import { fala, NOMES } from './elenco.js';
import { janelaAssin } from './views/extras.js';
import { baixar, importarArquivo, restaurar } from './backup.js';
import { sincronizar, sincronizarLogo, ligarDrive, onDrive, driveOn, driveEstado, desconectar, salvarId } from './drive.js';

const $ = (s, r = document) => r.querySelector(s);
const ABAS = [
  { id: 'mes', nome: 'MÊS', ico: '▤' },
  { id: 'ano', nome: 'ANO', ico: '▦' },
  { id: 'metas', nome: 'METAS', ico: '◎' },
  { id: 'ajustes', nome: 'AJUSTES', ico: '⚙' },
];

/* ───── rota: #mes/AAAA-MM · #ano/AAAA · #ajustes ───── */
function rota() {
  const [aba, arg] = location.hash.replace(/^#/, '').split('/');
  if (aba === 'ano') return { aba, arg: /^\d{4}$/.test(arg || '') ? +arg : +thisMonth().slice(0, 4) };
  if (aba === 'ajustes' || aba === 'metas') return { aba, arg: null };
  return { aba: 'mes', arg: isMes(arg) ? arg : thisMonth() };
}

/* ───── tema: dia/noite (preferência da TELA, fora dos dados e do desfazer) ───── */
export function setTema(t) { ui.set('tema', ['auto', 'dia', 'noite'].includes(t) ? t : 'auto'); render(); }
function aplicarTema() {
  const t = ui.get('tema', 'auto'), h = new Date().getHours();
  const modo = t === 'dia' ? 'day' : t === 'noite' ? 'night' : (h >= 6 && h < 18 ? 'day' : 'night');
  document.documentElement.dataset.mode = modo;
  $('meta[name="theme-color"]')?.setAttribute('content', modo === 'night' ? '#211a1b' : '#f3eadc');
}

/* ───── cabeçalho, abas, barra de baixo ───── */
function topo() {
  const u = A.undoState();
  $('#top').innerHTML = `<a class="logo" href="#mes">FINANCIFY</a>
    <span class="selo ${status.erro ? 'bad' : ''}" title="${esc(status.erro || 'salvo neste aparelho')}">${status.erro ? '⚠ NÃO SALVOU' : status.salvando ? 'SALVANDO…' : '● SALVO'}</span>
    ${driveOn() ? seloDrive() : ''}
    <span class="top-acts">
      ${S.d ? '<button class="btn sm ico" data-act="busca" title="buscar lançamentos (Ctrl+K)" aria-label="buscar">⌕</button>' : ''}
      <button class="btn sm ico" data-act="desfazer" ${u.undo ? '' : 'disabled'} title="desfazer ${esc(u.prox)} (Ctrl+Z)" aria-label="desfazer">↩</button>
      <button class="btn sm ico" data-act="refazer" ${u.redo ? '' : 'disabled'} title="refazer ${esc(u.proxRedo)} (Ctrl+Y)" aria-label="refazer">↪</button>
      <button class="btn sm ico" data-act="som-troca" title="${somOn() ? 'silenciar os sons' : 'ligar os sons'}" aria-label="sons ${somOn() ? 'ligados' : 'desligados'}">${somOn() ? '🔊' : '🔇'}</button>
      <button class="btn sm ico so-pc ${musicaOn() ? 'on' : ''}" data-act="musica-troca" title="${musicaOn() ? 'desligar a música' : 'ligar a música'}" aria-label="música">♫</button>
      <button class="btn sm ico" data-act="tema-troca" title="dia / noite" aria-label="trocar dia e noite">${document.documentElement.dataset.mode === 'night' ? '☾' : '☀'}</button>
    </span>`;
}
function seloDrive() {
  const { estado, erroMsg, em } = driveEstado();
  const hm = em ? new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  const txt = estado === 'sync' ? '☁ ⟳' : estado === 'login' ? '☁ TOQUE' : estado === 'erro' ? '☁ ⚠' : `☁ ${hm ? '✓ ' + hm : ''}`;
  const dica = estado === 'login' ? 'O Google pede para confirmar a cada 1 hora: toque em qualquer lugar do app.' : estado === 'erro' ? erroMsg : 'Google Drive: toque para sincronizar agora';
  return `<button class="selo drive ${estado}" data-act="drive-sync" title="${esc(dica)}">${txt}</button>`;
}
function abas(r) {
  const href = (a) => (a.id === 'mes' && r.aba === 'ano' ? `#mes/${r.arg}-${thisMonth().slice(5)}` : a.id === 'ano' && r.aba === 'mes' ? `#ano/${r.arg.slice(0, 4)}` : `#${a.id}`);
  const links = (cls) => ABAS.map((a) => `<a class="${cls} tab-${a.id} ${a.id === r.aba ? 'on' : ''}" href="${href(a)}" ${a.id === r.aba ? 'aria-current="page"' : ''}><span class="ico" aria-hidden="true">${a.ico}</span> ${a.nome}</a>`).join('');
  $('#tabs').innerHTML = S.d ? links('tab') : '';
  $('#bottom').innerHTML = S.d ? links('bt') : '';
}

/* ───── render: a tela inteira de novo, guardando foco, texto e rolagem ───── */
let renderPendente = false;
export function render() {
  if (renderPendente) return;
  renderPendente = true;
  requestAnimationFrame(() => { renderPendente = false; renderJa(); });
}
function renderJa() {
  const main = $('#main'), r = rota();
  /* guarda o que estava digitado no formulário de lançar e onde estava o cursor */
  const ativo = document.activeElement, guardado = {};
  for (const el of main.querySelectorAll('[data-keep]')) guardado[el.name] = el.value;
  const focoNome = ativo && main.contains(ativo) ? (ativo.name || ativo.dataset.uiInput || '') : '';
  const sel = focoNome && ativo.selectionStart != null ? [ativo.selectionStart, ativo.selectionEnd] : null;
  const rolagem = window.scrollY;

  aplicarTema();
  topo();
  abas(r);
  document.body.dataset.aba = S.d ? r.aba : 'boas';
  if (!S.d) main.innerHTML = renderBoasVindas();
  else if (r.aba === 'ano') main.innerHTML = renderAno(r.arg);
  else if (r.aba === 'ajustes') main.innerHTML = renderAjustes();
  else if (r.aba === 'metas') main.innerHTML = renderMetas();
  else main.innerHTML = renderMes(r.arg);
  musica(S.d ? r.aba : '');
  if (r.aba !== 'mes') limparSel(); else pintarSel();
  document.body.classList.toggle('com-fab', !!S.d);

  for (const [k, v] of Object.entries(guardado)) { const el = main.querySelector(`[data-keep][name="${k}"]`); if (el && !el.value) el.value = v; }
  if (focoNome) {
    const el = main.querySelector(`[name="${focoNome}"], [data-ui-input="${focoNome}"]`);
    if (el) { el.focus({ preventScroll: true }); if (sel && el.setSelectionRange) try { el.setSelectionRange(...sel); } catch { /* campo sem seleção */ } }
  }
  window.scrollTo(0, rolagem);
}

/* ───── formulário de lançar: mostra/esconde as partes de gasto conforme o lado ───── */
function ladoDoForm(form) {
  const lado = form.querySelector('[name="lado"]:checked')?.value || 'gasto';
  form.dataset.lado = lado;
  return lado;
}

/* ───── cliques ───── */
const ACTIONS = {
  desfazer() { const l = A.desfazer(); if (l) { sfx('plim'); toast(`↩ desfeito: ${esc(l)}`); } },
  'som-troca'() { trocaSom(); render(); if (somOn()) sfx('plim'); },
  'musica-troca'() { trocaMusica(rota().aba); topo(); render(); },
  vitrine(el) { const k = 'vit:' + el.dataset.aba; ui.set(k, !ui.get(k, false)); render(); },
  /* tocar num personagem: ele fala outra coisa (o PRIMO dá o roinc dele) */
  fala(el) {
    const quem = el.dataset.quem, frase = fala(quem, true);
    if (quem === 'primo') sfx('roinc');
    const balao = el.parentElement.querySelector('.balao, .primo-dica');
    if (balao) balao.innerHTML = quem === 'primo' && balao.classList.contains('primo-dica') ? `PRIMO: ${esc(frase)}` : `<b>${esc(NOMES[quem] || '')}</b> ${esc(frase)}`;
    el.classList.remove('pula'); void el.offsetWidth; el.classList.add('pula');
  },
  /* botão + do celular: vai até o formulário de lançar */
  'mais-lancar'() {
    if (rota().aba !== 'mes') { location.hash = '#mes'; setTimeout(() => ACTIONS['mais-lancar'](), 120); return; }
    const f = $('#main .lancar');
    if (!f) return;
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => f.querySelector('[name="nome"]')?.focus(), 350);
  },
  /* seleção de vários lançamentos */
  'sel-limpar'() { limparSel(); },
  async 'sel-cat'() {
    const ls = [...SEL].map((id) => S.d.lanc.find((l) => l.id === id)).filter(Boolean), lado = ls.every((l) => l.lado === 'ganho') ? 'ganho' : 'gasto';
    const v = await escolher('CATEGORIA DOS SELECIONADOS', `${ls.length} lançamento(s)`, S.d.cats[lado].map((c) => ({ v: c, label: c })));
    if (v) { A.editarVarios([...SEL], { cat: v }); limparSel(); toast(`categoria: ${esc(v)} · desfazer no ↩`, 'good'); }
  },
  async 'sel-tipo'() {
    const v = await escolher('TIPO DOS SELECIONADOS', 'Só vale para os gastos.', [{ v: 'NEC', label: 'NECESSÁRIO' }, { v: 'BES', label: 'BESTEIRA' }, { v: 'MUL', label: 'MULHER' }]);
    if (v) { A.editarVarios([...SEL], { tipo: v }); limparSel(); }
  },
  async 'sel-pg'() {
    const v = await escolher('PAGAMENTO DOS SELECIONADOS', 'Só vale para os gastos.', [{ v: 'C', label: 'CRÉDITO' }, { v: 'D', label: 'DÉBITO/PIX' }]);
    if (v) { A.editarVarios([...SEL], { pg: v }); limparSel(); }
  },
  async 'sel-apagar'() {
    if (!(await ask(`APAGAR ${SEL.size}?`, 'Dá para desfazer no ↩.', 'APAGAR', true))) return;
    const n = A.apagarVarios([...SEL]); limparSel(); if (n) toast(`${n} apagados · desfazer no ↩`);
  },
  refazer() { const l = A.refazer(); if (l) toast(`↪ refeito: ${esc(l)}`); },
  'tema-troca'() { setTema(document.documentElement.dataset.mode === 'night' ? 'dia' : 'noite'); },
  fechar() { closeModal(); },
  'drive-sync'() { sincronizar({ interativo: true, depois: render }).then(() => render()); },
  async 'drive-sair'() { if (await ask('DESCONECTAR DO DRIVE?', 'Os dados continuam neste aparelho e no Drive. Só para de sincronizar aqui.', 'DESCONECTAR')) { desconectar(); render(); } },
  busca() { if (S.d) openModal(janelaBusca(), { largo: true }); },
  'busca-limpa'() { ui.set('busca', {}); ACTIONS.busca(); },
  'busca-abrir'(el) {
    const l = S.d.lanc.find((x) => x.id === el.dataset.id);
    if (!l) return;
    closeModal();
    const alvo = '#mes/' + l.mes;
    if (location.hash === alvo) { openModal(janelaEditar(l, S.d)); return; }
    abrirDepois = l.id;
    location.hash = alvo;
  },
  ordem(el) { ui.set('ordem', el.dataset.v); render(); },
  'ano-vista'(el) { ui.set('ano-vista', el.dataset.v); render(); },
  editar(el) {
    const l = S.d.lanc.find((x) => x.id === el.dataset.id);
    if (l) openModal(janelaEditar(l, S.d));
  },
  categorizar(el) { abrirCategoria(el.dataset.id); },
  async apagar(el) {
    const l = S.d.lanc.find((x) => x.id === el.dataset.id);
    if (!l) return;
    let todas = false;
    if (l.parc && l.parc.n < l.parc.de) {
      const v = await escolher('APAGAR PARCELA', `${l.nome}: parcela ${l.parc.n} de ${l.parc.de}.`, [
        { v: 'uma', label: 'SÓ ESTA' }, { v: 'todas', label: 'ESTA E AS PRÓXIMAS', cls: 'danger' }]);
      if (!v) return;
      todas = v === 'todas';
    } else if (!(await ask('APAGAR?', `${l.nome} · ${brl(l.valor)}`, 'APAGAR', true))) return;
    closeModal();
    const n = A.apagar(l.id, todas);
    if (n) toast(`${n > 1 ? n + ' lançamentos apagados' : 'apagado'} · <u>desfazer</u> no ↩`);
  },
  repetir(el) {
    const l = S.d.lanc.find((x) => x.id === el.dataset.id);
    if (!l) return;
    const m = addMes(l.mes, 1);
    A.repetir(l.id, m);
    closeModal();
    toast(`repetido em <a href="#mes/${m}">${m.slice(5)}/${m.slice(0, 4)}</a>`, 'good');
  },
  'banco-limpa'() { A.setBanco(rota().arg, null); },
  /* metas */
  'meta-editar'(el) { openModal(janelaMeta(S.d.metas.find((x) => x.id === el.dataset.id))); },
  async 'meta-apagar'(el) { if (await ask('APAGAR ESTA META?', 'Dá para desfazer no ↩.', 'APAGAR', true)) { A.apagarMeta(el.dataset.id); closeModal(); } },
  'meta-mover'(el) { A.moverMeta(el.dataset.id, +el.dataset.v); },
  /* assinaturas */
  'assin-lancar'(el) {
    const ids = A.lancarAssinatura(el.dataset.id, rota().arg);
    if (ids.length) toast('assinatura lançada · desfazer no ↩', 'good');
  },
  'assin-sim'(el) { const { nome, valor, cat, pg, tipo } = el.dataset; openModal(janelaAssin(null, { nome, valor: +valor, cat, pg, tipo })); },
  'assin-nao'(el) { A.ignorarSugestao(el.dataset.nome); toast('ok, não vou sugerir de novo'); },
  'assin-editar'(el) { openModal(janelaAssin(S.d.assin.find((x) => x.id === el.dataset.id))); },
  async 'assin-apagar'(el) { if (await ask('APAGAR ESTA ASSINATURA?', 'Os lançamentos já feitos continuam.', 'APAGAR', true)) { A.apagarAssinatura(el.dataset.id); closeModal(); } },
  /* a receber */
  'rec-ok'(el) { if (A.receber(el.dataset.id, rota().arg)) toast('recebido: virou ganho neste mês · desfazer no ↩', 'good'); },
  async 'rec-del'(el) { if (await ask('APAGAR?', 'Tirar da lista de a receber.', 'APAGAR', true)) A.apagarReceber(el.dataset.id); },
  'cat-del': async (el) => {
    const { lado, cat } = el.dataset;
    if (await ask(`APAGAR ${cat}?`, 'Os lançamentos e as palavras dessa categoria vão para OUTROS.', 'APAGAR', true)) A.delCat(lado, cat);
  },
  'pal-del'(el) { A.delPalavra(el.dataset.lado, el.dataset.p); },
  'dic-lado'(el) { ui.set('dic-lado', el.dataset.v); render(); },
  async reclass(el) {
    const modo = el.dataset.modo || 'vazios';
    if (modo === 'outros' && !(await ask('TENTAR DE NOVO NOS "OUTROS"?', 'O app passa o dicionário nos gastos e ganhos que estão em OUTROS ou sem categoria. Dá para desfazer no ↩.', 'TENTAR'))) return;
    const n = A.reclassificar(modo);
    toast(n ? `${n} lançamento(s) mudaram de categoria · desfazer no ↩` : 'nada para mudar', n ? 'good' : '');
  },
  baixar() { gravarJa(); baixar(); toast('backup baixado', 'good'); },
  async restaurar(el) {
    if (!(await ask('RESTAURAR ESTA CÓPIA?', 'Os dados de agora são guardados numa cópia antes (dá para voltar).', 'RESTAURAR'))) return;
    const r = restaurar(el.dataset.k);
    toast(r.ok ? `restaurado: ${r.n} lançamentos` : r.erro, r.ok ? 'good' : 'bad');
    render();
  },
  async 'apagar-tudo'() {
    if (!(await ask('APAGAR TUDO?', 'Apaga os dados deste aparelho. Uma cópia fica em CÓPIAS AUTOMÁTICAS. Baixe um backup antes.', 'APAGAR TUDO', true))) return;
    trocarTudo(null, 'apagar');
    try { localStorage.removeItem('financas:dados'); } catch { /* nada */ }
    A.limparHistorico();
    location.hash = '#mes';
    render();
  },
};

/* ───── formulários ───── */
const FORMS = {
  'drive-id'(f) { salvarId(f.id); toast('ID salvo', 'good'); render(); },
  busca() { /* a busca filtra enquanto digita: o Enter não faz nada */ },
  lancar(f, form) {
    const lado = ladoDoForm(form), valor = parseValor(f.valor);
    if (!valor || valor <= 0) { toast('Valor inválido. Ex.: 23,90', 'bad'); form.valor.focus(); return; }
    const m = rota().arg;
    const ids = A.lancar({ mes: m, lado, nome: f.nome, valor, pg: f.pg, tipo: f.tipo, cat: f.cat, data: f.data, nota: f.nota, parcelas: +f.parcelas || 1 });
    if (!ids.length) return;
    ui.set('form', { lado, pg: f.pg, tipo: f.tipo });
    form.reset();
    for (const el of form.querySelectorAll('[data-keep]')) el.value = '';
    const l = S.d.lanc.find((x) => x.id === ids[0]);
    sfx(lado === 'ganho' ? 'ganho' : 'gasto');
    toast(`${lado === 'ganho' ? '+' : '−'} ${brl(valor)} ${esc(l.nome)}${ids.length > 1 ? ` · ${ids.length} parcelas` : ''}`, 'good');
    renderJa();
    $('#main [name="nome"]')?.focus({ preventScroll: true });
    if (!l.cat && lado === 'gasto') abrirCategoria(l.id);
  },
  editar(f, form) {
    const valor = parseValor(f.valor);
    if (!valor || valor <= 0) { toast('Valor inválido.', 'bad'); return; }
    const lado = f.lado === 'ganho' ? 'ganho' : 'gasto';
    const campos = { lado, nome: f.nome, valor, mes: f.mes, cat: f.cat, data: f.data, nota: f.nota };
    if (lado === 'gasto') Object.assign(campos, { pg: f.pg || '', tipo: f.tipo || '' });
    A.editar(form.dataset.id, campos, !!f.todas);
    closeModal();
  },
  categoria(f, form, quem) {
    const cat = quem?.value;
    const l = S.d.lanc.find((x) => x.id === form.dataset.id);
    if (!l || !cat) return;
    A.editar(l.id, { cat }, !!l.parc);
    if (f.palavra?.trim()) A.aprender(l.lado, f.palavra, cat);
    closeModal();
    toast(f.palavra?.trim() ? `aprendi: ${esc(f.palavra.trim().toUpperCase())} → ${esc(cat)}` : `categoria: ${esc(cat)}`, 'good');
  },
  banco(f) {
    if (!String(f.saldo).trim()) { A.setBanco(rota().arg, null); return; }
    const v = parseValor(f.saldo);
    if (v == null) { toast('Saldo inválido. Ex.: 1.234,56', 'bad'); return; }
    A.setBanco(rota().arg, v);
    const r = R.resumoMes(S.d, rota().arg, S._epoch);
    if (r.diff != null && Math.abs(r.diff) < 1) { sfx('sino'); toast('CONFERE COM O BANCO ✓ Tá pago!', 'good'); }
  },
  meta(f, form) {
    const R2 = R.CALCS[f.calc] || R.CALCS.manual;
    const ler = (t) => (R2.un === 'brl' ? parseValor(t) : Number(String(t).replace(/\./g, '').replace(',', '.')));
    const marcos = [f.m0, f.m1, f.m2, f.m3].map(ler);
    if (marcos.some((x) => x == null || !Number.isFinite(x))) { toast('Marcos inválidos: use números (ex.: 20 ou 1.500,00).', 'bad'); return; }
    A.salvarMeta(form.dataset.id, { nome: f.nome, porque: f.porque, calc: f.calc, dir: f.dir, marcos, valor: S.d.metas.find((x) => x.id === form.dataset.id)?.valor });
    closeModal();
  },
  'meta-valor'(f, form) {
    const v = Number(String(f.valor).replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(v)) { toast('Número inválido.', 'bad'); return; }
    A.valorManual(form.dataset.id, v);
  },
  assin(f, form) {
    const valor = parseValor(f.valor);
    if (!valor || valor <= 0) { toast('Valor inválido.', 'bad'); return; }
    if (A.salvarAssinatura(form.dataset.id, { ...f, valor }) === false) return;
    closeModal();
    toast('assinatura salva', 'good');
  },
  receber(f, form) {
    const valor = parseValor(f.valor);
    if (!valor || valor <= 0) { toast('Valor inválido.', 'bad'); return; }
    if (A.addReceber({ quem: f.quem, valor, vence: f.vence })) form.reset();
  },
  comeco(f) {
    const v = parseValor(f.saldo || '0');
    if (v == null) { toast('Valor inválido.', 'bad'); return; }
    A.setComeco(f.inicio, v);
    toast('salvo', 'good');
  },
  'cat-add'(f, form) { if (!A.addCat(form.dataset.lado, f.nome)) toast('Essa categoria já existe.', 'bad'); },
  palavra(f, form) {
    if (A.aprender(form.dataset.lado, f.palavra, f.cat)) toast(`aprendi: ${esc(f.palavra.toUpperCase())} → ${esc(f.cat)}`, 'good');
  },
  comecar(f) {
    const v = parseValor(f.saldo || '0');
    if (v == null) { toast('Valor inválido. Ex.: 1.500,00', 'bad'); return; }
    const d = dadosNovos(isMes(f.inicio) ? f.inicio : thisMonth());
    d.ajustes.saldoInicial = v;
    d.criadoEm = new Date().toISOString();
    d.id = uid('f');
    A.migrar(d);
    trocarTudo(d, 'comecar');
    A.limparHistorico();
    location.hash = '#mes/' + thisMonth();
    render();
  },
};

function abrirCategoria(id) {
  const l = S.d.lanc.find((x) => x.id === id);
  if (l) openModal(janelaCategoria(l, S.d, R.palavraChave(l.nome)));
}

/* ───── ligações de eventos (um ouvinte para tudo) ───── */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  /* seleção: Shift/Ctrl + clique (PC), segurar (celular) ou qualquer toque enquanto já há selecionados */
  if (el.dataset.act === 'editar' && (e.shiftKey || e.ctrlKey || e.metaKey || SEL.size || segurou)) {
    e.preventDefault(); if (!segurou) alternaSel(el.dataset.id); segurou = false; return;
  }
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el);
});
document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-form]');
  if (!form) return;
  e.preventDefault();
  const fn = FORMS[form.dataset.form];
  if (!fn) return;
  const fd = new FormData(form), f = {};
  for (const [k, v] of fd.entries()) f[k] = typeof v === 'string' ? v : '';
  fn(f, form, e.submitter);
});
/* busca: filtra enquanto digita ou escolhe, redesenhando só os resultados (o foco fica no campo),
   e só quando os filtros mudaram de verdade (o "change" de quando o campo perde o foco não pode trocar a lista no meio de um toque) */
let buscaChave = '';
function atualizaBusca(form) {
  const f = {};
  for (const [k, v] of new FormData(form).entries()) f[k] = v;
  const chave = JSON.stringify(f), res = document.getElementById('busca-res');
  if (chave === buscaChave && res?.dataset.ok) return;
  buscaChave = chave;
  ui.set('busca', f);
  if (res) { res.innerHTML = resultadosBusca(); res.dataset.ok = '1'; }
}
document.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.closest('[data-busca]')) { atualizaBusca(t.closest('[data-busca]')); return; }
  const form = t.closest('form');
  if (t.name === 'lado' && form) ladoDoForm(form);
  if (t.dataset.nota) { A.setNota(t.dataset.nota, t.value); return; }
  if (t.dataset.aviso) { A.setAviso(t.dataset.aviso, t.checked); return; }
  if (t.closest('[data-act-change="tema"]') && t.name === 'tema') setTema(t.value);
  if (t.dataset.actChange === 'importar' && t.files?.[0]) {
    const temDados = !!S.d?.lanc?.length;
    if (temDados && !(await ask('IMPORTAR BACKUP?', 'Os dados de agora são trocados pelos do arquivo. Uma cópia dos atuais fica guardada.', 'IMPORTAR'))) { t.value = ''; return; }
    const r = await importarArquivo(t.files[0]);
    t.value = '';
    toast(r.ok ? `importado: ${r.n} lançamentos` : r.erro, r.ok ? 'good' : 'bad');
    if (r.ok && !location.hash.startsWith('#mes')) location.hash = '#mes';
    render();
  }
});
document.addEventListener('toggle', (e) => { const d = e.target; if (d.dataset?.ui) ui.set(d.dataset.ui, d.open); }, true);
let buscaT = 0;
document.addEventListener('input', (e) => {
  if (e.target.closest?.('[data-busca]')) { clearTimeout(buscaT); buscaT = setTimeout(() => atualizaBusca(e.target.closest('[data-busca]')), 150); return; }
  const k = e.target.dataset?.uiInput;
  if (!k) return;
  clearTimeout(buscaT);
  buscaT = setTimeout(() => { ui.set(k, e.target.value); render(); }, 200);
});
document.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape' && modalAberto()) { closeModal(); return; }
  const digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  if ((mod && e.key.toLowerCase() === 'k') || (e.key === '/' && !digitando && !modalAberto())) { e.preventDefault(); ACTIONS.busca(); return; }
  if (mod && !digitando && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); ACTIONS.desfazer(); }
  if (mod && !digitando && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); ACTIONS.refazer(); }
});
let abrirDepois = null; /* lançamento para abrir depois de trocar de mês (veio da busca) */
let rotaAntes = location.hash;
window.addEventListener('hashchange', () => {
  closeModal(); window.scrollTo(0, 0); render();
  if (/^#(mes|ano)\//.test(location.hash) && location.hash.split('/')[0] === rotaAntes.split('/')[0]) sfx('folha'); /* virou a folha do mês/ano */
  rotaAntes = location.hash;
  if (abrirDepois) {
    const l = S.d?.lanc.find((x) => x.id === abrirDepois);
    abrirDepois = null;
    if (l) requestAnimationFrame(() => requestAnimationFrame(() => openModal(janelaEditar(l, S.d))));
  }
});

/* ───── seleção de vários (como no GAMIFY) ───── */
const SEL = new Set();
let segurou = false, segT = 0, segXY = null;
function alternaSel(id) { if (SEL.has(id)) SEL.delete(id); else SEL.add(id); pintarSel(); }
function limparSel() { SEL.clear(); pintarSel(); }
function pintarSel() {
  for (const li of document.querySelectorAll('#main .lanc')) {
    const id = li.querySelector('[data-id]')?.dataset.id;
    li.classList.toggle('sel', SEL.has(id));
  }
  let bar = document.querySelector('.selbar');
  if (!SEL.size) { bar?.remove(); return; }
  const ls = [...SEL].map((id) => S.d?.lanc.find((l) => l.id === id)).filter(Boolean);
  const tot = ls.reduce((s, l) => s + (l.lado === 'ganho' ? l.valor : -l.valor), 0);
  if (!bar) { bar = document.createElement('div'); bar.className = 'selbar'; document.body.appendChild(bar); }
  bar.innerHTML = `<span class="sb-n"><b>${ls.length}</b> selecionado${ls.length > 1 ? 's' : ''} · <span class="num">${tot < 0 ? '−' : '+'} ${brl(Math.abs(tot))}</span></span>
    <span class="sb-b"><button class="btn sm" data-act="sel-cat">CATEGORIA</button><button class="btn sm" data-act="sel-tipo">TIPO</button><button class="btn sm" data-act="sel-pg">C / D</button>
    <button class="btn sm danger" data-act="sel-apagar">APAGAR</button><button class="btn sm ghost ico" data-act="sel-limpar" aria-label="cancelar seleção">×</button></span>`;
}
/* segurar meio segundo num lançamento (celular) seleciona; mexer o dedo (rolar) cancela */
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest?.('.lanc-main');
  if (!b || e.pointerType === 'mouse') return;
  segXY = [e.clientX, e.clientY];
  clearTimeout(segT);
  segT = setTimeout(() => { segurou = true; alternaSel(b.dataset.id); navigator.vibrate?.(15); }, 500);
});
document.addEventListener('pointermove', (e) => { if (segXY && Math.hypot(e.clientX - segXY[0], e.clientY - segXY[1]) > 10) { clearTimeout(segT); segXY = null; } }, { passive: true });
document.addEventListener('pointerup', () => { clearTimeout(segT); segXY = null; }, { passive: true });
document.addEventListener('pointercancel', () => { clearTimeout(segT); segXY = null; segurou = false; }, { passive: true });

/* ───── marco de meta batido: aviso + sininho (só quando sobe; ao abrir o app, só anota) ───── */
function marcos(calado = false) {
  if (!S.d?.metas) return;
  const j = R.janela(S.d, thisMonth(), S._epoch), antes = ui.get('metas-n', {}), agora = {};
  for (const m of S.d.metas) {
    const n = R.avaliarMeta(S.d, m, j).n;
    agora[m.id] = n;
    if (!calado && antes[m.id] != null && n > antes[m.id]) { sfx('sino'); toast(`🔔 ${n === 4 ? 'META BATIDA' : 'MARCO ' + n + ' BATIDO'}: ${esc(m.nome)}`, 'good'); }
  }
  ui.set('metas-n', agora);
}

/* ───── abrir o app ───── */
function startup() {
  carregar();
  if (S.d) {
    const rodou = A.migrar(S.d);
    if (rodou.length) gravarJa();
    copiaDoDia();
  }
  A.onMudou((o) => { render(); sincronizarLogo(render); if (!o?.desfez) marcos(); });
  marcos(true);
  if (!document.querySelector('.fab')) document.body.insertAdjacentHTML('beforeend', '<button class="fab" data-act="mais-lancar" aria-label="lançar">+</button>');
  onStatus(() => topo());
  onDrive(() => topo());
  ligarDrive(render);
  render();
  if (status.erro) toast(esc(status.erro), 'bad');
  /* troca o tema automático na virada das 6 h / 18 h sem recarregar */
  setInterval(aplicarTema, 5 * 60 * 1000);
}
startup();
