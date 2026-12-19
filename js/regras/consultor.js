// REGRAS — CONSULTOR (função PURA): avisos curtos com o número e o que fazer. Nada sai do aparelho.
// Compara o mês de hoje com a MÉDIA dos 12 meses ANTERIORES (os meses com movimento).
import { addMes, brl, nomeMes, pct, MESES } from '../util.js';
import { resumoMes, primeiroMes } from './base.js';
import { janela, assinaturasDoMes } from './metas.js';

export const AVISOS = {
  ritmo: 'Ritmo do mês (gasto até hoje × gasto médio)',
  fraco: 'Mês fraco (entrou menos que o normal)',
  bom: 'Mês bom (entrou mais que o normal: guardar antes)',
  besteira: 'Besteira acima de 20% no mês',
  fatura: 'Parcelas já comprometidas nos próximos meses',
  reserva: 'Reserva: quanto falta e em quanto tempo chega',
  categoria: 'Categoria que disparou em relação à média',
  assinatura: 'Assinatura lançada com valor diferente',
  banco: 'Lembrete de conferir o saldo do banco',
  virada: 'Mês novo: como o mês passado fechou',
};
const ORDEM = { ruim: 0, atencao: 1, info: 2, ok: 3 };

/** avisos do mês de hoje. hoje = 'AAAA-MM-DD'. off = ids desligados. Devolve [{ id, nivel, titulo, texto }] do mais importante pro menos. */
export function consultor(d, hoje, off = [], key = null) {
  const m = hoje.slice(0, 7), dia = +hoje.slice(8, 10);
  const diasMes = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
  const r = resumoMes(d, m, key);
  const ant = janela(d, addMes(m, -1), key); /* os 12 meses antes deste */
  const out = [];
  const add = (id, nivel, titulo, texto) => { if (!off.includes(id)) out.push({ id, nivel, titulo, texto }); };
  const temHistorico = ant.ativos >= 2 && m > primeiroMes(d);
  const mediaEntrou = ant.ativos ? Math.round(ant.entrou / ant.ativos) : 0;

  /* ritmo do mês */
  if (temHistorico && ant.gastoMedio > 0 && r.saiu > 0) {
    const esperado = ant.gastoMedio * (dia / diasMes), p = pct(r.saiu, ant.gastoMedio), faltam = diasMes - dia;
    if (r.saiu > ant.gastoMedio) add('ritmo', 'ruim', 'PASSOU DO GASTO MÉDIO', `Já saiu ${brl(r.saiu)} (média ${brl(ant.gastoMedio)}).${faltam ? ` Ainda faltam ${faltam} dias: segure o que der.` : ''}`);
    else if (r.saiu > esperado * 1.15 && faltam > 0) add('ritmo', 'atencao', 'GASTO ACELERADO', `Faltam ${faltam} dias e você já gastou ${p}% do seu gasto médio (${brl(r.saiu)} de ${brl(ant.gastoMedio)}).`);
    else add('ritmo', 'ok', 'GASTO NO RITMO', `${brl(r.saiu)} até agora, ${p}% do gasto médio, com ${Math.round((dia / diasMes) * 100)}% do mês passado.`);
  }
  /* mês fraco / mês bom */
  if (temHistorico && mediaEntrou > 0) {
    if (r.entrou > mediaEntrou * 1.5) {
      const guardar = r.entrou - mediaEntrou;
      add('bom', 'info', 'MÊS BOM: GUARDE ANTES', `Entrou ${brl(r.entrou)}, acima da média de ${brl(mediaEntrou)}. Separe pelo menos ${brl(guardar)} para a reserva antes de gastar.`);
    } else if (dia >= 20 && r.entrou < mediaEntrou * 0.7) {
      add('fraco', 'atencao', 'MÊS FRACO', `Entrou ${brl(r.entrou)}, menos que o normal (${brl(mediaEntrou)}). Segure o crédito: a fatura cai no mês que vem.`);
    }
  }
  /* besteira */
  if (r.saiu > 0 && r.best > 0 && pct(r.best, r.saiu) > 20) {
    add('besteira', pct(r.best, r.saiu) > 35 ? 'ruim' : 'atencao', `BESTEIRA EM ${pct(r.best, r.saiu)}%`, `${brl(r.best)} de ${brl(r.saiu)} foram besteira (meta: até 20%). Cortar ${brl(r.best - Math.round(r.saiu * 0.2))} já resolve.`);
  }
  /* parcelas comprometidas */
  if (r.parcVem > 0) {
    const prox = addMes(m, 1), noProx = d.lanc.filter((l) => l.parc && l.mes === prox).reduce((s, l) => s + l.valor, 0);
    const pesado = mediaEntrou && noProx > mediaEntrou * 0.2;
    add('fatura', pesado ? 'atencao' : 'info', 'PARCELAS QUE AINDA VÊM', `${brl(r.parcVem)} já comprometidos${noProx ? `, ${brl(noProx)} só em ${MESES[+prox.slice(5, 7) - 1].toLowerCase()}` : ''}.${pesado ? ' Evite parcelar mais agora.' : ''}`);
  }
  /* reserva */
  const j = janela(d, m, key);
  if (j.ativos >= 2 && j.gastoMedio > 0) {
    const meses = j.sobra / j.gastoMedio, alvo = j.gastoMedio * 6;
    const ritmo = Math.round(j.guardei / j.ativos);
    const mm = meses.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    if (meses >= 6) add('reserva', 'ok', `RESERVA DE ${mm} MESES ✓`, `${brl(j.sobra)} guardados: 6 meses do seu gasto. Daqui pra frente, pense em investir o que passar disso.`);
    else if (ritmo > 0) add('reserva', meses < 3 ? 'atencao' : 'info', `RESERVA: ${mm} MESES`, `Faltam ${brl(alvo - j.sobra)} para 6 meses. No seu ritmo (${brl(ritmo)}/mês), chega em ${Math.ceil((alvo - j.sobra) / ritmo)} meses.`);
    else add('reserva', 'atencao', `RESERVA: ${mm} MESES`, `Faltam ${brl(alvo - j.sobra)} para 6 meses, e nos últimos 12 meses a reserva não cresceu. Guardar todo mês, mesmo pouco, muda isso.`);
  }
  /* categoria que disparou */
  if (temHistorico) {
    const media = {};
    for (let k = 1; k <= 12; k++) { const rr = resumoMes(d, addMes(m, -k), key); for (const [c, v] of Object.entries(rr.gastoCat)) media[c] = (media[c] || 0) + v; }
    const alta = Object.entries(r.gastoCat).map(([c, v]) => ({ c, v, med: Math.round((media[c] || 0) / ant.ativos) }))
      .filter((x) => x.med > 0 && x.v > x.med * 1.4 && x.v - x.med >= 10000).sort((a, b) => (b.v - b.med) - (a.v - a.med));
    if (alta[0]) add('categoria', 'atencao', `${alta[0].c} DISPAROU`, `${brl(alta[0].v)} este mês, ${pct(alta[0].v - alta[0].med, alta[0].med)}% acima da sua média (${brl(alta[0].med)}).`);
  }
  /* assinatura com valor diferente */
  for (const { a, lancada } of assinaturasDoMes(d, m)) {
    if (lancada && lancada.valor !== a.valor) { add('assinatura', 'info', `${a.nome} MUDOU DE PREÇO`, `Veio ${brl(lancada.valor)}; o cadastrado é ${brl(a.valor)}. Atualize em AJUSTES → ASSINATURAS.`); break; }
  }
  /* capítulo novo: nos 5 primeiros dias, o mês passado fecha como um espelho (frase verdadeira, sem bronca) */
  const passado = addMes(m, -1), rp = resumoMes(d, passado, key);
  if (dia <= 5 && rp.n > 0) {
    const nomeP = MESES[+passado.slice(5, 7) - 1].toLowerCase();
    const outros = [];
    for (let k = 1; k <= 11; k++) { const rr = resumoMes(d, addMes(passado, -k), key); if (rr.n) outros.push(rr.guardei); }
    const melhor = outros.length >= 3 && rp.guardei > 0 && outros.every((g) => rp.guardei > g);
    if (rp.guardei >= 0) add('virada', 'ok', melhor ? `${nomeP.toUpperCase()}: MELHOR MÊS DO ANO` : `MÊS NOVO, FOLHA NOVA`, `${nomeP[0].toUpperCase() + nomeP.slice(1)} fechou guardando ${brl(rp.guardei)}${melhor ? ', o maior dos últimos 12 meses' : ''}. Bora repetir.`);
    else add('virada', 'info', 'MÊS NOVO, FOLHA NOVA', `${nomeP[0].toUpperCase() + nomeP.slice(1)} tirou ${brl(-rp.guardei)} da reserva. Acontece: um mês não define o ano. Este começa agora.`);
  }
  /* conferir o banco */
  const antM = addMes(m, -1);
  if (dia <= 5 && d.banco?.[antM] == null && resumoMes(d, antM, key).n > 0) add('banco', 'info', 'CONFIRA O BANCO', `Digite o saldo de fim de ${nomeMes(antM).toLowerCase()} em CONFERIR COM O BANCO, no mês passado.`);
  else if (dia >= diasMes - 2 && d.banco?.[m] == null) add('banco', 'info', 'FIM DO MÊS', 'Confira o saldo real no app do banco e digite em CONFERIR COM O BANCO.');

  return out.sort((a, b) => ORDEM[a.nivel] - ORDEM[b.nivel]);
}
