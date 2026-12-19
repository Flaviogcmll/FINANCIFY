// TELA AJUSTES: começo, aparência, categorias, dicionário, backup. E a tela de boas-vindas (aparelho vazio).
import { S, chavesBackup, lerBackup, ui } from '../store.js';
import { esc, brl, valorCampo, thisMonth, nomeMes, norm } from '../util.js';
import { seg } from '../ui.js';
import { assinAjustes, consultorAjustes } from './extras.js';
import { vitrine } from './vitrine.js';
import { somOn, musicaOn } from '../som.js';
import { clientId, driveOn, driveEstado } from '../drive.js';

export const VERSAO = '1.4';

function cats(lado, titulo) {
  const d = S.d;
  const uso = {};
  for (const l of d.lanc) if (l.lado === lado) uso[l.cat] = (uso[l.cat] || 0) + 1;
  return `<div class="catbox"><h3 class="sub ${lado === 'ganho' ? 'ganho' : ''}">${titulo}</h3>
    <div class="chips">${d.cats[lado].map((c) => `<span class="chip big">${esc(c)} <small>${uso[c] || 0}</small>${c !== 'OUTROS' ? `<button class="x" data-act="cat-del" data-lado="${lado}" data-cat="${esc(c)}" aria-label="apagar ${esc(c)}">×</button>` : ''}</span>`).join('')}</div>
    <form class="row" data-form="cat-add" data-lado="${lado}" autocomplete="off"><input class="inp grow" name="nome" placeholder="nova categoria" maxlength="30" aria-label="nova categoria de ${lado}"><button class="btn sm" type="submit">ADICIONAR</button></form>
  </div>`;
}

function dicionario() {
  const d = S.d, lado = ui.get('dic-lado', 'gasto'), busca = norm(ui.get('dic-busca', ''));
  const lista = d.dic[lado].filter((x) => !busca || norm(x.p).includes(busca) || norm(x.c).includes(busca));
  const porCat = {};
  for (const x of lista) (porCat[x.c] ||= []).push(x.p);
  return `<section class="card">
    <header class="card-h"><h2>DICIONÁRIO · ${d.dic.gasto.length + d.dic.ganho.length} PALAVRAS</h2></header>
    <p class="dica">Palavra dentro do nome → categoria. Ex.: "IFOOD PIZZA" tem IFOOD → COMIDA FORA.</p>
    <div class="row">
      <div class="seg mini" role="group">${['gasto', 'ganho'].map((l) => `<button class="${l === lado ? 'on' : ''}" data-act="dic-lado" data-v="${l}">${l === 'gasto' ? 'GASTOS' : 'GANHOS'}</button>`).join('')}</div>
      <input class="inp grow" data-ui-input="dic-busca" value="${esc(ui.get('dic-busca', ''))}" placeholder="procurar palavra" aria-label="procurar palavra">
    </div>
    <form class="row" data-form="palavra" data-lado="${lado}" autocomplete="off">
      <input class="inp grow" name="palavra" placeholder="palavra nova" maxlength="40" required aria-label="palavra nova">
      <select class="inp" name="cat" aria-label="categoria">${d.cats[lado].map((c) => `<option>${esc(c)}</option>`).join('')}</select>
      <button class="btn sm" type="submit">ENSINAR</button>
    </form>
    <div class="dic">${Object.entries(porCat).sort().map(([c, ps]) => `<div class="dic-cat"><b>${esc(c)}</b><div class="chips">${ps.sort().map((p) =>
      `<span class="chip">${esc(p)}<button class="x" data-act="pal-del" data-lado="${lado}" data-p="${esc(p)}" aria-label="apagar ${esc(p)}">×</button></span>`).join('')}</div></div>`).join('') || '<p class="vazio">Nenhuma palavra.</p>'}</div>
    <div class="actions"><button class="btn sm" data-act="reclass" data-modo="vazios">ARRUMAR OS SEM CATEGORIA</button><button class="btn sm" data-act="reclass" data-modo="outros">TENTAR DE NOVO NOS "OUTROS" · ${d.lanc.filter((l) => l.cat === 'OUTROS').length}</button></div>
  </section>`;
}

function driveCard() {
  const id = clientId(), on = driveOn(), st = driveEstado();
  const em = st.em ? new Date(st.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  return `<section class="card">
    <header class="card-h"><h2>☁ GOOGLE DRIVE</h2><span class="muted">${on ? 'conectado' + (em ? ' · última vez ' + em : '') : id ? 'pronto para entrar' : 'falta o ID de acesso'}</span></header>
    <p class="dica">Sincroniza celular e PC. O app só enxerga o próprio arquivo escondido no seu Drive.</p>
    <form class="row" data-form="drive-id" autocomplete="off"><input class="inp grow" name="id" value="${esc(id)}" placeholder="ID de acesso do Google (…apps.googleusercontent.com)" aria-label="ID de acesso do Google"><button class="btn sm" type="submit">SALVAR ID</button></form>
    <div class="actions left">
      <button class="btn pri" data-act="drive-sync" ${id ? '' : 'disabled'}>☁ ${on ? 'SINCRONIZAR AGORA' : 'ENTRAR E SINCRONIZAR'}</button>
      ${on ? '<button class="btn sm ghost" data-act="drive-sair">DESCONECTAR</button>' : ''}
    </div>
    ${st.estado === 'erro' ? `<p class="st ruim">${esc(st.erroMsg)}</p>` : ''}
    <p class="dica">Usa o mesmo ID do GAMIFY (se ele estiver neste navegador, já aparece aqui). Celular e PC mudaram juntos: fica a versão mais nova e a outra vai para as CÓPIAS AUTOMÁTICAS.</p>
  </section>`;
}

function backups() {
  const ks = chavesBackup().reverse();
  const nome = (k) => {
    const s = k.split(':')[1];
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `CÓPIA DO DIA ${s.slice(8, 10)}/${s.slice(5, 7)}`;
    const m = /^antes-(\w+)-(\d+)$/.exec(s);
    return m ? `ANTES DE ${m[1].toUpperCase()} (${new Date(+m[2]).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })})` : s;
  };
  return ks.map((k) => {
    const b = lerBackup(k);
    return `<li><span>${esc(nome(k))} <small class="muted">${b?.lanc?.length ?? '?'} lançamentos</small></span><button class="btn sm" data-act="restaurar" data-k="${esc(k)}">RESTAURAR</button></li>`;
  }).join('') || '<li class="muted">Nenhuma cópia ainda.</li>';
}

export function renderAjustes() {
  const d = S.d, a = d.ajustes;
  return `${vitrine('ajustes', '<div class="nav-per"><h1>AJUSTES</h1></div>', `FINANCIFY ${VERSAO} · ${d.lanc.length} lançamentos guardados`)}
  <div class="tela-aj">
  <div class="col-a">
    <form class="card" data-form="comeco" autocomplete="off">
      <header class="card-h"><h2>COMEÇO</h2></header>
      <p class="dica">O mês em que você começou a anotar e quanto já tinha guardado nele.</p>
      <div class="row">
        <label class="campo">MÊS DE INÍCIO <input class="inp" type="month" name="inicio" value="${a.inicio}" required></label>
        <label class="campo grow">JÁ TINHA GUARDADO <input class="inp" name="saldo" inputmode="decimal" value="${valorCampo(a.saldoInicial)}"></label>
      </div>
      <button class="btn sm" type="submit">SALVAR</button>
    </form>
    <section class="card">
      <header class="card-h"><h2>APARÊNCIA</h2></header>
      <div data-act-change="tema">${seg('tema', [{ v: 'auto', label: 'AUTOMÁTICO' }, { v: 'dia', label: '☀ DIA' }, { v: 'noite', label: '☾ NOITE' }], ui.get('tema', 'auto'))}</div>
      <p class="dica">Automático: dia das 6 h às 18 h.</p>
      <div class="actions left">
        <button class="btn sm ${somOn() ? 'on' : ''}" data-act="som-troca">${somOn() ? '🔊 SONS LIGADOS' : '🔇 SONS DESLIGADOS'}</button>
        <button class="btn sm ${musicaOn() ? 'on' : ''}" data-act="musica-troca">♫ MÚSICA ${musicaOn() ? 'LIGADA' : 'DESLIGADA'}</button>
      </div>
      <p class="dica">Sons curtos ao lançar, virar o mês e bater meta. Música: uma por aba (lofi, domínio público).</p>
    </section>
    <section class="card">
      <header class="card-h"><h2>CATEGORIAS</h2></header>
      ${cats('gasto', 'DE GASTO')}${cats('ganho', 'DE GANHO')}
      <p class="dica">Apagar uma categoria manda os lançamentos dela para OUTROS.</p>
    </section>
    ${driveCard()}
    <section class="card">
      <header class="card-h"><h2>BACKUP</h2></header>
      <p class="dica">Seus dados ficam só neste aparelho. Baixe um backup de vez em quando.</p>
      <div class="actions left">
        <button class="btn pri" data-act="baixar">BAIXAR BACKUP</button>
        <label class="btn">IMPORTAR BACKUP<input type="file" accept=".json,application/json" data-act-change="importar" hidden></label>
      </div>
      <h3 class="sub">CÓPIAS AUTOMÁTICAS NESTE APARELHO</h3>
      <ul class="baks">${backups()}</ul>
    </section>
  </div>
  <div class="col-b">
    ${assinAjustes()}
    ${consultorAjustes()}
    ${dicionario()}
    <section class="card">
      <header class="card-h"><h2>SOBRE</h2></header>
      <p class="dica">FINANCIFY ${VERSAO} · ${d.lanc.length} lançamentos desde ${esc(nomeMes(a.inicio))} · começou com ${brl(a.saldoInicial)}.</p>
      <p class="dica">Fonte dos títulos: Jersey 10 (SIL OFL 1.1). Créditos em CREDITOS.txt.</p>
      <div class="actions left"><button class="btn sm danger" data-act="apagar-tudo">APAGAR TUDO DESTE APARELHO</button></div>
    </section>
  </div>
  </div>`;
}

/** aparelho vazio: começar do zero ou importar um backup */
export function renderBoasVindas() {
  return `<div class="boas">
    <h1 class="logo-g">FINANCIFY</h1>
    <p class="muted">O caderninho do dinheiro: o mês, o ano e para onde foi cada real.</p>
    <form class="card" data-form="comecar" autocomplete="off">
      <header class="card-h"><h2>COMEÇAR</h2></header>
      <label class="campo">EM QUE MÊS VOCÊ COMEÇA A ANOTAR? <input class="inp" type="month" name="inicio" value="${thisMonth()}" required></label>
      <label class="campo">QUANTO VOCÊ JÁ TEM GUARDADO? <input class="inp" name="saldo" inputmode="decimal" placeholder="0,00"></label>
      <button class="btn pri cheio" type="submit">▸ COMEÇAR</button>
    </form>
    <div class="actions"><label class="btn">IMPORTAR BACKUP<input type="file" accept=".json,application/json" data-act-change="importar" hidden></label></div>
    <section class="card drive-bv">
      <p class="dica">Já usa o FINANCIFY em outro aparelho? Traga tudo do seu Google Drive:</p>
      <form class="row" data-form="drive-id" autocomplete="off"><input class="inp grow" name="id" value="${esc(clientId())}" placeholder="ID de acesso do Google" aria-label="ID de acesso do Google"><button class="btn sm" type="submit">SALVAR ID</button></form>
      <button class="btn cheio" data-act="drive-sync" ${clientId() ? '' : 'disabled'}>☁ BAIXAR DO DRIVE</button>
    </section>
  </div>`;
}
