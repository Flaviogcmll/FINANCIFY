// BUSCA (abre pela lupa 🔍 do topo, Ctrl+K ou "/"): filtros + resultados + total. Os filtros ficam lembrados (financas-ui:busca).
import { S, ui } from '../store.js';
import * as R from '../regras.js';
import { esc, brl, MES3, mes3 } from '../util.js';
import { TIPOS } from '../padrao.js';

const MAX = 300;
export const filtrosBusca = () => ({ ...R.BUSCA_PADRAO, ...ui.get('busca', {}) });

const sel = (name, valor, opcoes) => `<select class="inp" name="${name}" aria-label="${name}">${opcoes.map(([v, l]) =>
  `<option value="${esc(v)}" ${String(v) === String(valor) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

export function janelaBusca() {
  const d = S.d, f = filtrosBusca();
  const cats = [...new Set([...d.cats.gasto, ...d.cats.ganho])];
  return `<h2>BUSCA</h2>
  <form class="busca" data-busca data-form="busca" autocomplete="off">
    <input class="inp" name="texto" value="${esc(f.texto)}" placeholder="nome contém… (ex.: ifood)" aria-label="nome contém" autofocus>
    <div class="busca-f">
      ${sel('ano', f.ano, [['', 'TODOS OS ANOS'], ...R.anosComDados(d).map((a) => [a, a])])}
      ${sel('mes', f.mes, [['', 'TODOS OS MESES'], ...MES3.map((m, i) => [String(i + 1).padStart(2, '0'), m])])}
      ${sel('lado', f.lado, [['', 'GASTOS E GANHOS'], ['gasto', 'SÓ GASTOS'], ['ganho', 'SÓ GANHOS']])}
      ${sel('cat', f.cat, [['', 'TODAS AS CATEGORIAS'], ...cats.map((c) => [c, c])])}
      ${sel('tipo', f.tipo, [['', 'TODOS OS TIPOS'], ...TIPOS.map((t) => [t.id, t.nome])])}
      ${sel('pg', f.pg, [['', 'CRÉDITO E DÉBITO'], ['C', 'SÓ CRÉDITO'], ['D', 'SÓ DÉBITO/PIX']])}
      ${sel('ordem', f.ordem, [['recente', 'MAIS RECENTE'], ['antigo', 'MAIS ANTIGO'], ['maior', 'MAIOR VALOR'], ['menor', 'MENOR VALOR'], ['nome', 'NOME']])}
      <button class="btn sm ghost" type="button" data-act="busca-limpa">LIMPAR</button>
    </div>
  </form>
  <div id="busca-res">${resultadosBusca()}</div>`;
}

export function resultadosBusca() {
  const r = R.buscar(S.d, filtrosBusca());
  const linhas = r.itens.slice(0, MAX).map((l) => {
    const ganho = l.lado === 'ganho';
    return `<li class="res ${ganho ? 'ganho' : `t-${l.tipo || 'NEC'} ${l.pg === 'C' ? 'cred' : ''}`}">
      <button data-act="busca-abrir" data-id="${l.id}">
        <span class="res-m">${mes3(l.mes)}/${l.mes.slice(2, 4)}</span>
        <span class="res-n">${esc(l.nome)}${l.parc ? ` <small>${l.parc.n}/${l.parc.de}</small>` : ''}<small class="res-c">${esc(l.cat || 'SEM CATEGORIA')}</small></span>
        <span class="res-v num">${ganho ? '+' : '−'} ${brl(l.valor)}</span>
      </button></li>`;
  }).join('');
  return `<p class="busca-tot"><b>${r.n}</b> encontrado${r.n === 1 ? '' : 's'}${r.gastos ? ` · gastos <b class="num">${brl(r.gastos)}</b>` : ''}${r.ganhos ? ` · ganhos <b class="num ganho">${brl(r.ganhos)}</b>` : ''}</p>
    ${r.n ? `<ul class="res-l">${linhas}</ul>${r.n > MAX ? `<p class="dica">Mostrando ${MAX} de ${r.n}. Use os filtros para achar menos.</p>` : ''}` : '<p class="vazio">Nada encontrado.</p>'}`;
}
