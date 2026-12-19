// Teste do Google Drive com um GOOGLE SIMULADO (o Claude não consegue fazer login de verdade). Valores INVENTADOS.
// Rodar com o servidor ligado: python3 -m http.server 8080 ; node tools/teste-drive.js
// Dois "aparelhos" (celular e PC) com navegadores separados, falando com o mesmo Drive de mentira.
const { chromium } = require('playwright');
const BASE = 'http://localhost:8080/?d=2026-12-19';
let falhas = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) falhas++; };

/* o Drive de mentira: um arquivo só na pasta escondida */
const drive = { arquivo: null, mod: null, uploads: 0 };
const GIS = `window.google = { accounts: { oauth2: { initTokenClient: (cfg) => ({ callback: cfg.callback,
  requestAccessToken() { setTimeout(() => this.callback({ access_token: 'chave-de-mentira', expires_in: 3600 }), 20); } }) } } };`;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS' };
async function aparelho(b, nome) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'pt-BR' });
  const p = await ctx.newPage();
  p.erros = [];
  p.on('pageerror', (e) => p.erros.push(nome + ': ' + e));
  await ctx.route('https://accounts.google.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: GIS }));
  await ctx.route('https://www.googleapis.com/**', async (r) => {
    const req = r.request(), u = new URL(req.url());
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const json = (o) => r.fulfill({ status: 200, headers: { ...CORS, 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
    if (u.pathname === '/drive/v3/about') return json({ user: { emailAddress: 'teste@exemplo.com' } });
    if (u.pathname === '/drive/v3/files') return json({ files: drive.arquivo ? [{ id: 'arq1', modifiedTime: drive.mod }] : [] });
    if (u.pathname === '/drive/v3/files/arq1') return r.fulfill({ status: 200, headers: { ...CORS, 'Content-Type': 'application/json' }, body: drive.arquivo });
    if (u.pathname.startsWith('/upload/drive/v3/files')) {
      const b0 = /boundary=(\S+)/.exec(req.headers()['content-type'])[1];
      const partes = req.postData().split('--' + b0);
      drive.arquivo = partes[2].split('\r\n\r\n').slice(1).join('\r\n\r\n').trim();
      drive.mod = new Date().toISOString(); drive.uploads++;
      return json({ id: 'arq1' });
    }
    return r.fulfill({ status: 404, headers: CORS, body: '{}' });
  });
  return p;
}
const dados = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('financas:dados') || 'null'));
const nomes = (d) => (d?.lanc || []).map((l) => l.nome).sort().join(',');
async function lancar(p, nome, valor) {
  await p.goto(BASE + '#mes/2026-12');
  await p.waitForSelector('.lancar');
  await p.fill('.lancar [name="nome"]', nome);
  await p.fill('.lancar [name="valor"]', valor);
  await p.press('.lancar [name="valor"]', 'Enter');
  await p.waitForTimeout(300);
  if (await p.isVisible('.modal [data-act="fechar"]')) await p.click('.modal [data-act="fechar"]');
  await p.waitForTimeout(500);
}
async function sync(p) { await p.click('.top [data-act="drive-sync"]'); await p.waitForTimeout(900); }

(async () => {
  const b = await chromium.launch();
  console.log('1. celular: começa, lança e conecta → primeira cópia no Drive');
  const cel = await aparelho(b, 'celular');
  await cel.goto(BASE);
  await cel.click('button:has-text("COMEÇAR")');
  await lancar(cel, 'mercado', '100');
  await cel.goto(BASE + '#ajustes');
  await cel.fill('[data-form="drive-id"] [name="id"]', 'teste.apps.googleusercontent.com');
  await cel.click('[data-form="drive-id"] button[type="submit"]');
  await cel.click('.card [data-act="drive-sync"]');
  await cel.waitForTimeout(900);
  ok(drive.arquivo && JSON.parse(drive.arquivo).lanc.length === 1, 'o Drive recebeu os dados do celular');
  ok(await cel.isVisible('.top .selo.drive'), 'selo do Drive aparece no topo');

  console.log('2. PC vazio: cola o ID e BAIXA DO DRIVE');
  const pc = await aparelho(b, 'pc');
  await pc.goto(BASE);
  await pc.fill('.drive-bv [name="id"]', 'teste.apps.googleusercontent.com');
  await pc.click('.drive-bv button[type="submit"]');
  await pc.click('.drive-bv [data-act="drive-sync"]');
  await pc.waitForSelector('.lancar');
  ok(nomes(await dados(pc)) === 'MERCADO', 'PC baixou os dados do celular');

  console.log('3. só um lado mudou: vale esse lado');
  await lancar(pc, 'farmacia', '30');
  await sync(pc);
  await sync(cel);
  ok(nomes(await dados(cel)) === 'FARMACIA,MERCADO', 'mudança do PC chegou no celular');

  console.log('4. os dois mudaram: vale o mais novo, o outro vira cópia');
  await lancar(cel, 'padaria', '12');
  await lancar(pc, 'uber', '25'); /* o PC mudou por último */
  await sync(cel); /* celular sobe primeiro */
  await sync(pc); /* PC: os dois mudaram, o PC é mais novo → fica o do PC */
  ok(nomes(await dados(pc)) === 'FARMACIA,MERCADO,UBER', 'ficou a versão mais nova (a do PC)');
  ok(await pc.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('financas-bak:antes-nuvem'))), 'a versão do celular ficou guardada como cópia no PC');
  ok(JSON.parse(drive.arquivo).lanc.some((l) => l.nome === 'UBER'), 'o Drive ficou com a versão mais nova');

  console.log('5. aparelho com dados que nunca sincronizou: baixa da nuvem sem perguntar (e guarda cópia)');
  const outro = await aparelho(b, 'outro');
  await outro.goto(BASE);
  await outro.click('button:has-text("COMEÇAR")');
  await lancar(outro, 'coisa local', '5');
  await outro.goto(BASE + '#ajustes');
  await outro.fill('[data-form="drive-id"] [name="id"]', 'teste.apps.googleusercontent.com');
  await outro.click('[data-form="drive-id"] button[type="submit"]');
  await outro.click('.card [data-act="drive-sync"]');
  await outro.waitForTimeout(900);
  ok(nomes(await dados(outro)) === 'FARMACIA,MERCADO,UBER', 'baixou a nuvem (não subiu por cima)');
  ok(await outro.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('financas-bak:antes-drive'))), 'guardou cópia do que tinha antes');

  const erros = [...cel.erros, ...pc.erros, ...outro.erros];
  ok(!erros.length, 'nenhum erro no console' + (erros.length ? ': ' + erros.join(' | ') : ''));
  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO OK');
  process.exit(falhas ? 1 : 0);
})();
