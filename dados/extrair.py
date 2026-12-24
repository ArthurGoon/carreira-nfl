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
# o que cada cartão do duelo mostra, além da idade: os sinais da cena 2
DO_JOGADOR = ["games_missed", "depth_team", "observed_career_lag_ypc", "team_rushing_yards_share", "passer_rating",
              "team_pass_attempts_share", "offense_pct", "observed_career_lag_td_pct", "team_targets_share", "height"]
# os sinais que a página deixa mexer; os outros do Cox ficam na média da posição
SINAIS = {"QB": ["passer_rating", "team_pass_attempts_share", "offense_pct", "observed_career_lag_td_pct"],
          "RB": ["games_missed", "team_rushing_yards_share", "depth_team", "observed_career_lag_ypc"],
          "WR": ["team_targets_share", "age", "games_missed", "height"]}
# os dois jogadores que a cena 2 compara: a mediana de cada sinal entre as temporadas assim
PERFIS = {"QB": {"titular": "team_pass_attempts_share >= .9", "reserva": "team_pass_attempts_share <= .15"},
          "RB": {"titular": "depth_team == 1 and games_missed <= 1", "reserva": "depth_team >= 2 and games_missed >= 8"},
          "WR": {"titular": "team_targets_share >= .2 and games_missed <= 1",
                 "reserva": "team_targets_share <= .05 and games_missed >= 8"}}
PRINCIPAL = {"QB": "rsf", "RB": "cox", "WR": "cox"}  # modelo de maior C em cada posição
# (temporada, posição, jogador, jogador): pares sorteados por sortear.py e fixados aqui
DUELOS = json.loads((AQUI / "duelos.json").read_text()) if (AQUI / "duelos.json").exists() else []


def copiar(tese: Path):
    leitura = tese / "documentos/estudo_leitura_aplicada/resultados"
    q = pd.read_csv(leitura / "landmark_quintis.csv")
    q[q.w == 1].to_csv(AQUI / "saida_por_grupo.csv", index=False)
    nomes = ["posicao", "covariavel", "media_crua", "dp_escalonador", "cox_HR_por_unidade"]
    dp = pd.read_csv(leitura / "dp_covariaveis.csv")
    dp = dp[dp.em_cox_final][nomes].rename(columns={"dp_escalonador": "dp"})
    hr = pd.concat(pd.read_csv(tese / f"Inferência/Modelagem de COX/resultados/cox_hr_{p}.csv").assign(posicao=p)
                   for p in PRINCIPAL)
    hr = hr.rename(columns={"covariate": "covariavel"})
    sinais = dp.merge(hr[["posicao", "covariavel", "HR", "CI_lower", "CI_upper", "p_value"]])
    faixas = []
    for r in sinais.itertuples():
        cru = pd.read_csv(tese / f"Inferência/Preparação Modelagem/resultados/df_cox_{r.posicao}.csv")[r.covariavel]
        z = pd.read_csv(tese / f"Inferência/Modelagem de COX/resultados/schoenfeld_input_{r.posicao}.csv")[r.covariavel]
        # o Cox recebeu (valor - media) / dp; a média sai daqui porque inclui os faltantes preenchidos
        faixas.append([(cru - r.dp * z).median(), cru.quantile(0.05), cru.quantile(0.95)])
    perfis = []
    for p in PERFIS:
        cru = pd.read_csv(tese / f"Inferência/Preparação Modelagem/resultados/df_cox_{p}.csv")
        for perfil, regra in PERFIS[p].items():
            g = cru.query(regra)
            # quem saiu ao fim da temporada, até 2022: as duas últimas ainda não dizem quem saiu de vez
            fim = g[g.season <= 2022].event
            perfis += [[p, perfil, len(g), len(fim), int(fim.sum()), s, g[s].median()] for s in SINAIS[p]]
    pd.DataFrame(perfis, columns=["posicao", "perfil", "temporadas", "ate_2022", "sairam", "covariavel", "mediana"]).to_csv(
        AQUI / "perfis.csv", index=False)
    sinais[["media", "p5", "p95"]] = faixas
    sinais.to_csv(AQUI / "sinais.csv", index=False)
    aalen = tese / "Inferência/Modelagem de Aalen/resultados"
    soma = pd.read_csv(aalen / "aalen_cum_coefs_RB.csv")[["time", "games_missed"]]
    var = pd.read_csv(aalen / "aalen_robvar_cum_RB.csv")["games_missed"]
    soma.assign(variancia=var).rename(columns={"time": "ano", "games_missed": "soma"}).to_csv(
        AQUI / "anos.csv", index=False)
    pred = pd.read_csv(tese / "documentos/estudo_modelos_finais/resultados/pred_oof_walkforward_2018_2021.csv")
    pred = pred[pred.modelo == pred.posicao.map(PRINCIPAL)]
    retrato = pd.concat(pd.read_csv(tese / f"Inferência/Preparação Modelagem/resultados/df_cox_{p}.csv").assign(posicao=p)
                        for p in PRINCIPAL)
    vida = retrato.drop_duplicates("player_id")
    print("jogadores", len(vida), "de", retrato.season.min(), "a", retrato.season.max())
    q = retrato[retrato.posicao == "QB"]
    q = q[q.team_pass_attempts_share >= 0.07]  # o alcance do controle da página
    print("QB, participação = a * fatia de passes + b:",
          np.polyfit(q.team_pass_attempts_share, q.offense_pct, 1).round(3).tolist())
    for p, fatia in (("RB", "team_rushing_yards_share"), ("WR", "team_targets_share")):
        g = retrato[retrato.posicao == p]
        print(p, "p95 da fatia por jogos perdidos:", g.groupby("games_missed")[fatia].quantile(0.95).round(2).to_dict())
    colunas = ["age", "years_exp", *DO_JOGADOR]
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


def cox():
    """O modelo da cena 2: risco relativo = exp(soma de beta * (valor - media) / dp)."""
    s = pd.read_csv(AQUI / "sinais.csv")
    return {p: {r.covariavel: {"beta": round(float(np.log(r.HR)), 5), "media": round(r.media, 5), "dp": r.dp}
                for r in g.itertuples() if r.covariavel in SINAIS[p]} for p, g in s.groupby("posicao")}


def pesos(linha, modelo):
    """Quanto cada sinal move o log do risco de um jogador. Valor desconhecido fica na média."""
    w = {}
    for nome, c in modelo[linha.posicao].items():
        v = getattr(linha, nome)
        chave = "team_pass_attempts_share" if nome == "offense_pct" else nome  # as duas andam juntas no QB
        w[chave] = w.get(chave, 0) + (0 if pd.isna(v) else c["beta"] * (v - c["media"]) / c["dp"])
    return w


def pesos_duelo(linha, modelo):
    # no Cox, a idade é a de entrada na liga, e o modelo que aposta não a usa: ela fica só na ficha
    return {k: v for k, v in pesos(linha, modelo).items() if k != "age"}


def cartao(linha, modelo):
    fim = int(linha.temporada + round(linha.tempo))
    w = pesos_duelo(linha, modelo)
    valores = {k: None if pd.isna(getattr(linha, k)) else round(float(getattr(linha, k)), 4) for k in w}
    return {"nome": linha.jogador, "idade": int(linha.age), "anos": int(linha.years_exp) + 1, "valores": valores,
            "pesos": {k: round(v, 3) for k, v in w.items()},
            "ultima": fim if linha.saiu else None, "risco": float(f"{linha.risco:.4g}")}


def montar():
    q = pd.read_csv(AQUI / "saida_por_grupo.csv")
    saida = {p: [round(100 * v) for v in g.sort_values("quintil").observada] for p, g in q.groupby("posicao")}
    pr = pd.read_csv(AQUI / "previsoes.csv")
    c = {p: round(g.groupby("temporada")[["tempo", "saiu", "risco"]].apply(c_harrell).mean().item(), 3)
         for p, g in pr.groupby("posicao")}
    erra = {p: round(100 * ((g.anos_previstos - np.minimum(g.tempo, g.tau)).abs() > 1).mean().item(), 1)
            for p, g in pr.groupby("posicao")}
    modelo, duelos = cox(), []
    for temporada, posicao, a, b in DUELOS:
        g = pr[(pr.temporada == temporada) & (pr.posicao == posicao)].set_index("jogador", drop=False)
        duelos.append({"temporada": temporada, "posicao": posicao,
                       "par": [cartao(g.loc[a], modelo), cartao(g.loc[b], modelo)]})
    anos = pd.read_csv(AQUI / "anos.csv")
    faixa = 1.96 * np.sqrt(anos.variancia)
    aalen = [{"ano": int(a), "soma": round(100 * s, 1), "faixa": round(100 * f, 1)}
             for a, s, f in zip(anos.ano, anos.soma, faixa, strict=True)]
    perfis = {p: {n: h.set_index("covariavel").mediana.round(4).to_dict() for n, h in g.groupby("perfil")}
              for p, g in pd.read_csv(AQUI / "perfis.csv").groupby("posicao")}
    for (p, n), h in pd.read_csv(AQUI / "perfis.csv").groupby(["posicao", "perfil"]):
        perfis[p][n]["sairam"] = round(100 * (h.sairam / h.ate_2022).iloc[0].item())
    return {"saida": saida, "cox": modelo, "perfis": perfis, "anos": aalen, "c": c, "erra_mais_de_um_ano": erra,
            "duelos": duelos}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        copiar(Path(sys.argv[1]))
    d = montar()
    (DOCS / "dados.json").write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    print({k: v for k, v in d.items() if k != "duelos"}, len(d["duelos"]), "duelos")
