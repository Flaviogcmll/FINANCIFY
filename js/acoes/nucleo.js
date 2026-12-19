// AÇÕES — NÚCLEO: commit() (toda mudança de dados passa por aqui), desfazer/refazer e migrações.
import { S, salvar } from '../store.js';
import { clone } from '../util.js';
import { metasPadrao } from '../padrao.js';

/* ───── desfazer / refazer ───── */
const UNDO = [], REDO = [], MAX = 60;
const ouvintes = new Set();
export const onMudou = (fn) => ouvintes.add(fn);
const avisa = (o) => ouvintes.forEach((fn) => fn(o));
export const undoState = () => ({ undo: UNDO.length, redo: REDO.length, prox: UNDO.at(-1)?.label || '', proxRedo: REDO.at(-1)?.label || '' });

/** Muda os dados. `fn(d)` recebe os dados e mexe neles. Guarda uma foto de antes (para desfazer), salva e avisa a tela.
 *  Se `fn` devolver false, nada muda (nem entra no desfazer). Devolve o que `fn` devolveu. */
export function commit(label, fn) {
  const antes = JSON.stringify(S.d);
  let out;
  try { out = fn(S.d); } catch (e) { S.d = JSON.parse(antes); throw e; }
  if (out === false || JSON.stringify(S.d) === antes) return out;
  UNDO.push({ label, antes });
  if (UNDO.length > MAX) UNDO.shift();
  REDO.length = 0;
  S._epoch++;
  salvar();
  avisa({ label });
  return out;
}
function volta(de, para) {
  const e = de.pop();
  if (!e) return null;
  para.push({ label: e.label, antes: JSON.stringify(S.d) });
  S.d = JSON.parse(e.antes);
  S._epoch++;
  salvar();
  avisa({ label: e.label, desfez: true });
  return e.label;
}
export const desfazer = () => volta(UNDO, REDO);
export const refazer = () => volta(REDO, UNDO);
/** depois de trocar tudo (importar/restaurar), o histórico antigo não vale mais */
export function limparHistorico() { UNDO.length = 0; REDO.length = 0; avisa({}); }

/* ───── migrações: dado salvo é para sempre ─────
   Cada migração roda UMA vez (o nome fica em d.migracoes) e pode rodar de novo sem estragar nada (idempotente). */
const MIGRACOES = [
  ['m1-campos-base', (d) => {
    d.ajustes ||= {}; d.ajustes.saldoInicial = Math.round(d.ajustes.saldoInicial || 0);
    d.cats ||= { gasto: [], ganho: [] }; d.dic ||= { gasto: [], ganho: [] };
    d.lanc ||= []; d.banco ||= {};
    for (const l of d.lanc) { l.valor = Math.round(Math.abs(l.valor || 0)); l.pg ||= ''; l.tipo ||= ''; l.cat ||= ''; l.data ||= ''; l.nota ||= ''; }
  }],
  /* rodada 3: metas, assinaturas, a receber e anotações do mês */
  ['m2-metas-assin-receber', (d) => {
    if (!Array.isArray(d.metas)) d.metas = metasPadrao();
    d.assin ||= []; d.assinIgnorar ||= []; d.receber ||= []; d.notas ||= {};
  }],
  /* rodada 4: avisos do consultor que o dono desligou */
  ['m3-consultor', (d) => { d.ajustes.consultorOff ||= []; }],
];
/** roda as migrações que faltam. Devolve os nomes das que rodaram. */
export function migrar(d) {
  const feitas = new Set((d.migracoes ||= []));
  const rodou = [];
  for (const [nome, fn] of MIGRACOES) {
    if (feitas.has(nome)) continue;
    fn(d);
    d.migracoes.push(nome);
    rodou.push(nome);
  }
  return rodou;
}
export const fotoAtual = () => clone(S.d);
