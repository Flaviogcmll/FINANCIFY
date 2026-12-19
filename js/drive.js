// GOOGLE DRIVE — sincroniza celular e PC. Usa a pasta ESCONDIDA do app no seu Drive (escopo drive.appdata: o app só enxerga
// o próprio arquivo, nunca o resto do Drive). Mesmo jeito do GAMIFY (mesmo dono). Sem servidor: login do Google no navegador.
// O ID de acesso do Google mora só neste navegador ("financas-ui:gclient"); se estiver vazio, usa o do GAMIFY (mesmo endereço).
// O Claude não consegue fazer login no Google daqui: os testes usam um Google simulado (tools/teste-drive.js).
import { S, trocarTudo, copiaAntes, ui } from './store.js';
import { migrar, limparHistorico } from './acoes.js';
import { validar } from './backup.js';
import { esc, hash } from './util.js';
import { toast } from './ui.js';

const FILE = 'financas-dados.json', API = 'https://www.googleapis.com', SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem espaço */ } }, del: (k) => { try { localStorage.removeItem(k); } catch { /* */ } } };
export const clientId = () => (ui.get('gclient', '') || ls.get('gamify-ui:gclient') || '').trim();
const conta = () => ui.get('gmail', '');
export const driveOn = () => ui.get('gdrive', false) === true && !!clientId();
const assinatura = (d) => hash(JSON.stringify({ ...d, mod: 0 }));

let token = null, tokenExp = 0, tc = null, ocupado = false, estado = 'idle', erroMsg = '';
const ouvintes = new Set();
export const onDrive = (fn) => ouvintes.add(fn);
const muda = (st, msg = '') => { estado = st; erroMsg = msg; ouvintes.forEach((fn) => fn(st)); };
export const driveEstado = () => ({ estado, erroMsg, em: ui.get('gsync-em', 0) });

function carregaGis() {
  return new Promise((res, rej) => {
    if (window.google?.accounts?.oauth2) return res();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => res(); s.onerror = () => rej(new Error('Sem internet para falar com o Google.'));
    document.head.appendChild(s);
  });
}
/* a chave do Google vale ~1 h: fica guardada neste aparelho (reabrir dentro desse tempo não pede login) */
function chaveGuardada() {
  if (token) return;
  const c = ui.get('gtok', null);
  if (c?.t && c.exp > Date.now()) { token = c.t; tokenExp = c.exp; }
}
function esqueceChave() { token = null; tokenExp = 0; ui.set('gtok', null); }
async function pegaChave(interativo) {
  chaveGuardada();
  if (token && Date.now() < tokenExp - 60e3) return token;
  if (!clientId()) throw new Error('Cole primeiro o ID de acesso do Google em AJUSTES.');
  /* o Google só abre a janela de login depois de um toque seu: a sincronização automática não pode ficar esperando */
  if (!interativo) { const e = new Error('login'); e.login = true; throw e; }
  await carregaGis();
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('O Google demorou demais para responder. Tente de novo.')), 90e3);
    tc ||= window.google.accounts.oauth2.initTokenClient({ client_id: clientId(), scope: SCOPE, callback: () => {} });
    tc.callback = (r) => {
      clearTimeout(t);
      if (r.error) return rej(new Error(r.error_description || r.error));
      token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000;
      ui.set('gtok', { t: token, exp: tokenExp });
      ui.set('gdrive', true);
      res(token);
    };
    tc.error_callback = (e) => { clearTimeout(t); rej(new Error(e?.type === 'popup_closed' ? 'Janela do Google fechada.' : 'O Google não abriu a janela de login.')); };
    const cfg = { prompt: ui.get('gdrive', false) ? '' : 'consent' };
    if (conta()) { cfg.login_hint = conta(); cfg.hint = conta(); }
    tc.requestAccessToken(cfg);
  });
}
async function api(path, opts, tk) {
  const r = await fetch(API + path, { ...opts, headers: { Authorization: 'Bearer ' + tk, ...(opts?.headers || {}) } });
  if (r.status === 401) esqueceChave();
  if (!r.ok) throw new Error('Drive respondeu ' + r.status);
  return r;
}
async function lembraConta(tk) {
  if (conta()) return;
  try { const r = await (await api('/drive/v3/about?fields=user(emailAddress)', {}, tk)).json(); if (r.user?.emailAddress) ui.set('gmail', r.user.emailAddress); } catch { /* sem o e-mail o Google só pergunta a conta de novo */ }
}
async function acharArquivo(tk) {
  const r = await (await api(`/drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${FILE}'`)}&fields=files(id,modifiedTime)`, {}, tk)).json();
  return r.files?.[0] || null;
}
async function enviar(tk, fileId) {
  const meta = { name: FILE, ...(fileId ? {} : { parents: ['appDataFolder'] }) }, b = 'fin' + Date.now();
  const corpo = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(S.d)}\r\n--${b}--`;
  await api(`/upload/drive/v3/files${fileId ? '/' + fileId : ''}?uploadType=multipart`, { method: fileId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: corpo }, tk);
}
function usarNuvem(remoto) {
  migrar(remoto);
  trocarTudo(remoto, 'drive'); /* guarda antes uma cópia do que tinha aqui */
  limparHistorico();
}

/** Sincroniza. Regras (decididas com o dono):
 *  - aparelho que nunca sincronizou ou vazio: BAIXA da nuvem sem perguntar (lição do GAMIFY: um PC vazio subiu por cima do Drive);
 *  - só um lado mudou: esse lado vale;
 *  - os dois mudaram: vale o mais NOVO (hora da última mudança) e o outro vira uma CÓPIA AUTOMÁTICA (dá para restaurar). */
export async function sincronizar({ interativo = true, depois = () => {} } = {}) {
  if (ocupado) return;
  ocupado = true;
  const quieto = interativo === 'toque';
  muda('sync');
  let ok = false;
  try {
    const tk = await pegaChave(interativo);
    await lembraConta(tk);
    const arq = await acharArquivo(tk);
    const ultima = ui.get('gsnap', ''), aqui = S.d ? assinatura(S.d) : '';
    if (!arq) {
      if (!S.d) { if (interativo && !quieto) toast('Ainda não há dados deste app no seu Drive.', 'bad'); ok = true; return; }
      await enviar(tk, null); ui.set('gsnap', aqui); ok = true;
      if (interativo && !quieto) toast('☁ Primeira cópia criada no seu Drive', 'good');
      return;
    }
    const remoto = await (await api(`/drive/v3/files/${arq.id}?alt=media`, {}, tk)).json();
    if (validar(remoto)) throw new Error('O arquivo do Drive não é deste app.');
    const la = assinatura(remoto);
    if (la === aqui) { ui.set('gsnap', aqui); ok = true; if (interativo && !quieto) toast('☁ Já está tudo igual', 'good'); return; }
    const novo = !ultima || !S.d;
    const mudouLa = la !== ultima, mudouAqui = aqui !== ultima;
    let nuvemVence = novo || (mudouLa && !mudouAqui);
    if (!novo && mudouLa && mudouAqui) {
      nuvemVence = (remoto.mod || 0) > (S.d.mod || 0);
      if (!nuvemVence) { copiaAntes('drive-perdeu'); try { localStorage.setItem(`financas-bak:antes-nuvem-${Date.now()}`, JSON.stringify(remoto)); } catch { /* sem espaço */ } }
      toast(`☁ Celular e PC mudaram juntos: ficou a versão mais nova (${nuvemVence ? 'a da nuvem' : 'a deste aparelho'}). A outra está em CÓPIAS AUTOMÁTICAS.`);
    }
    if (nuvemVence) { usarNuvem(remoto); ui.set('gsnap', la); depois(); toast('☁ Dados baixados do Drive', 'good'); }
    else { await enviar(tk, arq.id); ui.set('gsnap', aqui); if (interativo && !quieto) toast('☁ Enviado para o Drive', 'good'); }
    ok = true;
  } catch (e) {
    if (e.login) { muda('login'); return; }
    muda('erro', e.message);
    if (interativo && !quieto) toast('☁ ' + esc(e.message || 'Não deu certo'), 'bad');
  } finally {
    ocupado = false;
    if (ok) { ui.set('gsync-em', Date.now()); muda('ok'); }
  }
}

let logo = 0;
/** depois de cada mudança: manda para o Drive 20 s depois da última (junta várias) */
export function sincronizarLogo(depois) {
  if (!driveOn()) return;
  clearTimeout(logo);
  logo = setTimeout(() => sincronizar({ interativo: false, depois }), 20e3);
}
export function desconectar() { esqueceChave(); tc = null; ui.set('gdrive', false); ui.set('gsnap', ''); muda('idle'); }
export function esquecerConta() { ui.set('gmail', ''); esqueceChave(); tc = null; }
export function salvarId(id) { ui.set('gclient', String(id || '').trim()); tc = null; }

/** liga os automáticos: ao abrir, ao sair e voltar para o app, e o 1º toque reconecta quando a chave venceu */
export function ligarDrive(depois) {
  let ultimoToque = 0, ultimoPuxar = Date.now();
  document.addEventListener('pointerdown', (e) => {
    if (!driveOn() || ocupado || e.target.closest?.('[data-act="drive-sync"]')) return;
    chaveGuardada();
    const vencendo = !token || Date.now() > tokenExp - 5 * 60e3;
    if ((estado === 'login' || estado === 'erro' || vencendo) && Date.now() - ultimoToque > 30e3) { ultimoToque = Date.now(); sincronizar({ interativo: 'toque', depois }); }
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (!driveOn()) return;
    if (document.hidden) { clearTimeout(logo); sincronizar({ interativo: false, depois }); }
    else if (Date.now() - ultimoPuxar > 60e3) { ultimoPuxar = Date.now(); setTimeout(() => sincronizar({ interativo: false, depois }), 800); }
  });
  if (driveOn()) { carregaGis().catch(() => {}); setTimeout(() => sincronizar({ interativo: false, depois }), 3000); }
}
