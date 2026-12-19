// ESTADO + SALVAR NO APARELHO.
// S.d = todos os dados (um documento só, guardado no localStorage do navegador na chave "financas:dados").
// Ninguém muda S.d fora do commit() (js/acoes/nucleo.js).
// Cópias automáticas: "financas-bak:AAAA-MM-DD" (uma por dia, guarda as últimas 7) e "financas-bak:antes-*" (antes de trocar tudo).
// Preferências de TELA (fora do backup): "financas-ui:*".
import { today, clone } from './util.js';

export const KEY = 'financas:dados';
const BAK = 'financas-bak:';
const UI = 'financas-ui:';

export const S = { d: null, _epoch: 1 };
export const status = { erro: '', salvando: false, salvoEm: 0 };

const ouvintes = new Set();
export const onStatus = (fn) => ouvintes.add(fn);
const avisa = () => ouvintes.forEach((fn) => fn(status));

export function carregar() {
  try {
    const raw = localStorage.getItem(KEY);
    S.d = raw ? JSON.parse(raw) : null;
  } catch {
    S.d = null;
    status.erro = 'Não consegui ler os dados deste navegador. Restaure uma cópia em AJUSTES.';
  }
  S._epoch++;
  return S.d;
}

let timer = 0;
/** grava ~0,4 s depois (agrupa cliques seguidos) */
export function salvar() {
  if (S.d) S.d.mod = Date.now(); /* hora da última mudança: decide quem vence quando celular e PC mudaram juntos */
  status.salvando = true;
  clearTimeout(timer);
  timer = setTimeout(gravarJa, 400);
}
export function gravarJa() {
  clearTimeout(timer);
  if (!S.d) return;
  const json = JSON.stringify(S.d);
  try {
    localStorage.setItem(KEY, json);
    status.erro = '';
  } catch {
    /* sem espaço: as cópias automáticas mais velhas cedem lugar aos dados de verdade */
    try {
      chavesBackup().slice(0, -1).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(KEY, json);
      status.erro = '';
    } catch { status.erro = 'Não consegui salvar: o navegador está sem espaço. Baixe um backup em AJUSTES.'; }
  }
  status.salvando = false;
  status.salvoEm = Date.now();
  avisa();
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden && status.salvando) gravarJa(); });
  window.addEventListener('pagehide', () => { if (status.salvando) gravarJa(); });
}

/* ───── cópias automáticas no aparelho ───── */
export const chavesBackup = () => Object.keys(localStorage).filter((k) => k.startsWith(BAK)).sort();
/** uma cópia por dia (a primeira abertura do dia), guarda as 7 últimas */
export function copiaDoDia() {
  if (!S.d) return;
  const k = BAK + today();
  try {
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, JSON.stringify(S.d));
    const dias = chavesBackup().filter((x) => /\d{4}-\d{2}-\d{2}$/.test(x));
    dias.slice(0, -7).forEach((x) => localStorage.removeItem(x));
  } catch { /* sem espaço para a cópia: os dados de verdade continuam salvos */ }
}
/** guarda o estado atual ANTES de trocar tudo (importar, restaurar). Devolve a chave. */
export function copiaAntes(motivo) {
  if (!S.d) return '';
  const k = `${BAK}antes-${motivo}-${Date.now()}`;
  try {
    localStorage.setItem(k, JSON.stringify(S.d));
    chavesBackup().filter((x) => x.includes(':antes-')).slice(0, -3).forEach((x) => localStorage.removeItem(x));
  } catch { return ''; }
  return k;
}
export function lerBackup(k) {
  try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
}

/** ÚNICA porta para trocar TODOS os dados de uma vez. Guarda uma cópia do atual antes. */
export function trocarTudo(novo, motivo) {
  copiaAntes(motivo);
  S.d = clone(novo);
  S._epoch++;
  gravarJa();
}

/* ───── preferências de tela (não vão no backup) ───── */
export const ui = {
  get: (k, padrao = null) => { try { const v = localStorage.getItem(UI + k); return v == null ? padrao : JSON.parse(v); } catch { return padrao; } },
  set: (k, v) => { try { localStorage.setItem(UI + k, JSON.stringify(v)); } catch { /* sem espaço: só a preferência se perde */ } },
};
