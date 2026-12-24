"""Os números da página têm que sair dos arquivos da tese e bater com o texto dela."""

import json
import math
import re
import subprocess
import sys
from pathlib import Path

import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parents[1]
DOCS = RAIZ / "docs"
sys.path.insert(0, str(RAIZ / "dados"))
import extrair  # noqa: E402

DADOS = json.loads((DOCS / "dados.json").read_text())
HTML = (DOCS / "index.html").read_text()


def test_dados_da_pagina_sao_os_da_tese():
    assert extrair.montar() == DADOS


def test_numero_principal_e_o_do_texto_da_tese():
    # seção "Quem sai nos próximos anos": 52%, 75% e 74% no maior risco, no máximo 10% no menor
    assert [DADOS["saida"][p][4] for p in ("QB", "RB", "WR")] == [52, 75, 74]
    assert max(v[0] for v in DADOS["saida"].values()) == 10


@pytest.mark.parametrize("posicao", ["QB", "RB", "WR"])
def test_mais_risco_nunca_mostra_menos_saida(posicao):
    v = DADOS["saida"][posicao]
    assert len(v) == 5 and v == sorted(v) and 0 <= v[0] and v[4] <= 100


def test_saida_vem_da_contagem_de_jogadores():
    q = pd.read_csv(RAIZ / "dados/saida_por_grupo.csv")
    assert ((q.saidas / q.n - q.observada).abs() < 1e-9).all()
    assert set(q.w) == {1}


def no_node(expressao):
    """Roda o Cox da página, docs/cox.js, com os números de dados.json."""
    codigo = ("import {readFileSync} from 'fs'; import {criarCox, SINAIS} from './docs/cox.js';"
              "const D = JSON.parse(readFileSync('docs/dados.json')), cox = criarCox(D.cox);"
              f"console.log(JSON.stringify({expressao}))")
    r = subprocess.run(["node", "--input-type=module", "-e", codigo], cwd=RAIZ, capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


def efeito(posicao, nome, de, ate):
    c = DADOS["cox"][posicao][nome]
    return math.exp(c["beta"] * (ate - de) / c["dp"])


def test_cox_e_o_da_tese():
    s = pd.read_csv(RAIZ / "dados/sinais.csv").set_index(["posicao", "covariavel"])
    for p, sinais in DADOS["cox"].items():
        for nome, c in sinais.items():
            assert abs(math.exp(c["beta"]) - s.loc[(p, nome), "HR"]) < 1e-3
    # as leituras em unidades do texto da tese
    assert abs(efeito("RB", "games_missed", 6, 11.1) - 1.55) < 0.02
    assert abs(efeito("QB", "passer_rating", 85, 106) - 0.65) < 0.02
    assert abs(efeito("WR", "team_targets_share", 0.20, 0.25) - 0.5) < 0.03
    assert abs(efeito("WR", "age", 25, 28) - 1.69) < 0.03


def test_pagina_faz_a_mesma_conta():
    # o mesmo jogador, pela página e pelo Python
    for d in DADOS["duelos"]:
        for j in d["par"]:
            if d["posicao"] == "QB":  # na página, a participação do lançador é estimada pela fatia de passes
                continue
            estado = json.dumps(j["valores"])
            fora = (f"- cox.peso('WR', SINAIS.WR[1], {j['idade']})" if d["posicao"] == "WR" else "")
            if d["posicao"] == "WR":
                estado = json.dumps({**j["valores"], "age": j["idade"]})
            assert abs(no_node(f"Math.log(cox.risco('{d['posicao']}', {estado})) {fora}") - sum(j["pesos"].values())) < 0.01


def test_media_vale_um_e_extremos_ficam_na_base():
    s = pd.read_csv(RAIZ / "dados/sinais.csv").set_index(["posicao", "covariavel"])
    sinais = no_node("SINAIS")
    for p, lista in sinais.items():
        assert abs(no_node(f"cox.risco('{p}', cox.media('{p}'))") - 1) < 0.005
        for x in lista:
            lim = s.loc[(p, x["nome"])]
            # a fatia de passes do lançador vai ao máximo possível; os outros ficam entre os percentis 5 e 95
            folga = 0.03 if x["nome"] == "team_pass_attempts_share" else x["passo"]
            assert min(x["de"], x["ate"]) >= lim.p5 - folga and max(x["de"], x["ate"]) <= lim.p95 + folga, (p, x["nome"])


def test_quem_perde_a_temporada_nao_concentra_a_bola():
    e = no_node("cox.mudar('RB', {...cox.media('RB'), team_rushing_yards_share: .6}, SINAIS.RB[0], 15)")
    assert e["games_missed"] == 15 and e["team_rushing_yards_share"] < 0.1
    e = no_node("cox.mudar('RB', {...cox.media('RB'), games_missed: 15}, SINAIS.RB[1], .6)")
    assert e["team_rushing_yards_share"] == 0.6 and e["games_missed"] <= 4


def test_nove_sinais_firmes():
    firmes = no_node("Object.values(SINAIS).flat().filter(s => s.firme).map(s => s.junto ? 2 : 1)")
    assert sum(firmes) == 9 and "Nove sinais apontam para o mesmo lado nos três" in HTML


def test_peso_ano_a_ano():
    soma = [a["soma"] for a in DADOS["anos"]]
    assert [a["ano"] for a in DADOS["anos"]] == list(range(1, 10)) and soma[0] == 0
    assert soma == sorted(soma)
    assert 9 <= soma[-1] / 8 <= 11  # a tese lê como cerca de 10 pontos por ano


def test_ordem_e_prazo():
    assert DADOS["c"] == {"QB": 0.709, "RB": 0.704, "WR": 0.704}
    erra = DADOS["erra_mais_de_um_ano"].values()
    assert 47 <= min(erra) and max(erra) <= 63
    assert "mais de um ano em 5 ou 6 de cada 10" in HTML


def test_lancador_quase_sem_passes():
    # participação = 0,369 * fatia + 0,633, a reta da base acima de 7% dos passes
    c = DADOS["cox"]["QB"]
    f, o = c["team_pass_attempts_share"], c["offense_pct"]
    w = (f["beta"] / f["dp"] + 0.369 * o["beta"] / o["dp"]) * (0.07 - f["media"])
    assert abs(no_node("cox.peso('QB', SINAIS.QB[0], .07)") - w) < 0.01


def test_perfis_sao_medianas_da_base_e_ficam_na_escala():
    q = pd.read_csv(RAIZ / "dados/perfis.csv")
    assert (q.temporadas > 150).all()
    assert {p: (v["reserva"]["sairam"], v["titular"]["sairam"]) for p, v in DADOS["perfis"].items()} == {
        "QB": (24, 3), "RB": (40, 6), "WR": (40, 1)}
    r = no_node("Object.fromEntries(Object.entries(D.perfis).map(([p, g]) => [p, Object.fromEntries("
                "Object.entries(g).map(([n, v]) => [n, cox.risco(p, cox.perfil(p, v))]))]))")
    for p in r:
        assert 0.05 < r[p]["titular"] < 0.4 and 2 < r[p]["reserva"] < 7, (p, r[p])


def test_so_nfl():
    for arquivo in [*DOCS.glob("*.js"), *DOCS.glob("*.html"), *DOCS.glob("*.css"), RAIZ / "README.md"]:
        assert not re.search(r"cliente|cancelamento|churn|customer", arquivo.read_text(), re.I), arquivo.name


def test_duelos():
    acertos = []
    for d in DADOS["duelos"]:
        a, b = d["par"]
        fim = [j["ultima"] or 9999 for j in (a, b)]
        assert fim[0] != fim[1]
        for j in (a, b):
            assert j["ultima"] is None or d["temporada"] <= j["ultima"] <= 2023
        soma = [sum(j["pesos"].values()) for j in (a, b)]
        assert (soma[0] > soma[1]) == (a["risco"] > b["risco"])  # o que se vê aponta para onde o modelo apostou
        acertos.append((a["risco"] > b["risco"]) == (fim[0] < fim[1]))
    nomes = [j["nome"] for d in DADOS["duelos"] for j in d["par"]]
    assert len(nomes) == len(set(nomes)) == 20
    assert sum(acertos) == 7 and acertos[:3] == [True, True, False]


def test_pagina_sem_pedido_para_fora_e_leve():
    for arquivo in [*DOCS.glob("*.js"), DOCS / "estilo.css"]:
        assert not re.search(r"https?://", arquivo.read_text()), arquivo.name
    assert not re.search(r'(src|href)="https?://[^"]+\.(js|css|woff2?|png|webp)"', HTML)
    fora = {"capa.png", "painel.png", "painel.gif"}
    assert sum(f.stat().st_size for f in DOCS.rglob("*") if f.is_file() and f.name not in fora) < 2_000_000


def test_descricao_usa_o_numero_da_tese():
    assert "75 em 100 corredores" in HTML and DADOS["saida"]["RB"][4] == 75
