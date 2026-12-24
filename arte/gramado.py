"""Desenha o estádio à noite, visto da lateral, com a mesma câmera usada por docs/campo.js.

O chão é o plano y = 0, em jardas. A câmera fica em (0, ALTO, 0) e olha para +z:
tela_x = MEIO_X + FOCO * x / z,  tela_y = HORIZONTE + FOCO * ALTO / z.
Uso: python arte/gramado.py
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

DOCS = Path(__file__).resolve().parents[1] / "docs"
FONTE = "/usr/share/texmf/fonts/opentype/public/tex-gyre/texgyrebonum-bold.otf"
L, A = 2400, 1350
HORIZONTE, FOCO, ALTO = 300, 2300, 13.0
PERTO, LONGE = 26.0, 79.0  # as duas laterais do campo, que tem 53 jardas de largura


def ruido(forma, escala, sorteio):
    pequeno = sorteio.random((max(2, int(forma[0] / escala)), max(2, int(forma[1] / escala))))
    im = Image.fromarray((pequeno * 255).astype(np.uint8)).resize((forma[1], forma[0]), Image.BICUBIC)
    return np.asarray(im, np.float32) / 255


def pintura():
    """Linhas, marcas e números do campo, vistos de cima: 1 jarda = 24 pixels."""
    e = 24
    im = Image.new("L", (140 * e, 54 * e), 0)
    d = ImageDraw.Draw(im)
    for j in range(-60, 61, 5):
        x = (j + 70) * e
        d.rectangle([x - 3, 0, x + 3, 53 * e], fill=255)
    for j in range(-60, 61):
        x = (j + 70) * e
        for y in (0.6, 20, 32.5, 51.8):
            d.rectangle([x - 2, y * e, x + 2, (y + 0.7) * e], fill=230)
    fonte = ImageFont.truetype(FONTE, int(5.4 * e))
    for j in range(-40, 41, 10):
        texto = str(50 - abs(j))
        for k, letra in enumerate(texto):
            d.text(((j + 70 + (-2.1 if k == 0 else 2.1)) * e, 45 * e), letra, font=fonte, fill=235, anchor="mm")
            d.text(((j + 70 + (-2.1 if k == 0 else 2.1)) * e, 8 * e), letra, font=fonte, fill=235, anchor="mm")
    d.rectangle([0, 0, 140 * e, 0.35 * e], fill=255)
    d.rectangle([0, 52.6 * e, 140 * e, 53 * e], fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255, e


def main():
    sorteio = np.random.default_rng(7)
    yy, xx = np.mgrid[0:A, 0:L].astype(np.float32)
    z = FOCO * ALTO / np.maximum(yy - HORIZONTE, 0.5)
    x = (xx - L / 2) * z / FOCO
    campo = (z >= PERTO - 6) & (z <= LONGE + 3)
    faixa = np.floor(x / 5).astype(int) % 2
    grama = np.where(faixa[..., None] == 0, [0.040, 0.094, 0.046], [0.052, 0.120, 0.056])
    fios = ruido((A, L), 2, sorteio) * 0.5 + ruido((A, L), 7, sorteio) * 0.5
    manchas = ruido((A, L), 160, sorteio)
    grama = grama * (0.66 + 0.5 * fios + 0.3 * manchas)[..., None]
    tinta, e = pintura()
    tx, ty = ((x + 70) * e).astype(int), ((LONGE - z) * e).astype(int)
    dentro = (tx >= 0) & (tx < tinta.shape[1]) & (ty >= 0) & (ty < tinta.shape[0])
    t = np.zeros((A, L), np.float32)
    t[dentro] = tinta[ty[dentro], tx[dentro]]
    t *= 0.5 + 0.35 * fios
    cor = grama * (1 - t[..., None]) + np.array([0.72, 0.71, 0.62]) * t[..., None]
    # luz dos refletores: forte no meio, some para os lados e para perto
    luz = 0.32 + 1.05 * np.exp(-((x / 34) ** 2) - ((z - 58) / 26) ** 2)
    cor = cor * luz[..., None]
    beira = np.clip((z - LONGE) / 3, 0, 1)[..., None]
    cor = cor * (1 - beira) + np.array([0.035, 0.03, 0.025]) * beira
    # arquibancada escura, com público que mal aparece
    fundo = np.array([0.020, 0.013, 0.010]) * np.ones((A, L, 1), np.float32)
    subida = np.clip((HORIZONTE + FOCO * ALTO / (LONGE + 3) - yy) / 420, 0, 1)
    pontos = (sorteio.random((A // 5, L // 5)) > 0.45) * sorteio.random((A // 5, L // 5))
    gente = np.asarray(Image.fromarray((pontos * 255).astype(np.uint8)).resize((L, A), Image.BICUBIC), np.float32) / 255
    degraus = 0.75 + 0.25 * np.sin(yy / 5.5)
    fundo = fundo + (gente * degraus * np.exp(-((subida - 0.12) / 0.22) ** 2))[..., None] * np.array([0.10, 0.062, 0.040])
    fundo += (np.exp(-(((xx - L / 2) / 900) ** 2) - (subida / 0.4) ** 2))[..., None] * np.array([0.05, 0.036, 0.022])
    # túnel de saída, no meio do fundo
    base = HORIZONTE + FOCO * ALTO / (LONGE + 3)
    dx, dy = np.abs(xx - L / 2) / 84, (base - yy) / 96
    moldura = (dx < 1.16) & (dy > -0.05) & (dy < 1.13)
    fundo = np.where(moldura[..., None], np.array([0.085, 0.052, 0.034]), fundo)
    vao = (dx < 1) & (dy > -0.05) & (dy < 1)
    # paredes que fogem para o fundo iluminado do corredor
    perto = np.maximum(dx, np.where(dy > 0.45, (dy - 0.45) / 0.55, (0.45 - dy) / 0.5))
    parede = 0.05 + 0.50 * np.clip(1 - perto, 0, 1) ** 1.3 + 0.16 * (dy < 0.45 - 0.5 * dx) * (1 - dx)
    dentro = np.where(perto < 0.40, 1.05, parede * (1 - 0.35 * (np.abs(perto - 0.66) < 0.02)))
    fundo = np.where(vao[..., None], np.array([0.70, 0.43, 0.19]) * dentro[..., None], fundo)
    cor = np.where((campo & (z < LONGE + 3))[..., None], cor, fundo)
    halo = np.exp(-(((xx - L / 2) / 210) ** 2) - ((yy - base + 15) / 90) ** 2)
    cor = cor + halo[..., None] * np.array([0.17, 0.10, 0.045])
    cor = np.clip(cor, 0, None)
    tom = np.clip(cor * (2.51 * cor + 0.03) / (cor * (2.43 * cor + 0.59) + 0.14), 0, 1) ** (1 / 2.2)
    im = Image.fromarray((tom * 255).astype(np.uint8))
    im.save(DOCS / "estadio.webp", quality=72, method=6)
    print(im.size, (DOCS / "estadio.webp").stat().st_size)


if __name__ == "__main__":
    main()
