"""Copia da tese só o que a página usa e escreve docs/dados.json.

Nenhum modelo é treinado aqui: os números saem dos arquivos de resultado do
repositório https://github.com/ArthurGoon/TCC_NFL.
Uso: python dados/extrair.py ../TCC_NFL
"""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

AQUI = Path(__file__).resolve().parent
DOCS = AQUI.parent / "docs"
PRINCIPAL = {"QB": "rsf", "RB": "cox", "WR": "cox"}  # modelo de maior C em cada posição
# (temporada, posição, jogador, jogador): pares sorteados por sortear.py e fixados aqui
DUELOS = json.loads((AQUI / "duelos.json").read_text()) if (AQUI / "duelos.json").exists() else []


def copiar(tese: Path):
    leitura = tese / "documentos/estudo_leitura_aplicada/resultados"
    q = pd.read_csv(leitura / "landmark_quintis.csv")
    q[q.w == 1].to_csv(AQUI / "saida_por_grupo.csv", index=False)
    dp = pd.read_csv(leitura / "dp_covariaveis.csv")
    dp = dp[dp.em_cox_final][["posicao", "covariavel", "media_crua", "dp_cru", "cox_HR_por_DP", "cox_HR_por_unidade"]]
    hr = pd.concat(pd.read_csv(tese / f"Inferência/Modelagem de COX/resultados/cox_hr_{p}.csv").assign(posicao=p)
                   for p in PRINCIPAL)
    hr = hr.rename(columns={"covariate": "covariavel"})
    dp.merge(hr[["posicao", "covariavel", "HR", "CI_lower", "CI_upper", "p_value"]]).to_csv(
        AQUI / "sinais.csv", index=False)
    pred = pd.read_csv(tese / "documentos/estudo_modelos_finais/resultados/pred_oof_walkforward_2018_2021.csv")
    pred = pred[pred.modelo == pred.posicao.map(PRINCIPAL)]
    retrato = pd.concat(pd.read_csv(tese / f"Inferência/Preparação Modelagem/resultados/df_cox_{p}.csv").assign(posicao=p)
                        for p in PRINCIPAL)
    colunas = ["age", "years_exp", "games_missed", "offense_pct"]
    pares = pred.drop(columns="years_exp").merge(
        retrato[["player_id", "season", "posicao", *colunas]],
        left_on=["player_id", "snapshot_season", "posicao"], right_on=["player_id", "season", "posicao"])
    pares = pares.rename(columns={"player_name": "jogador", "snapshot_season": "temporada",
                                  "residual_duration_model": "tempo", "residual_event": "saiu", "risk": "risco",
                                  "expected_years": "anos_previstos"})
    ordem = ["posicao", "temporada", "player_id", "jogador", "tempo", "saiu", "risco", "anos_previstos", "tau", *colunas]
    pares[ordem].to_csv(AQUI / "previsoes.csv", index=False, float_format="%.6g")


def c_harrell(g):
    """Fração dos pares comparáveis em que o maior risco é de quem sai antes."""
    t, e, r = g.tempo.to_numpy(), g.saiu.to_numpy(), g.risco.to_numpy()
    certos = pares = 0.0
    for i in np.flatnonzero(e):
        depois = (t > t[i]) | ((t == t[i]) & (e == 0))
        depois[i] = False
        pares += depois.sum()
        certos += (r[i] > r[depois]).sum() + 0.5 * (r[i] == r[depois]).sum()
    return certos / pares


def cartao(linha):
    fim = int(linha.temporada + round(linha.tempo))
    return {"nome": linha.jogador, "idade": int(linha.age), "anos": int(linha.years_exp) + 1,
            "fora": int(linha.games_missed), "campo": round(100 * linha.offense_pct),
            "ultima": fim if linha.saiu else None, "risco": float(f"{linha.risco:.4g}")}


def montar():
    q = pd.read_csv(AQUI / "saida_por_grupo.csv")
    saida = {p: [round(100 * v) for v in g.sort_values("quintil").observada] for p, g in q.groupby("posicao")}
    s = pd.read_csv(AQUI / "sinais.csv").set_index(["posicao", "covariavel"])
    alvos = s.loc[("WR", "team_targets_share")]  # efeito lido para 5 pontos percentuais
    sinais = {
        "RB": round(100 * (s.loc[("RB", "games_missed"), "HR"] - 1)),
        "QB": round(100 * (s.loc[("QB", "passer_rating"), "HR"] - 1)),
        "WR": round(100 * (alvos.HR ** (0.05 / alvos.dp_cru) - 1)),
    }
    pr = pd.read_csv(AQUI / "previsoes.csv")
    c = {p: round(g.groupby("temporada")[["tempo", "saiu", "risco"]].apply(c_harrell).mean().item(), 3)
         for p, g in pr.groupby("posicao")}
    erra = {p: round(100 * ((g.anos_previstos - np.minimum(g.tempo, g.tau)).abs() > 1).mean().item(), 1)
            for p, g in pr.groupby("posicao")}
    duelos = []
    for temporada, posicao, a, b in DUELOS:
        g = pr[(pr.temporada == temporada) & (pr.posicao == posicao)].set_index("jogador", drop=False)
        duelos.append({"temporada": temporada, "posicao": posicao, "par": [cartao(g.loc[a]), cartao(g.loc[b])]})
    return {"saida": saida, "sinais": sinais, "c": c, "erra_mais_de_um_ano": erra, "duelos": duelos}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        copiar(Path(sys.argv[1]))
    d = montar()
    (DOCS / "dados.json").write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    print({k: v for k, v in d.items() if k != "duelos"}, len(d["duelos"]), "duelos")
