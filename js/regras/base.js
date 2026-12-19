// REGRAS (funções PURAS: recebem os dados, devolvem um resultado, não mudam nada).
// Lançamento: { id, mes:'AAAA-MM', lado:'gasto'|'ganho', nome, valor (centavos > 0), pg:'C'|'D'|'', tipo:'NEC'|'BES'|'MUL'|'',
//               cat, data:'AAAA-MM-DD'|'', nota, parc: { g (grupo), n, de } | undefined }
// Compra no crédito entra no MÊS DA FATURA (decisão do dono).
import { norm, addMes, diffMes, isMes } from '../util.js';

/* ───── categoria automática ───── */
/** Procura as palavras do dicionário dentro do nome (palavra inteira, sem acento; "DEVOLU*" = começo de palavra).
 *  A palavra mais comprida ganha ("MERCADO LIVRE" vence "MERCADO"). Devolve a categoria ou '' (não reconheceu). */
export function classificar(d, nome, lado) {
  const alvo = ` ${norm(nome).replace(/[^A-Z0-9& ]/g, ' ')} `.replace(/\s+/g, ' ');
  let melhor = null, tam = 0;
  for (const x of d.dic?.[lado] || []) {
    let p = norm(x.p);
    const comeco = p.endsWith('*');
    if (comeco) p = p.slice(0, -1).trim();
    if (!p || !alvo.includes(comeco ? ` ${p}` : ` ${p} `)) continue;
    if (!melhor || p.length >= tam) { melhor = x; tam = p.length; }
  }
  return melhor && (d.cats[lado] || []).includes(melhor.c) ? melhor.c : '';
}
const VAZIAS = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E', 'EM', 'NO', 'NA', 'PRA', 'PARA', 'COM', 'MEU', 'MINHA', 'O', 'A', 'OS', 'AS', 'UM', 'UMA']);
/** a palavra que o app sugere "lembrar" quando não reconheceu o nome: a 1ª palavra com 3+ letras */
export function palavraChave(nome) {
  const ws = norm(nome).replace(/[^A-Z0-9 ]/g, ' ').split(' ').filter((w) => w.length >= 3 && !VAZIAS.has(w) && !/^\d+$/.test(w));
  return ws[0] || norm(nome).split(' ')[0] || '';
}

/* ───── meses ───── */
export const doMes = (d, m) => d.lanc.filter((l) => l.mes === m);
/** primeiro mês com dados (o mês de início dos ajustes ou um lançamento mais antigo) */
export function primeiroMes(d) {
  let m = d.ajustes.inicio;
  for (const l of d.lanc) if (l.mes < m) m = l.mes;
  return m;
}
export function ultimoMes(d, ate) {
  let m = ate;
  for (const l of d.lanc) if (l.mes > m) m = l.mes;
  return m;
}

const novoResumo = (mes) => ({ mes, inicio: 0, entrou: 0, saiu: 0, best: 0, mul: 0, nec: 0, cred: 0, deb: 0, n: 0,
  sobraCalc: 0, banco: null, diff: null, sobra: 0, guardei: 0, parcVem: 0, gastoCat: {}, ganhoCat: {}, semCat: 0 });

let CACHE = { key: null, d: null, res: null };
/** Resumo de TODOS os meses, do primeiro até `ate` (ou o último lançamento), em uma passada só.
 *  A sobra de um mês é o começo do seguinte. Se o SALDO REAL do banco foi digitado, ele vale como sobra (igual à planilha).
 *  `key` = um número que muda a cada alteração (S._epoch): repete o resultado sem recalcular. */
export function resumos(d, ate, key = null) {
  if (key != null && CACHE.key === key && CACHE.d === d && CACHE.res[ate]) return CACHE.res;
  const ini = primeiroMes(d), fim = ultimoMes(d, ate > ini ? ate : ini);
  const res = {}, porMes = {};
  for (const l of d.lanc) (porMes[l.mes] ||= []).push(l);
  /* parcelas: em que mês cada grupo começa e quanto cada parcela futura vale */
  const grupoIni = {};
  for (const l of d.lanc) if (l.parc) grupoIni[l.parc.g] = grupoIni[l.parc.g] && grupoIni[l.parc.g] < l.mes ? grupoIni[l.parc.g] : l.mes;
  let sobra = d.ajustes.saldoInicial || 0;
  for (let m = ini, i = 0; m <= fim && i < 1200; m = addMes(m, 1), i++) {
    const r = novoResumo(m);
    r.inicio = sobra;
    for (const l of porMes[m] || []) {
      r.n++;
      if (l.lado === 'ganho') { r.entrou += l.valor; r.ganhoCat[l.cat || 'OUTROS'] = (r.ganhoCat[l.cat || 'OUTROS'] || 0) + l.valor; continue; }
      r.saiu += l.valor;
      if (l.tipo === 'BES') r.best += l.valor; else if (l.tipo === 'MUL') r.mul += l.valor; else r.nec += l.valor;
      if (l.pg === 'C') r.cred += l.valor; else r.deb += l.valor;
      if (!l.cat) r.semCat++;
      r.gastoCat[l.cat || 'OUTROS'] = (r.gastoCat[l.cat || 'OUTROS'] || 0) + l.valor;
    }
    r.sobraCalc = r.inicio + r.entrou - r.saiu;
    const b = d.banco?.[m];
    if (b != null) { r.banco = b; r.diff = b - r.sobraCalc; r.sobra = b; } else r.sobra = r.sobraCalc;
    r.guardei = r.sobra - r.inicio;
    sobra = r.sobra;
    res[m] = r;
  }
  /* parcelas que ainda vêm: parcelas de meses DEPOIS, de compras que já começaram até este mês */
  for (const l of d.lanc) {
    if (!l.parc) continue;
    const g0 = grupoIni[l.parc.g];
    for (const m of Object.keys(res)) if (g0 <= m && l.mes > m) res[m].parcVem += l.valor;
  }
  if (key != null) CACHE = { key, d, res };
  return res;
}
/** resumo de um mês (meses antes do início: tudo zerado) */
export function resumoMes(d, m, key = null) {
  if (!isMes(m)) return novoResumo(m);
  const all = resumos(d, m, key);
  if (all[m]) return all[m];
  const r = novoResumo(m);
  if (m < primeiroMes(d)) { r.inicio = r.sobra = r.sobraCalc = d.ajustes.saldoInicial || 0; }
  return r;
}

/** os 12 meses do ano + totais (para a tela ANO) */
export function resumoAno(d, ano, key = null) {
  const meses = [];
  for (let i = 1; i <= 12; i++) meses.push(resumoMes(d, `${ano}-${String(i).padStart(2, '0')}`, key));
  const tot = novoResumo(String(ano));
  const ativos = meses.filter((r) => r.n > 0);
  for (const r of meses) {
    for (const k of ['entrou', 'saiu', 'best', 'mul', 'nec', 'cred', 'deb', 'n', 'semCat']) tot[k] += r[k];
    for (const [c, v] of Object.entries(r.gastoCat)) tot.gastoCat[c] = (tot.gastoCat[c] || 0) + v;
    for (const [c, v] of Object.entries(r.ganhoCat)) tot.ganhoCat[c] = (tot.ganhoCat[c] || 0) + v;
  }
  tot.inicio = meses[0].inicio;
  const ult = [...meses].reverse().find((r) => r.n > 0 || r.banco != null) || meses[0];
  tot.sobra = ult.sobra;
  tot.guardei = tot.sobra - tot.inicio;
  tot.ativos = ativos.length;
  tot.mediaGasto = ativos.length ? Math.round(tot.saiu / ativos.length) : 0;
  tot.mediaEntrou = ativos.length ? Math.round(tot.entrou / ativos.length) : 0;
  return { meses, tot };
}

/** categorias ordenadas do maior para o menor valor: [[cat, centavos], ...] */
export const ordenarCats = (obj) => Object.entries(obj).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);

/** meses que uma compra parcelada ocupa: ['AAAA-MM', ...] a partir de `mes` */
export const mesesParcelas = (mes, de) => Array.from({ length: de }, (_, i) => addMes(mes, i));
/** quantas parcelas do grupo existem e quais números */
export const grupoDe = (d, g) => d.lanc.filter((l) => l.parc?.g === g).sort((a, b) => a.parc.n - b.parc.n);
export const mesesEntre = (a, b) => diffMes(a, b);
