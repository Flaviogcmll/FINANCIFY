// REGRAS — BUSCA (função PURA): filtra e ordena os lançamentos, como a aba FILTRO da planilha.
import { norm } from '../util.js';

export const BUSCA_PADRAO = { ano: '', mes: '', lado: '', cat: '', tipo: '', pg: '', texto: '', ordem: 'recente' };

/** f = { ano:'2026'|'', mes:'01'..'12'|'', lado:'gasto'|'ganho'|'', cat, tipo:'NEC'|'BES'|'MUL'|'', pg:'C'|'D'|'', texto, ordem }
 *  Devolve { itens, n, gastos, ganhos } (somas em centavos). Tipo NEC inclui os gastos sem tipo. */
export function buscar(d, f = {}) {
  const t = norm(f.texto || '');
  let itens = d.lanc.filter((l) =>
    (!f.ano || l.mes.slice(0, 4) === f.ano)
    && (!f.mes || l.mes.slice(5, 7) === f.mes)
    && (!f.lado || l.lado === f.lado)
    && (!f.cat || (l.cat || 'OUTROS') === f.cat)
    && (!f.tipo || (l.lado === 'gasto' && (l.tipo || 'NEC') === f.tipo))
    && (!f.pg || (l.lado === 'gasto' && (l.pg === 'C' ? 'C' : 'D') === f.pg))
    && (!t || norm(l.nome).includes(t) || norm(l.nota).includes(t)));
  const ord = {
    recente: (a, b) => b.mes.localeCompare(a.mes) || (b.data || '').localeCompare(a.data || ''),
    antigo: (a, b) => a.mes.localeCompare(b.mes) || (a.data || '').localeCompare(b.data || ''),
    maior: (a, b) => b.valor - a.valor,
    menor: (a, b) => a.valor - b.valor,
    nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
  }[f.ordem] || null;
  if (ord) itens = [...itens].sort(ord);
  let gastos = 0, ganhos = 0;
  for (const l of itens) if (l.lado === 'ganho') ganhos += l.valor; else gastos += l.valor;
  return { itens, n: itens.length, gastos, ganhos };
}
/** anos que têm lançamento, do mais novo para o mais velho */
export const anosComDados = (d) => [...new Set(d.lanc.map((l) => l.mes.slice(0, 4)))].sort().reverse();
