# FINANCIFY — guia rápido para quem for mexer no código

App de controle financeiro pessoal, irmão do GAMIFY (mesmo dono, mesmo jeito de construir). Nome na tela: FINANCIFY
(antes FINANÇAS). As chaves internas continuam `financas` (`financas:dados`, `financas-ui:*`, `financas-bak:*`, `app: 'financas'`,
`financas-dados.json` no Drive): NÃO renomear, senão os dados salvos e o Drive do dono se perdem.
Substitui a planilha de Excel do dono (um bloco por mês, uma aba por ano). Visual igual ao GAMIFY, sem gamificação.

**Leia antes de tudo `LICOES_DO_GAMIFY.md`**: o que deu certo e errado no app irmão (estrutura, dados, Drive, testes, velocidade).

## Como o app é feito (decidido)
- HTML + CSS + JavaScript puro (módulos ES). Sem build, sem dependências, sem servidor.
- Funciona sem internet (service worker `sw.js` com lista de arquivos e versão `V` do cache).
- Dados no `localStorage`/IndexedDB do aparelho + sincronização com o Google Drive do dono
  (pode reaproveitar o jeito do GAMIFY: `drive.js` e `backup.js` de lá são do mesmo dono).
- Toda mudança de dados passa por um lugar só (`commit()`), com desfazer/refazer.
- Publicação: repositório PÚBLICO `Flaviogcmll/FINANCIFY` (era `financas`) + GitHub Pages em https://flaviogcmll.github.io/FINANCIFY/ (a `main` é o app no ar).

## Regras de trabalho (do dono)
1. Mostrar um PLANO antes de cada rodada e perguntar com alternativas de múltipla escolha.
2. Explicar tudo em português simples (o dono está aprendendo a programar). Responder item por item.
3. Trabalhar enxuto: sem subagentes à toa, testes focados.
4. Testar no celular (390 px, sem rolagem horizontal) e no PC (1366 px), sem erro no console.
5. No fim de cada resposta: o que mudou, o que NÃO foi testado, próximos passos.
6. Arte, fontes e sons: só original, CC0 ou CC-BY/OFL com crédito em `CREDITOS.txt`.
7. Arquivo novo usado pelo app → entra na lista do `sw.js` e a versão `V` do cache muda.
8. Branches: uma branch por rodada (`rodada-N-assunto`); a `main` é o app no ar e só recebe a rodada quando o dono diz "publica".

## Dados do dono (o mais importante)
- A planilha do dono, extratos, faturas, backups e números reais NUNCA entram no repositório,
  nem em exemplo, teste, comentário ou mensagem de commit. O `.gitignore` bloqueia planilhas, CSV, PDF e backups.
- Exemplos e testes usam valores INVENTADOS.
- Nada de dados pessoais do dono (nome, e-mail, bancos, contas) em arquivos do repositório.
- Ao REMOVER ou mudar um tipo de dado salvo, o dado antigo continua no aparelho do dono:
  crie migração idempotente (registrada numa lista de migrações feitas).
- Trocar TODOS os dados de uma vez (importar, restaurar, Drive): guarde antes uma cópia do estado atual.
- Dinheiro: guardar em CENTAVOS (número inteiro), nunca em número com vírgula (0,1 + 0,2 ≠ 0,3).

## Decisões do dono (rodada 1)
- Compra no crédito entra no MÊS DA FATURA (o app só marca C/D; não calcula fatura).
- Parcelado: lança uma vez com o valor da PARCELA e o nº de parcelas; o app cria uma linha por mês (`parc: {g, n, de}`).
- Categoria automática por palavra (dicionário `d.dic`); nome desconhecido → o app pergunta uma vez e aprende.
- TIPO do gasto: NECESSÁRIO / BESTEIRA / MULHER (`tipo: 'NEC'|'BES'|'MUL'`). Ganho não tem tipo.
- Saldo real do banco digitado no mês vale como a sobra do mês (igual à planilha) e mostra a diferença.
- Histórico da planilha: `tools/importar_planilha.py` gera o arquivo de importação FORA do repositório (rodada 2). Começo de mês digitado
  à mão = saldo do banco do mês anterior; todas as linhas do mês contam (a planilha pulava algumas); parcelas que faltam só nos meses
  futuros. Arquivo com `dicPlanilha: true` → ao importar, as palavras genéricas entram junto (`backup.js`). Conferir rodando o app.
- Consultor financeiro: regras fixas dentro do app, offline (rodada 4) + análise do Claude no chat quando o dono pedir.
- Publicação (rodada 4): repositório PÚBLICO + GitHub Pages em `https://flaviogcmll.github.io/FINANCIFY/` (mesmo endereço do GAMIFY: `flaviogcmll.github.io`).
- Rodada 3: METAS numa aba própria (11 da planilha, editáveis), calculadas com os ÚLTIMOS 12 MESES (`R.janela`);
  assinaturas sugeridas pelo histórico (mesmo nome em 3+ dos últimos 6 meses, até 1×/mês) com LANÇAR de um toque;
  A RECEBER numa lista única (aparece no mês do vencimento; atrasado aparece no mês de hoje; RECEBI = ganho);
  anotações do mês (`d.notas`). Metas de começo no repositório são GENÉRICAS (as do dono vêm no arquivo da planilha).
- Rodada 4: CONSULTOR = regras fixas no aparelho (`R.consultor`), cartão no topo do MÊS de hoje (3 avisos, recolhe) + lista em METAS;
  cada aviso desliga em AJUSTES (`d.ajustes.consultorOff`). Nenhuma janela pula ao abrir.
  DRIVE = igual ao GAMIFY (`drive.appdata`, arquivo `financas-dados.json`); usa o ID do GAMIFY se o do FINANÇAS estiver vazio
  (mesmo endereço → mesmo localStorage; chaves `gamify-ui:gclient`). Os dois mudaram: vale o `d.mod` mais novo e o outro vira
  cópia (`financas-bak:antes-nuvem-*` / `antes-drive-perdeu-*`). Aparelho novo/vazio: baixa sem perguntar.

- Rodada 5 (a cara do GAMIFY, sem gamificar): banner de topo por aba com o "lugar" e quem cuida dele (lore do GAMIFY):
  MÊS = FEIRA/EVE LÃ · ANO = FOLHINHA/ROSEMIA · METAS = REGRAS/MEGG · AJUSTES = CARTÓRIO/CAJULINA. O PRIMO é o consultor
  (pose pelo nível do aviso: ok 2 · info 1 · atenção 3 · grave 4 = nervoso soltando fumaça). Sons curtos ligados (🔊), música
  desligada (♫). Fundo transparente nas linhas (ganho verde, besteira laranja, mulher rosa), fitas adesivas, post-its (A RECEBER,
  ANOTAÇÕES), cartões que recolhem, seleção de vários (Shift/Ctrl+clique, segurar no celular), botão + no celular.
  Do estudo dos PDFs (pesquisa de gamificação e aulas de recompensa/autocontrole do dono, que têm marca d'água com dados
  pessoais: NUNCA copiar trechos): perdoar em vez de castigar (sem "você falhou"), "capítulo novo" no começo do mês
  (aviso `virada`), "dias de liberdade" no resumo (trazer a recompensa de poupar para perto), comemorar cada marco de meta.
  Artes e sons vêm do GAMIFY (mesmo dono): personagens = `assets/elenco` (NUNCA espelhar), topo = `assets/topo/<aba>-dia|noite.webp`.

## Mapa do código (`js/`)
- `app.js` — abre o app, rotas `#mes/AAAA-MM` · `#ano/AAAA` · `#ajustes`, cliques (`data-act` → `ACTIONS`), formulários (`data-form` → `FORMS`),
  `render()` (redesenha tudo e devolve o que estava digitado/foco/rolagem), tema dia/noite (`financas-ui:tema`, fora dos dados).
- `store.js` — `S.d` = todos os dados (chave `financas:dados`). `salvar()` grava 0,4 s depois. `trocarTudo()` = ÚNICA porta para trocar
  tudo (guarda `financas-bak:antes-*` antes). `copiaDoDia()` = `financas-bak:AAAA-MM-DD` (7 dias). `ui.get/set` = preferências de tela (`financas-ui:*`).
- `acoes.js` — porta da frente das ações (`js/acoes/`: nucleo → lancamentos → ajustes → metas, nessa ordem; cada um só importa dos de antes).
  `metas.js`: metas, assinaturas, a receber, anotações.
  `nucleo.js`: `commit(label, fn)`, desfazer/refazer, `MIGRACOES` (nome registrado em `d.migracoes`).
- `regras.js` — porta da frente das regras PURAS (`js/regras/`: base → busca → metas; metas = `CALCS`, `janela`, `avaliarMeta`,
  `assinaturasDoMes`, `sugestoesAssinatura`, `custoFixo`, `receberDoMes`; consultor = `consultor(d, hoje, off)`, `AVISOS`): `classificar` (palavra inteira; `PALAVRA*` = começo de palavra),
  `resumos` (todos os meses numa passada, cache por `S._epoch`), `resumoMes`, `resumoAno`, parcelas que ainda vêm; `buscar` (filtros da BUSCA).
- `views/` — `mes.js` (lançar, lista, resumo, banco, categorias, janelas de editar/categoria), `ano.js` (PAINEL + 12 meses em cartões ou TABELA
  `financas-ui:ano-vista`), `metas.js` (aba METAS + janela de editar), `extras.js` (cartões ASSINATURAS / A RECEBER / ANOTAÇÕES do MÊS e a lista de assinaturas dos AJUSTES),
  `ajustes.js` (+ boas-vindas e cartão do Drive), `busca.js` (janela da lupa ⌕ / Ctrl+K / "/"; filtros em `financas-ui:busca`;
  só redesenha os resultados quando os filtros mudam de verdade — senão o toque no resultado se perde).
- `drive.js` — Google Drive: `sincronizar()`, `sincronizarLogo()` (20 s depois de cada commit), `ligarDrive()` (ao abrir, ao sair/voltar,
  1º toque reconecta). Preferências em `financas-ui:g*` (ID, chave de 1 h, conta, último sync). `store.salvar()` grava `d.mod` (hora da mudança).
- `elenco.js` — personagens (`fig`, `FALAS`, `fala()` troca por dia e por toque, `ANFITRIAO` por aba, `POSE_AVISO`).
  `som.js` — `sfx('ganho'|'gasto'|'folha'|'sino'|'plim'|'roinc')`, `musica(aba)` (prefs `financas-ui:som` / `:musica`).
  `views/vitrine.js` — banner do topo (imagem por URL completa: dentro de variável do CSS o caminho relativo seria lido de `css/`).
- `ui.js` — janela (`openModal`, `escolher`, `ask`), avisos (`toast`), peças (`seg`, `barra`, `dobra` = cartão que recolhe `financas-ui:rec:<id>`). `util.js` — datas, meses, dinheiro (`parseValor`, `brl`), `norm`.
- `padrao.js` — categorias, tipos e dicionário GENÉRICO de começo (nada pessoal). `backup.js` — baixar/importar/restaurar.
- Outros dados: `metas[{id,nome,porque,calc,dir,marcos[4],valor?}]` (marcos na unidade do `CALCS[calc].un`: meses · % 0–100 · centavos · número),
  `assin[{id,nome,valor,cobra:'MENSAL'|'01'..'12',palavra,cat,pg,tipo}]`, `assinIgnorar[]`, `receber[{id,quem,valor,vence,recebido,lancId}]`, `notas{AAAA-MM}`.
- Formato do lançamento: `{ id, mes, lado:'gasto'|'ganho', nome, valor (centavos), pg:'C'|'D'|'', tipo, cat, data, nota, parc? }`.

## Rodar e testar
```bash
python3 -m http.server 8080
node tools/teste-regras.mjs                  # contas puras
node tools/teste-fumaca.js [pasta-das-fotos] # app inteiro no Playwright, 390 px e 1366 px, data congelada
node tools/teste-drive.js                    # Drive com Google SIMULADO (2 aparelhos, conflito, aparelho novo)
python3 -I tools/importar_planilha.py PLANILHA.xlsx SAIDA.json --hoje AAAA-MM-DD  # saída FORA do repositório
```
Abrir `http://localhost:8080` (data congelada: `?d=AAAA-MM-DD`). Checar sintaxe: `node --check js/arquivo.js`.
O service worker não liga em `localhost` (para não atrapalhar os testes).

## Versões
- 1.4 — a cara do GAMIFY: banners com personagens, PRIMO consultor, sons e música, fundo colorido nas linhas, fitas e post-its,
  cartões que recolhem, seleção de vários (`A.editarVarios`/`apagarVarios`), botão +, aviso "capítulo novo", "dias de liberdade", marco de meta com sininho.
- 1.3.1 — o nome na tela virou FINANCIFY (título, logo, ícone da tela inicial); chaves internas iguais.
- 1.3 — CONSULTOR (9 avisos, cartão no MÊS, lista em METAS, liga/desliga em AJUSTES), GOOGLE DRIVE (selo no topo, BAIXAR DO DRIVE na tela vazia); migração `m3-consultor`.
- 1.2 — aba METAS, assinaturas (sugestão pelo histórico + LANÇAR), A RECEBER, anotações do mês; migração `m2-metas-assin-receber`; o conversor traz as metas da planilha.
- 1.1 — importar a planilha (`tools/importar_planilha.py`), PAINEL e TABELA na tela ANO, BUSCA (⌕), "tentar de novo nos OUTROS" em AJUSTES.
- 1.0 — esqueleto (commit/desfazer/migrações/backup/offline), telas MÊS, ANO e AJUSTES, parcelas, categoria que aprende, conferência com o banco.

## Armadilhas (herdadas do GAMIFY)
- Comentário `//` no meio de uma linha comprida engole o resto: use `/* */`.
- Nunca `#000`/`#fff`/`black`/`white` no CSS: use variáveis de cor com significado.
- Nenhum ouvinte de `touchmove`/`wheel` que bloqueia a rolagem na página inteira.
