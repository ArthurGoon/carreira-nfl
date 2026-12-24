// Cena 4: a pessoa e o modelo apostam em quem deixou a liga primeiro. A resposta usa a régua da cena 2:
// cada sinal puxa o jogador no campo, e quem saiu de verdade corre para o túnel.
import { criarFolhas, criarVisitante } from './jogador.js';
import { SINAIS as TODOS, fator } from './cox.js';
import { criarRegua, AMARELO, GIZ, AZUL } from './temporada.js';
import { prende, suave } from './mundo.js';
import { emCena } from './passagem.js';

// a idade está na ficha, não nas barras: no Cox ela é a de entrada na liga
const SINAIS = { ...TODOS, WR: TODOS.WR.filter(s => s.nome !== 'age') };
const POSICAO = { QB: 'Lançador', RB: 'Corredor', WR: 'Recebedor' }, SEM = { QB: 'até 50 passes antes', RB: 'poucas corridas antes' };

// "4,1 jardas por corrida, contra 5,1": o que é igual dos dois lados do número aparece uma vez
function contra(a, b) {
  const [x, y] = [a, b].map(t => t.match(/^(\D*)([\d,]+%?) (.+)$/)); return x && y && x[1] === y[1] && x[3] === y[3] ? `${a}, contra ${y[2]}` : `${a}, contra ${b}`;
}

export function criarDuelo(m, no, duelos, parado) {
  const $ = s => no.querySelector(s), regua = criarRegua(m, 10), lados = [...no.querySelectorAll('.lado')], bonecos = [regua.boneco(), regua.boneco()];
  let i = 0, voce = 0, modelo = 0, resposta = null, vista, folhas, alto = 90, grande = 120, faixas = [], zNumeros = 0, zMeio = 0, t0 = 0;
  const texto = (d, j, s) => j.valores[s.nome] === null ? SEM[d.posicao] : s.texto(j.valores[s.nome]), curto = t => m.estreito ? t.replace(' do time', '') : t;
  const recuo = () => m.estreito ? m.W * 0.2 : 0; // no celular, antes da resposta, o jogador dá lugar aos fatos
  const soma = j => Object.values(j.pesos).reduce((a, b) => a + b, 0), fim = j => j.ultima ?? 9999;

  function abrir() {
    const d = duelos[i]; resposta = null; bonecos.forEach(b => b.por(0)); no.classList.remove('aberto');
    lados.forEach((l, k) => {
      const j = d.par[k]; l.className = 'lado'; l.querySelector('h3').textContent = `${POSICAO[d.posicao]} ${'AB'[k]}`; l.querySelector('.quem').textContent = `${j.idade} anos, ${j.anos}º ano na liga`;
      l.querySelector('.fatos').innerHTML = SINAIS[d.posicao].map(s => `<p class="jogada"><span>${curto(texto(d, j, s))}</span> <b></b></p>`).join(''); l.querySelector('.aposta').hidden = false; l.querySelector('.marcas').textContent = '';
    });
    $('.so').textContent = d.posicao === 'QB' ? 'Barras: o peso de cada sinal (em passes, conta o tempo em campo). O modelo usa mais sinais e acerta 7 destes 10.' : 'Barras: o peso de cada sinal. Para apostar, o modelo de previsão usa mais sinais e acerta 7 destes 10.';
    $('.frase').textContent = 'Quem saiu primeiro?'; $('.nota').textContent = `Duelo ${i + 1} de ${duelos.length}, temporada de ${d.temporada}.`; if (vista) arrumar();
  }

  function medir() {
    const cima = $('.cabeca').offsetHeight + (m.estreito ? 8 : 14); vista = regua.vista(cima); vista.sx = m.W * (m.estreito ? 0.42 : 0.57);
    const fundo = Math.min(cima + 50 * vista.s, m.H - $('.rodape').offsetHeight - 4), tira = m.estreito ? 30 : m.baixo ? 30 : 44, cada = (fundo - cima - tira) / 2;
    zNumeros = m.zEm(vista, cima + tira * 0.6); zMeio = m.zEm(vista, (cima + fundo) / 2); medir.altura = fundo - cima; alto = prende(Math.min(cada * (m.estreito ? 0.36 : 0.42), cada - 138), m.baixo ? 32 : 44, 118); grande = prende((cada - (m.estreito ? 40 : 0)) * 0.84, 60, 230);
    folhas = [criarFolhas(Math.ceil(grande * m.dpr)), criarVisitante(Math.ceil(grande * m.dpr))];
    faixas = [0, 1].map(k => { const topo = cima + tira + cada * k, chao = topo + cada - 12, cabeca = m.estreito ? 44 : 4; return { topo, chao, z: m.zEm(vista, chao), linha: n => {
      const q = SINAIS[duelos[resposta ? resposta.i : i].posicao].length; if (resposta) return topo + cabeca + (cada - alto - 26 - cabeca) * (n + 0.5) / q;
      const livre = cada - 20 - cabeca, passo = Math.min(livre / q, m.estreito ? 28 : 38); return topo + cabeca + (livre - passo * q) * (m.estreito ? 0.2 : 0.5) + passo * (n + 0.5); // antes da resposta, os fatos ocupam a altura do jogador
    } }; });
    lados.forEach((l, k) => { l.style.top = `${faixas[k].topo}px`; l.style.height = `${cada}px`; }); arrumar();
  }

  function arrumar() { // cada fato fica na linha do seu sinal; depois da resposta, vai para a ponta da seta
    const d = duelos[resposta ? resposta.i : i], x0 = vista.sx, livre = $('.ficha').offsetLeft + $('.ficha').offsetWidth + 6;
    lados.forEach((l, k) => l.querySelectorAll('.jogada').forEach((f, n) => {
      const s = SINAIS[d.posicao][n], w = d.par[k].pesos[s.nome], y = faixas[k].linha(n) - faixas[k].topo, x = x0 + regua.x(w) * vista.s, L = f.offsetWidth;
      const px = !resposta ? x0 - recuo() + grande * 0.4 + 10 : m.estreito ? Math.max(x0, x) + 9 : w < 0 ? (x - 10 - L > livre ? x - 10 - L : x0 + 12) : x + 10;
      f.style.transform = `translate(${Math.max(4, Math.min(px, m.W - L - 4))}px, ${y}px) translateY(-50%)`;
    })); m.pedir();
  }

  function responder(k) {
    if (resposta) return; const d = duelos[i], certo = fim(d.par[0]) < fim(d.par[1]) ? 0 : 1, aposta = d.par[0].risco > d.par[1].risco ? 0 : 1, eu = k === certo, ele = aposta === certo;
    voce += eu; modelo += ele; const [a, b] = [d.par[aposta], d.par[1 - aposta]];
    const pesou = SINAIS[d.posicao].reduce((q, s) => a.pesos[s.nome] - b.pesos[s.nome] > a.pesos[q.nome] - b.pesos[q.nome] ? s : q); resposta = { i, certo, aposta }; t0 = performance.now();
    lados.forEach((l, q) => {
      const j = d.par[q]; l.classList.add(q === certo ? 'saiu' : 'ficou'); l.querySelector('h3').textContent = j.nome; l.classList.toggle('longo', j.nome.length > 20); l.querySelector('.quem').textContent = j.ultima ? `Última temporada na base: ${j.ultima}` : 'Ainda jogava em 2024';
      l.querySelector('.aposta').hidden = true; l.querySelector('.marcas').innerHTML = q === k && q === aposta ? '<span>Aposta dos dois</span>' : q === k ? '<span>Sua aposta</span>' : q === aposta ? '<span class="modelo">Aposta do modelo</span>' : '';
      l.querySelectorAll('.jogada').forEach((f, n) => { const s = SINAIS[d.posicao][n], w = j.pesos[s.nome]; if (Math.abs(w) >= 0.02 && j.valores[s.nome] !== null) f.classList.add(w > 0 ? 'mais' : 'menos'); f.classList.toggle('pesou', s === pesou); f.querySelector('b').textContent = j.valores[s.nome] === null ? 'fora da conta' : Math.abs(w) < 0.02 ? 'na média' : `×${fator(w)}`; });
    });
    $('#voce').textContent = voce; $('#modelo').textContent = modelo; no.classList.add('aberto');
    $('.frase').textContent = eu && ele ? 'Você acertou. O modelo também.' : eu ? 'Você ganhou do modelo.' : ele ? 'O modelo acertou. Você, não.' : 'Você e o modelo erraram.';
    $('.nota').textContent = `O que mais separou os dois: ${contra(texto(d, a, pesou), texto(d, b, pesou))}.`;
    i = (i + 1) % duelos.length; $('.outro').textContent = i ? 'Outro duelo' : 'Recomeçar'; medirDepois();
  }
  const medirDepois = () => requestAnimationFrame(arrumar);
  lados.forEach((l, k) => l.querySelector('.aposta').addEventListener('click', () => responder(k)));
  $('.outro').addEventListener('click', () => { if (!i) { voce = modelo = 0; $('#voce').textContent = $('#modelo').textContent = 0; } abrir(); lados[0].querySelector('.aposta').focus({ preventScroll: true }); });

  const viaja = () => resposta ? 1 - resposta.certo : 0; // quem ficou na liga segue para a próxima cena
  function pintar(pos, agora) {
    const forca = suave(2.66, 2.96, pos) * (1 - suave(3.04, 3.3, pos)); if (forca <= 0) return false;
    const c = m.c, d = duelos[resposta ? resposta.i : i]; let vivo = false; if (resposta) regua.pintar(c, forca * prende((agora - t0) / 400), zNumeros, zMeio, medir.altura, false); c.save();
    const cresce = resposta ? parado() ? 1 : suave(0, 600, agora - t0) : 0; vivo ||= resposta && cresce < 1; const tam = grande + (alto - grande) * cresce;
    lados.forEach((l, k) => {
      const j = d.par[k], q = faixas[k], [x0] = m.projetar(0, q.z);
      SINAIS[d.posicao].forEach((s, n) => {
        const y = q.linha(n), x = x0 + regua.x(j.pesos[s.nome]) * vista.s * cresce; c.globalAlpha = forca; c.fillStyle = GIZ; c.beginPath(); c.arc(x0, y, 5, 0, 7); if (resposta) c.fill();
        if (Math.abs(x - x0) > 4) { c.strokeStyle = 'rgba(6,26,12,.55)'; c.lineWidth = 13; c.beginPath(); c.moveTo(x0, y); c.lineTo(x, y); c.stroke(); c.strokeStyle = x > x0 ? AMARELO : AZUL; c.lineWidth = 8; c.beginPath(); c.moveTo(x0, y); c.lineTo(x, y); c.stroke(); }
      });
      const risco = resposta ? prende(soma(j), -2.75, 3) : 0, foge = resposta && resposta.certo === k && (parado() || agora - t0 > 2100), alvo = foge ? 8 : risco;
      const anda = bonecos[k].andar(alvo, agora, parado()); vivo ||= anda || (resposta && agora - t0 < 2200);
      const x = m.projetar(regua.x(bonecos[k].w), q.z)[0] - recuo() * (1 - cresce), [xr] = m.projetar(regua.x(risco), q.z);
      if (resposta) { c.globalAlpha = forca * 0.9; c.strokeStyle = risco > 0 ? AMARELO : AZUL; c.lineWidth = 4; c.setLineDash([13, 9]); c.beginPath(); c.moveTo(x0, q.chao + 4); c.lineTo(foge ? xr : x, q.chao + 4); c.stroke(); c.setLineDash([]); }
      if (foge) { const l2 = alto * 0.2, y = q.chao - alto * 0.42; c.globalAlpha = forca; c.lineCap = 'round'; for (const [cor, w] of [['rgba(6,26,12,.6)', alto * 0.13], [AMARELO, alto * 0.085]]) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); c.moveTo(xr - l2, y - l2); c.lineTo(xr + l2, y + l2); c.moveTo(xr + l2, y - l2); c.lineTo(xr - l2, y + l2); c.stroke(); } c.lineCap = 'butt'; }
      c.globalAlpha = forca; if (x < m.W + alto && (k !== viaja() || emCena(pos, 3))) regua.jogador(c, folhas[k], x, q.chao, tam, anda, alvo < bonecos[k].w, agora);
    });
    c.restore(); return vivo;
  }
  abrir(); return { n: 3, medir, vista: () => vista, pintar, heroi: () => { const k = viaja(), [x, y] = m.naVista(vista, regua.x(bonecos[k].w), faixas[k].z); return { x: x - (resposta ? 0 : recuo()), y, alto: resposta ? alto : grande }; } };
}
