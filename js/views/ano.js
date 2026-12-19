// TELA ANO: a "janela" do ano — os 12 meses lado a lado, os totais e onde o dinheiro foi.
import { S, ui } from '../store.js';
import * as R from '../regras.js';
import { esc, brl, brlCurto, mes3, thisMonth, pct } from '../util.js';
import { barra } from '../ui.js';
import { catsCard } from './mes.js';
import { vitrine } from './vitrine.js';

const tile = (k, v, sub = '', cls = '') => `<div class="tile ${cls}"><span class="tile-k">${k}</span><b class="tile-v num">${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;

function tabela(meses, tot) {
  const td = (v, cls = '') => `<td class="num ${cls}">${v}</td>`;
  const linha = (r, nome, href) => `<tr>${href ? `<th><a href="${href}">${nome}</a></th>` : `<th>${nome}</th>`}
    ${td(brl(r.entrou), 'ganho')}${td(brl(r.saiu))}${td((r.guardei < 0 ? '−' : '') + brl(Math.abs(r.guardei)), r.guardei < 0 ? 'ruim' : 'ok')}
    ${td(brl(r.sobra))}${td(brl(r.best))}${td(pct(r.best, r.saiu) + '%', pct(r.best, r.saiu) > 20 ? 'atencao' : '')}${td(brl(r.mul))}${td(brl(r.cred), 'cred')}</tr>`;
  return `<section class="card tabela-card"><div class="tabela-wrap"><table class="tabela">
    <thead><tr><th>MÊS</th><th>ENTROU</th><th>SAIU</th><th>GUARDEI</th><th>TOTAL</th><th>BESTEIRA</th><th>%</th><th>MULHER</th><th>CRÉDITO</th></tr></thead>
    <tbody>${meses.map((r) => (r.n || r.banco != null ? linha(r, mes3(r.mes), `#mes/${r.mes}`) : `<tr class="vaz"><th><a href="#mes/${r.mes}">${mes3(r.mes)}</a></th><td colspan="8">—</td></tr>`)).join('')}</tbody>
    <tfoot>${linha(tot, 'TOTAL')}</tfoot>
  </table></div></section>`;
}

export function renderAno(ano) {
  const d = S.d, { meses, tot } = R.resumoAno(d, ano, S._epoch), hoje = thisMonth();
  const maxMov = Math.max(1, ...meses.map((r) => Math.max(r.entrou, r.saiu)));
  const bestP = pct(tot.best, tot.saiu), credP = pct(tot.cred, tot.saiu), sobraP = pct(tot.guardei, tot.entrou);
  const reserva = tot.mediaGasto ? tot.sobra / tot.mediaGasto : 0;
  const conferidos = meses.filter((r) => r.banco != null), naoAnot = conferidos.reduce((s, r) => s + (r.diff || 0), 0);
  const vista = ui.get('ano-vista', 'cartoes');
  const cards = meses.map((r) => {
    const fut = r.mes > hoje, vazio = !r.n && r.banco == null;
    const g = r.guardei;
    return `<a class="mescard ${r.mes === hoje ? 'agora' : ''} ${fut ? 'futuro' : ''} ${vazio ? 'vazio' : ''}" href="#mes/${r.mes}">
      <span class="mc-h"><b>${mes3(r.mes)}</b>${vazio ? '' : `<span class="mc-g num ${g >= 0 ? 'ok' : 'ruim'}">${g >= 0 ? '+' : '−'}${brlCurto(Math.abs(g))}</span>`}</span>
      ${vazio ? '<span class="mc-v">—</span>' : `
      <span class="mc-l ganho"><i>entrou</i><span class="num">${brlCurto(r.entrou)}</span></span>${barra(r.entrou / maxMov, 'ganho')}
      <span class="mc-l"><i>saiu</i><span class="num">${brlCurto(r.saiu)}</span></span>${barra(r.saiu / maxMov, 'gasto')}
      <span class="mc-l fraco"><i>guardado</i><span class="num">${brlCurto(r.sobra)}</span></span>`}
    </a>`;
  }).join('');
  return `${vitrine('ano', `<div class="nav-per">
    <a class="btn sm" href="#ano/${ano - 1}" aria-label="ano anterior">◄</a><h1>${ano}</h1><a class="btn sm" href="#ano/${ano + 1}" aria-label="próximo ano">►</a>
    ${String(ano) !== hoje.slice(0, 4) ? `<a class="btn sm ghost" href="#ano/${hoje.slice(0, 4)}">HOJE</a>` : ''}
  </div>`, tot.n ? `guardado no fim do ano: ${brl(tot.sobra)}` : '')}
  <section class="tiles" aria-label="painel do ano">
    ${tile('ENTROU NO ANO', brl(tot.entrou), tot.ativos ? `média ${brl(tot.mediaEntrou)}/mês` : '', 'ganho')}
    ${tile('SAIU NO ANO', brl(tot.saiu), tot.ativos ? `média ${brl(tot.mediaGasto)}/mês` : '', 'gasto')}
    ${tile(tot.guardei >= 0 ? 'GUARDEI NO ANO' : 'TIREI DA RESERVA', brl(Math.abs(tot.guardei)), tot.entrou ? `taxa de sobra: ${sobraP}% do que entrou` : '', tot.guardei >= 0 ? 'ok' : 'ruim')}
    ${tile('TOTAL GUARDADO', brl(tot.sobra), reserva ? `reserva de ${reserva.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} meses de gasto` : 'a sobra acumulada', reserva >= 6 ? 'ok' : reserva && reserva < 3 ? 'atencao' : '')}
    ${tile('BESTEIRA', `${bestP}%`, `${brl(tot.best)} · alerta acima de 20%`, bestP > 20 ? 'atencao' : '')}
    ${tile('NO CRÉDITO', `${credP}%`, `${brl(tot.cred)} · alerta acima de 70%`, credP > 70 ? 'atencao' : 'cred')}
    ${tile('MULHER', `${pct(tot.mul, tot.saiu)}%`, brl(tot.mul))}
    ${tile('NÃO ANOTADO', conferidos.length ? brl(Math.abs(naoAnot)) : '—', conferidos.length ? `${naoAnot < 0 ? 'gasto sem anotar' : naoAnot > 0 ? 'entrou sem anotar' : 'tudo confere'} · ${conferidos.length} ${conferidos.length === 1 ? 'mês conferido' : 'meses conferidos'}` : 'confira o saldo do banco no MÊS', conferidos.length && Math.abs(naoAnot) >= 100 ? 'atencao' : '')}
  </section>
  <div class="vista-h"><h2 class="sub">MÊS A MÊS</h2>
    <div class="seg mini" role="group" aria-label="ver como">${[['cartoes', 'CARTÕES'], ['tabela', 'TABELA']].map(([v, l]) => `<button class="${v === vista ? 'on' : ''}" data-act="ano-vista" data-v="${v}">${l}</button>`).join('')}</div>
  </div>
  ${vista === 'tabela' ? tabela(meses, tot) : `<section class="meses">${cards}</section>`}
  <div class="tela-ano">
    ${catsCard('ONDE O DINHEIRO FOI NO ANO', tot.gastoCat, tot.saiu, '', (c, v) => `${brlCurto(Math.round(v / Math.max(1, tot.ativos)))}/mês`)}
    ${catsCard('DE ONDE VEIO NO ANO', tot.ganhoCat, tot.entrou, 'ganho', (c, v) => `${brlCurto(Math.round(v / Math.max(1, tot.ativos)))}/mês`)}
  </div>
  ${!tot.n ? `<p class="vazio">Nenhum lançamento em ${esc(String(ano))}.</p>` : ''}`;
}
