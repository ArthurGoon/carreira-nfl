# Quem está perto de deixar a NFL?

[![CI](https://github.com/ArthurGoon/carreira-nfl/actions/workflows/ci.yml/badge.svg)](https://github.com/ArthurGoon/carreira-nfl/actions/workflows/ci.yml)

O que, numa temporada, acompanha o fim da carreira de um jogador? Meu trabalho de conclusão em Estatística mediu isso em 1.151 jogadores, de 2012 a 2024. Aqui o modelo roda no navegador e você mexe nele.

[![Cem corredores no campo: no maior risco, 75 correm para o túnel. A câmera sobe, e um jogador anda pelo campo conforme se compara um titular com um reserva que perdeu jogos](docs/painel.gif)](https://arthurgoon.github.io/carreira-nfl/)

### **[Abrir o campo e montar uma temporada](https://arthurgoon.github.io/carreira-nfl/)**

Monte a temporada de um jogador e veja o risco levá-lo pelo campo, na direção do túnel ou para longe dele. Depois, acompanhe esse peso ano a ano e tente ganhar do modelo em duelos com jogadores reais.

## Resultado

**O que pesa em cada posição.** Mudança no risco de sair, com os outros sinais iguais (modelo de Cox):

| Posição | Sinal em destaque | Efeito |
|---|---|---:|
| Running back (corre) | perder cerca de cinco jogos a mais na temporada | 55% mais risco |
| Quarterback (lança) | nota de passe de 106, contra 85 da média | 35% menos risco |
| Wide receiver (recebe) | ser alvo de 25% dos passes, em vez de 20% | metade do risco |

- **Três modelos, a mesma resposta.** Nove associações vão no mesmo sentido no Cox (peso médio), no Aalen (peso de cada ano) e no Cox-Aalen (os dois juntos), com os mesmos dados. São associações, não causas: parte dos sinais pode já refletir a saída.
- **Perder jogos pesa ao longo da carreira.** Entre os running backs, cerca de cinco jogos perdidos a mais acompanham, em média, 10 saídas a mais em cada 100 jogadores por ano, do 2º ao 9º. Em proporção do risco, o efeito enfraquece com a carreira.
- **O modelo acerta a ordem, não a data.** Em cada 100 pares comparáveis, aponta quem sai primeiro em cerca de 70 (C de Harrell entre 0,704 e 0,709); só com os anos de carreira, seriam de 56 a 62. Em anos, erra por mais de um em 48% a 60% dos casos.

**Quem está perto de sair.** Jogadores divididos em cinco grupos de risco:

| Posição | Joga no máximo mais uma temporada: menor risco | maior risco | Não volta já na temporada seguinte: menor risco | maior risco |
|---|---:|---:|---:|---:|
| Quarterback (lança) | 0% | 52% | 0% | 45% |
| Running back (corre) | 10% | 75% | 1% | 52% |
| Wide receiver (recebe) | 7% | 74% | 2% | 50% |

O primeiro recorte soma quem não volta na temporada seguinte e quem joga essa temporada e não volta depois. É o que a página mostra.

## De onde vêm os números

São os resultados do meu trabalho de conclusão em Estatística na UFSCar, com dados de 2012 a 2024: **[tese, dados e código dos modelos](https://github.com/ArthurGoon/TCC_NFL)**. Esta página não treina nada. `dados/extrair.py` copia os arquivos de resultado da tese e os testes conferem cada número.

- **Grupos de risco:** os jogadores de cada temporada de 2020 a 2022 são divididos em cinco grupos de tamanho parecido, pelo risco que o modelo principal da posição lhes deu sem ter visto o que aconteceu depois. O modelo é Random Survival Forest no quarterback e Cox penalizado no running back e no wide receiver.
- **Monte a temporada:** risco relativo = exp(soma de beta × (valor − média) / desvio), com os coeficientes, as médias e os desvios do Cox da tese. Cada controle vai do percentil 5 ao 95 da base, menos a fatia de passes do quarterback, que começa em 7% (percentil 25) e leva junto a participação no ataque típica daquela fatia. No running back e no wide receiver, a fatia tem um teto que cai com os jogos perdidos, como na base. O titular e o reserva são medianas de temporadas reais (`dados/perfis.csv`). No running back, titular é quem lidera a posição no time e perdeu até 1 jogo, e reserva, quem não lidera e perdeu 8 ou mais; no wide receiver, 20% ou mais dos alvos e até 1 jogo perdido, contra até 5% e 8 ou mais; no quarterback, 90% ou mais dos passes, contra até 15% (a mediana dele é 3%, e o controle para em 7%). A frase "no fim do ano, saíram 40 em 100" conta quem deixou a liga ao fim dessas temporadas, de 2012 a 2022. Os sinais que não aparecem ficam na média. Um jogo conta como perdido por lesão, banco, corte ou falta de registro na base.
- **Ano a ano:** acréscimo de cada ano no modelo de Aalen para jogos perdidos; a média tem faixa de 95%. A partir do 6º ano, nenhum ano sozinho se separa de zero.
- **Duelos:** pares da mesma posição e temporada, de 2018 a 2021, em que os sinais mostrados apontam para o mesmo lado da aposta do modelo de previsão. O sorteio se repete até ele acertar 7 em 10, a taxa em todos os pares. As barras são os pesos do Cox. No quarterback, a dos passes soma a participação no ataque, então a mesma fatia pode pesar diferente em dois jogadores. A aposta vem do modelo de previsão, que usa mais sinais, como os anos de carreira. A idade fica fora das barras porque no Cox ela é a de entrada na liga. O duelo de Philip Rivers, um erro discutido na tese, entrou de propósito; ele voltou a jogar em dezembro de 2025, depois do fim da base.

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
| `docs/` | A página: `cox.js` (o modelo), `mundo.js` (a câmera) e um arquivo por cena: `risco.js`, `temporada.js`, `anos.js`, `duelo.js`, `fecho.js` |
| `dados/` | O que foi copiado da tese e o sorteio dos duelos |
| `arte/` | O código que desenha a bola, o estádio e o campo visto de cima |
| `testes/` | A conferência dos números |

**Ferramentas:** JavaScript sem biblioteca, canvas e Python (pandas, NumPy).

<details>
<summary>English summary</summary>

What in a season goes with the end of an NFL career? An interactive page built on my undergraduate thesis in Statistics (UFSCar, 1,151 players, 2012 to 2024). The thesis Cox model runs in the browser.

- For running backs, about five more missed games go with 55% more risk of leaving. For quarterbacks, a passer rating of 106 instead of 85 goes with 35% less. For wide receivers, 25% of team targets instead of 20% goes with half the risk.
- Nine associations point the same way in all three models (Cox, Aalen and Cox-Aalen). They are associations, not causes.
- In the highest-risk fifth, 75 of every 100 running backs play at most one more season, against 10 in the lowest-risk fifth. For quarterbacks it is 52 against 0, and for wide receivers 74 against 7.
- For any two comparable players, the model gets who leaves first right about 70% of the time (Harrell's C from 0.704 to 0.709).
- It ranks players better than it dates their exit: 48% to 60% of the predictions in years miss by more than one year.

</details>
