"""Sorteia os dez duelos da página e grava dados/duelos.json.

Os pares têm a mesma posição e a mesma temporada, e só um deles sai primeiro.
O sorteio é refeito até o modelo acertar 7 dos 10, a taxa dele em todos os
pares. Um dos lançadores é sempre Philip Rivers em 2019, o erro discutido na tese.

A aposta do modelo de previsão tem que ir no mesmo sentido dos sinais que a página
mostra, para a pessoa ver o que pesou.

Quem deixa a liga em cada par sai de CONFERIDOS: a última temporada foi checada
fora da base, que às vezes perde o último ano de reservas com um ou dois jogos.
"""

import json
from pathlib import Path

import extrair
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
    "Julio Jones", "Randall Cobb", "Jarvis Landry", "T.Y. Hilton", "Ted Ginn",
}
# mortes, processos, casos de saúde, base em conflito (Hardy) e quem trocou de posição (Patterson)
FORA = {"Dwayne Haskins", "Henry Ruggs", "Antonio Brown", "Demaryius Thomas", "Alex Smith", "Taysom Hill",
        "Kareem Hunt", "Joe Mixon", "Deshaun Watson", "Tyreek Hill", "Robert Foster", "Ryan Shazier", "Josh Gordon",
        "Calvin Ridley", "Damar Hamlin", "Andrew Luck", "Doug Baldwin", "Jameis Winston", "Cody Latimer",
        "Justin Hardy", "Cordarrelle Patterson", "Rashee Rice", "Zay Jones", "Alvin Kamara", "Jordan Addison"}


def pares_validos(pr, modelo):
    """Todos os pares que podem virar duelo: a sai primeiro, b fica mais."""
    pr = pr[~pr.jogador.isin(FORA)].assign(
        soma=[sum(extrair.pesos_duelo(j, modelo).values()) for j in pr[~pr.jogador.isin(FORA)].itertuples()])
    colunas = ["posicao", "temporada", "jogador", "tempo", "saiu", "risco", "soma", "age", "games_missed"]
    m = pr[colunas].merge(pr[colunas], on=["posicao", "temporada"], suffixes=("_a", "_b"))
    conferido = m.jogador_a.isin(CONFERIDOS) & (m.saiu_a == 1) & ((m.saiu_b == 0) | m.jogador_b.isin(CONFERIDOS))
    diferentes = ((m.age_a - m.age_b).abs() >= 2) & ((m.games_missed_a - m.games_missed_b).abs() >= 2)
    claro = ((m.soma_a - m.soma_b).abs() > 0.3) & ((m.soma_a > m.soma_b) == (m.risco_a > m.risco_b))
    return m[conferido & diferentes & claro & (m.tempo_b > m.tempo_a)].assign(acerta=lambda x: x.risco_a > x.risco_b)


def sortear(validos, rng):
    pares, usados = [], set()
    for posicao, n in QUANTOS.items():
        for k in range(n):
            g = validos[(validos.posicao == posicao) & ~validos.jogador_a.isin(usados) & ~validos.jogador_b.isin(usados)]
            rivers = (g.jogador_a == "Philip Rivers") & (g.temporada == 2019)
            if posicao == "QB":
                g = g[rivers & ~g.acerta] if k == 0 else g[g.jogador_a != "Philip Rivers"]
            par = g.iloc[rng.integers(len(g))]
            usados |= {par.jogador_a, par.jogador_b}
            pares.append(par)
    return pares


def main():
    validos = pares_validos(pd.read_csv(AQUI / "previsoes.csv"), extrair.cox())
    for semente in range(2000):
        rng = np.random.default_rng(semente)
        pares = sortear(validos, rng)
        if sum(p.acerta for p in pares) == 7:
            break
    # os três primeiros: um corredor, um recebedor e o erro do Rivers
    ordem = [next(i for i, p in enumerate(pares) if p.posicao == q and p.acerta) for q in ("RB", "WR")] + [0]
    ordem += [int(i) for i in rng.permutation(10) if i not in ordem]
    saida = []
    for p in (pares[i] for i in ordem):
        nomes = [p.jogador_a, p.jogador_b] if rng.random() < 0.5 else [p.jogador_b, p.jogador_a]
        saida.append([int(p.temporada), p.posicao, *nomes])
    (AQUI / "duelos.json").write_text("[\n " + ",\n ".join(json.dumps(x, ensure_ascii=False) for x in saida) + "\n]\n")
    print("semente", semente, "pares possíveis", len(validos))


if __name__ == "__main__":
    main()
