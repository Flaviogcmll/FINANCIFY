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
    ajustes: { inicio, saldoInicial: 0, consultorOff: [] },
    cats: { gasto: [...CATS_GASTO], ganho: [...CATS_GANHO] },
    dic: { gasto: DIC_GASTO.map((x) => ({ ...x })), ganho: DIC_GANHO.map((x) => ({ ...x })) },
    lanc: [],
    banco: {},
    metas: metasPadrao(), assin: [], assinIgnorar: [], receber: [], notas: {},
  };
}

/* METAS de começo (números genéricos; cada um muda em METAS → EDITAR). Marcos na unidade da meta:
   meses de gasto · % (0 a 100) · centavos · número. dir 'MAIOR' = quanto mais, melhor; 'MENOR' = quanto menos, melhor. */
export const metasPadrao = () => [
  { id: 'mt-reserva3', nome: 'RESERVA DE EMERGÊNCIA · 3 MESES', porque: 'Um mês fraco não vira aperto.', calc: 'reserva', dir: 'MAIOR', marcos: [0.75, 1.5, 2.25, 3] },
  { id: 'mt-reserva6', nome: 'RESERVA DE INDEPENDÊNCIA · 6 MESES', porque: 'Liberdade para dizer não ao que não vale a pena.', calc: 'reserva', dir: 'MAIOR', marcos: [3.75, 4.5, 5.25, 6] },
  { id: 'mt-besteira', nome: 'BESTEIRA ATÉ 20% DO GASTO', porque: 'O dinheiro mais fácil de recuperar.', calc: 'besteira', dir: 'MENOR', marcos: [40, 33, 26, 20] },
  { id: 'mt-guardar', nome: 'GUARDAR 20% DO QUE ENTRA', porque: 'Uma fatia fixa de tudo que entra constrói patrimônio.', calc: 'guardar', dir: 'MAIOR', marcos: [5, 10, 15, 20] },
  { id: 'mt-credito', nome: 'CRÉDITO ATÉ 50% DO GASTO', porque: 'Menos cartão = menos salário do mês que vem já gasto.', calc: 'credito', dir: 'MENOR', marcos: [80, 70, 60, 50] },
  { id: 'mt-projetos', nome: 'O TRABALHO PAGA O MÊS', porque: 'A renda do trabalho sustenta a independência.', calc: 'projetosPct', dir: 'MAIOR', marcos: [50, 75, 100, 125] },
  { id: 'mt-familia', nome: 'ZERAR A AJUDA DA FAMÍLIA', porque: 'Independência de verdade começa quando essa linha zera.', calc: 'familiaPct', dir: 'MENOR', marcos: [20, 10, 5, 0] },
  { id: 'mt-fixo', nome: 'CUSTO FIXO ATÉ 30% DA RENDA DE PROJETOS', porque: 'Assinatura e conta fixa não podem comer o que o trabalho rende.', calc: 'fixo', dir: 'MENOR', marcos: [45, 40, 35, 30] },
  { id: 'mt-azul', nome: 'MESES NO AZUL', porque: 'Constância vale mais que um mês excelente.', calc: 'azul', dir: 'MAIOR', marcos: [6, 8, 10, 12] },
  { id: 'mt-anotar', nome: 'ANOTAR TUDO', porque: 'Gasto sem anotar é o vazamento que nenhum gráfico mostra.', calc: 'anotar', dir: 'MENOR', marcos: [30000, 15000, 10000, 5000] },
  { id: 'mt-clientes', nome: 'CLIENTES CAPTADOS POR MIM NO ANO', porque: 'Captar sozinho = controlar preço e agenda.', calc: 'manual', dir: 'MAIOR', marcos: [1, 2, 3, 4], valor: 0 },
];
