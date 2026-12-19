# FINANÇAS — guia rápido para quem for mexer no código

App de controle financeiro pessoal, irmão do GAMIFY (mesmo dono, mesmo jeito de construir).
Ainda não tem código: a 1ª rodada começa lendo a planilha do dono e mostrando um PLANO.

**Leia antes de tudo `LICOES_DO_GAMIFY.md`**: o que deu certo e errado no app irmão (estrutura, dados, Drive, testes, velocidade).

## Como o app é feito (decidido)
- HTML + CSS + JavaScript puro (módulos ES). Sem build, sem dependências, sem servidor.
- Funciona sem internet (service worker `sw.js` com lista de arquivos e versão `V` do cache).
- Dados no `localStorage`/IndexedDB do aparelho + sincronização com o Google Drive do dono
  (pode reaproveitar o jeito do GAMIFY: `drive.js` e `backup.js` de lá são do mesmo dono).
- Toda mudança de dados passa por um lugar só (`commit()`), com desfazer/refazer.
- Publicação: a decidir com o dono (o repositório é PRIVADO; GitHub Pages em repositório privado precisa de plano pago).

## Regras de trabalho (do dono)
1. Mostrar um PLANO antes de cada rodada e perguntar com alternativas de múltipla escolha.
2. Explicar tudo em português simples (o dono está aprendendo a programar). Responder item por item.
3. Trabalhar enxuto: sem subagentes à toa, testes focados.
4. Testar no celular (390 px, sem rolagem horizontal) e no PC (1366 px), sem erro no console.
5. No fim de cada resposta: o que mudou, o que NÃO foi testado, próximos passos.
6. Arte, fontes e sons: só original, CC0 ou CC-BY/OFL com crédito em `CREDITOS.txt`.
7. Arquivo novo usado pelo app → entra na lista do `sw.js` e a versão `V` do cache muda.
8. Branches: a decidir com o dono depois que existir uma versão no ar (até lá, direto na `main`).

## Dados do dono (o mais importante)
- A planilha do dono, extratos, faturas, backups e números reais NUNCA entram no repositório,
  nem em exemplo, teste, comentário ou mensagem de commit. O `.gitignore` bloqueia planilhas, CSV, PDF e backups.
- Exemplos e testes usam valores INVENTADOS.
- Nada de dados pessoais do dono (nome, e-mail, bancos, contas) em arquivos do repositório.
- Ao REMOVER ou mudar um tipo de dado salvo, o dado antigo continua no aparelho do dono:
  crie migração idempotente (registrada numa lista de migrações feitas).
- Trocar TODOS os dados de uma vez (importar, restaurar, Drive): guarde antes uma cópia do estado atual.
- Dinheiro: guardar em CENTAVOS (número inteiro), nunca em número com vírgula (0,1 + 0,2 ≠ 0,3).

## Rodar e testar
```bash
python3 -m http.server 8080
```
Abrir `http://localhost:8080`. Checar sintaxe: `node --check js/arquivo.js`.
Playwright já vem instalado no ambiente do Claude: abrir cada tela em 390 px e 1366 px e conferir
nenhum erro no console e `scrollWidth <= clientWidth`. Congelar a data nos testes.

## Armadilhas (herdadas do GAMIFY)
- Comentário `//` no meio de uma linha comprida engole o resto: use `/* */`.
- Nunca `#000`/`#fff`/`black`/`white` no CSS: use variáveis de cor com significado.
- Nenhum ouvinte de `touchmove`/`wheel` que bloqueia a rolagem na página inteira.
