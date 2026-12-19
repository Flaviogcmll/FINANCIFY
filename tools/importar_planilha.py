"""Converte a planilha de controle financeiro (uma aba por ano, um bloco de 11 colunas por mês) num arquivo
que o FINANÇAS importa em AJUSTES → IMPORTAR BACKUP.

    python3 -I tools/importar_planilha.py PLANILHA.xlsx SAIDA.json [--hoje AAAA-MM-DD]

O arquivo gerado tem DADOS PESSOAIS: nunca salve dentro do repositório (o .gitignore bloqueia *.xlsx e *-backup-*.json).
Precisa do openpyxl (já vem no ambiente do Claude).

Regras (decididas com o dono na rodada 2):
- Lê todas as linhas de cada mês, da linha 4 até o rótulo "SOBRA PRO MÊS QUE VEM" (conserta somas que pulavam linhas).
- O "saldo real no banco" digitado vira o saldo do banco do mês.
- Começo de mês digitado à mão (sem fórmula) vira o saldo do banco do mês ANTERIOR (foi copiado do banco).
- Parcelas "n/de" na coluna NOTAS viram um grupo. As parcelas que faltam são criadas só nos meses DEPOIS de hoje,
  e só se a compra não "parou" antes (parcela esperada num mês passado e não anotada = antecipou ou acabou).
- Dicionário da aba CONFIG (palavra → categoria) entra no lugar das palavras genéricas iguais.
"""
import json
import re
import sys
import unicodedata
import warnings
from datetime import date, datetime

import openpyxl

warnings.filterwarnings('ignore')

CATS_GASTO = ['CASA & MERCADO', 'COMIDA FORA', 'TRANSPORTE', 'SAÚDE & CUIDADOS', 'ASSINATURAS', 'LAZER & JOGOS', 'COMPRAS',
              'VIAGENS & ROLÊS', 'PRESENTES', 'FAMÍLIA', 'TRABALHO & ESTUDO', 'CIDADANIA & DOCUMENTOS', 'OUTROS']
CATS_GANHO = ['PROJETOS', 'SALÁRIO', 'FAMÍLIA', 'BENEFÍCIO', 'RENDIMENTOS', 'REEMBOLSO', 'OUTROS']
TIPO = {'NECESSÁRIO': 'NEC', 'NECESSARIO': 'NEC', 'BESTEIRA': 'BES', 'MULHER': 'MUL'}


def norm(s):
    s = unicodedata.normalize('NFD', str(s or ''))
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'\s+', ' ', s.upper()).strip()


def add_mes(m, n):
    y, mm = int(m[:4]), int(m[5:7]) - 1 + n
    return f'{y + mm // 12}-{mm % 12 + 1:02d}'


def centavos(v):
    return int(round(float(v) * 100))


def eh_numero(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def main(arq, saida, hoje):
    wb_f = openpyxl.load_workbook(arq)                 # fórmulas
    wb_v = openpyxl.load_workbook(arq, data_only=True)  # valores calculados
    anos = sorted(n for n in wb_v.sheetnames if re.fullmatch(r'\d{4}', n))
    lanc, banco, saldo_ini, inicio, avisos = [], {}, None, None, []
    uid = 0
    parcelas = []  # (lanc, n, de)

    for ano in anos:
        wv, wf = wb_v[ano], wb_f[ano]
        for i in range(12):
            mes = f'{ano}-{i + 1:02d}'
            c0 = 2 + 11 * i
            rot = {}
            for r in range(3, wv.max_row + 1):
                v = wv.cell(r, c0).value
                if isinstance(v, str):
                    rot.setdefault(v.strip(), r)
            fim = rot.get('SOBRA PRO MÊS QUE VEM')
            if not fim:
                continue
            linhas = []
            for r in range(4, fim):
                g = lambda k: wv.cell(r, c0 + k).value
                nome, ganho, gasto = g(1), g(2), g(3)
                if not nome or not (eh_numero(ganho) and ganho) and not (eh_numero(gasto) and gasto):
                    continue
                linhas.append(r)
                lado = 'ganho' if eh_numero(ganho) and ganho else 'gasto'
                valor = centavos(ganho if lado == 'ganho' else gasto)
                if valor <= 0:
                    continue
                cat = g(8) if isinstance(g(8), str) else ''
                cats = CATS_GANHO if lado == 'ganho' else CATS_GASTO
                if cat not in cats:
                    cat = ''
                notas = str(g(0) or '').strip()
                d = g(5)
                data = d.strftime('%Y-%m-%d') if isinstance(d, (datetime, date)) else ''
                uid += 1
                l = {'id': f'imp{uid}', 'mes': mes, 'lado': lado, 'nome': re.sub(r'\s+', ' ', str(nome)).strip().upper(), 'valor': valor,
                     'pg': ('C' if g(7) == 'C' else 'D') if lado == 'gasto' else '',
                     'tipo': TIPO.get(str(g(6) or '').strip().upper(), '') if lado == 'gasto' else '',
                     'cat': cat, 'data': data, 'nota': ''}
                m = re.fullmatch(r'(\d{1,2})\s*[/\\]\s*(\d{1,2})', notas)
                if m and lado == 'gasto' and 1 <= int(m.group(1)) <= int(m.group(2)) and int(m.group(2)) > 1:
                    parcelas.append((l, int(m.group(1)), int(m.group(2))))
                elif notas:
                    l['nota'] = notas
                lanc.append(l)
            ini_f = wf.cell(3, c0 + 4).value
            ini_v = wv.cell(3, c0 + 4).value
            if inicio is None and (linhas or eh_numero(ini_v)):
                inicio, saldo_ini = mes, centavos(ini_v or 0)
            elif eh_numero(ini_f) and inicio is not None and inicio != mes:
                banco[add_mes(mes, -1)] = centavos(ini_f)  # começo digitado à mão = saldo do banco do mês anterior
                avisos.append(f'{mes}: começo digitado à mão ({ini_f}) vira saldo do banco de {add_mes(mes, -1)}')
            b = wv.cell(rot['SALDO REAL NO BANCO'], c0 + 4).value if 'SALDO REAL NO BANCO' in rot else None
            if eh_numero(b) and mes not in banco:
                banco[mes] = centavos(b)

    # parcelas: agrupa pela compra (nome + total + mês da 1ª parcela)
    grupos = {}
    for l, n, de in parcelas:
        chave = (norm(l['nome']), de, add_mes(l['mes'], -(n - 1)))
        grupos.setdefault(chave, []).append((l, n, de))
    mes_hoje = hoje[:7]
    criadas, paradas = 0, []
    for k, (chave, itens) in enumerate(grupos.items()):
        g = f'pimp{k + 1}'
        for l, n, de in itens:
            l['parc'] = {'g': g, 'n': n, 'de': de}
        ult_l, ult_n, de = max(itens, key=lambda x: x[1])
        if ult_n >= de:
            continue
        prox = add_mes(ult_l['mes'], 1)
        if prox <= mes_hoje:
            paradas.append(f"{ult_l['nome']} {ult_n}/{de} ({ult_l['mes']})")
            continue
        for n in range(ult_n + 1, de + 1):
            uid += 1
            novo = {**ult_l, 'id': f'imp{uid}', 'mes': add_mes(ult_l['mes'], n - ult_n), 'data': '', 'parc': {'g': g, 'n': n, 'de': de}}
            lanc.append(novo)
            criadas += 1

    # dicionário da planilha
    cfg = wb_v['CONFIG'] if 'CONFIG' in wb_v.sheetnames else None
    dic = {'gasto': [], 'ganho': []}
    if cfg:
        for col_p, col_c, lado in (('P', 'Q', 'gasto'), ('S', 'T', 'ganho')):
            for r in range(4, cfg.max_row + 1):
                p, c = cfg[f'{col_p}{r}'].value, cfg[f'{col_c}{r}'].value
                if not p or not c:
                    continue
                p, c = norm(p), str(c).strip()
                cats = CATS_GANHO if lado == 'ganho' else CATS_GASTO
                if p and c in cats and not any(x['p'] == p for x in dic[lado]):
                    dic[lado].append({'p': p, 'c': c})
    # palavra que só aparece como PEDAÇO de palavra nos nomes (ex.: DEVOLU de DEVOLUÇÃO) vira "começo de palavra" (DEVOLU*)
    nomes = [' ' + re.sub(r'[^A-Z0-9& ]', ' ', norm(l['nome'])) + ' ' for l in lanc]
    for lado in dic:
        for x in dic[lado]:
            inteira = any(f" {x['p']} " in n for n in nomes)
            comeco = any(f" {x['p']}" in n for n in nomes)
            if not inteira and comeco:
                x['p'] += '*'

    metas = ler_metas(wb_f, wb_v)

    out = {'app': 'financas', 'v': 1, 'migracoes': [], 'ajustes': {'inicio': inicio, 'saldoInicial': saldo_ini or 0},
           'cats': {'gasto': CATS_GASTO, 'ganho': CATS_GANHO}, 'dic': dic, 'dicPlanilha': True,
           'lanc': lanc, 'banco': banco, 'metas': metas, 'assin': [], 'assinIgnorar': [], 'receber': [], 'notas': {}, 'importadoEm': datetime.now().isoformat(timespec='seconds')}
    with open(saida, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f'{len(metas)} metas da aba METAS')
    print(f'{len(lanc)} lançamentos ({criadas} parcelas futuras criadas) · início {inicio} · '
          f"{len(dic['gasto']) + len(dic['ganho'])} palavras · {len(banco)} saldos do banco")
    for a in avisos:
        print('  ·', a)
    for p in paradas:
        print('  · parcela que parou (não criei as próximas):', p)


# o que cada meta da aba METAS mede, pela fórmula da coluna HOJE (D)
QUAL = [('F$9', 'reserva', 'meses'), ('F$12', 'besteira', 'pct'), ('F$14', 'guardar', 'pct'), ('F$13', 'credito', 'pct'),
        ('X$6', 'fixo', 'pct'), ('X$4', 'projetos', 'brl'), ('X$5', 'familia', 'brl'), ('X$7', 'azul', 'n'), ('X$9', 'anotar', 'brl')]


def ler_metas(wb_f, wb_v):
    if 'METAS' not in wb_f.sheetnames:
        return None
    wf, wv = wb_f['METAS'], wb_v['METAS']
    metas = []
    for r in range(6, wf.max_row + 1):
        nome = wf.cell(r, 2).value
        if not nome or not str(nome).strip() or not wf.cell(r, 13).value:  # sem MAIOR/MENOR na coluna M = não é meta
            continue
        fd = str(wf.cell(r, 4).value or '')
        calc, un = next(((c, u) for k, c, u in QUAL if k in fd.replace('PAINEL!$', '')), ('manual', 'n'))
        marcos = []
        for c in range(5, 9):
            f, v = wf.cell(r, c).value, wv.cell(r, c).value
            m = re.search(r'\*\s*([\d.]+)\s*$', str(f)) if isinstance(f, str) else None
            if calc == 'reserva':
                x = float(m.group(1)) if m else 0
            elif un == 'pct':
                x = round(float(v or 0) * 100, 2)
            elif un == 'brl':
                x = centavos(v or 0)
            else:
                x = float(v or 0)
            marcos.append(x)
        if len(marcos) != 4:
            continue
        meta = {'id': f'mtp{r}', 'nome': re.sub(r'\s+', ' ', str(nome)).strip().upper(), 'porque': str(wf.cell(r, 3).value or '').strip(),
                'calc': calc, 'dir': 'MENOR' if str(wf.cell(r, 13).value).strip().upper() == 'MENOR' else 'MAIOR', 'marcos': marcos}
        if calc == 'manual':
            meta['valor'] = float(wv.cell(r, 4).value or 0)
        metas.append(meta)
    return metas or None


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    hoje = date.today().isoformat()
    if '--hoje' in sys.argv:
        hoje = sys.argv[sys.argv.index('--hoje') + 1]
        args = [a for a in args if a != hoje]
    if len(args) != 2:
        print(__doc__)
        sys.exit(1)
    main(args[0], args[1], hoje)
