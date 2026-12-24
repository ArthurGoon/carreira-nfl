"""Desenha a bola em primeiro plano, com os cinco pontos da costura.

Traçado de raios em numpy: a bola é um arco girado em torno do eixo x, o couro
tem relevo de grãos e cada ponto da costura é uma tira arredondada.
Uso: python arte/bola.py [largura]
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

DOCS = Path(__file__).resolve().parents[1] / "docs"
MEIO, RAIO = 5.5, 3.35  # metade do comprimento e raio da bola, em polegadas
ARCO = (MEIO**2 + RAIO**2) / (2 * RAIO)
PONTOS = np.array([-2.9, -1.45, 0.0, 1.45, 2.9])  # um ponto da costura por grupo de risco
INCLINA = np.radians(47)  # quanto a costura sobe em relação à câmera
CAMERA = np.array([0.0, 1.2, 26.0])


def perfil(x):
    return np.sqrt(np.maximum(ARCO**2 - np.clip(x, -MEIO, MEIO) ** 2, 0)) - (ARCO - RAIO)


def girar(p):
    """Leva o ponto para o sistema em que a costura fica em +z."""
    c, s = np.cos(INCLINA), np.sin(INCLINA)
    return p[..., 0], p[..., 1] * c - p[..., 2] * s, p[..., 1] * s + p[..., 2] * c


def distancias(p):
    x, y, z = girar(p)
    r = np.hypot(y, z)
    couro = (r - perfil(x)) * 0.86
    ang = np.arctan2(y, z)
    ao_lado = ang * np.maximum(r, 0.5)  # distância lateral até a costura, sobre o couro
    altura = r - perfil(x)
    couro = couro + 0.05 * np.exp(-((ao_lado / 0.05) ** 2)) * (np.abs(x) < 5.2)
    # cordão comprido, por baixo dos pontos
    dx = np.maximum(np.abs(x) - 3.35, 0)
    cordao = np.sqrt(dx**2 + (np.abs(ao_lado) - 0.0) ** 2 + ((altura - 0.05) * 1.3) ** 2) - 0.1
    # cada ponto: tira que nasce em um furo, sobe e entra no outro
    tira = np.full_like(x, 9.0)
    for c in PONTOS:
        a = np.abs(x - c)
        s = np.abs(ao_lado)
        arco = 0.15 - 0.03 * (s / 0.4) ** 2 - 1.9 * np.maximum(s - 0.36, 0) ** 2
        qx = np.maximum(a - 0.105, 0)
        qh = np.maximum(np.abs(altura - arco) - 0.012, 0)
        qs = np.maximum(s - 0.66, 0)
        tira = np.minimum(tira, np.sqrt(qx**2 + qh**2 + qs**2) - 0.065)
    return couro, np.minimum(cordao, tira) * 0.7


def cena(p):
    a, b = distancias(p)
    return np.minimum(a, b)


def celulas(u, v, semente=3):
    """Ruído celular: distância até o grão de couro mais próximo."""
    iu, iv = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64)
    melhor = np.full(u.shape, 9.0, np.float32)
    segundo = melhor.copy()
    for du in (-1, 0, 1):
        for dv in (-1, 0, 1):
            h = ((iu + du) * 374761393 + (iv + dv) * 668265263 + semente * 982451653) & 0x7FFFFFFF
            h = (h ^ (h >> 13)) * 1274126177 & 0x7FFFFFFF
            ju, jv = (h & 1023) / 1023, ((h >> 10) & 1023) / 1023
            d = np.hypot(iu + du + 0.15 + 0.7 * ju - u, iv + dv + 0.15 + 0.7 * jv - v)
            segundo = np.where(d < melhor, melhor, np.minimum(segundo, d))
            melhor = np.minimum(melhor, d)
    return melhor, segundo


def grao(x, lado):
    a, b = celulas(x * 14, lado * 14)
    borda = np.clip((b - a) / 0.32, 0, 1)
    return borda * borda * (3 - 2 * borda)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def faixa(largura, inicio, fim):
    """Traça as linhas de inicio a fim; em faixas, a memória fica baixa."""
    passo = 11.35 / largura  # polegadas por pixel no plano da bola
    xs = (np.arange(largura) + 0.5 - largura / 2) * passo
    ys = RAIO + 0.22 - (np.arange(inicio, fim) + 0.5) * passo
    altura = fim - inicio
    alvo = np.stack([*np.meshgrid(xs, ys), np.zeros((altura, largura))], -1).astype(np.float32)
    raio = unit(alvo - CAMERA).reshape(-1, 3).astype(np.float32)
    t = np.full(len(raio), CAMERA[2] - 4.2, np.float32)
    perto = np.full(len(raio), 9.0, np.float32)
    for _ in range(46):
        d = cena(CAMERA + raio * t[:, None])
        perto = np.minimum(perto, d)
        t = np.minimum(t + np.maximum(d, 0.0004), CAMERA[2] + 4)
    acerto = (perto < 0.012) & (np.abs((CAMERA + raio * t[:, None])[:, 0]) < MEIO - 0.05)
    p = (CAMERA + raio * t[:, None])[acerto].astype(np.float32)
    v = -raio[acerto]
    e = 0.012
    base = cena(p)
    n = unit(np.stack([cena(p + np.eye(3, dtype=np.float32)[i] * e) - base for i in range(3)], -1))
    couro, linha = distancias(p)
    eh_linha = linha < couro
    x, y, z = girar(p)
    lado = np.arctan2(y, z) * perfil(x)
    # relevo do couro e trama do cordão empurram a normal
    k = 0.01
    g0 = grao(x, lado)
    gx, gl = (grao(x + k, lado) - g0) / k, (grao(x, lado + k) - g0) / k
    c, s = np.cos(INCLINA), np.sin(INCLINA)
    r = np.maximum(np.hypot(y, z), 1e-6)
    ty, tz = z / r, -y / r
    tangente = np.stack([np.zeros_like(x), ty * c + tz * s, -ty * s + tz * c], -1)
    trama = np.cos(lado * 95) * 0.1 + np.cos((x * 90) + lado * 40) * 0.08
    n_couro = unit(n - 0.02 * (gx[:, None] * np.array([1.0, 0, 0]) + gl[:, None] * tangente))
    n_linha = unit(n + trama[:, None] * tangente)
    n = np.where(eh_linha[:, None], n_linha, n_couro)
    ruido = np.sin(x * 1.7 + 2) * np.sin(lado * 1.3) * 0.5 + 0.5
    cor = np.where(eh_linha[:, None], np.array([0.86, 0.79, 0.66]),
                   np.array([0.215, 0.066, 0.030]) * (0.62 + 0.42 * g0 + 0.12 * ruido)[:, None])
    # furos por onde a costura entra
    for q in PONTOS:
        furo = np.exp(-(((x - q) / 0.16) ** 2 + ((np.abs(lado) - 0.68) / 0.12) ** 2))
        cor = np.where(eh_linha[:, None], cor, cor * (1 - 0.8 * furo[:, None]))
    luz = np.zeros_like(cor)
    refletores = [((-7, 11, 5), (1.0, 0.92, 0.8), 1.65, True), ((8, 10, -5), (1.0, 0.95, 0.86), 1.9, False),
                  ((3, 2.5, 12), (1.0, 0.78, 0.58), 0.34, False)]
    for pos, tom, forca, sombra in refletores:
        w = unit(np.array(pos, np.float32) - p)
        nl = np.clip((n * w).sum(-1), 0, 1)
        if sombra:
            somb, tt = np.ones(len(p), np.float32), np.full(len(p), 0.03, np.float32)
            for _ in range(22):
                d = cena(p + n * 0.012 + w * tt[:, None])
                somb = np.minimum(somb, np.clip(9 * d / tt, 0, 1))
                tt += np.clip(d, 0.012, 0.25)
            nl = nl * (0.12 + 0.88 * somb)
        h = unit(w + v)
        dureza = np.where(eh_linha, 14, 38)
        brilho = np.clip((n * h).sum(-1), 0, 1) ** dureza * np.where(eh_linha, 0.05, 0.13) * (nl > 0)
        luz += (cor * nl[:, None] + brilho[:, None] * nl[:, None]) * np.array(tom) * forca
    oclui = np.clip(cena(p + n * 0.16) / 0.13, 0.25, 1)
    luz += cor * 0.1 * oclui[:, None]
    luz *= (0.55 + 0.45 * oclui)[:, None]
    tom = np.clip(luz * (2.51 * luz + 0.03) / (luz * (2.43 * luz + 0.59) + 0.14), 0, 1) ** (1 / 2.2)
    img = np.zeros((altura * largura, 4), np.float32)
    img[acerto, :3], img[acerto, 3] = tom, 1
    return (img.reshape(altura, largura, 4) * 255).astype(np.uint8)


def main(largura):
    altura, passo = int(largura * 0.5), 11.35 / largura
    cortes = [*range(0, altura, 110), altura]
    im = Image.fromarray(np.concatenate([faixa(largura, a, b) for a, b in zip(cortes, cortes[1:], strict=False)]))
    # posição de cada ponto da costura: x em fração da largura, y em fração de 0,34 da largura
    pontos = []
    for q in PONTOS:
        rr = perfil(np.array(q)) + 0.17
        mundo = np.array([q, rr * np.sin(INCLINA), rr * np.cos(INCLINA)])
        f = CAMERA[2] / (CAMERA[2] - mundo[2])
        sx, sy = mundo[0] * f, CAMERA[1] + (mundo[1] - CAMERA[1]) * f
        pontos.append([round(0.5 + sx / passo / largura, 4), round((RAIO + 0.22 - sy) / passo / (0.34 * largura), 4)])
    return im, pontos


if __name__ == "__main__":
    lado = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
    imagem, pontos = main(int(lado * 1.35))
    imagem = imagem.resize((lado, imagem.height * lado // imagem.width), Image.LANCZOS)
    imagem.save(DOCS / "bola.webp", quality=80, alpha_quality=90, method=6)
    print(imagem.size, (DOCS / "bola.webp").stat().st_size, json.dumps(pontos))
