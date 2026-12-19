// UTILIDADES: datas ("AAAA-MM-DD" e "AAAA-MM", sempre no fuso local), dinheiro em CENTAVOS, texto e ids.
// Este arquivo não importa nenhum outro: todo mundo pode importar dele.

export const pad = (n) => String(n).padStart(2, '0');
export const toDS = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/* Data congelada para testes: abra o app com ?d=AAAA-MM-DD na URL. */
let FIXO = null;
try {
  const q = new URLSearchParams(location.search).get('d');
  if (/^\d{4}-\d{2}-\d{2}$/.test(q || '')) FIXO = q;
} catch { /* fora do navegador (node --check): sem data fixa */ }
export const today = () => FIXO || toDS(new Date());
export const thisMonth = () => today().slice(0, 7);

/* ───── meses "AAAA-MM" ───── */
export const MESES = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];
export const MES3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
export const isMes = (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '');
export function addMes(m, n) {
  const y = +m.slice(0, 4), mm = +m.slice(5, 7) - 1 + n;
  const ny = y + Math.floor(mm / 12), nm = ((mm % 12) + 12) % 12;
  return `${ny}-${pad(nm + 1)}`;
}
/** quantos meses de a até b (b - a) */
export const diffMes = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
export const nomeMes = (m) => `${MESES[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
export const mes3 = (m) => MES3[+m.slice(5, 7) - 1];
export const fmtDM = (ds) => (ds ? `${ds.slice(8, 10)}/${ds.slice(5, 7)}` : '');

/* ───── dinheiro: sempre CENTAVOS inteiros (0,1 + 0,2 não dá 0,3 em número com vírgula) ───── */
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const NUM = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 123456 → "R$ 1.234,56" */
export const brl = (c) => BRL.format((c || 0) / 100).replace(/\u00a0/g, ' ');
/** 123456 → "1.234,56" (sem R$) */
export const num = (c) => NUM.format((c || 0) / 100);
/** 123456 → "R$ 1,2 mil" (para lugares apertados) */
export function brlCurto(c) {
  const v = Math.abs(c || 0) / 100, s = c < 0 ? '-' : '';
  if (v >= 1e6) return `${s}R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`;
  if (v >= 1e4) return `${s}R$ ${(v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil`;
  return brl(c);
}
/** Lê o que a pessoa digitou e devolve centavos (ou null se não for número).
 *  Aceita "1.234,56" · "1234,5" · "205" · "205.50" · "R$ 12". Vírgula = centavos (jeito brasileiro). */
export function parseValor(txt) {
  let s = String(txt ?? '').replace(/[R$\s]/g, '').replace(/^\+/, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); /* "1.500" = mil e quinhentos */
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
  const [i, f = ''] = s.replace('-', '').split('.');
  const c = +i * 100 + +(f + '00').slice(0, 2);
  return s.startsWith('-') ? -c : c;
}
/** centavos → texto para pôr de volta num campo ("1234,56") */
export const valorCampo = (c) => (c == null ? '' : num(c).replace(/\./g, ''));
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

/* ───── texto ───── */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** "Açaí da Esquina" → "ACAI DA ESQUINA" (para comparar palavras sem se preocupar com acento) */
export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const clone = (o) => JSON.parse(JSON.stringify(o));
/** número curto que muda quando o texto muda (FNV-1a): serve para saber se os dados mudaram */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
