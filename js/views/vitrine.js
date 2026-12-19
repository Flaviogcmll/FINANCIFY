// VITRINE: o banner do topo de cada aba, como no GAMIFY. Cenário de dia ou de noite, o título (com as setas do mês/ano)
// e quem cuida do lugar falando num balão. Recolhe pelo botão ▾ (lembrado em financas-ui:vit:<aba>).
import { ui } from '../store.js';
import { fig, fala, ANFITRIAO, NOMES } from '../elenco.js';
import { esc } from '../util.js';

export function vitrine(aba, tituloHtml, sub = '') {
  const noite = typeof document !== 'undefined' && document.documentElement.dataset.mode === 'night';
  /* endereço completo: dentro de uma variável do CSS, um caminho relativo seria lido a partir da pasta css/ */
  const img = new URL(`assets/topo/${aba}-${noite ? 'noite' : 'dia'}.webp`, document.baseURI).href;
  const fechado = ui.get('vit:' + aba, false);
  const [quem, pose, legenda] = ANFITRIAO[aba] || [];
  return `<section class="vitrine ${fechado ? 'shut' : ''}" style="--img:url('${img}')">
    <div class="vit-txt">${tituloHtml}${sub && !fechado ? `<p class="vit-sub">${sub}</p>` : ''}</div>
    ${quem && !fechado ? `<div class="vit-quem">
      <p class="balao"><b>${esc(NOMES[quem])}</b> ${esc(fala(quem))}</p>
      ${fig(quem, pose, 'vit-fig', legenda + ' (toque para outra fala)')}
    </div>` : ''}
    <button class="vit-tog" data-act="vitrine" data-aba="${aba}" aria-label="${fechado ? 'abrir' : 'recolher'} o banner" title="${fechado ? 'abrir' : 'recolher'}">${fechado ? '▸' : '▾'}</button>
  </section>`;
}
