"""Desenha o couro de perto, fundo das cenas 3 e 4. Uso: python arte/couro.py"""

import numpy as np
from bola import DOCS, grao
from PIL import Image

L, A = 1600, 1000


def main():
    yy, xx = np.mgrid[0 : A * 2, 0 : L * 2].astype(np.float32) / 2
    torto = 6 * np.sin(yy / 190) + 5 * np.sin(xx / 260 + 1)
    u, v = (xx + torto) / 150, (yy + torto) / 150
    g = grao(u, v)
    gy, gx = np.gradient(g)
    luz = np.clip(0.86 - 0.8 * gx - 1.2 * gy, 0.35, 1.45)
    foco = 0.32 + 0.75 * np.exp(-(((xx - 620) / 900) ** 2) - ((yy - 260) / 620) ** 2)
    cor = np.array([0.200, 0.058, 0.026]) * ((0.74 + 0.28 * g) * luz * foco)[..., None]
    tom = np.clip(cor * (2.51 * cor + 0.03) / (cor * (2.43 * cor + 0.59) + 0.14), 0, 1) ** (1 / 2.2)
    im = Image.fromarray((tom * 255).astype(np.uint8)).resize((L, A), Image.LANCZOS)
    im.save(DOCS / "couro.webp", quality=62, method=6)
    print((DOCS / "couro.webp").stat().st_size)


if __name__ == "__main__":
    main()
