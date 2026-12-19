// BACKUP: baixar um arquivo com tudo, importar um arquivo, restaurar uma cópia automática.
// Trocar TODOS os dados sempre passa por trocarTudo() (store.js), que guarda uma cópia do estado atual antes.
import { S, trocarTudo, lerBackup } from './store.js';
import { migrar, limparHistorico } from './acoes.js';
import { today } from './util.js';

/** o arquivo é um JSON com { app: 'financas', ... }. Devolve o erro em português ou '' se está bom. */
export function validar(d) {
  if (!d || typeof d !== 'object') return 'O arquivo não é um backup do FINANÇAS.';
  if (d.app !== 'financas') return 'Este arquivo não é um backup do FINANÇAS.';
  if (!Array.isArray(d.lanc) || !d.ajustes || !d.cats) return 'O backup está incompleto.';
  return '';
}

export function baixar() {
  const blob = new Blob([JSON.stringify({ ...S.d, exportadoEm: new Date().toISOString() }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `financas-backup-${today()}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/** lê o arquivo escolhido. Devolve { ok, erro, n } */
export async function importarArquivo(file) {
  let d;
  try { d = JSON.parse(await file.text()); } catch { return { ok: false, erro: 'Não consegui ler o arquivo (não é JSON).' }; }
  const erro = validar(d);
  if (erro) return { ok: false, erro };
  delete d.exportadoEm;
  migrar(d);
  trocarTudo(d, 'importar');
  limparHistorico();
  return { ok: true, n: d.lanc.length };
}

export function restaurar(k) {
  const d = lerBackup(k);
  const erro = validar(d);
  if (erro) return { ok: false, erro };
  migrar(d);
  trocarTudo(d, 'restaurar');
  limparHistorico();
  return { ok: true, n: d.lanc.length };
}
