"""Gera os ícones do app (arte original, pixel art 16x16 ampliada). Rodar: python3 tools/icones.py"""
from PIL import Image, ImageDraw

BG, BORDA, OURO, OURO2, BRILHO, TERRA = (243, 234, 220), (53, 35, 41), (216, 163, 74), (176, 118, 58), (246, 214, 140), (154, 87, 68)
# moeda com um cifrão; '.'=fundo 'b'=borda 'o'=ouro 's'=sombra 'h'=brilho 't'=cifrão
ARTE = [
    "................",
    ".....bbbbbb.....",
    "...bbhhhooobb...",
    "..bhhoootoooob..",
    "..bhootttttosb..",
    ".bhootootoooosb.",
    ".bhootootoooosb.",
    ".bhooottttooosb.",
    ".bhooooototoosb.",
    ".bhooooototoosb.",
    ".bhootttttooosb.",
    "..boooootoooob..",
    "..bsoooooooosb..",
    "...bbssssssbb...",
    ".....bbbbbb.....",
    "................",
]
COR = {'.': None, 'b': BORDA, 'o': OURO, 's': OURO2, 'h': BRILHO, 't': TERRA}

def icone(tam, margem):
    img = Image.new('RGB', (tam, tam), BG)
    area = tam - 2 * margem
    px = area // 16
    off = (tam - px * 16) // 2
    d = ImageDraw.Draw(img)
    for y, linha in enumerate(ARTE):
        for x, ch in enumerate(linha[:16]):
            c = COR.get(ch)
            if c:
                d.rectangle([off + x * px, off + y * px, off + (x + 1) * px - 1, off + (y + 1) * px - 1], fill=c)
    return img

icone(192, 8).save('assets/icon-192.png')
icone(512, 20).save('assets/icon-512.png')
icone(512, 90).save('assets/icon-maskable-512.png')
print('ok')
