"""Os números da página têm que sair dos arquivos da tese e bater com o texto dela."""

import json
import re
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
SINAIS = (DOCS / "sinais.js").read_text()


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


def test_efeitos_dos_sinais():
    assert DADOS["sinais"]["RB"] == 55 and DADOS["sinais"]["QB"] == -35
    assert abs(DADOS["sinais"]["WR"] + 50) <= 2  # a tese lê como "cerca de metade do risco"
    for trecho in ("55% maior", "35%\u00a0menor", "cerca de metade", "106", "25% dos passes do time em vez de 20%"):
        assert trecho in SINAIS

    s = pd.read_csv(RAIZ / "dados/sinais.csv").set_index(["posicao", "covariavel"]).loc[("QB", "passer_rating")]
    assert round(s.media_crua) == 85 and round(s.media_crua + 21) == 106  # a tese lê 21 pontos acima da média


def test_ordem_e_prazo():
    assert DADOS["c"] == {"QB": 0.709, "RB": 0.704, "WR": 0.704}
    erra = DADOS["erra_mais_de_um_ano"].values()
    assert 47 <= min(erra) and max(erra) <= 63
    assert "cinco ou seis erram por mais de um ano" in HTML


def test_duelos():
    acertos = []
    for d in DADOS["duelos"]:
        a, b = d["par"]
        fim = [j["ultima"] or 9999 for j in (a, b)]
        assert fim[0] != fim[1]
        for j in (a, b):
            assert j["ultima"] is None or d["temporada"] <= j["ultima"] <= 2023
            assert 0 <= j["fora"] <= 17 and 0 < j["campo"] <= 100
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
