"""Sorteia os dez duelos da página e grava dados/duelos.json.

Os pares têm a mesma posição e a mesma temporada, e só um deles sai primeiro.
O sorteio é refeito até o modelo acertar 7 dos 10, a taxa dele em todos os
pares. O quarto lançador é sempre Philip Rivers em 2019, o erro discutido na tese.

Quem deixa a liga em cada par sai de CONFERIDOS: a última temporada foi checada
fora da base, que às vezes perde o último ano de reservas com um ou dois jogos.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

AQUI = Path(__file__).resolve().parent
QUANTOS = {"QB": 4, "RB": 3, "WR": 3}
CONFERIDOS = {
    "Drew Brees", "Ben Roethlisberger", "Eli Manning", "Ryan Fitzpatrick", "Matt Ryan", "Cam Newton", "Nick Foles",
    "Chad Henne", "Matt Schaub", "Blake Bortles", "Mike Glennon", "Philip Rivers",
    "Frank Gore", "Adrian Peterson", "Mark Ingram", "Todd Gurley", "David Johnson", "Devonta Freeman", "Carlos Hyde",
    "Latavius Murray", "Dion Lewis", "Jonathan Stewart", "Peyton Barber", "Sony Michel",
    "Larry Fitzgerald", "Julian Edelman", "Emmanuel Sanders", "Danny Amendola", "Jordy Nelson", "Golden Tate",
    "Julio Jones", "Randall Cobb", "Jarvis Landry", "T.Y. Hilton", "Ted Ginn", "Justin Hardy",
}
# mortes, processos e casos de saúde não viram jogo
FORA = {"Dwayne Haskins", "Henry Ruggs", "Antonio Brown", "Demaryius Thomas", "Alex Smith", "Taysom Hill",
        "Kareem Hunt", "Joe Mixon", "Deshaun Watson", "Tyreek Hill", "Robert Foster", "Ryan Shazier", "Josh Gordon",
        "Calvin Ridley", "Damar Hamlin", "Andrew Luck", "Doug Baldwin", "Jameis Winston", "Cody Latimer",
        "Rashee Rice", "Zay Jones", "Alvin Kamara", "Jordan Addison"}


def sortear(pr, rng):
    pares, usados = [], set(FORA)
    for posicao, n in QUANTOS.items():
        while n:
            g = pr[(pr.posicao == posicao) & (pr.temporada == rng.integers(2018, 2022))]
            a, b = (g.iloc[i] for i in rng.choice(len(g), 2, replace=False))
            if posicao == "QB" and n == 1:
                g = pr[(pr.posicao == "QB") & (pr.temporada == 2019)]
                a, b = g[g.jogador == "Philip Rivers"].iloc[0], g.iloc[rng.integers(len(g))]
            if a.tempo > b.tempo:
                a, b = b, a
            comparavel = a.jogador in CONFERIDOS and a.saiu and (not b.saiu or b.jogador in CONFERIDOS) and b.tempo > a.tempo
            diferentes = abs(a.age - b.age) >= 2 and abs(a.games_missed - b.games_missed) >= 2
            if not comparavel or not diferentes or a.jogador in usados or b.jogador in usados:
                continue
            usados |= {a.jogador, b.jogador}
            pares.append((a, b))
            n -= 1
    return pares


def main():
    pr = pd.read_csv(AQUI / "previsoes.csv")
    for semente in range(5000):
        rng = np.random.default_rng(semente)
        pares = sortear(pr, rng)
        acertos = [a.risco > b.risco for a, b in pares]
        if sum(acertos) == 7 and not acertos[3]:
            break
    # os três primeiros: um de cada posição, com o erro do Rivers por último
    ordem = [next(i for i in range(4, 7) if acertos[i]), next(i for i in range(7, 10) if acertos[i]), 3]
    ordem += [int(i) for i in rng.permutation(10) if i not in ordem]
    saida = []
    for i in ordem:
        a, b = pares[i]
        nomes = [a.jogador, b.jogador] if rng.random() < 0.5 else [b.jogador, a.jogador]
        saida.append([int(a.temporada), a.posicao, *nomes])
    (AQUI / "duelos.json").write_text("[\n " + ",\n ".join(json.dumps(x, ensure_ascii=False) for x in saida) + "\n]\n")
    print("semente", semente)


if __name__ == "__main__":
    main()
