// SONS E MÚSICA. Sons curtos ligados (botão 🔊 no topo silencia); música desligada no começo (♫ liga). Escolhas do dono (rodada 5).
// Sons: pacotes do Kenney e Freesound, CC0 (créditos em CREDITOS.txt). Músicas: OpenGameArt, CC0, uma por aba.
import { ui } from './store.js';

const SONS = { ganho: 'k-moedas', gasto: 'k-pano', folha: 'k-livro', sino: 'k-sino', plim: 'k-plim', roinc: 'roinc' };
const VOL = { ganho: 0.5, gasto: 0.45, folha: 0.35, sino: 0.45, plim: 0.5, roinc: 0.55 };
const cache = {};
export const somOn = () => ui.get('som', true) !== false;
export const musicaOn = () => ui.get('musica', false) === true;

/** toca um som curto (nada acontece se estiver silenciado ou se o navegador ainda não deixou tocar) */
export function sfx(nome) {
  if (!somOn() || !SONS[nome]) return;
  try {
    const a = (cache[nome] ||= new Audio(`assets/sons/${SONS[nome]}.mp3`));
    a.volume = VOL[nome] ?? 0.5;
    a.currentTime = 0;
    a.play().catch(() => {});
  } catch { /* sem áudio neste aparelho */ }
}

let player = null, faixa = '';
/** música da aba (só se ligada). O navegador só deixa tocar depois de um toque: se não deixou, tenta de novo na próxima vez. */
export function musica(aba) {
  if (!musicaOn() || !aba) { player?.pause(); return; }
  try {
    if (!player) { player = new Audio(); player.loop = true; player.volume = 0.25; }
    if (faixa !== aba) { player.src = `assets/musica/${aba}.mp3`; faixa = aba; }
    if (player.paused) player.play().catch(() => {});
  } catch { /* sem áudio */ }
}
export function trocaSom() { ui.set('som', !somOn()); }
export function trocaMusica(aba) { ui.set('musica', !musicaOn()); musica(aba); }
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) player?.pause(); else if (musicaOn() && faixa) player?.play().catch(() => {}); });
}
