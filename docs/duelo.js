// Cena 3: a pessoa e o modelo apostam em quem deixou a liga primeiro. É a leitura humana do C de Harrell.
const POSICAO = { QB: 'Lançador', RB: 'Corredor', WR: 'Recebedor' };
const vez = n => `${n} ${n === 1 ? 'ponto' : 'pontos'}`;

function bolas(acesas) {
  let h = ''; // 100 bolas, as acesas são os pares em que o modelo acerta a ordem
  for (let i = 0; i < 100; i++) h += `<path transform="translate(${(i % 25) * 36 + 3} ${Math.floor(i / 25) * 30 + 2})" d="M0 12C5 0 25 0 30 12 25 24 5 24 0 12Z" ${i < acesas ? 'fill="#fbf0dc"' : 'fill="#2a120a" fill-opacity=".55" stroke="#fbf0dc" stroke-opacity=".7" stroke-width="2"'}/>`;
  return `<svg class="cem" viewBox="0 0 900 122" role="img" aria-label="${acesas} de 100 bolas acesas">${h}</svg>`;
}

export function criarDuelo(mesa, veredito, duelos) {
  let i = 0, voce = 0, modelo = 0;

  function cartao(d, j, lado) {
    const linhas = [['Idade', j.idade], ['Ano na liga', j.anos + 'º'], ['Jogos sem registro', j.fora], ['Tempo em campo quando jogou', j.campo + '%']];
    return `<button type="button" class="cartao" data-lado="${lado}"><h3>${POSICAO[d.posicao]} ${'AB'[lado]}</h3><div class="aposta"></div><dl>${linhas.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><span class="acao">Este saiu primeiro</span></button>`;
  }

  function abrir() {
    const d = duelos[i];
    mesa.innerHTML = `${cartao(d, d.par[0], 0)}<span class="contra">ou</span>${cartao(d, d.par[1], 1)}`;
    veredito.innerHTML = `<p>Temporada de ${d.temporada}. Duelo ${i + 1} de ${duelos.length}.</p>`;
    mesa.querySelectorAll('button').forEach(b => b.addEventListener('click', () => responder(+b.dataset.lado)));
  }

  function responder(lado) {
    const d = duelos[i], fim = j => j.ultima ?? 9999, certo = fim(d.par[0]) < fim(d.par[1]) ? 0 : 1, aposta = d.par[0].risco > d.par[1].risco ? 0 : 1;
    const eu = lado === certo, ele = aposta === certo; voce += eu; modelo += ele; i++;
    mesa.querySelectorAll('.cartao').forEach((b, k) => {
      const j = d.par[k]; b.disabled = true; b.classList.add(k === certo ? 'saiu' : 'ficou'); b.querySelector('h3').textContent = j.nome;
      b.querySelector('.aposta').innerHTML = (k === lado ? '<span><i>Sua aposta</i><u>Você</u></span>' : '') + (k === aposta ? '<span class="modelo"><i>Aposta do modelo</i><u>Modelo</u></span>' : '');
      b.querySelector('.acao').textContent = j.ultima ? `Última temporada: ${j.ultima}` : 'Ainda jogava em 2024';
    });
    const frase = eu && ele ? 'Você acertou. O modelo também.' : eu ? 'Você ganhou do modelo.' : ele ? 'O modelo acertou. Você,\u00a0não.' : 'Você e o modelo erraram.';
    const resumo = i === 3 || i === duelos.length;
    veredito.innerHTML = `<div><strong>${frase}</strong><p>Você: ${vez(voce)}. Modelo: ${vez(modelo)}.</p>`
      + (i < duelos.length ? `<button type="button" class="botao">${resumo ? 'Mais duelos' : 'Próximo duelo'}</button>` : '') + '</div>'
      + (resumo ? `<div>${bolas(70)}<p class="fechado">Em cada 100 pares comparáveis, o modelo acerta a ordem de cerca de 70. No cara ou coroa, seriam 50.</p></div>` : '');
    if (resumo) veredito.scrollIntoView({ block: 'nearest' });
    veredito.querySelector('button')?.addEventListener('click', () => { abrir(); mesa.querySelector('button').focus({ preventScroll: true }); mesa.scrollIntoView({ block: 'center' }); });
  }
  abrir();
}
