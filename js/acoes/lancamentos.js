// AÇÕES — LANÇAMENTOS: lançar, editar, apagar, parcelas, aprender palavra, saldo do banco.
import { commit } from './nucleo.js';
import { uid, norm, isMes } from '../util.js';
import * as R from '../regras.js';

const limpo = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/** Lança um ganho ou gasto. Com `parcelas` > 1 cria uma linha por mês (o valor é o da PARCELA).
 *  Sem categoria: o app tenta adivinhar pelo dicionário. Devolve a lista de ids criados. */
export function lancar(c) {
  const nome = limpo(c.nome).toUpperCase();
  if (!nome || !(c.valor > 0) || !isMes(c.mes)) return [];
  const lado = c.lado === 'ganho' ? 'ganho' : 'gasto';
  const de = lado === 'gasto' ? Math.min(Math.max(1, Math.round(c.parcelas || 1)), 72) : 1;
  return commit(de > 1 ? `compra em ${de}x` : 'novo lançamento', (d) => {
    const cat = c.cat && d.cats[lado].includes(c.cat) ? c.cat : R.classificar(d, nome, lado);
    const base = { lado, nome, valor: Math.round(c.valor), pg: lado === 'gasto' ? (c.pg === 'C' ? 'C' : c.pg === 'D' ? 'D' : '') : '',
      tipo: lado === 'gasto' ? (['NEC', 'BES', 'MUL'].includes(c.tipo) ? c.tipo : '') : '', cat, data: c.data || '', nota: limpo(c.nota) };
    const g = de > 1 ? uid('p') : null, ids = [];
    R.mesesParcelas(c.mes, de).forEach((mes, i) => {
      const l = { id: uid('l'), mes, ...base };
      if (g) { l.parc = { g, n: i + 1, de }; if (i > 0) l.data = ''; }
      d.lanc.push(l);
      ids.push(l.id);
    });
    return ids;
  }) || [];
}

/** Edita um lançamento. `todas` = muda também as próximas parcelas da mesma compra (nome, valor, tipo, categoria, pg). */
export function editar(id, campos, todas = false) {
  return commit('edição', (d) => {
    const l = d.lanc.find((x) => x.id === id);
    if (!l) return false;
    const novo = { ...campos };
    if ('nome' in novo) { novo.nome = limpo(novo.nome).toUpperCase(); if (!novo.nome) delete novo.nome; }
    if ('valor' in novo && !(novo.valor > 0)) delete novo.valor;
    if ('mes' in novo && !isMes(novo.mes)) delete novo.mes;
    if ('nota' in novo) novo.nota = limpo(novo.nota);
    if (novo.lado && novo.lado !== l.lado) {
      if (novo.lado === 'ganho') { novo.pg = ''; novo.tipo = ''; delete l.parc; }
      if (!('cat' in novo) || !d.cats[novo.lado].includes(novo.cat)) novo.cat = R.classificar(d, novo.nome || l.nome, novo.lado);
    }
    Object.assign(l, novo);
    if (todas && l.parc) {
      const { nome, valor, tipo, cat, pg } = l;
      for (const x of R.grupoDe(d, l.parc.g)) if (x.parc.n > l.parc.n) Object.assign(x, { nome, valor, tipo, cat, pg });
    }
    return true;
  });
}

/** Apaga. Numa parcela, `todas` = apaga esta e as próximas (as já pagas ficam). */
export function apagar(id, todas = false) {
  return commit(todas ? 'parcelas apagadas' : 'lançamento apagado', (d) => {
    const l = d.lanc.find((x) => x.id === id);
    if (!l) return false;
    const fora = new Set([id]);
    if (todas && l.parc) for (const x of R.grupoDe(d, l.parc.g)) if (x.parc.n >= l.parc.n) fora.add(x.id);
    d.lanc = d.lanc.filter((x) => !fora.has(x.id));
    return fora.size;
  });
}

/** Repete um lançamento no mês escolhido (ex.: a academia de todo mês). */
export function repetir(id, mes) {
  return commit('lançamento repetido', (d) => {
    const l = d.lanc.find((x) => x.id === id);
    if (!l || !isMes(mes)) return false;
    const { parc, ...resto } = l; void parc;
    d.lanc.push({ ...resto, id: uid('l'), mes, data: '' });
    return true;
  });
}

/** O dicionário aprende: `palavra` → `cat`. Também arruma a categoria dos lançamentos SEM categoria que têm essa palavra. */
export function aprender(lado, palavra, cat) {
  const p = norm(palavra).replace(/[^A-Z0-9&* ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!p) return false;
  return commit('palavra nova', (d) => {
    if (!d.cats[lado].includes(cat)) return false;
    const lista = d.dic[lado];
    const ja = lista.find((x) => norm(x.p) === p);
    if (ja) ja.c = cat; else lista.push({ p, c: cat });
    for (const l of d.lanc) if (l.lado === lado && !l.cat) l.cat = R.classificar(d, l.nome, lado);
    return true;
  });
}

/** Saldo real do banco no fim do mês (centavos) ou null para apagar. Ele passa a valer como sobra do mês (igual à planilha). */
export function setBanco(mes, valor) {
  return commit(valor == null ? 'saldo do banco apagado' : 'saldo do banco', (d) => {
    if (!isMes(mes)) return false;
    if (valor == null) delete d.banco[mes]; else d.banco[mes] = Math.round(valor);
    return true;
  });
}

/** Muda vários lançamentos de uma vez (seleção): campos = { cat } | { tipo } | { pg }. Ganho não recebe tipo nem pg. Um desfazer só. */
export function editarVarios(ids, campos) {
  const set = new Set(ids);
  return commit(`${set.size} lançamentos`, (d) => {
    let n = 0;
    for (const l of d.lanc) {
      if (!set.has(l.id)) continue;
      if ('cat' in campos && d.cats[l.lado].includes(campos.cat)) { l.cat = campos.cat; n++; }
      if ('tipo' in campos && l.lado === 'gasto') { l.tipo = campos.tipo; n++; }
      if ('pg' in campos && l.lado === 'gasto') { l.pg = campos.pg; n++; }
    }
    return n || false;
  });
}
/** Apaga vários de uma vez (um desfazer só) */
export function apagarVarios(ids) {
  const set = new Set(ids);
  return commit(`${set.size} apagados`, (d) => {
    const n = d.lanc.length;
    d.lanc = d.lanc.filter((l) => !set.has(l.id));
    return n - d.lanc.length || false;
  });
}
