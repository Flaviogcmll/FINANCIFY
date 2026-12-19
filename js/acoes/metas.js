// AÇÕES — METAS, ASSINATURAS, A RECEBER e ANOTAÇÕES DO MÊS.
import { commit } from './nucleo.js';
import { lancar } from './lancamentos.js';
import { uid, isMes, norm } from '../util.js';
import { S } from '../store.js';
import { CALCS, classificar } from '../regras.js';

const limpo = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/* ───── metas ───── */
/** cria ou muda uma meta. campos: { nome, porque, calc, dir, marcos:[4 números], valor? } */
export function salvarMeta(id, campos) {
  return commit(id ? 'meta' : 'meta nova', (d) => {
    const marcos = (campos.marcos || []).map(Number);
    if (marcos.length !== 4 || marcos.some((x) => !Number.isFinite(x))) return false;
    const base = { nome: limpo(campos.nome).toUpperCase() || 'META', porque: limpo(campos.porque), calc: CALCS[campos.calc] ? campos.calc : 'manual',
      dir: campos.dir === 'MENOR' ? 'MENOR' : 'MAIOR', marcos };
    if (base.calc === 'manual') base.valor = Number.isFinite(+campos.valor) ? +campos.valor : 0;
    const m = id && d.metas.find((x) => x.id === id);
    if (m) Object.assign(m, base); else d.metas.push({ id: uid('mt'), ...base });
    return true;
  });
}
export function apagarMeta(id) {
  return commit('meta apagada', (d) => { const n = d.metas.length; d.metas = d.metas.filter((x) => x.id !== id); return d.metas.length !== n; });
}
export function moverMeta(id, passo) {
  return commit('ordem das metas', (d) => {
    const i = d.metas.findIndex((x) => x.id === id), j = i + passo;
    if (i < 0 || j < 0 || j >= d.metas.length) return false;
    [d.metas[i], d.metas[j]] = [d.metas[j], d.metas[i]];
    return true;
  });
}
export function valorManual(id, valor) {
  return commit('meta', (d) => { const m = d.metas.find((x) => x.id === id); if (!m || !Number.isFinite(valor)) return false; m.valor = valor; return true; });
}

/* ───── assinaturas ───── */
/** a: { nome, valor (centavos), cobra: 'MENSAL' | '01'..'12', palavra?, cat?, pg?, tipo? } */
export function salvarAssinatura(id, a) {
  const nome = limpo(a.nome).toUpperCase();
  if (!nome || !(a.valor > 0)) return false;
  return commit(id ? 'assinatura' : 'assinatura nova', (d) => {
    const cobra = a.cobra === 'MENSAL' || /^(0[1-9]|1[0-2])$/.test(a.cobra || '') ? a.cobra : 'MENSAL';
    const base = { nome, valor: Math.round(a.valor), cobra, palavra: norm(a.palavra || nome), cat: a.cat || 'ASSINATURAS', pg: a.pg === 'D' ? 'D' : 'C', tipo: a.tipo || 'NEC' };
    const x = id && d.assin.find((y) => y.id === id);
    if (x) Object.assign(x, base); else d.assin.push({ id: uid('as'), ...base });
    return true;
  });
}
export function apagarAssinatura(id) {
  return commit('assinatura apagada', (d) => { const n = d.assin.length; d.assin = d.assin.filter((x) => x.id !== id); return d.assin.length !== n; });
}
/** "não é assinatura": o app para de sugerir esse nome */
export function ignorarSugestao(nome) {
  return commit('sugestão dispensada', (d) => { const k = norm(nome); if (d.assinIgnorar.includes(k)) return false; d.assinIgnorar.push(k); return true; });
}
/** lança a assinatura no mês (um toque) */
export function lancarAssinatura(id, mes) {
  const a = S.d?.assin.find((x) => x.id === id);
  if (!a || !isMes(mes)) return [];
  return lancar({ mes, lado: 'gasto', nome: a.nome, valor: a.valor, pg: a.pg, tipo: a.tipo, cat: a.cat });
}

/* ───── a receber ───── */
export function addReceber(r) {
  const quem = limpo(r.quem).toUpperCase();
  if (!quem || !(r.valor > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(r.vence || '')) return false;
  return commit('a receber', (d) => { d.receber.push({ id: uid('rc'), quem, valor: Math.round(r.valor), vence: r.vence, recebido: '' }); return true; });
}
/** marca como recebido e lança o ganho no mês `mes` (um desfazer só desfaz os dois) */
export function receber(id, mes) {
  return commit('recebido', (d) => {
    const r = d.receber.find((x) => x.id === id);
    if (!r || r.recebido || !isMes(mes)) return false;
    const l = { id: uid('l'), mes, lado: 'ganho', nome: r.quem, valor: r.valor, pg: '', tipo: '', cat: classificar(d, r.quem, 'ganho'), data: '', nota: 'a receber' };
    d.lanc.push(l);
    r.recebido = mes; r.lancId = l.id;
    return true;
  });
}
export function apagarReceber(id) {
  return commit('a receber apagado', (d) => { const n = d.receber.length; d.receber = d.receber.filter((x) => x.id !== id); return d.receber.length !== n; });
}

/* ───── anotações do mês ───── */
export function setNota(mes, texto) {
  const t = String(texto ?? '').slice(0, 4000);
  return commit('anotação do mês', (d) => {
    if (!isMes(mes) || (d.notas[mes] || '') === t) return false;
    if (t.trim()) d.notas[mes] = t; else delete d.notas[mes];
    return true;
  });
}
