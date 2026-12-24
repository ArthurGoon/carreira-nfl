"""Desenha o mesmo campo de arte/gramado.py visto de cima, para a câmera que sobe em docs/mundo.js.

1 jarda = 18 pixels. Vai de x = -75 a 75 (o comprimento) e de z = 12 a 84 (a largura, com as laterais em 26 e 79).
Uso: python arte/plano.py
"""

import numpy as np
from gramado import DOCS, LONGE, PERTO, ruido
from PIL import Image, ImageDraw, ImageFilter

E, X, Z0, Z1 = 18, 75, 12, 84


def main():
    sorteio = np.random.default_rng(3)
    L, A = 2 * X * E, (Z1 - Z0) * E
    yy, xx = np.mgrid[0:A, 0:L].astype(np.float32)
    x, z = xx / E - X, Z1 - yy / E
    im = Image.new("L", (L, A), 0)
    d = ImageDraw.Draw(im)
    cima, baixo = (Z1 - LONGE) * E, (Z1 - PERTO) * E
    for j in range(-50, 51, 5):
        meia = 5 if abs(j) == 50 else 2
        d.rectangle([(j + X) * E - meia, cima, (j + X) * E + meia, baixo], fill=255 if abs(j) == 50 else 215)
    for j in range(-50, 51):
        for y in (0.6, 20, 32.5, 51.8):
            d.rectangle([(j + X) * E - 1, cima + y * E, (j + X) * E + 1, cima + (y + 0.7) * E], fill=190)
    d.rectangle([(X - 60) * E, cima - 14, (X + 60) * E, cima], fill=235)
    d.rectangle([(X - 60) * E, baixo, (X + 60) * E, baixo + 14], fill=235)
    tinta = np.asarray(im.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
    faixa = np.floor(x / 5).astype(int) % 2
    cor = np.where(faixa[..., None] == 0, [0.040, 0.094, 0.046], [0.052, 0.120, 0.056])
    fios = ruido((A, L), 2, sorteio) * 0.5 + ruido((A, L), 6, sorteio) * 0.5
    cor = cor * (0.66 + 0.5 * fios + 0.3 * ruido((A, L), 150, sorteio))[..., None]
    zona = (np.abs(x) > 50) & (np.abs(x) < 60) & (z > PERTO) & (z < LONGE)
    cor = np.where((zona & (x > 0))[..., None], np.array([0.17, 0.050, 0.020]) * (0.6 + 0.6 * fios)[..., None], cor)
    cor = np.where((zona & (x < 0))[..., None], cor * 0.55, cor)
    fora = (np.abs(x) >= 60) | (z <= PERTO) | (z >= LONGE)
    cor = np.where(fora[..., None], np.array([0.022, 0.034, 0.020]) * (0.6 + 0.6 * fios)[..., None], cor)
    t = (tinta * (0.42 + 0.35 * fios))[..., None]
    cor = cor * (1 - t) + np.array([0.72, 0.71, 0.62]) * t
    luz = 0.34 + 0.62 * np.exp(-((x / 52) ** 2) - ((z - 56) / 32) ** 2)
    cor = cor * luz[..., None]
    # a luz do túnel entra pela ponta direita, para onde vai o risco
    cor += np.exp(-(((x - 64) / 9) ** 2) - ((z - 50) / 17) ** 2)[..., None] * np.array([0.30, 0.17, 0.065])
    tom = np.clip(cor * (2.51 * cor + 0.03) / (cor * (2.43 * cor + 0.59) + 0.14), 0, 1) ** (1 / 2.2)
    im = Image.fromarray((tom * 255).astype(np.uint8))
    im.save(DOCS / "plano.webp", quality=70, method=6)
    print(im.size, (DOCS / "plano.webp").stat().st_size)


if __name__ == "__main__":
    main()
