// Cena 3: a pessoa e o modelo apostam em quem deixou a liga primeiro. É a leitura humana do C de Harrell.
import { folhaDeFrente, carimbar } from './jogador.js';

const POSICAO = { QB: 'Lançador', RB: 'Corredor', WR: 'Recebedor' };

function figura(tela, camisa, saiu) { // o jogador do cartão, ou o X no lugar de quem saiu
  const d = Math.min(2, devicePixelRatio || 1), L = tela.clientWidth, A = tela.clientHeight; tela.width = L * d; tela.height = A * d;
  const c = tela.getContext('2d'); c.scale(d, d); c.fillStyle = 'rgba(42,18,10,.18)'; c.beginPath(); c.ellipse(L / 2, A * 0.94, A * 0.3, A * 0.05, 0, 0, 7); c.fill();
  if (!saiu) return carimbar(c, folhaDeFrente(A * 0.88 * d, camisa), null, L / 2, A * 0.95, A * 0.88);
  const m = A * 0.27, y = A * 0.52; c.lineCap = 'round'; c.beginPath(); c.moveTo(L / 2 - m, y - m); c.lineTo(L / 2 + m, y + m); c.moveTo(L / 2 + m, y - m); c.lineTo(L / 2 - m, y + m);
  c.strokeStyle = '#2a120a'; c.lineWidth = A * 0.19; c.stroke(); c.strokeStyle = '#f7c52d'; c.lineWidth = A * 0.12; c.stroke();
}

function bolas(acesas) {
  let h = ''; // 100 bolas, as acesas são os pares em que o modelo acerta a ordem
  for (let i = 0; i < 100; i++) h += `<path transform="translate(${(i % 25) * 36 + 3} ${Math.floor(i / 25) * 30 + 2})" d="M0 12C5 0 25 0 30 12 25 24 5 24 0 12Z" ${i < acesas ? 'fill="#fbf0dc"' : 'fill="#2a120a" fill-opacity=".55" stroke="#fbf0dc" stroke-opacity=".7" stroke-width="2"'}/>`;
  return `<svg class="cem" viewBox="0 0 900 122" role="img" aria-label="${acesas} de 100 bolas acesas">${h}</svg>`;
}

export function criarDuelo(mesa, veredito, duelos) {
  let i = 0, voce = 0, modelo = 0;

  function cartao(d, j, lado) {
    const linhas = [['Idade', j.idade], ['Ano na liga', j.anos + 'º'], ['Jogos sem registro', j.fora], ['Tempo em campo quando jogou', j.campo + '%']];
    return `<button type="button" class="cartao" data-lado="${lado}"><canvas class="figura" aria-hidden="true"></canvas><h3>${POSICAO[d.posicao]} ${'AB'[lado]}</h3><p class="ano">Temporada de ${d.temporada}</p><div class="aposta"></div><dl>${linhas.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><span class="acao">Este saiu primeiro</span></button>`;
  }

  function abrir() {
    const d = duelos[i];
    mesa.innerHTML = `${cartao(d, d.par[0], 0)}<span class="contra">ou</span>${cartao(d, d.par[1], 1)}`;
    veredito.innerHTML = `<p>Duelo ${i + 1} de ${duelos.length}.</p>`;
    mesa.querySelectorAll('button').forEach(b => b.addEventListener('click', () => responder(+b.dataset.lado)));
    mesa.querySelectorAll('canvas').forEach((t, k) => figura(t, 'AB'[k]));
  }

  function responder(lado) {
    const d = duelos[i], fim = j => j.ultima ?? 9999, certo = fim(d.par[0]) < fim(d.par[1]) ? 0 : 1, aposta = d.par[0].risco > d.par[1].risco ? 0 : 1;
    const eu = lado === certo, ele = aposta === certo; voce += eu; modelo += ele; i++;
    mesa.querySelectorAll('.cartao').forEach((b, k) => {
      const j = d.par[k]; b.disabled = true; figura(b.querySelector('canvas'), 'AB'[k], k === certo); b.classList.add(k === certo ? 'saiu' : 'ficou'); b.querySelector('h3').textContent = j.nome; b.querySelector('.ano').textContent = `${POSICAO[d.posicao]}, temporada de ${d.temporada}`;
      b.querySelector('.aposta').innerHTML = (k === lado ? '<span><i>Sua aposta</i><u>Você</u></span>' : '') + (k === aposta ? '<span class="modelo"><i>Aposta do modelo</i><u>Modelo</u></span>' : '');
      b.querySelector('.acao').textContent = j.ultima ? `Última temporada: ${j.ultima}` : 'Ainda jogava em 2024';
    });
    const frase = eu && ele ? 'Você acertou. O modelo também.' : eu ? 'Você ganhou do modelo.' : ele ? 'O modelo acertou. Você,\u00a0não.' : 'Você e o modelo erraram.';
    const resumo = i === 3 || i === duelos.length;
    const pontos = `<p class="pontos"><span>Você <b>${voce}</b></span> <span>Modelo <b>${modelo}</b></span></p>`;
    veredito.innerHTML = `<div><strong>${frase}</strong>${resumo ? pontos : ''}`
      + (i < duelos.length ? `<button type="button" class="botao">${resumo ? 'Mais duelos' : 'Próximo duelo'}</button>` : '') + '</div>'
      + (resumo ? `<div>${bolas(70)}<p class="fechado">Em cada 100 pares em que se sabe quem saiu antes, o modelo acerta cerca de 70. No cara ou coroa, seriam 50.</p></div>` : pontos);
    if (resumo) veredito.scrollIntoView({ block: 'nearest' });
    veredito.querySelector('button')?.addEventListener('click', () => { abrir(); mesa.querySelector('button').focus({ preventScroll: true }); mesa.scrollIntoView({ block: 'center' }); });
  }
  abrir();
}
