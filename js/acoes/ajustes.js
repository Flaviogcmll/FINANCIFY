// AÇÕES — AJUSTES: começo (saldo inicial), categorias, dicionário.
import { commit } from './nucleo.js';
import { norm, isMes } from '../util.js';
import * as R from '../regras.js';

export function setComeco(inicio, saldoInicial) {
  return commit('começo', (d) => {
    if (isMes(inicio)) d.ajustes.inicio = inicio;
    if (Number.isFinite(saldoInicial)) d.ajustes.saldoInicial = Math.round(saldoInicial);
    return true;
  });
}

/** liga ou desliga um aviso do consultor */
export function setAviso(id, ligado) {
  return commit(ligado ? 'aviso ligado' : 'aviso desligado', (d) => {
    const off = new Set(d.ajustes.consultorOff || []);
    if (ligado) off.delete(id); else off.add(id);
    d.ajustes.consultorOff = [...off];
  });
}

export function addCat(lado, nome) {
  const n = String(nome || '').replace(/\s+/g, ' ').trim().toUpperCase();
  if (!n) return false;
  return commit('categoria nova', (d) => {
    if (d.cats[lado].includes(n)) return false;
    const i = d.cats[lado].indexOf('OUTROS');
    d.cats[lado].splice(i < 0 ? d.cats[lado].length : i, 0, n);
    return true;
  });
}
/** Apaga uma categoria: os lançamentos e as palavras dela passam para OUTROS. OUTROS não pode sair. */
export function delCat(lado, nome) {
  if (nome === 'OUTROS') return false;
  return commit('categoria apagada', (d) => {
    if (!d.cats[lado].includes(nome)) return false;
    d.cats[lado] = d.cats[lado].filter((c) => c !== nome);
    if (!d.cats[lado].includes('OUTROS')) d.cats[lado].push('OUTROS');
    for (const l of d.lanc) if (l.lado === lado && l.cat === nome) l.cat = 'OUTROS';
    d.dic[lado] = d.dic[lado].filter((x) => x.c !== nome);
    return true;
  });
}
export function delPalavra(lado, palavra) {
  return commit('palavra apagada', (d) => {
    const n = d.dic[lado].length;
    d.dic[lado] = d.dic[lado].filter((x) => norm(x.p) !== norm(palavra));
    return d.dic[lado].length !== n;
  });
}
/** Passa o dicionário de novo nos lançamentos. modo: 'vazios' (sem categoria) · 'outros' (sem categoria ou em OUTROS) · 'todos'. */
export function reclassificar(modo = 'vazios') {
  return commit('categorias refeitas', (d) => {
    let n = 0;
    for (const l of d.lanc) {
      if (modo === 'vazios' && l.cat) continue;
      if (modo === 'outros' && l.cat && l.cat !== 'OUTROS') continue;
      const c = R.classificar(d, l.nome, l.lado);
      if (c && c !== l.cat) { l.cat = c; n++; }
    }
    return n || false;
  });
}
