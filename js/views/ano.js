// TELA ANO: a "janela" do ano — os 12 meses lado a lado, os totais e onde o dinheiro foi.
import { S } from '../store.js';
import * as R from '../regras.js';
import { esc, brl, brlCurto, mes3, thisMonth, pct } from '../util.js';
import { barra } from '../ui.js';
import { catsCard } from './mes.js';

const tile = (k, v, sub = '', cls = '') => `<div class="tile ${cls}"><span class="tile-k">${k}</span><b class="tile-v num">${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;

export function renderAno(ano) {
  const d = S.d, { meses, tot } = R.resumoAno(d, ano, S._epoch), hoje = thisMonth();
  const maxMov = Math.max(1, ...meses.map((r) => Math.max(r.entrou, r.saiu)));
  const bestP = pct(tot.best, tot.saiu), credP = pct(tot.cred, tot.saiu), sobraP = pct(tot.entrou - tot.saiu, tot.entrou);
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
  return `<div class="nav-per">
    <a class="btn sm" href="#ano/${ano - 1}" aria-label="ano anterior">◄</a><h1>${ano}</h1><a class="btn sm" href="#ano/${ano + 1}" aria-label="próximo ano">►</a>
    ${String(ano) !== hoje.slice(0, 4) ? `<a class="btn sm ghost" href="#ano/${hoje.slice(0, 4)}">HOJE</a>` : ''}
  </div>
  <section class="tiles">
    ${tile('ENTROU NO ANO', brl(tot.entrou), tot.ativos ? `média ${brl(tot.mediaEntrou)}/mês` : '', 'ganho')}
    ${tile('SAIU NO ANO', brl(tot.saiu), tot.ativos ? `média ${brl(tot.mediaGasto)}/mês` : '', 'gasto')}
    ${tile(tot.guardei >= 0 ? 'GUARDEI NO ANO' : 'TIREI DA RESERVA', brl(Math.abs(tot.guardei)), tot.entrou ? `sobrou ${sobraP}% do que entrou` : '', tot.guardei >= 0 ? 'ok' : 'ruim')}
    ${tile('TOTAL GUARDADO', brl(tot.sobra), 'a sobra acumulada')}
    ${tile('BESTEIRA', `${bestP}%`, `${brl(tot.best)} · alerta acima de 20%`, bestP > 20 ? 'atencao' : '')}
    ${tile('NO CRÉDITO', `${credP}%`, brl(tot.cred), 'cred')}
  </section>
  <section class="meses">${cards}</section>
  <div class="tela-ano">
    ${catsCard('ONDE O DINHEIRO FOI NO ANO', tot.gastoCat, tot.saiu, '', (c, v) => `${brlCurto(Math.round(v / Math.max(1, tot.ativos)))}/mês`)}
    ${catsCard('DE ONDE VEIO NO ANO', tot.ganhoCat, tot.entrou, 'ganho', (c, v) => `${brlCurto(Math.round(v / Math.max(1, tot.ativos)))}/mês`)}
  </div>
  ${!tot.n ? `<p class="vazio">Nenhum lançamento em ${esc(String(ano))}.</p>` : ''}`;
}
