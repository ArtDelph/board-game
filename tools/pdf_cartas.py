#!/usr/bin/env python
"""Le um PDF e corta cada carta em um PNG, sem gastar tokens de leitura.

Uso:
  python tools/pdf_cartas.py ARQUIVO.pdf SAIDA/ [opcoes]

Modos de corte:
  (padrao)      automatico: acha as cartas por espacos em branco entre elas.
  --grade LxC   grade fixa (ex.: --grade 2x4), com --margem em pixels.
  --nativas     extrai as imagens embutidas no PDF (resolucao original).

Opcoes uteis:
  --dpi 200         resolucao da renderizacao (padrao 200)
  --paginas 1-5,8   paginas (1 = primeira); padrao: todas
  --unicas          descarta cartas repetidas (comum em print-and-play)
  --texto           grava o texto do PDF que cai dentro de cada carta no indice
  --folha           gera folha-contato.jpg (miniaturas numeradas) para olhar tudo de uma vez
  --min-lado 120    ignora recortes menores que isso (px)
  --folga 12        espaco minimo em branco (px) que separa duas cartas
  --fundo 235       pixel mais claro que isso conta como fundo (0-255)

Saida: SAIDA/pNN-rRcC.png, SAIDA/indice.json e (opcional) SAIDA/folha-contato.jpg.
Dependencias: pymupdf, pillow, numpy.
"""
import argparse
import hashlib
import io
import json
import sys
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageDraw


def paginas_arg(txt, total):
    if not txt:
        return list(range(total))
    out = []
    for parte in txt.split(','):
        parte = parte.strip()
        if '-' in parte:
            a, b = parte.split('-')
            out += range(int(a) - 1, min(int(b), total))
        elif parte:
            out.append(int(parte) - 1)
    return [p for p in out if 0 <= p < total]


def renderizar(pagina, dpi):
    pix = pagina.get_pixmap(dpi=dpi, alpha=False)
    return Image.frombytes('RGB', (pix.width, pix.height), pix.samples)


def intervalos(vazio, folga):
    """Trechos [ini, fim) de False em `vazio` separados por runs de True com >= folga."""
    n = len(vazio)
    res, ini, i = [], None, 0
    while i < n:
        if not vazio[i]:
            if ini is None:
                ini = i
            i += 1
            continue
        j = i
        while j < n and vazio[j]:
            j += 1
        if ini is not None and (j - i >= folga or j == n):
            res.append((ini, i))
            ini = None
        i = j
    if ini is not None:
        res.append((ini, n))
    return res


def dividir(mask, x0, y0, folga, min_lado, nivel=0):
    """Divide a mascara recursivamente em linhas e colunas separadas por vazios."""
    if mask.size == 0 or nivel > 6:
        return []
    linhas = intervalos(~mask.any(axis=1), folga)
    if not linhas:
        return []
    if len(linhas) > 1 or nivel == 0:
        caixas = []
        for a, b in linhas:
            caixas += dividir_col(mask[a:b], x0, y0 + a, folga, min_lado, nivel)
        return caixas
    return dividir_col(mask, x0, y0, folga, min_lado, nivel)


def dividir_col(mask, x0, y0, folga, min_lado, nivel):
    cols = intervalos(~mask.any(axis=0), folga)
    if not cols:
        return []
    if len(cols) == 1:
        a, b = cols[0]
        sub = mask[:, a:b]
        linhas = np.where(sub.any(axis=1))[0]
        if not len(linhas):
            return []
        t, u = linhas[0], linhas[-1] + 1
        if len(intervalos(~sub.any(axis=1), folga)) > 1 and nivel < 6:
            return dividir(sub, x0 + a, y0, folga, min_lado, nivel + 1)
        if b - a >= min_lado and u - t >= min_lado:
            return [(x0 + a, y0 + t, x0 + b, y0 + u)]
        return []
    caixas = []
    for a, b in cols:
        caixas += dividir(mask[:, a:b], x0 + a, y0, folga, min_lado, nivel + 1)
    return caixas


def corte_auto(img, folga, min_lado, fundo):
    gray = np.asarray(img.convert('L'))
    mask = gray < fundo
    caixas = [tuple(int(v) for v in c) for c in dividir(mask, 0, 0, folga, min_lado)]
    return sorted(caixas, key=lambda c: (round(c[1] / max(min_lado, 1)), c[0]))


def corte_grade(img, lin, col, margem):
    w, h = img.size
    cw, ch = (w - 2 * margem) / col, (h - 2 * margem) / lin
    return [
        (r + 1, c + 1, (int(margem + c * cw), int(margem + r * ch), int(margem + (c + 1) * cw), int(margem + (r + 1) * ch)))
        for r in range(lin) for c in range(col)
    ]


def agrupar_linhas(caixas):
    """Atribui (linha, coluna) por proximidade de y."""
    if not caixas:
        return []
    alturas = sorted(c[3] - c[1] for c in caixas)
    tol = alturas[len(alturas) // 2] * 0.4
    caixas = sorted(caixas, key=lambda c: (c[1], c[0]))
    linhas, atual = [], [caixas[0]]
    for c in caixas[1:]:
        if abs(c[1] - atual[0][1]) <= tol:
            atual.append(c)
        else:
            linhas.append(atual)
            atual = [c]
    linhas.append(atual)
    res = []
    for r, lin in enumerate(linhas):
        for k, c in enumerate(sorted(lin, key=lambda c: c[0])):
            res.append((r + 1, k + 1, c))
    return res


def texto_na_caixa(pagina, caixa, dpi):
    esc = 72.0 / dpi
    ret = pymupdf.Rect(caixa[0] * esc, caixa[1] * esc, caixa[2] * esc, caixa[3] * esc)
    partes = []
    for b in pagina.get_text('blocks'):
        centro = pymupdf.Point((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
        if ret.contains(centro):
            t = ' '.join(b[4].split())
            if t:
                partes.append(t)
    return partes


def folha_contato(arquivos, destino, colunas=8, lado=150):
    if not arquivos:
        return
    linhas = (len(arquivos) + colunas - 1) // colunas
    folha = Image.new('RGB', (colunas * lado, linhas * (lado + 14)), 'white')
    d = ImageDraw.Draw(folha)
    for i, (nome, caminho) in enumerate(arquivos):
        im = Image.open(caminho).convert('RGB')
        im.thumbnail((lado - 4, lado - 4))
        x, y = (i % colunas) * lado, (i // colunas) * (lado + 14)
        folha.paste(im, (x + 2, y + 14))
        d.text((x + 3, y + 1), f'{i + 1} {nome[:20]}', fill='black')
    folha.save(destino, quality=82)


def main():
    ap = argparse.ArgumentParser(description='Corta cartas de um PDF em PNGs.')
    ap.add_argument('pdf')
    ap.add_argument('saida')
    ap.add_argument('--dpi', type=int, default=200)
    ap.add_argument('--paginas')
    ap.add_argument('--grade', help='LxC, ex. 2x4')
    ap.add_argument('--margem', type=int, default=0)
    ap.add_argument('--nativas', action='store_true')
    ap.add_argument('--unicas', action='store_true')
    ap.add_argument('--texto', action='store_true')
    ap.add_argument('--folha', action='store_true')
    ap.add_argument('--min-lado', type=int, default=120)
    ap.add_argument('--folga', type=int, default=12)
    ap.add_argument('--fundo', type=int, default=235)
    a = ap.parse_args()

    saida = Path(a.saida)
    saida.mkdir(parents=True, exist_ok=True)
    doc = pymupdf.open(a.pdf)
    indice, vistos, arquivos = [], {}, []

    for p in paginas_arg(a.paginas, len(doc)):
        pag = doc[p]
        if a.nativas:
            for k, info in enumerate(pag.get_images(full=True), 1):
                try:
                    dados = doc.extract_image(info[0])
                    im = Image.open(io.BytesIO(dados['image'])).convert('RGB')
                except Exception:
                    continue
                if min(im.size) < a.min_lado:
                    continue
                h = hashlib.md5(im.resize((16, 16)).tobytes()).hexdigest()
                if a.unicas and h in vistos:
                    vistos[h] += 1
                    continue
                vistos[h] = 1
                nome = f'p{p + 1:02d}-i{k}.png'
                im.save(saida / nome)
                arquivos.append((nome, saida / nome))
                indice.append({'arquivo': nome, 'pagina': p + 1, 'tamanho': list(im.size), 'hash': h})
            continue

        img = renderizar(pag, a.dpi)
        if a.grade:
            lin, col = (int(x) for x in a.grade.lower().split('x'))
            pos = corte_grade(img, lin, col, a.margem)
        else:
            pos = agrupar_linhas(corte_auto(img, a.folga, a.min_lado, a.fundo))

        for r, c, caixa in pos:
            im = img.crop(caixa)
            h = hashlib.md5(im.resize((16, 16)).tobytes()).hexdigest()
            if a.unicas and h in vistos:
                vistos[h] += 1
                continue
            vistos[h] = 1
            nome = f'p{p + 1:02d}-r{r}c{c}.png'
            im.save(saida / nome)
            arquivos.append((nome, saida / nome))
            item = {'arquivo': nome, 'pagina': p + 1, 'linha': r, 'coluna': c,
                    'caixa_px': list(caixa), 'tamanho': list(im.size), 'hash': h}
            if a.texto:
                item['texto'] = texto_na_caixa(pag, caixa, a.dpi)
            indice.append(item)

    if a.unicas:
        for item in indice:
            item['copias'] = vistos[item['hash']]
    (saida / 'indice.json').write_text(json.dumps(indice, ensure_ascii=False, indent=1), encoding='utf-8')
    if a.folha:
        folha_contato(arquivos, saida / 'folha-contato.jpg')
    print(f'{len(indice)} cartas em {saida}' + (' (+ folha-contato.jpg)' if a.folha else ''))


if __name__ == '__main__':
    sys.exit(main())
