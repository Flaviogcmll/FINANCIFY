// PORTA DA FRENTE das ações: todo mundo faz `import * as A from './acoes.js'`. O código mora em js/acoes/
// (ordem fixa: nucleo → lancamentos → ajustes → metas; cada um só importa dos que vêm antes).
export * from './acoes/nucleo.js';
export * from './acoes/lancamentos.js';
export * from './acoes/ajustes.js';
export * from './acoes/metas.js';
