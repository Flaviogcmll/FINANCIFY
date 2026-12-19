// Teste de fumaça (valores INVENTADOS). Rodar com o servidor ligado: python3 -m http.server 8080 ; node tools/teste-fumaca.js [pasta-das-fotos]
// Confere: nenhum erro no console, sem rolagem horizontal em 390 px e 1366 px, contas da sobra, parcelas, categoria que aprende, desfazer.
const { chromium } = require('playwright');
const BASE = 'http://localhost:8080/?d=2026-12-19';
const FOTOS = process.argv[2] || '';
let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
  const erros = [];
  p.on('pageerror', (e) => erros.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) erros.push(m.text()); });

  console.log('1. aparelho vazio → começar');
  await p.goto(BASE);
  await p.waitForSelector('[data-form="comecar"]');
  await p.fill('[name="inicio"]', '2026-11');
  await p.fill('[name="saldo"]', '1.000,00');
  await p.click('button:has-text("COMEÇAR")');
  await p.waitForSelector('[data-form="lancar"]');
  ok(await p.textContent('.nav-per h1') === 'DEZEMBRO 2026', 'abre no mês de hoje (data congelada)');

  console.log('2. lançar');
  const lancar = async (nome, valor, extra = {}) => {
    if (extra.ganho) await p.click('.lancar .l-ganho'); else await p.click('.lancar .l-gasto');
    if (extra.pg) await p.click(`.lancar input[name="pg"][value="${extra.pg}"] + span`);
    if (extra.tipo) await p.click(`.lancar input[name="tipo"][value="${extra.tipo}"] + span`);
    if (extra.parcelas) { if (!(await p.isVisible('.lancar [name="parcelas"]'))) await p.click('.mais > summary'); await p.fill('.lancar [name="parcelas"]', String(extra.parcelas)); }
    await p.fill('.lancar [name="nome"]', nome);
    await p.fill('.lancar [name="valor"]', valor);
    await p.press('.lancar [name="valor"]', 'Enter');
    await p.waitForTimeout(250);
  };
  await lancar('Projeto casa azul', '2.500,00', { ganho: true });
  await lancar('ifood pizza', '45,90', { pg: 'C', tipo: 'BES' });
  await lancar('mercado', '210', { pg: 'D', tipo: 'NEC' });
  await lancar('cadeira gamer', '150,00', { pg: 'C', tipo: 'BES', parcelas: 3 });
  ok(await p.isVisible('.modal [data-form="categoria"]'), 'nome desconhecido (cadeira gamer) → pergunta a categoria');
  await p.click('.modal button[value="COMPRAS"]');
  await p.waitForTimeout(250);
  await p.waitForTimeout(700); /* o app grava ~0,4 s depois da última mudança */
  const d = await p.evaluate(() => JSON.parse(localStorage.getItem('financas:dados')));
  ok(d.lanc.length === 6, `6 linhas (1 ganho + 2 gastos + 3 parcelas): ${d.lanc.length}`);
  ok(d.lanc.every((l) => Number.isInteger(l.valor)), 'valores guardados em centavos inteiros');
  ok(d.lanc.find((l) => l.nome === 'IFOOD PIZZA').cat === 'COMIDA FORA', 'IFOOD → COMIDA FORA sozinho');
  ok(d.lanc.filter((l) => l.parc).map((l) => l.mes).join() === '2026-12,2027-01,2027-02', 'parcelas em dez, jan e fev');
  ok(d.lanc.filter((l) => l.nome === 'CADEIRA GAMER').every((l) => l.cat === 'COMPRAS'), 'categoria escolhida vale para todas as parcelas');
  ok(d.dic.gasto.some((x) => x.p === 'CADEIRA' && x.c === 'COMPRAS'), 'aprendeu CADEIRA → COMPRAS');
  /* sobra: 1000 + 2500 − 45,90 − 210 − 150 = 3094,10 */
  const total = await p.textContent('.kv.total b');
  ok(total.includes('3.094,10'), `sobra pro mês que vem = R$ 3.094,10 (${total})`);
  ok((await p.textContent('.resumo')).includes('300,00'), 'parcelas que ainda vêm = R$ 300,00');

  console.log('3. conferir com o banco');
  await p.fill('[data-form="banco"] [name="saldo"]', '3.000,00');
  await p.click('[data-form="banco"] button[type="submit"]');
  await p.waitForTimeout(250);
  ok((await p.textContent('.banco .st')).includes('94,10'), 'avisa R$ 94,10 de gasto não anotado');

  console.log('4. desfazer');
  await p.click('[data-act="desfazer"]');
  await p.waitForTimeout(250);
  ok(!(await p.isVisible('.banco .st')), 'desfazer tirou o saldo do banco');

  console.log('5. editar e apagar');
  await p.click('.lanc-main:has-text("MERCADO")');
  await p.fill('.modal [name="valor"]', '200');
  await p.click('.modal button[type="submit"]');
  await p.waitForTimeout(250);
  ok((await p.textContent('.kv.total b')).includes('3.104,10'), 'editou mercado para 200 → sobra 3.104,10');

  console.log('6. assinaturas, a receber, anotações e metas');
  for (const m of ['2026-10', '2026-11', '2026-12']) {
    await p.goto(BASE + '#mes/' + m);
    await p.waitForSelector('.lancar');
    await lancar('academia', '99,00', { pg: 'C', tipo: 'NEC' });
  }
  await p.waitForSelector('[data-act="assin-sim"]');
  ok((await p.textContent('.assin')).includes('ACADEMIA'), 'academia em 3 meses → "parece assinatura?"');
  await p.click('[data-act="assin-sim"]');
  await p.click('.modal [data-form="assin"] button[type="submit"]');
  await p.waitForTimeout(300);
  ok((await p.textContent('.assin')).includes('✓') && !(await p.isVisible('[data-act="assin-sim"]')), 'virou assinatura e já aparece ✓ (lançada em dezembro)');
  await p.goto(BASE + '#ajustes');
  await p.click('[data-act="assin-editar"][data-id=""]');
  await p.fill('.modal [name="nome"]', 'streaming filmes');
  await p.fill('.modal [name="valor"]', '39,90');
  await p.click('.modal [data-form="assin"] button[type="submit"]');
  await p.goto(BASE + '#mes/2026-12');
  await p.waitForSelector('[data-act="assin-lancar"]');
  await p.click('[data-act="assin-lancar"]');
  await p.waitForTimeout(300);
  ok((await p.$$eval('.lanc-nome', (x) => x.map((e) => e.textContent).join())).includes('STREAMING FILMES'), 'LANÇAR assinatura cria o lançamento com um toque');
  await p.fill('[data-form="receber"] [name="quem"]', 'cliente verde');
  await p.fill('[data-form="receber"] [name="valor"]', '500');
  await p.click('[data-form="receber"] button[type="submit"]');
  await p.waitForSelector('[data-act="rec-ok"]');
  await p.click('[data-act="rec-ok"]');
  await p.waitForTimeout(300);
  ok((await p.textContent('.kv.ganho b')).includes('3.000,00'), 'RECEBI: entrou passa de 2.500 para 3.000');
  await p.fill('[data-nota="2026-12"]', 'mês de teste');
  await p.click('.nav-per h1');
  await p.waitForTimeout(700);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('financas:dados')).notas['2026-12'] === 'mês de teste'), 'anotação do mês salva sozinha');
  await p.goto(BASE + '#metas');
  await p.waitForSelector('.meta');
  ok((await p.$$('.meta')).length === 11, '11 metas de começo');
  ok((await p.textContent('.metas')).includes('HOJE'), 'metas mostram HOJE e a situação');
  await p.click('.meta [data-act="meta-editar"]');
  await p.fill('.modal [name="nome"]', 'reserva de teste');
  await p.click('.modal [data-form="meta"] button[type="submit"]');
  await p.waitForTimeout(300);
  ok((await p.textContent('.meta h2')) === 'RESERVA DE TESTE', 'editar meta');

  console.log('6b. cara do GAMIFY: banner, PRIMO, seleção, recolher, botão +');
  await p.goto(BASE + '#mes/2026-12');
  await p.waitForSelector('.vitrine');
  await p.waitForTimeout(300); /* o redesenho acontece no próximo quadro */
  ok(await p.isVisible('.vitrine .balao') && (await p.textContent('.vitrine .balao')).includes('EVE LÃ'), 'banner do MÊS com a EVE LÃ falando');
  ok(await p.isVisible('.consultor img.elenco[data-quem="primo"]'), 'PRIMO no cartão do consultor');
  const fala1 = await p.textContent('.vitrine .balao');
  await p.click('.vitrine img.elenco');
  ok((await p.textContent('.vitrine .balao')) !== fala1, 'tocar no personagem troca a fala');
  const bgGanho = await p.$eval('.lanc.ganho', (e) => getComputedStyle(e).backgroundColor);
  ok(bgGanho !== 'rgba(0, 0, 0, 0)', `linha de ganho com fundo verde transparente (${bgGanho})`);
  const botoes = await p.$$('.lanc.gasto .lanc-main');
  await botoes[0].click({ modifiers: ['Shift'] });
  await botoes[1].click({ modifiers: ['Shift'] });
  ok((await p.textContent('.selbar')).includes('2 selecionados'), 'Shift + clique seleciona 2 e mostra a barra');
  await p.click('.selbar [data-act="sel-tipo"]');
  await p.click('.modal button:has-text("MULHER")');
  await p.waitForTimeout(300);
  ok((await p.$$('.lanc.t-MUL')).length >= 2 && !(await p.$('.selbar')), 'TIPO de vários de uma vez (e a barra some)');
  await p.click('[data-act="desfazer"]');
  await p.click('details.resumo > summary');
  await p.waitForTimeout(200);
  ok(!(await p.isVisible('.resumo .kv.total')), 'cartão RESUMO recolhe com um toque no título');
  await p.click('details.resumo > summary');
  await p.click('.vit-tog');
  await p.waitForTimeout(200);
  ok(await p.isVisible('.vitrine.shut'), 'banner recolhe');
  await p.click('.vit-tog');
  await p.waitForTimeout(200);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.click('.fab');
  await p.waitForTimeout(600);
  ok(await p.evaluate(() => document.activeElement?.name === 'nome'), 'botão + do celular leva ao campo de lançar');
  await p.goto(BASE + '#metas');
  await p.waitForTimeout(300);
  ok((await p.textContent('.vitrine .balao')).includes('MEGG'), 'METAS com a MEGG DE FÁTIMA');
  await p.goto(BASE + '#ajustes');
  await p.waitForTimeout(300);
  ok((await p.textContent('.vitrine .balao')).includes('CAJULINA'), 'AJUSTES com a CAJULINA');
  await p.goto(BASE + '#ano/2026');
  await p.waitForTimeout(300);
  ok((await p.textContent('.vitrine .balao')).includes('ROSEMIA'), 'ANO com a ROSEMIA');

  console.log('7. telas em 390 px e 1366 px');
  for (const [w, h, n] of [[390, 844, 'cel'], [1366, 800, 'pc']]) {
    await p.setViewportSize({ width: w, height: h });
    for (const r of ['#mes/2026-12', '#mes/2027-01', '#ano/2026', '#ano/2027', '#metas', '#ajustes']) {
      await p.goto(BASE + r);
      await p.waitForSelector('#main .card, #main .tile');
      await p.waitForTimeout(200);
      const [sw, cw] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      ok(sw <= cw, `${n} ${r}: sem rolagem horizontal (${sw} ≤ ${cw})`);
      if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}_${r.replace(/[#/]/g, '_')}.png`, fullPage: true });
    }
    await p.goto(BASE + '#ano/2026');
    await p.click('[data-act="tema-troca"]');
    await p.waitForTimeout(300);
    const modo = await p.evaluate(() => document.documentElement.dataset.mode);
    if (FOTOS) await p.screenshot({ path: `${FOTOS}/${n}_tema-${modo}.png`, fullPage: true });
    await p.click('[data-act="tema-troca"]');
    await p.waitForTimeout(200);
  }
  console.log('8. busca e tabela do ano');
  await p.goto(BASE + '#ano/2026');
  await p.click('[data-act="busca"]');
  await p.fill('[data-busca] [name="texto"]', 'ifood');
  await p.waitForTimeout(400);
  ok((await p.textContent('.busca-tot')).startsWith('1 encontrado'), 'busca "ifood" acha 1');
  await p.selectOption('[data-busca] [name="ordem"]', 'maior');
  await p.fill('[data-busca] [name="texto"]', '');
  await p.waitForTimeout(400);
  ok((await p.textContent('.res-l .res-n')).includes('PROJETO CASA AZUL'), 'ordenar por maior valor');
  await p.fill('[data-busca] [name="texto"]', 'ifood');
  await p.waitForTimeout(400);
  await p.click('[data-act="busca-abrir"]');
  await p.waitForSelector('.modal [data-form="editar"]', { timeout: 3000 }).catch(() => {});
  ok(p.url().includes('#mes/2026-12') && (await p.inputValue('.modal [name="nome"]')) === 'IFOOD PIZZA', 'tocar no resultado abre o mês e o lançamento');
  await p.keyboard.press('Escape');
  await p.goto(BASE + '#ano/2026');
  await p.click('[data-act="ano-vista"][data-v="tabela"]');
  await p.waitForSelector('.tabela');
  for (const w of [390, 1366]) {
    await p.setViewportSize({ width: w, height: 800 });
    const [sw, cw] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    ok(sw <= cw, `tabela do ano em ${w} px: a página não rola para o lado (${sw} ≤ ${cw})`);
    if (FOTOS) await p.screenshot({ path: `${FOTOS}/tabela_${w}.png`, fullPage: true });
  }
  await p.click('[data-act="ano-vista"][data-v="cartoes"]');

  console.log('9. backup: baixar, cópia do dia, importar');
  await p.goto(BASE + '#ajustes');
  await p.reload();
  await p.waitForSelector('.baks');
  ok((await p.textContent('.baks')).includes('CÓPIA DO DIA 19/12'), 'abriu o app → cópia automática do dia');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="baixar"]')]);
  const arq = await dl.path();
  ok(/financas-backup-2026-12-19\.json$/.test(dl.suggestedFilename()), 'baixou financas-backup-2026-12-19.json');
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('financas:dados')); d.lanc = []; localStorage.setItem('financas:dados', JSON.stringify(d)); });
  await p.reload();
  await p.waitForSelector('.baks');
  await p.setInputFiles('[data-act-change="importar"]', arq);
  await p.waitForTimeout(500);
  const n = await p.evaluate(() => JSON.parse(localStorage.getItem('financas:dados')).lanc.length);
  ok(n === 11, `importou o backup de volta (${n} lançamentos)`);
  ok(await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('financas-bak:antes-importar'))), 'guardou uma cópia ANTES de importar');

  ok(erros.length === 0, 'nenhum erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO OK');
  process.exit(falhas ? 1 : 0);
})();
