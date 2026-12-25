import { criarMundo, suave } from './mundo.js';
import { criarRisco } from './risco.js';
import { criarCox } from './cox.js';
import { criarTemporada } from './temporada.js';
import { criarAnos } from './anos.js';
import { criarDuelo } from './duelo.js';
import { criarFecho } from './fecho.js';
import { criarPassagem } from './passagem.js';
import { baixar } from './baixar.js';

const $ = s => document.querySelector(s), dados = await baixar('dados.json'); await document.fonts.ready;
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), parado = () => quieto.matches;
const NOMES = { QB: 'lançadores', RB: 'corredores', WR: 'recebedores' }, METADE = { QB: 7, RB: 5, WR: 5 }; // mediana de experiência até a saída
// celular deitado: a cena inteira encolhe para caber, em vez de cortar
const janela = $('meta[name=viewport]'), deitado = () => {
  const [a, b] = [screen.width, screen.height].sort((x, y) => x - y); if (!matchMedia('(pointer: coarse)').matches || a > 559) return;
  janela.content = matchMedia('(orientation: landscape)').matches ? `width=${Math.round(b / a * 680)}` : 'width=device-width, initial-scale=1';
};
deitado(); matchMedia('(orientation: landscape)').addEventListener('change', deitado);
const palco = $('#palco'), rolo = $('#rolo'), abertura = $('#abertura'), bola = $('#bola'), alca = $('#alca');
const mundo = criarMundo(palco, { chao: $('#chao'), estadio: $('#estadio'), grama: $('#grama'), tela: $('#tela') });
const risco = criarRisco(mundo, bola, parado), cox = criarCox(dados.cox);
const temporada = criarTemporada(mundo, $('#temporada'), cox, dados.perfis, parado, trocarPosicao);
const historia = [risco, temporada, criarAnos(mundo, $('#anos'), dados.anos, parado), criarDuelo(mundo, $('#duelo'), dados.duelos, parado), criarFecho(mundo, $('#fecho'), parado)];
for (const cena of [...historia, criarPassagem(mundo, historia)]) mundo.entrar(cena);

// cena 1: a alça anda pela costura da bola e cada ponto é um grupo de risco
let posicao = 'RB', grupo = 0, u = 0, mostrado = 10, contagem = 0, demo = 0;

function porAlca(valor) {
  u = Math.max(0, Math.min(4, valor));
  const x = 0.2243 + u / 4 * 0.5514;
  alca.style.setProperty('--x', x * 100 + '%'); alca.style.setProperty('--y', 0.2218 + (x - 0.5) ** 2 * 2.046);
}

function contar(ate) {
  cancelAnimationFrame(contagem);
  const de = mostrado, t0 = performance.now(), alvo = $('#numero');
  if (parado()) { mostrado = ate; alvo.textContent = ate; return; }
  const passo = t => {
    const f = Math.min(1, Math.max(0, (t - t0) / 420)); mostrado = Math.round(de + (ate - de) * (1 - (1 - f) ** 3)); alvo.textContent = mostrado;
    if (f < 1) contagem = requestAnimationFrame(passo);
  };
  contagem = requestAnimationFrame(passo);
}

function mostrar(g, conta = true) {
  grupo = g; const saida = dados.saida[posicao], n = saida[g], menor = saida[0];
  if (conta) contar(n); risco.mudar(n); $('#quem').textContent = NOMES[posicao]; $('#metade').textContent = `${NOMES[posicao]} sai em até ${METADE[posicao]} anos`;
  $('#compara').textContent = g === 0 ? `Grupo de menor risco, de 2020 a 2022.${n ? ' Cada X é um deles.' : ''}` : `Cada X é um deles. No grupo de menor risco, ${menor === 0 ? 'nenhum' : `são\u00a0${menor}`}.`;
  alca.setAttribute('aria-valuenow', g + 1); alca.setAttribute('aria-valuetext', `Grupo ${g + 1} de 5, do menor ao maior risco: ${n} em 100`);
  if (g === 4 && palco.classList.contains('mexeu')) { palco.classList.add('chegou'); $('#convite').textContent = 'Agora troque a posição'; }
}

function levar(valor, ms = 220, segue = false) { // leva a alça até um ponto da costura; na demonstração, o número segue a alça
  cancelAnimationFrame(demo); const de = u, t0 = performance.now();
  if (parado() || !ms) return porAlca(valor);
  const passo = t => { const f = Math.min(1, Math.max(0, (t - t0) / ms)); porAlca(de + (valor - de) * f * f * (3 - 2 * f)); if (segue) seguir(); if (f < 1) demo = requestAnimationFrame(passo); };
  demo = requestAnimationFrame(passo);
}

function seguir() {
  const v = dados.saida[posicao], i = Math.min(3, Math.floor(u)); cancelAnimationFrame(contagem);
  mostrado = Math.round(v[i] + (v[i + 1] - v[i]) * (u - i)); $('#numero').textContent = mostrado;
}

let espera = [];
function assumir() { // o primeiro gesto da pessoa encerra a demonstração
  const demonstrando = espera.length; espera.forEach(clearTimeout); espera = []; cancelAnimationFrame(demo); palco.classList.add('mexeu');
  if (demonstrando) mostrar(Math.round(u));
}

const lugar = e => { const r = bola.getBoundingClientRect(); return ((e.clientX - r.left) / r.width - 0.2243) / 0.5514 * 4; };
let segurando = false;
bola.addEventListener('pointerdown', e => {
  if (e.button) return; assumir(); segurando = true; bola.setPointerCapture(e.pointerId); bola.classList.add('segura');
  if (e.target.closest('.alca')) return; levar(lugar(e), 120); mostrar(Math.round(Math.max(0, Math.min(4, lugar(e)))));
});
bola.addEventListener('pointermove', e => { if (!segurando) return; cancelAnimationFrame(demo); porAlca(lugar(e)); if (Math.round(u) !== grupo) mostrar(Math.round(u)); });
for (const tipo of ['pointerup', 'pointercancel']) bola.addEventListener(tipo, () => { if (!segurando) return; segurando = false; bola.classList.remove('segura'); levar(grupo, 160); });
alca.addEventListener('keydown', e => {
  const novo = { ArrowRight: grupo + 1, ArrowUp: grupo + 1, ArrowLeft: grupo - 1, ArrowDown: grupo - 1, Home: 0, End: 4 }[e.key];
  if (novo === undefined) return; e.preventDefault(); assumir(); const g = Math.max(0, Math.min(4, novo)); levar(g); mostrar(g);
});
function trocarPosicao(p) {
  posicao = p; document.querySelectorAll('[data-posicao]').forEach(x => x.setAttribute('aria-pressed', x.dataset.posicao === p)); mostrar(grupo); temporada.trocar(p);
}
abertura.querySelectorAll('[data-posicao]').forEach(b => b.addEventListener('click', () => { assumir(); trocarPosicao(b.dataset.posicao); }));

// a rolagem é a câmera: uma cena a cada PASSO telas
const PASSO = 1.35, cenas = [...document.querySelectorAll('.cena')];
rolo.style.height = `${(cenas.length - 1) * PASSO * 100 + 100}svh`;
function rolar() {
  const bruto = Math.max(0, Math.min(cenas.length - 1, scrollY / (PASSO * palco.clientHeight))), i = Math.floor(bruto), pos = i + suave(0.36, 0.86, bruto - i);
  mundo.ir(bruto);
  cenas.forEach((no, k) => {
    const v = k === 0 ? 1 - suave(0.02, 0.28, pos) : suave(k - 0.3, k - 0.04, pos) * (1 - suave(k + 0.03, k + 0.3, pos));
    no.style.opacity = v; no.style.visibility = v ? 'visible' : 'hidden'; no.inert = v < 0.5;
  });
  alca.tabIndex = pos < 0.3 ? 0 : -1;
  if (espera.length && scrollY > 80) { espera.forEach(clearTimeout); espera = []; levar(0, 200); mostrar(0); }
}
document.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => {
  const k = +b.dataset.ir; scrollTo({ top: k * PASSO * palco.clientHeight, behavior: parado() ? 'instant' : 'smooth' });
  setTimeout(() => cenas[k].querySelector('h1,h2')?.focus({ preventScroll: true }), parado() ? 60 : 1100);
}));

mundo.medir(); porAlca(0); mostrar(0); rolar();
// leitor de tela: ouve o placar da cena só quando os números param de mudar
let calma = 0;
const avisar = new MutationObserver(() => {
  clearTimeout(calma);
  calma = setTimeout(() => {
    const texto = cenas.find(no => !no.inert)?.querySelector('.conta')?.innerText.replace(/\s+/g, ' ').trim();
    if (texto && !espera.length && texto !== $('#aviso').textContent) $('#aviso').textContent = texto;
  }, 700);
});
document.querySelectorAll('.placar').forEach(no => avisar.observe(no, { childList: true, characterData: true, subtree: true }));
 addEventListener('scroll', rolar, { passive: true });
let largura = innerWidth, altura = innerHeight;
addEventListener('resize', () => { // no celular, a barra do navegador muda só a altura: não redesenha por isso
  if (innerWidth === largura && Math.abs(innerHeight - altura) < 120 && mundo.mesmaForma()) return; largura = innerWidth; altura = innerHeight; mundo.medir(); rolar();
});
if (!parado() && scrollY < 80) espera = [setTimeout(() => levar(1, 700, true), 1300), setTimeout(() => mostrar(1, false), 1600), setTimeout(() => levar(0, 700, true), 4100), setTimeout(() => risco.mudar(dados.saida.RB[0]), 4120), setTimeout(() => mostrar(0), 4820)];
