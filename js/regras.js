// PORTA DA FRENTE das regras: todo mundo faz `import * as R from './regras.js'`. O código mora em js/regras/
// (ordem fixa: base → busca → metas → consultor; cada um só importa dos que vêm antes).
export * from './regras/base.js';
export * from './regras/busca.js';
export * from './regras/metas.js';
export * from './regras/consultor.js';
