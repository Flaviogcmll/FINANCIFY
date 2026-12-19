// REGRAS — METAS, ASSINATURAS e A RECEBER (funções PURAS).
// Metas olham os ÚLTIMOS 12 MESES até o mês de hoje (decisão do dono: não "zeram" em janeiro).
import { addMes, norm } from '../util.js';
import { resumoMes, resumos } from './base.js';

/* tipos de cálculo de meta: unidade de HOJE/marcos ('meses', 'pct' = 0..100, 'brl' = centavos, 'n' = número) */
export const CALCS = {
  reserva: { nome: 'Reserva em meses de gasto', un: 'meses' },
  besteira: { nome: 'Besteira sobre o gasto', un: 'pct' },
  guardar: { nome: 'Quanto guardo do que entra', un: 'pct' },
  credito: { nome: 'Crédito sobre o gasto', un: 'pct' },
  projetos: { nome: 'Projetos por mês (R$)', un: 'brl' },
  projetosPct: { nome: 'Projetos pagam o gasto (%)', un: 'pct' },
  familia: { nome: 'Ajuda da família por mês (R$)', un: 'brl' },
  familiaPct: { nome: 'Ajuda da família sobre o gasto (%)', un: 'pct' },
  fixo: { nome: 'Custo fixo sobre a renda de projetos', un: 'pct' },
  azul: { nome: 'Meses no azul (guardei)', un: 'n' },
  anotar: { nome: 'Diferença com o banco por mês (R$)', un: 'brl' },
  manual: { nome: 'Número que eu digito', un: 'n' },
};
export const SITUACOES = ['LONGE', 'COMEÇANDO', 'NO CAMINHO', 'QUASE LÁ', '✓ BATIDA'];

/** custo fixo por mês das assinaturas (anual entra dividido por 12), em centavos */
export const custoFixo = (d) => (d.assin || []).reduce((s, a) => s + (a.cobra === 'MENSAL' ? a.valor : Math.round(a.valor / 12)), 0);

/** os números da janela de 12 meses que termina em `ate` (só meses com movimento entram nas médias) */
export function janela(d, ate, key = null) {
  const de = addMes(ate, -11);
  const all = resumos(d, ate, key);
  const meses = [];
  for (let m = de; m <= ate; m = addMes(m, 1)) meses.push(all[m] || resumoMes(d, m, key));
  const ativos = meses.filter((r) => r.n > 0);
  const soma = (k) => ativos.reduce((s, r) => s + r[k], 0);
  const cat = (lado, c) => ativos.reduce((s, r) => s + (r[lado][c] || 0), 0);
  const conferidos = meses.filter((r) => r.banco != null);
  const ultimo = [...meses].reverse().find((r) => r.n > 0 || r.banco != null) || meses.at(-1);
  const n = ativos.length || 1;
  return {
    de, ate, ativos: ativos.length,
    entrou: soma('entrou'), saiu: soma('saiu'), best: soma('best'), cred: soma('cred'),
    guardei: ultimo.sobra - meses[0].inicio, sobra: ultimo.sobra,
    gastoMedio: Math.round(soma('saiu') / n),
    projetos: Math.round(cat('ganhoCat', 'PROJETOS') / n),
    familia: Math.round(cat('ganhoCat', 'FAMÍLIA') / n),
    azul: ativos.filter((r) => r.guardei > 0).length,
    anotar: conferidos.length ? Math.round(conferidos.reduce((s, r) => s + Math.abs(r.diff || 0), 0) / conferidos.length) : null,
  };
}

const pct = (a, b) => (b ? (a / b) * 100 : null);
/** valor de HOJE de uma meta (na unidade dela) ou null (sem dados) */
export function valorMeta(d, meta, j) {
  if (!j.ativos && meta.calc !== 'manual') return null;
  switch (meta.calc) {
    case 'reserva': return j.gastoMedio ? j.sobra / j.gastoMedio : null;
    case 'besteira': return pct(j.best, j.saiu);
    case 'guardar': return pct(j.guardei, j.entrou);
    case 'credito': return pct(j.cred, j.saiu);
    case 'projetos': return j.projetos;
    case 'projetosPct': return pct(j.projetos, j.gastoMedio);
    case 'familia': return j.familia;
    case 'familiaPct': return pct(j.familia, j.gastoMedio);
    case 'fixo': return j.projetos && (d.assin || []).length ? pct(custoFixo(d), j.projetos) : null; /* sem assinaturas cadastradas = sem dados */
    case 'azul': return j.azul;
    case 'anotar': return j.anotar;
    case 'manual': return meta.valor ?? null;
    default: return null;
  }
}
/** situação da meta: { hoje, n (marcos batidos 0..4), situacao, proximo, acao } */
export function avaliarMeta(d, meta, j) {
  const hoje = valorMeta(d, meta, j);
  const maior = meta.dir !== 'MENOR';
  if (hoje == null) return { hoje, n: 0, situacao: 'SEM DADOS', proximo: null, acao: '' };
  const n = meta.marcos.filter((x) => (maior ? x <= hoje : x >= hoje)).length;
  return { hoje, n, situacao: SITUACOES[n], proximo: n < 4 ? meta.marcos[n] : null, acao: n === 4 ? 'manter' : maior ? 'subir para' : 'baixar para' };
}

/* ───── assinaturas ───── */
const tem = (l, a) => l.lado === 'gasto' && ` ${norm(l.nome)} `.includes(` ${norm(a.palavra || a.nome)} `);
/** assinaturas que cobram no mês m: [{ a, lancada: lançamento|null }] */
export function assinaturasDoMes(d, m) {
  const mm = m.slice(5, 7);
  return (d.assin || []).filter((a) => a.cobra === 'MENSAL' || a.cobra === mm)
    .map((a) => ({ a, lancada: d.lanc.find((l) => l.mes === m && tem(l, a)) || null }));
}
/** gastos que parecem assinatura: o mesmo nome em 3+ dos últimos 6 meses com dados, no máximo 1 vez por mês,
 *  e que ainda não viraram assinatura nem foram dispensados. [{ nome, valor, meses, cat, pg, tipo }] */
export function sugestoesAssinatura(d, ate) {
  const de = addMes(ate, -5);
  const porNome = {};
  for (const l of d.lanc) {
    if (l.lado !== 'gasto' || l.parc || l.mes < de || l.mes > ate) continue;
    const k = norm(l.nome);
    (porNome[k] ||= []).push(l);
  }
  const ja = new Set([...(d.assin || []).map((a) => norm(a.palavra || a.nome)), ...(d.assinIgnorar || []).map(norm)]);
  const out = [];
  for (const [k, ls] of Object.entries(porNome)) {
    if (ja.has(k)) continue;
    const meses = new Set(ls.map((l) => l.mes));
    if (meses.size < 3 || ls.length > meses.size * 1.25) continue;
    const ult = ls.reduce((a, b) => (b.mes > a.mes ? b : a));
    out.push({ nome: ult.nome, valor: ult.valor, meses: meses.size, cat: ult.cat, pg: ult.pg, tipo: ult.tipo });
  }
  return out.sort((a, b) => b.meses - a.meses || b.valor - a.valor);
}

/* ───── a receber ───── */
/** o que aparece no mês m: vence em m; no mês de hoje, também o que venceu antes e não chegou */
export function receberDoMes(d, m, mesHoje) {
  return (d.receber || []).filter((r) => r.vence.slice(0, 7) === m || (m === mesHoje && !r.recebido && r.vence.slice(0, 7) < m))
    .sort((a, b) => a.vence.localeCompare(b.vence));
}
