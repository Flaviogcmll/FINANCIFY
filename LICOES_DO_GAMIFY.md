# Lições do GAMIFY (o app irmão)

O GAMIFY (repositório público `flaviogcmll/gamify`) é um app de tarefas gamificado do mesmo dono,
feito em 13 versões grandes. Este arquivo junta o que deu certo e o que deu errado lá, para este app
já nascer do jeito certo. Para LER o código de lá: peça ao Claude para adicionar o repositório
`flaviogcmll/gamify` à sessão (só leitura). Pode copiar e adaptar à vontade: o código é do mesmo dono.

## 1. Esqueleto que funcionou
```
index.html        uma página só
css/app.css       todo o visual, com variáveis de cor
js/app.js         rotas por #hash, cliques e formulários, render()
js/store.js       carregar/salvar; S = estado global
js/acoes/         tudo que MUDA dados (sempre via commit)
js/regras/        contas e regras: funções PURAS (recebem dados, devolvem resultado, não mudam nada)
js/views/         uma tela por arquivo
js/ui.js          janelas (openModal/ask), avisos (toast), peças repetidas
js/backup.js      cópia automática diária + restaurar
js/drive.js       sincronização com o Google Drive
sw.js             modo offline (lista de arquivos + versão V do cache)
```
- Cliques: `data-act="nome"` no HTML → `ACTIONS.nome(el)` num lugar só. Formulários: `data-form="nome"` → `FORMS.nome(dados)`.
- `render()` redesenha a tela inteira a partir do estado. Simples e sem bugs de tela velha.
  Cuidado: guardar e devolver o que estava digitado e a rolagem (no GAMIFY: `ADD_SEL`).
- Uma "porta da frente" (`actions.js`, `rules.js`) que reexporta os arquivos por assunto.
- NUNCA import circular: cada arquivo só importa dos que vêm antes numa ordem fixa.
- Arquivo grande demais (1500 linhas) ficou difícil de mexer: dividir por assunto desde o começo.

## 2. Dados (o coração)
- `commit(label, fn)`: toda mudança passa por ele → desfazer/refazer, salvar, avisos, recalcular. Nunca mudar `S` fora dele.
- `batch()`: várias mudanças num desfazer só.
- MIGRAÇÕES: dado salvo é para sempre. Mudou o formato? Migração idempotente (rodar 2x dá o mesmo),
  nome registrado em `core.migrations`, rodando no `startup()`. Trate valores antigos ao ler.
- Trocar TODOS os dados (importar, restaurar, Drive): função única que guarda ANTES uma cópia do atual
  (no GAMIFY: `restoreDocs()`), nunca sobrescrever direto.
- Backup automático diário no próprio aparelho (guarda alguns dias) + lembrete de baixar backup.
- Preferências de TELA (aberto/recolhido, aba escolhida) em chaves separadas (`app-ui:*`), fora do backup.
- Cache de totais: invalidar com um contador (`S._epoch++`) a cada commit.
- Reorganizar dados do dono: rodar o PRÓPRIO app (Playwright) sobre um backup dele e entregar um arquivo
  para importar. Nunca editar o JSON à mão.

## 3. Google Drive (sincronizar celular e PC)
- Pasta escondida do app no Drive (`appDataFolder`), login do Google no navegador, sem servidor.
- O ID do Google (client id) mora só no navegador: limpar o navegador apaga. Tela de aparelho vazio com
  "colar ID + BAIXAR DO DRIVE".
- Aparelho que nunca sincronizou ou vazio: BAIXA da nuvem sem perguntar (lição de uma perda de dados:
  um toque errado subiu o PC vazio por cima do Drive).
- Sincroniza ~20 s depois de cada mudança, ao esconder a aba e ao voltar. Selo fixo no topo com o estado
  (em dia · sincronizando · toque pra reconectar), não aviso que some.
- O Google só abre login depois de um toque do usuário: a sincronização automática não pode ficar presa esperando.
- Testes: Google simulado com rotas do Playwright (o Claude não consegue logar de verdade).

## 4. Tela e conforto
- Celular primeiro: 390 px sem rolagem horizontal; barra de abas embaixo no celular, em cima no PC.
- Cores com SIGNIFICADO fixo em variáveis (`--c-urg`, `--c-ok`, `--c-atencao`…), registradas num lugar.
  Cor nova só com significado novo. Nada de `#000`/`#fff` (o teste confere). Tema claro e escuro.
- Fontes, ícones, sons: só livres (OFL/CC0/CC-BY) com crédito em `CREDITOS.txt`. Números em fonte mono legível.
- Avisos (toast): um por vez, iguais viram ×N, fila curta; aviso importante tem tipo e não se perde.
- UMA PORTA SÓ ao abrir o app: no máximo uma janela sozinha; o resto vai pra uma caixinha 📬. Janelas
  pulando ao abrir irritaram muito o dono.
- Tudo que é automático pode ser desligado num lugar só (no GAMIFY: a ENGRENAGEM).
- Abrir/recolher cartões lembrado por chave; botão único de recolher/abrir a página.
- Peças do navegador (select, calendário, relógio, legenda do `title`) foram trocadas por peças do app
  (`nativos.js`), mantendo o campo original como dono do valor. Pode copiar.
- Arrastar: pointer events, tratar `pointercancel` e `blur`; o `render()` espera o soltar.
- Seleção de vários (Shift/Ctrl + clique; segurar no celular) + barra de ações; desfazer visível.
- Textos de ajuda: UMA linha. O dono pediu "mais enxuto" muitas vezes: começar pequeno.

## 5. Velocidade (aprendido apanhando)
- Nunca mudar variável CSS no `:root` durante rolagem/animação (recalcula a página inteira).
- Ouvintes de `touchmove`/`wheel` passivos, ou só no elemento que arrasta (senão a rolagem trava no celular).
- Ícones pixel: um `<path>` por cor, não um `<rect>` por pixel. Nada de `filter` em centenas de elementos.
- Animações só quando visíveis (`IntersectionObserver`), sem medir posição a cada quadro.
- Contas pesadas: uma passada só e lembrar o resultado no mesmo redesenho.

## 6. Testes do Claude
- `python3 -m http.server 8080` + Playwright (já instalado no ambiente).
- Teste de fumaça: carregar um backup de TESTE (valores inventados) no `localStorage`, abrir cada tela em
  390 px e 1366 px: nenhum erro no console, nenhum aviso de erro, `scrollWidth <= clientWidth`.
- CONGELAR A DATA nos testes (sem isso, vencimentos viram atrasados e o teste falha por motivo errado).
  Teste de vários dias: recarregar com `?d=AAAA-MM-DD` na URL.
- `node --check arquivo.js`; comentário `//` no meio de linha comprida engole o resto: use `/* */`.
- Ao apagar CSS: conferir chaves `{}` (uma `@media` sem fechar engoliu o arquivo) e classes montadas
  por pedaços no JS (`'mood-' + x`).

## 7. Processo com o dono
- Plano com alternativas de múltipla escolha antes; português simples; item por item.
- Fim de cada resposta: o que mudou, o que NÃO foi testado, próximos passos.
- Depois que estiver no ar: uma branch por rodada + Pull Request; o dono diz "publica".
- Uma linha no `CLAUDE.md` por versão (o que mudou e onde mora no código).
- Briefing completo PRIVADO (fora do repositório, `.gitignore`), atualizado e entregue ao dono a cada rodada.
- Pedidos do dono podem morar dentro do próprio app (no GAMIFY: o bloco APP); os feitos se riscam sozinhos.
- Arquivo novo usado pelo app → lista do `sw.js` + trocar a versão `V`.

## 8. Específico de finanças (ideias, decidir com o dono)
- Dinheiro em CENTAVOS (inteiro). Mostrar formatado só na tela (`Intl.NumberFormat('pt-BR')`).
- Datas como texto `AAAA-MM-DD` no fuso local (cuidado com `toISOString()`, que usa UTC e muda o dia à noite).
- Lançamentos com conta/cartão, categoria, recorrência e parcelas (parcela = um lançamento por mês ligado ao original).
- Cartão: dia de fechamento e de vencimento decidem em qual fatura cai a compra.
- Importar extrato (CSV/OFX) lido NO APARELHO, sem mandar para lugar nenhum.
- Gamificar como o GAMIFY? (metas, sequências, conquistas) e/ou conversar com o GAMIFY (a CARTEIRA de lá).
