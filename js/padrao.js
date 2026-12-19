// VALORES DE COMEÇO: categorias, tipos e um dicionário GENÉRICO de palavras.
// Nada aqui é dado pessoal: o dicionário de cada pessoa cresce sozinho no aparelho dela.

export const TIPOS = [
  { id: 'NEC', nome: 'NECESSÁRIO', dica: 'gasto normal' },
  { id: 'BES', nome: 'BESTEIRA', dica: 'você mesmo acha que não precisava' },
  { id: 'MUL', nome: 'MULHER', dica: 'gasto de relacionamento' },
];
export const tipoNome = (id) => TIPOS.find((t) => t.id === id)?.nome || 'NECESSÁRIO';

export const CATS_GASTO = ['CASA & MERCADO', 'COMIDA FORA', 'TRANSPORTE', 'SAÚDE & CUIDADOS', 'ASSINATURAS', 'LAZER & JOGOS', 'COMPRAS',
  'VIAGENS & ROLÊS', 'PRESENTES', 'FAMÍLIA', 'TRABALHO & ESTUDO', 'CIDADANIA & DOCUMENTOS', 'OUTROS'];
export const CATS_GANHO = ['PROJETOS', 'SALÁRIO', 'FAMÍLIA', 'BENEFÍCIO', 'RENDIMENTOS', 'REEMBOLSO', 'OUTROS'];

/* palavra → categoria. A palavra é procurada inteira dentro do NOME (sem acento, maiúsculas). */
const G = {
  'CASA & MERCADO': ['MERCADO', 'SUPERMERCADO', 'PADARIA', 'ACOUGUE', 'HORTIFRUTI', 'FEIRA', 'ALUGUEL', 'CONDOMINIO', 'LUZ', 'ENERGIA', 'AGUA', 'GAS', 'INTERNET', 'IPTU', 'FAXINA', 'MATERIAIS'],
  'COMIDA FORA': ['IFOOD', 'RESTAURANTE', 'LANCHE', 'LANCHONETE', 'PIZZA', 'HAMBURGUER', 'SUSHI', 'ACAI', 'SORVETE', 'CAFE', 'BAR', 'CERVEJA', 'ALMOCO', 'JANTA'],
  'TRANSPORTE': ['UBER', '99', 'TAXI', 'GASOLINA', 'COMBUSTIVEL', 'ETANOL', 'ONIBUS', 'METRO', 'PEDAGIO', 'ESTACIONAMENTO', 'OFICINA', 'MECANICO', 'PNEU', 'IPVA', 'SEGURO', 'MOTO', 'CARRO'],
  'SAÚDE & CUIDADOS': ['FARMACIA', 'REMEDIO', 'MEDICO', 'CONSULTA', 'EXAME', 'DENTISTA', 'ACADEMIA', 'PSICOLOGO', 'TERAPIA', 'PLANO', 'CABELO', 'BARBEIRO', 'SALAO'],
  'ASSINATURAS': ['NETFLIX', 'SPOTIFY', 'YOUTUBE', 'AMAZON', 'PRIME', 'DISNEY', 'HBO', 'MAX', 'GLOBOPLAY', 'ICLOUD', 'ASSINATURA', 'CELULAR'],
  'LAZER & JOGOS': ['JOGO', 'STEAM', 'PLAYSTATION', 'XBOX', 'NINTENDO', 'CINEMA', 'SHOW', 'INGRESSO', 'TEATRO'],
  'COMPRAS': ['SHOPEE', 'SHEIN', 'ALIEXPRESS', 'ROUPA', 'TENIS', 'SAPATO', 'LOJA'],
  'VIAGENS & ROLÊS': ['VIAGEM', 'HOTEL', 'POUSADA', 'AIRBNB', 'PASSAGEM', 'PRAIA', 'ROLE', 'FESTA'],
  'PRESENTES': ['PRESENTE', 'ANIVERSARIO', 'NATAL'],
  'FAMÍLIA': ['MAE', 'PAI', 'IRMA', 'IRMAO', 'AVO', 'FAMILIA'],
  'TRABALHO & ESTUDO': ['CURSO', 'LIVRO', 'FACULDADE', 'ESCOLA', 'CONTADOR', 'CONTADORA', 'IMPOSTO', 'DAS', 'MEI'],
  'CIDADANIA & DOCUMENTOS': ['CARTORIO', 'DOCUMENTO', 'PASSAPORTE', 'DESPACHANTE', 'TAXA', 'MULTA'],
};
const R = {
  'PROJETOS': ['PROJETO', 'CLIENTE', 'FREELA', 'SERVICO'],
  'SALÁRIO': ['SALARIO', 'FERIAS', '13', 'ACERTO', 'FGTS', 'VALE'],
  'FAMÍLIA': ['MAE', 'PAI', 'FAMILIA'],
  'BENEFÍCIO': ['BENEFICIO', 'BOLSA', 'AUXILIO', 'SEGURO'],
  'RENDIMENTOS': ['RENDIMENTO', 'RENDIMENTOS', 'INVESTIMENTO', 'INVESTIMENTOS', 'CDB', 'POUPANCA', 'TESOURO', 'JUROS', 'DIVIDENDO'],
  'REEMBOLSO': ['REEMBOLSO', 'DEVOLUCAO', 'METADE', 'ESTORNO', 'PIX DE VOLTA'],
};
const lista = (o) => Object.entries(o).flatMap(([c, ps]) => ps.map((p) => ({ p, c })));
export const DIC_GASTO = lista(G);
export const DIC_GANHO = lista(R);

/** Estado novo (aparelho vazio). saldoInicial = quanto você já tinha guardado no mês de início, em centavos. */
export function dadosNovos(inicio) {
  return {
    app: 'financas', v: 1, migracoes: [],
    ajustes: { inicio, saldoInicial: 0 },
    cats: { gasto: [...CATS_GASTO], ganho: [...CATS_GANHO] },
    dic: { gasto: DIC_GASTO.map((x) => ({ ...x })), ganho: DIC_GANHO.map((x) => ({ ...x })) },
    lanc: [],
    banco: {},
  };
}
