// CARTÕES EXTRAS DA TELA MÊS: assinaturas do mês (com sugestões), a receber e anotações do mês.
// E o cartão de ASSINATURAS dos AJUSTES (a lista inteira, para editar).
import { S } from '../store.js';
import { fig, fala, POSE_AVISO } from '../elenco.js';
import * as R from '../regras.js';
import { dobra } from '../ui.js';
import { esc, brl, fmtDM, thisMonth, today, MES3, valorCampo } from '../util.js';
import { ui } from '../store.js';

const COBRA = [['MENSAL', 'TODO MÊS'], ...MES3.map((m, i) => [String(i + 1).padStart(2, '0'), 'SÓ EM ' + m])];
const cobraNome = (c) => (COBRA.find(([v]) => v === c) || COBRA[0])[1];

/* ───── consultor ───── */
const aviso = (a) => `<li class="aviso-c ${a.nivel}"><b>${esc(a.titulo)}</b><span>${esc(a.texto)}</span></li>`;
export const avisosDeHoje = () => R.consultor(S.d, today(), S.d.ajustes.consultorOff || [], S._epoch);
/** cartão do MÊS (só no mês de hoje): os 3 avisos mais importantes; recolhe (lembrado em financas-ui:consultor) */
export function consultorCard(m) {
  if (m !== thisMonth()) return '';
  const lista = avisosDeHoje();
  if (!lista.length) return '';
  const top = lista.filter((a) => a.nivel !== 'ok').slice(0, 3);
  const mostrar = top.length ? top : lista.slice(0, 1);
  const [primeiro, ...resto] = mostrar;
  /* o PRIMO fala o aviso mais importante; a pose dele muda com o nível (feliz · normal · lendo · nervoso soltando fumaça) */
  return `<details class="card consultor" ${ui.get('consultor', true) ? 'open' : ''} data-ui="consultor">
    <summary class="card-h"><h2>CONSULTOR</h2><span class="muted">${top.length ? `${top.length} ${top.length === 1 ? 'aviso' : 'avisos'}` : 'tudo em ordem'}</span></summary>
    <div class="quem">
      ${fig('primo', POSE_AVISO[primeiro.nivel] || 1, 'quem-fig', 'PRIMO, o consultor (toque para uma dica)')}
      <div class="quem-fala aviso-c ${primeiro.nivel}"><b>${esc(primeiro.titulo)}</b><span>${esc(primeiro.texto)}</span><small class="primo-dica">PRIMO: ${esc(fala('primo'))}</small></div>
    </div>
    ${resto.length ? `<ul class="avisos">${resto.map(aviso).join('')}</ul>` : ''}
    ${lista.length > mostrar.length ? '<a class="dica mais-av" href="#metas">ver todos os avisos em METAS →</a>' : ''}
  </details>`;
}
/** lista completa (aba METAS) */
export function consultorLista() {
  const lista = avisosDeHoje();
  return `<section class="card consultor"><header class="card-h"><h2>CONSULTOR</h2><span class="muted">avisos de hoje</span></header>
    ${lista.length ? `<ul class="avisos">${lista.map(aviso).join('')}</ul>` : '<p class="vazio">Sem avisos por enquanto (o consultor precisa de 2 meses de histórico).</p>'}
    <p class="dica">Regras fixas, calculadas no aparelho. Dá para desligar cada aviso em AJUSTES. Não é recomendação de investimento.</p></section>`;
}
export function consultorAjustes() {
  const off = new Set(S.d.ajustes.consultorOff || []);
  return `<section class="card"><header class="card-h"><h2>CONSULTOR · AVISOS</h2></header>
    ${Object.entries(R.AVISOS).map(([id, nome]) => `<label class="check"><input type="checkbox" data-aviso="${id}" ${off.has(id) ? '' : 'checked'}> ${esc(nome)}</label>`).join('')}
  </section>`;
}

export function assinCard(m) {
  const d = S.d, lista = R.assinaturasDoMes(d, m), hoje = thisMonth();
  const sug = m >= hoje ? R.sugestoesAssinatura(d, hoje).slice(0, 3) : [];
  if (!lista.length && !sug.length) return '';
  const falta = lista.filter((x) => !x.lancada);
  return dobra('assin', 'assin', `<h2>ASSINATURAS DO MÊS</h2>${lista.length ? `<span class="muted">${lista.length - falta.length}/${lista.length} lançadas</span>` : ''}`, `
    ${lista.length ? `<ul class="mini-l">${lista.map(({ a, lancada }) => `<li>
      <span class="ml-n">${esc(a.nome)}${a.cobra !== 'MENSAL' ? ` <small class="chip">${cobraNome(a.cobra)}</small>` : ''}</span>
      <span class="num">${brl(a.valor)}</span>
      ${lancada ? '<span class="ok-mark" title="já lançada">✓</span>' : `<button class="btn sm" data-act="assin-lancar" data-id="${a.id}">LANÇAR</button>`}
    </li>`).join('')}</ul>
    <div class="kv total"><span>TOTAL FIXO POR MÊS</span><b class="num">${brl(R.custoFixo(d))}</b></div>` : ''}
    ${sug.length ? `<h3 class="sub">PARECE ASSINATURA?</h3><ul class="mini-l sug">${sug.map((x) => `<li>
      <span class="ml-n">${esc(x.nome)} <small class="muted">${x.meses} meses</small></span><span class="num">${brl(x.valor)}</span>
      <span class="ml-b"><button class="btn sm" data-act="assin-sim" data-nome="${esc(x.nome)}" data-valor="${x.valor}" data-cat="${esc(x.cat)}" data-pg="${x.pg}" data-tipo="${x.tipo}">SIM</button>
      <button class="btn sm ghost" data-act="assin-nao" data-nome="${esc(x.nome)}" aria-label="não é assinatura">NÃO</button></span>
    </li>`).join('')}</ul>` : ''}
  `);
}

export function receberCard(m) {
  const d = S.d, hoje = thisMonth(), lista = R.receberDoMes(d, m, hoje);
  const falta = lista.filter((r) => !r.recebido).reduce((s, r) => s + r.valor, 0);
  const ultimoDia = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
  return dobra('receber', 'receber postit', `<h2>A RECEBER</h2>${falta ? `<span class="num falta-rec">falta ${brl(falta)}</span>` : ''}`, `
    ${lista.length ? `<ul class="mini-l">${lista.map((r) => `<li class="${r.recebido ? 'feito' : r.vence.slice(0, 7) < m ? 'atrasado' : ''}">
      <span class="ml-n">${esc(r.quem)} <small class="muted">${r.recebido ? 'recebido' : (r.vence.slice(0, 7) < m ? 'ATRASADO · ' : 'vence ') + fmtDM(r.vence)}</small></span>
      <span class="num">${brl(r.valor)}</span>
      ${r.recebido ? '<span class="ok-mark">✓</span>' : `<span class="ml-b"><button class="btn sm" data-act="rec-ok" data-id="${r.id}" title="lança o ganho neste mês">RECEBI</button><button class="btn sm ghost ico" data-act="rec-del" data-id="${r.id}" aria-label="apagar">×</button></span>`}
    </li>`).join('')}</ul>` : '<p class="dica">Alguém te deve? Anote aqui e marque RECEBI quando chegar (vira ganho).</p>'}
    <form class="row rec-add" data-form="receber" autocomplete="off">
      <input class="inp grow" name="quem" placeholder="quem / o quê" maxlength="60" required aria-label="quem deve">
      <input class="inp valor" name="valor" placeholder="0,00" inputmode="decimal" required aria-label="valor">
      <input class="inp" type="date" name="vence" value="${m}-${String(ultimoDia).padStart(2, '0')}" required aria-label="vence em">
      <button class="btn sm" type="submit">ANOTAR</button>
    </form>
  `);
}

export function notasCard(m) {
  return dobra('notas', 'notas postit', '<h2>ANOTAÇÕES DO MÊS</h2>', `
    <textarea class="inp area" data-nota="${m}" rows="3" maxlength="4000" placeholder="o que aconteceu neste mês? (salva sozinho)" aria-label="anotações do mês">${esc(S.d.notas?.[m] || '')}</textarea>
  `);
}

/* ───── AJUSTES: a lista de assinaturas ───── */
export function assinAjustes() {
  const d = S.d;
  return `<section class="card">
    <header class="card-h"><h2>ASSINATURAS · ${brl(R.custoFixo(d))}/MÊS</h2></header>
    <p class="dica">Cobranças fixas. Aparecem no MÊS com ✓ quando já foram lançadas (o app procura a PALAVRA no nome).</p>
    <ul class="mini-l">${d.assin.map((a) => `<li><span class="ml-n">${esc(a.nome)} <small class="muted">${cobraNome(a.cobra)} · palavra ${esc(a.palavra)}</small></span>
      <span class="num">${brl(a.valor)}</span><span class="ml-b"><button class="btn sm" data-act="assin-editar" data-id="${a.id}">EDITAR</button></span></li>`).join('') || '<li class="muted">Nenhuma ainda.</li>'}</ul>
    <div class="actions left"><button class="btn sm" data-act="assin-editar" data-id="">+ ASSINATURA</button></div>
  </section>`;
}
export function janelaAssin(a, pre = {}) {
  a ||= { nome: pre.nome || '', valor: pre.valor || 0, cobra: 'MENSAL', palavra: pre.nome || '', cat: pre.cat || 'ASSINATURAS', pg: pre.pg || 'C', tipo: pre.tipo || 'NEC' };
  const d = S.d;
  return `<h2>${a.id ? 'EDITAR ASSINATURA' : 'NOVA ASSINATURA'}</h2>
  <form data-form="assin" data-id="${a.id || ''}" autocomplete="off" class="form-ed">
    <input type="hidden" name="pg" value="${a.pg}"><input type="hidden" name="tipo" value="${a.tipo}">
    <label class="campo">NOME (como você lança) <input class="inp" name="nome" value="${esc(a.nome)}" maxlength="60" required></label>
    <div class="row">
      <label class="campo grow">VALOR <input class="inp" name="valor" value="${valorCampo(a.valor)}" inputmode="decimal" required></label>
      <label class="campo">COBRA <select class="inp" name="cobra">${COBRA.map(([v, l]) => `<option value="${v}" ${v === a.cobra ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    <div class="row">
      <label class="campo grow">PALAVRA PARA ACHAR NO MÊS <input class="inp" name="palavra" value="${esc(a.palavra)}" maxlength="40"></label>
      <label class="campo">CATEGORIA <select class="inp" name="cat">${d.cats.gasto.map((c) => `<option ${c === a.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    </div>
    <div class="actions">
      ${a.id ? `<button class="btn danger" type="button" data-act="assin-apagar" data-id="${a.id}">APAGAR</button>` : ''}
      <button class="btn pri" type="submit">SALVAR</button>
    </div>
  </form>`;
}
