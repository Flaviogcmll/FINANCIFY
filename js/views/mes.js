// TELA MÊS: lançar, lista do mês, resumo, conferir com o banco e onde o dinheiro foi.
import { S, ui } from '../store.js';
import * as R from '../regras.js';
import { esc, brl, nomeMes, addMes, thisMonth, fmtDM, pct, valorCampo } from '../util.js';
import { seg, barra, dobra } from '../ui.js';
import { TIPOS } from '../padrao.js';
import { assinCard, receberCard, notasCard, consultorCard } from './extras.js';
import { vitrine } from './vitrine.js';

const ORDENS = [{ v: 'ordem', label: 'ORDEM' }, { v: 'valor', label: 'MAIOR' }, { v: 'cat', label: 'CATEGORIA' }];

export function mesNav(m, rota = 'mes') {
  const hoje = thisMonth();
  return `<div class="nav-per">
    <a class="btn sm" href="#${rota}/${addMes(m, -1)}" aria-label="mês anterior">◄</a>
    <h1>${esc(nomeMes(m))}</h1>
    <a class="btn sm" href="#${rota}/${addMes(m, 1)}" aria-label="próximo mês">►</a>
    ${m !== hoje ? `<a class="btn sm ghost" href="#${rota}/${hoje}">HOJE</a>` : ''}
  </div>`;
}

/** formulário de lançar (o lado e as escolhas ficam lembrados entre um lançamento e outro) */
function formLancar(m, d) {
  const f = ui.get('form', {});
  const lado = f.lado === 'ganho' ? 'ganho' : 'gasto';
  const opcCat = d.cats[lado].map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  return `<form class="card lancar" data-form="lancar" autocomplete="off" data-lado="${lado}">
    <div class="row">${seg('lado', [{ v: 'gasto', label: '− GASTO', cls: 'l-gasto' }, { v: 'ganho', label: '+ GANHO', cls: 'l-ganho' }], lado)}</div>
    <div class="row campos">
      <input class="inp grow" name="nome" placeholder="o que foi?" maxlength="80" required aria-label="nome" data-keep>
      <input class="inp valor" name="valor" placeholder="0,00" inputmode="decimal" required aria-label="valor em reais" data-keep>
    </div>
    <div class="row so-gasto">
      ${seg('pg', [{ v: 'C', label: 'CRÉDITO', cls: 'pg-c' }, { v: 'D', label: 'DÉBITO/PIX' }], f.pg || 'C')}
      ${seg('tipo', TIPOS.map((t) => ({ v: t.id, label: t.nome, cls: 't-' + t.id })), f.tipo || 'NEC')}
    </div>
    <details class="mais" ${ui.get('mais', false) ? 'open' : ''} data-ui="mais">
      <summary>MAIS: data, parcelas, categoria, nota</summary>
      <div class="row">
        <label class="campo">DATA <input class="inp" type="date" name="data" min="${m}-01" max="${addMes(m, 1)}-01"></label>
        <label class="campo so-gasto">PARCELAS <input class="inp curto" name="parcelas" type="number" min="1" max="72" value="1" inputmode="numeric"></label>
        <label class="campo">CATEGORIA <select class="inp" name="cat"><option value="">AUTOMÁTICA</option>${opcCat}</select></label>
      </div>
      <input class="inp" name="nota" placeholder="nota (opcional)" maxlength="140" aria-label="nota">
      <p class="dica so-gasto">Parcelado: ponha o valor da PARCELA. O app lança uma por mês.</p>
    </details>
    <button class="btn pri cheio" type="submit">LANÇAR EM ${esc(nomeMes(m).split(' ')[0])}</button>
  </form>`;
}

function linha(l) {
  const ganho = l.lado === 'ganho';
  const chips = [
    l.cat ? `<span class="chip">${esc(l.cat)}</span>` : (ganho ? '' : `<button class="chip falta" data-act="categorizar" data-id="${l.id}">? CATEGORIA</button>`),
    !ganho && l.tipo === 'BES' ? '<span class="chip t-BES">BESTEIRA</span>' : '',
    !ganho && l.tipo === 'MUL' ? '<span class="chip t-MUL">MULHER</span>' : '',
    l.parc ? `<span class="chip parc">${l.parc.n}/${l.parc.de}</span>` : '',
    l.data ? `<span class="chip">${fmtDM(l.data)}</span>` : '',
  ].join('');
  const cls = ganho ? 'ganho' : `gasto t-${l.tipo || 'NEC'} ${l.pg === 'C' ? 'cred' : ''}`;
  return `<li class="lanc ${cls}">
    <button class="lanc-main" data-act="editar" data-id="${l.id}" aria-label="editar ${esc(l.nome)}">
      <span class="lanc-nome">${esc(l.nome)}${l.pg === 'C' ? ' <small class="pgc" title="crédito">C</small>' : ''}</span>
      <span class="lanc-val num">${ganho ? '+' : '−'} ${brl(l.valor)}</span>
    </button>
    ${chips || l.nota ? `<div class="lanc-chips">${chips}${l.nota ? `<span class="nota">${esc(l.nota)}</span>` : ''}</div>` : ''}
  </li>`;
}

function lista(m, d) {
  const ordem = ui.get('ordem', 'ordem');
  let ls = R.doMes(d, m);
  if (ordem === 'valor') ls = [...ls].sort((a, b) => b.valor - a.valor);
  if (ordem === 'cat') ls = [...ls].sort((a, b) => (a.lado + a.cat).localeCompare(b.lado + b.cat) || b.valor - a.valor);
  const ganhos = ls.filter((l) => l.lado === 'ganho'), gastos = ls.filter((l) => l.lado === 'gasto');
  const vazio = !ls.length ? '<p class="vazio">Nada lançado neste mês ainda.</p>' : '';
  return `<section class="card">
    <header class="card-h"><h2>LANÇAMENTOS · ${ls.length}</h2>
      <div class="seg mini" role="group" aria-label="ordenar">${ORDENS.map((o) => `<button class="${o.v === ordem ? 'on' : ''}" data-act="ordem" data-v="${o.v}">${o.label}</button>`).join('')}</div>
    </header>
    ${vazio}
    ${ganhos.length ? `<h3 class="sub ganho">ENTROU</h3><ul class="lancs">${ganhos.map(linha).join('')}</ul>` : ''}
    ${gastos.length ? `<h3 class="sub">SAIU</h3><ul class="lancs">${gastos.map(linha).join('')}</ul>` : ''}
  </section>`;
}

const kv = (k, v, cls = '') => `<div class="kv ${cls}"><span>${k}</span><b class="num">${v}</b></div>`;

function resumo(m, d, r) {
  const gm = R.janela(d, m, S._epoch).gastoMedio; /* gasto médio por mês (últimos 12 meses) para virar "dias de liberdade" */
  const guardou = r.guardei >= 0;
  return dobra('resumo', 'resumo', '<h2>RESUMO DO MÊS</h2>', `
    ${kv('SOBRA DO MÊS PASSADO', brl(r.inicio), 'fraco')}
    ${kv('+ ENTROU', brl(r.entrou), 'ganho')}
    ${kv('− SAIU', brl(r.saiu), 'gasto')}
    ${kv('= SOBRA PRO MÊS QUE VEM', brl(r.sobra), 'total')}
    ${kv(guardou ? 'GUARDEI ESTE MÊS' : 'TIREI DA RESERVA', brl(Math.abs(r.guardei)), guardou ? 'ok' : 'ruim')}
    ${guardou && r.guardei > 0 && gm > 0 ? `<p class="dias-lib">= <b>${Math.round(r.guardei / (gm / 30))} dias</b> do seu gasto guardados</p>` : ''}
    <hr>
    ${kv(`BESTEIRA <small>${pct(r.best, r.saiu)}% do gasto</small>`, brl(r.best), pct(r.best, r.saiu) > 20 ? 'atencao' : '')}
    ${kv('MULHER', brl(r.mul))}
    ${kv(`NO CRÉDITO <small>${pct(r.cred, r.saiu)}%</small>`, brl(r.cred), 'cred')}
    ${r.parcVem ? kv('PARCELAS QUE AINDA VÊM', brl(r.parcVem)) : ''}
  `);
}

function banco(m, r) {
  let st = '<p class="dica">No fim do mês, olhe o app do banco e digite o saldo. Ele passa a valer como a sobra do mês.</p>';
  if (r.banco != null) {
    const d = r.diff || 0;
    st = Math.abs(d) < 1 ? '<p class="st ok">CONFERE COM O BANCO ✓</p>'
      : d < 0 ? `<p class="st ruim">${brl(-d)} DE GASTO QUE NÃO FOI ANOTADO</p>`
        : `<p class="st atencao">${brl(d)} ENTROU SEM ANOTAR</p>`;
  }
  return dobra('banco', 'banco', '<h2>CONFERIR COM O BANCO</h2>', `<form data-form="banco" autocomplete="off">
    <div class="row"><input class="inp grow" name="saldo" inputmode="decimal" placeholder="saldo real no banco" value="${r.banco != null ? valorCampo(r.banco) : ''}" aria-label="saldo real no banco">
      <button class="btn sm" type="submit">OK</button>${r.banco != null ? '<button class="btn sm ghost" type="button" data-act="banco-limpa">LIMPAR</button>' : ''}</div>
    ${r.banco != null ? `<p class="dica">Pela planilha daria ${brl(r.sobraCalc)}.</p>` : ''}
    ${st}
  </form>`);
}

export function catsCard(titulo, obj, total, cls = '', extra = null) {
  const cs = R.ordenarCats(obj);
  if (!cs.length) return '';
  const max = cs[0][1];
  return dobra('cats-' + titulo.replace(/[^A-Z]/g, '').toLowerCase(), 'cats ' + cls, `<h2>${titulo}</h2>`, `
    <ul class="catlist">${cs.map(([c, v]) => `<li><span class="cat-n">${esc(c)}</span><span class="cat-v num">${brl(v)}<small>${pct(v, total)}%${extra ? ' · ' + extra(c, v) : ''}</small></span>${barra(v / max)}</li>`).join('')}</ul>
  `);
}

export function renderMes(m) {
  const d = S.d, r = R.resumoMes(d, m, S._epoch);
  const naoClass = r.semCat ? `<p class="aviso">${r.semCat} gasto${r.semCat > 1 ? 's' : ''} sem categoria. Toque em <b>? CATEGORIA</b> para ensinar o app.</p>` : '';
  return `${vitrine('mes', mesNav(m), r.n ? `${r.n} lançamento${r.n > 1 ? 's' : ''} · sobra pro mês que vem ${brl(r.sobra)}` : 'Nada lançado ainda neste mês.')}
  ${consultorCard(m)}
  <div class="tela-mes">
    <div class="col-a">${formLancar(m, d)}${naoClass}${lista(m, d)}</div>
    <div class="col-b">${resumo(m, d, r)}${banco(m, r)}${assinCard(m)}${receberCard(m)}${catsCard('ONDE O DINHEIRO FOI', r.gastoCat, r.saiu)}${catsCard('DE ONDE VEIO', r.ganhoCat, r.entrou, 'ganho')}${notasCard(m)}</div>
  </div>`;
}

/* ───── janelas do mês ───── */
/* ganho não tem crédito/tipo: o CSS esconde .so-gasto quando data-lado="ganho" */
export function janelaEditar(l, d) {
  const opc = (lado) => d.cats[lado].map((c) => `<option value="${esc(c)}" ${c === l.cat ? 'selected' : ''}>${esc(c)}</option>`).join('');
  return `<h2>EDITAR</h2>
  <form data-form="editar" data-id="${l.id}" autocomplete="off" class="form-ed" data-lado="${l.lado}">
    ${seg('lado', [{ v: 'gasto', label: '− GASTO', cls: 'l-gasto' }, { v: 'ganho', label: '+ GANHO', cls: 'l-ganho' }], l.lado)}
    <label class="campo">NOME <input class="inp" name="nome" value="${esc(l.nome)}" maxlength="80" required></label>
    <div class="row">
      <label class="campo grow">VALOR <input class="inp" name="valor" value="${valorCampo(l.valor)}" inputmode="decimal" required></label>
      <label class="campo">MÊS <input class="inp" type="month" name="mes" value="${l.mes}" required></label>
    </div>
    <div class="so-gasto">
      ${seg('pg', [{ v: 'C', label: 'CRÉDITO', cls: 'pg-c' }, { v: 'D', label: 'DÉBITO/PIX' }], l.pg || 'D')}
      ${seg('tipo', TIPOS.map((t) => ({ v: t.id, label: t.nome, cls: 't-' + t.id })), l.tipo || 'NEC')}
    </div>
    <div class="row">
      <label class="campo grow">CATEGORIA <select class="inp" name="cat"><option value="">SEM CATEGORIA</option>${opc(l.lado)}</select></label>
      <label class="campo">DATA <input class="inp" type="date" name="data" value="${l.data || ''}"></label>
    </div>
    <label class="campo">NOTA <input class="inp" name="nota" value="${esc(l.nota || '')}" maxlength="140"></label>
    ${l.parc ? `<p class="dica">Parcela ${l.parc.n} de ${l.parc.de}.</p>${l.parc.n < l.parc.de ? '<label class="check"><input type="checkbox" name="todas" checked> mudar também as próximas parcelas</label>' : ''}` : ''}
    <div class="actions">
      <button class="btn danger" type="button" data-act="apagar" data-id="${l.id}">APAGAR</button>
      <button class="btn" type="button" data-act="repetir" data-id="${l.id}" title="lança de novo no mês seguinte">REPETIR NO MÊS SEGUINTE</button>
      <button class="btn pri" type="submit">SALVAR</button>
    </div>
  </form>`;
}

export function janelaCategoria(l, d, palavra) {
  return `<h2>QUAL A CATEGORIA?</h2>
  <p class="muted">Não conheço <b>${esc(l.nome)}</b>. Escolha uma vez e eu aprendo.</p>
  <form data-form="categoria" data-id="${l.id}" autocomplete="off">
    <button type="submit" disabled hidden aria-hidden="true"></button>
    <label class="campo">LEMBRAR A PALAVRA <input class="inp" name="palavra" value="${esc(palavra)}" maxlength="40"></label>
    <p class="dica">Toda vez que um nome tiver essa palavra, a categoria vem sozinha. Apague para não lembrar.</p>
    <div class="cat-pick">${d.cats[l.lado].map((c) => `<button class="btn sm" type="submit" name="cat" value="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div class="actions"><button class="btn ghost" type="button" data-act="fechar">DEPOIS</button></div>
  </form>`;
}
