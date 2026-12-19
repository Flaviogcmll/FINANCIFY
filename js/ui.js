// PEÇAS DE TELA: janela (modal), perguntas, avisos (toast) e pedaços de HTML repetidos.
import { esc } from './util.js';
import { ui } from './store.js';

/* ───── janela ───── */
let fechaAtual = null;
const toque = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
export function openModal(html, { onClose, largo } = {}) {
  closeModal();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="modal${largo ? ' largo' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) closeModal(); });
  document.body.appendChild(ov);
  fechaAtual = () => { ov.remove(); fechaAtual = null; onClose?.(); };
  /* no celular o teclado não pula na frente de tudo */
  setTimeout(() => { if (!toque()) ov.querySelector('[autofocus]')?.focus(); }, 0);
  return ov.querySelector('.modal');
}
export function closeModal() { fechaAtual?.(); }
export const modalAberto = () => !!fechaAtual;

/** Pergunta com botões. opcoes = [{ v, label, cls }]. Devolve o `v` escolhido ou null (fechou). */
export function escolher(titulo, texto, opcoes) {
  return new Promise((resolve) => {
    let ok = false;
    const m = openModal(`<h2>${esc(titulo)}</h2>${texto ? `<p class="muted">${esc(texto)}</p>` : ''}
      <div class="actions">${opcoes.map((o, i) => `<button class="btn ${o.cls || ''}" data-i="${i}">${esc(o.label)}</button>`).join('')}</div>`,
    { onClose: () => { if (!ok) resolve(null); } });
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      ok = true; closeModal(); resolve(opcoes[+b.dataset.i].v);
    });
  });
}
export const ask = (titulo, texto, okLabel = 'CONFIRMAR', perigo = false) =>
  escolher(titulo, texto, [{ v: false, label: 'CANCELAR' }, { v: true, label: okLabel, cls: perigo ? 'danger' : 'pri' }]).then((v) => v === true);

/* ───── avisos: um por vez; iguais viram ×N; fila curta; erro nunca se perde ───── */
let caixa = null, atual = null, tmr = 0;
const fila = [];
function proximo() {
  atual = null;
  const n = fila.shift();
  if (!n) return;
  if (!caixa) { caixa = document.createElement('div'); caixa.className = 'toasts'; caixa.setAttribute('aria-live', 'polite'); document.body.appendChild(caixa); }
  const t = document.createElement('div');
  t.className = 'toast ' + n.tipo;
  t.innerHTML = n.html + (n.n > 1 ? ` <b class="tx">×${n.n}</b>` : '');
  t.addEventListener('click', () => some(t));
  caixa.appendChild(t);
  atual = { el: t, ...n };
  clearTimeout(tmr);
  tmr = setTimeout(() => some(t), fila.length ? 1500 : n.tipo === 'bad' ? 5000 : 2600);
}
function some(el) {
  if (!el || el !== atual?.el) return;
  clearTimeout(tmr);
  el.classList.add('saindo');
  setTimeout(() => { el.remove(); proximo(); }, 200);
}
/** toast(html, tipo): tipo '' (normal), 'good', 'bad'. Use `acao` para um botão (ex.: DESFAZER). */
export function toast(html, tipo = '') {
  if (atual && atual.html === html) {
    atual.n++;
    let b = atual.el.querySelector('.tx');
    if (!b) { b = document.createElement('b'); b.className = 'tx'; atual.el.append(' ', b); }
    b.textContent = '×' + atual.n;
    return;
  }
  const igual = fila.find((q) => q.html === html);
  if (igual) { igual.n++; return; }
  fila.push({ html, tipo, n: 1 });
  while (fila.length > 3) { const i = fila.findIndex((q) => q.tipo !== 'bad'); fila.splice(i >= 0 ? i : 0, 1); }
  if (!atual) proximo();
}

/* ───── pedaços de HTML ───── */
/** botões de escolha única (rádio com cara de botão) */
export const seg = (name, opcoes, valor) => `<div class="seg" role="radiogroup">${opcoes.map((o) =>
  `<label class="${o.cls || ''}"><input type="radio" name="${name}" value="${esc(o.v)}" ${String(o.v) === String(valor) ? 'checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}</div>`;
/** cartão que recolhe (toque no título), lembrado em financas-ui:rec:<id>. head = o miolo do cabeçalho; body = o resto */
export const dobra = (id, cls, head, body) => `<details class="card dobra ${cls}" data-ui="rec:${id}" ${ui.get('rec:' + id, true) ? 'open' : ''}>
    <summary class="card-h">${head}</summary>${body}</details>`;
/** barra de proporção (0..1) */
export const barra = (frac, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, frac * 100)).toFixed(1)}%"></i></span>`;
