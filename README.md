# Quem está perto de deixar a NFL?

[![CI](https://github.com/ArthurGoon/carreira-nfl/actions/workflows/ci.yml/badge.svg)](https://github.com/ArthurGoon/carreira-nfl/actions/workflows/ci.yml)

Dá para saber, pelo retrato de uma temporada, quais jogadores estão perto do fim da carreira?

[![A alça anda pela costura da bola, do menor ao maior risco, e os jogadores perto de deixar a liga correm para o túnel: de 10 para 75 em cada 100 corredores](docs/painel.gif)](https://arthurgoon.github.io/carreira-nfl/)

### **[Abrir o campo e arrastar o risco](https://arthurgoon.github.io/carreira-nfl/)**

Arraste a alça pela costura da bola e veja quantos jogadores deixam o campo. Depois, descubra os sinais de cada posição e tente ganhar do modelo em duelos com jogadores reais.

## Resultado

- **O modelo separa quem está perto de sair.** No grupo de maior risco, 75 em cada 100 running backs jogam no máximo mais uma temporada. No de menor risco, são 10.
- **Ele acerta a ordem.** Em cada 100 pares comparáveis, acerta quem sai primeiro em cerca de 70 (C de Harrell entre 0,704 e 0,709). No cara ou coroa, seriam 50.
- **Ele não marca a data.** Em anos, a previsão erra por mais de um em 48% a 60% dos casos.

| Posição | Joga no máximo mais uma temporada: menor risco | maior risco | Não volta já na temporada seguinte: menor risco | maior risco |
|---|---:|---:|---:|---:|
| Quarterback (lança) | 0% | 52% | 0% | 45% |
| Running back (corre) | 10% | 75% | 1% | 52% |
| Wide receiver (recebe) | 7% | 74% | 2% | 50% |

O primeiro recorte soma quem não volta na temporada seguinte e quem joga essa temporada e não volta depois. É o que a página mostra.

## De onde vêm os números

São os resultados do meu trabalho de conclusão em Estatística na UFSCar, com dados de 2012 a 2024: **[tese, dados e código dos modelos](https://github.com/ArthurGoon/TCC_NFL)**. Esta página não treina nada. `dados/extrair.py` copia os arquivos de resultado da tese e os testes conferem cada número.

- **Grupos de risco:** os jogadores de cada temporada de 2020 a 2022 são divididos em cinco grupos de tamanho parecido, pelo risco que o modelo principal da posição lhes deu sem ter visto o que aconteceu depois. O modelo é Random Survival Forest no quarterback e Cox penalizado no running back e no wide receiver.
- **Sinais por posição:** razões de riscos do modelo de Cox, com os outros fatores iguais. São associações, não causas. São médias da carreira inteira. Um jogo conta como perdido por lesão, banco, corte ou falta de registro na base.
- **Duelos:** pares da mesma posição e temporada, de 2018 a 2021, sorteados até o modelo acertar 7 em 10, a taxa dele em todos os pares. O duelo de Philip Rivers, um erro discutido na tese, entrou de propósito, e a última temporada de quem saiu foi conferida fora da base.

É o mesmo tipo de modelo usado para prever cancelamento de clientes: quem está perto de sair, com base no que se sabe hoje.

## Como rodar

```bash
python -m http.server 8000 --directory docs
```

Para refazer os dados a partir de uma cópia da tese e rodar os testes:

```bash
pip install -r requirements.txt pytest
python dados/extrair.py ../TCC_NFL
python -m pytest testes
```

| Pasta | O que tem |
|---|---|
| `docs/` | A página: `campo.js` (cena do risco), `sinais.js`, `duelo.js`, `corredor.js` (figuras do fecho), `jogador.js` (o desenho dos jogadores) |
| `dados/` | O que foi copiado da tese e o sorteio dos duelos |
| `arte/` | O código que desenha a bola, o estádio e o couro |
| `testes/` | A conferência dos números |

**Ferramentas:** JavaScript sem biblioteca, canvas e Python (pandas, NumPy).

<details>
<summary>English summary</summary>

An interactive page about how close NFL players are to the end of their careers, based on my undergraduate thesis in Statistics (UFSCar, 2012 to 2024 data).

- In the highest-risk fifth, 75 of every 100 running backs play at most one more season, against 10 in the lowest-risk fifth. For quarterbacks it is 52 against 0, and for wide receivers 74 against 7.
- For any two comparable players, the model gets who leaves first right about 70% of the time (Harrell's C from 0.704 to 0.709).
- It ranks players better than it dates their exit: 48% to 60% of the predictions in years miss by more than one year.

It is the same kind of model used to predict customer churn.

</details>
