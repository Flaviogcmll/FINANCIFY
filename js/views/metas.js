// TELA METAS: cada meta com 4 marcos, o valor de HOJE (últimos 12 meses) e o próximo passo.
import { S } from '../store.js';
import * as R from '../regras.js';
import { esc, brl, mes3, thisMonth, valorCampo } from '../util.js';
import { seg } from '../ui.js';
import { consultorLista } from './extras.js';
import { vitrine } from './vitrine.js';

/** mostra um número na unidade da meta */
export function fmtUn(v, un) {
  if (v == null) return '—';
  if (un === 'meses') return `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${Math.abs(v - 1) < 0.05 ? 'mês' : 'meses'}`;
  if (un === 'pct') return `${Math.round(v)}%`;
  if (un === 'brl') return brl(Math.round(v));
  return Math.round(v).toLocaleString('pt-BR');
}
/** número da meta → texto do campo (centavos viram "1234,56") */
const campoUn = (v, un) => (un === 'brl' ? valorCampo(v) : String(v ?? '').replace('.', ','));

function cartao(d, m, j, i, total) {
  const un = R.CALCS[m.calc]?.un || 'n';
  const a = R.avaliarMeta(d, m, j);
  const cls = a.n === 4 ? 'ok' : a.hoje == null ? 'sem' : a.n >= 2 ? 'meio' : 'longe';
  return `<section class="card meta ${cls}">
    <header class="meta-h">
      <h2>${esc(m.nome)}</h2>
      <span class="meta-acts">
        <button class="btn sm ico" data-act="meta-mover" data-id="${m.id}" data-v="-1" ${i === 0 ? 'disabled' : ''} aria-label="subir">▲</button>
        <button class="btn sm ico" data-act="meta-mover" data-id="${m.id}" data-v="1" ${i === total - 1 ? 'disabled' : ''} aria-label="descer">▼</button>
        <button class="btn sm" data-act="meta-editar" data-id="${m.id}">EDITAR</button>
      </span>
    </header>
    ${m.porque ? `<p class="dica">${esc(m.porque)}</p>` : ''}
    <div class="meta-hoje">
      <span><small>HOJE</small><b class="num">${fmtUn(a.hoje, un)}</b></span>
      <span class="selo-meta n${a.n}">${a.situacao}</span>
    </div>
    <ol class="marcos">${m.marcos.map((x, k) => `<li class="${k < a.n ? 'feito' : k === a.n ? 'prox' : ''}"><small>${k === 3 ? 'ALVO' : 'MARCO ' + (k + 1)}</small><b class="num">${fmtUn(x, un)}</b></li>`).join('')}</ol>
    ${a.proximo != null ? `<p class="meta-passo">Próximo passo: <b>${a.acao} ${fmtUn(a.proximo, un)}</b></p>` : a.n === 4 ? '<p class="meta-passo ok">Meta batida. Agora é manter.</p>' : ''}
    ${m.calc === 'manual' ? `<form class="row" data-form="meta-valor" data-id="${m.id}" autocomplete="off"><input class="inp curto" name="valor" inputmode="decimal" value="${esc(campoUn(m.valor, un))}" aria-label="valor de hoje"><button class="btn sm" type="submit">ATUALIZAR</button></form>` : ''}
  </section>`;
}

export function renderMetas() {
  const d = S.d, ate = thisMonth(), j = R.janela(d, ate, S._epoch);
  const batidas = d.metas.filter((m) => R.avaliarMeta(d, m, j).n === 4).length;
  return `${vitrine('metas', '<div class="nav-per"><h1>METAS</h1></div>', `${batidas} de ${d.metas.length} batidas`)}
  <p class="dica">Calculadas com os últimos 12 meses (${mes3(j.de)}/${j.de.slice(2, 4)} a ${mes3(j.ate)}/${j.ate.slice(2, 4)}, ${j.ativos} com movimento) · gasto médio ${brl(j.gastoMedio)}/mês · guardado ${brl(j.sobra)}.</p>
  ${consultorLista()}
  <h2 class="sub metas-t">AS METAS</h2>
  <div class="metas">${d.metas.map((m, i) => cartao(d, m, j, i, d.metas.length)).join('') || '<p class="vazio">Nenhuma meta.</p>'}</div>
  <div class="actions left"><button class="btn pri" data-act="meta-editar" data-id="">+ NOVA META</button></div>`;
}

export function janelaMeta(m) {
  const novo = !m;
  m ||= { nome: '', porque: '', calc: 'besteira', dir: 'MENOR', marcos: [40, 33, 26, 20] };
  const un = R.CALCS[m.calc]?.un || 'n';
  return `<h2>${novo ? 'NOVA META' : 'EDITAR META'}</h2>
  <form data-form="meta" data-id="${m.id || ''}" autocomplete="off" class="form-ed">
    <label class="campo">NOME <input class="inp" name="nome" value="${esc(m.nome)}" maxlength="60" required></label>
    <label class="campo">POR QUE IMPORTA <input class="inp" name="porque" value="${esc(m.porque || '')}" maxlength="120"></label>
    <label class="campo">O QUE O APP MEDE <select class="inp" name="calc">${Object.entries(R.CALCS).map(([k, c]) => `<option value="${k}" ${k === m.calc ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
    ${seg('dir', [{ v: 'MAIOR', label: 'QUANTO MAIS, MELHOR' }, { v: 'MENOR', label: 'QUANTO MENOS, MELHOR' }], m.dir)}
    <div class="marcos-ed">${m.marcos.map((x, k) => `<label class="campo">${k === 3 ? 'ALVO' : 'MARCO ' + (k + 1)} <input class="inp" name="m${k}" value="${esc(campoUn(x, un))}" inputmode="decimal" required></label>`).join('')}</div>
    <p class="dica">Unidade: meses de gasto, % (0 a 100), R$ ou número, conforme o que o app mede.</p>
    <div class="actions">
      ${novo ? '' : `<button class="btn danger" type="button" data-act="meta-apagar" data-id="${m.id}">APAGAR</button>`}
      <button class="btn pri" type="submit">SALVAR</button>
    </div>
  </form>`;
}
export { campoUn };
