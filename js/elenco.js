// ELENCO: os personagens do GAMIFY (mesmo dono) que moram no FINANCIFY. Artes aprovadas pelo dono (geradas por IA com a direção
// dele), recortadas pelo GAMIFY em assets/elenco/<nome>/<pose>.webp. NUNCA espelhar as poses: os personagens têm lado fixo.
// Cada aba tem um "lugar" da vila e quem cuida dele (lore do GAMIFY): FEIRA = EVE LÃ · FOLHINHA = ROSEMIA · REGRAS = MEGG · CARTÓRIO = CAJULINA.
// O PRIMO é o consultor: a pose dele muda com o aviso mais importante.
import { esc } from './util.js';
import { ui } from './store.js';

export const NOMES = { primo: 'PRIMO', 'eve-la': 'EVE LÃ', rosemia: 'ROSEMIA', megg: 'MEGG DE FÁTIMA', cajulina: 'CAJULINA' };
/* largura × altura de cada pose (pixel da arte); pose 1 a 4 */
const SIZES = { primo: [[91, 125], [101, 120], [79, 126], [106, 91]], 'eve-la': [[92, 151], [88, 146], [79, 152], [111, 102]],
  rosemia: [[100, 144], [77, 144], [88, 143], [107, 145]], megg: [[105, 127], [79, 116], [94, 116], [99, 110]], cajulina: [[82, 135], [70, 135], [128, 117], [89, 138]] };

/** a figura. cls muda o tamanho pelo CSS (sempre pixel nítido: image-rendering pixelated) */
export function fig(nome, pose = 1, cls = '', titulo = '') {
  const p = Math.min(4, Math.max(1, pose)), [w, h] = SIZES[nome]?.[p - 1] || [0, 0];
  return `<img class="elenco ${cls}" src="assets/elenco/${nome}/${p}.webp" width="${w}" height="${h}" alt="${esc(titulo || NOMES[nome] || '')}" ${titulo ? `title="${esc(titulo)}"` : ''} data-act="fala" data-quem="${nome}" draggable="false">`;
}

/* quem cuida de cada aba: [personagem, pose, legenda] */
export const ANFITRIAO = {
  mes: ['eve-la', 1, 'EVE LÃ cuida da FEIRA'],
  ano: ['rosemia', 2, 'ROSEMIA lê o futuro na FOLHINHA'],
  metas: ['megg', 1, 'MEGG DE FÁTIMA, dona das REGRAS'],
  ajustes: ['cajulina', 4, 'CAJULINA carimba e guarda tudo no CARTÓRIO'],
};

/* o que cada um fala (tom mineiro, curto, sobre dinheiro; nunca bronca) */
export const FALAS = {
  primo: ['Anotou, tá pago. O resto a gente resolve.', 'Trem bão é conta que fecha, sô.', 'Uma linha de cada vez. Anotar já é metade.',
    'Planta baixa primeiro, parede depois: confere o banco no fim do mês.', 'Mês ruim não apaga ano bom. Bora pro próximo.',
    'Guardar pouco todo mês vale mais que guardar muito uma vez.', 'Se o gasto fugiu, a gente acha ele no extrato.'],
  'eve-la': ['Bééé. Dinheiro contado, sono tranquilo.', 'Na feira não se desfaz, se devolve: o ↩ tá ali.', 'Cada lançamento é um ponto no tricô. Sem pular.',
    'Comprou por impulso? Marca BESTEIRA e segue, sem culpa.', 'Bééé! Anotou o pix do almoço?', 'Lã boa vem de ovelha descansada. Gasto bom vem de cabeça fria.'],
  rosemia: ['As cartas dizem: guarda antes de gastar.', 'Vejo uma parcela no seu futuro... e ela vem todo mês.', 'Tirei a carta do SOL: o ano tá melhor que o anterior?',
    'A bola de cristal mostra a média. O mês fora dela é que chama atenção.', 'Menino, nem precisa de cartas: tá escrito na tabela.'],
  megg: ['Regra é regra: primeiro a reserva, depois a vontade.', 'Tá no livro: quem parcela demais paga o futuro.', 'Marco batido merece comemorar. Com moderação.',
    'Meta que desce também é progresso, meu filho.', 'Eu não invento regra, eu só leio pra você.'],
  cajulina: ['Tudo carimbado e no lugar, viu? Baixa um backup de vez em quando.', 'Protocolo mil e um: cópia antes de trocar tudo.', 'Papel solto vira TREM. Backup guardado vira paz.',
    'Uma gaveta por coisa: categoria certa, conta clara.', 'Já carimbei a cópia de hoje.'],
};

/** a fala de hoje (troca a cada dia e a cada toque, sem repetir seguido) */
export function fala(nome, avanca = false) {
  const lista = FALAS[nome] || [''], k = 'fala:' + nome;
  let n = ui.get(k, null);
  const dia = Math.floor(Date.now() / 864e5);
  if (n == null) n = dia % lista.length;
  if (avanca) { n = (n + 1) % lista.length; ui.set(k, n); }
  return lista[n % lista.length];
}

/** PRIMO consultor: a pose conforme o aviso mais importante */
export const POSE_AVISO = { ok: 2, info: 1, atencao: 3, ruim: 4 };
