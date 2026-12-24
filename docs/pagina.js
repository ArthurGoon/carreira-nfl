import { criarCampo } from './campo.js';
import { criarSinais } from './sinais.js';
import { criarDuelo } from './duelo.js';
import { criarCorredor } from './corredor.js';

const $ = s => document.querySelector(s), dados = await (await fetch('dados.json')).json();
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), parado = () => quieto.matches;
const NOMES = { QB: 'lançadores', RB: 'corredores', WR: 'recebedores' };

// cena 1: a alça anda pela costura e cada ponto é um grupo de risco
const palco = $('#palco'), bola = $('#bola'), alca = $('#alca'), campo = criarCampo(palco, $('#campo'), bola, parado);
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
  if (conta) contar(n); campo.mudar(n); $('#quem').textContent = NOMES[posicao];
  $('#compara').textContent = g === 0 ? 'É o grupo de menor risco.' : `Cada X é um deles. No grupo de menor risco, ${menor === 0 ? 'nenhum' : `são\u00a0${menor}`}.`;
  alca.setAttribute('aria-valuenow', g + 1); alca.setAttribute('aria-valuetext', `Grupo ${g + 1} de 5, do menor ao maior risco: ${n} em 100`);
  if (g === 4 && palco.classList.contains('mexeu')) { palco.classList.add('chegou'); $('#convite').textContent = 'Agora troque a posição'; }
}

function ir(valor, ms = 220, segue = false) { // leva a alça até um ponto da costura; na demonstração, o número segue a alça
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
  if (e.target.closest('.alca')) return; ir(lugar(e), 120); mostrar(Math.round(Math.max(0, Math.min(4, lugar(e)))));
});
bola.addEventListener('pointermove', e => { if (!segurando) return; cancelAnimationFrame(demo); porAlca(lugar(e)); if (Math.round(u) !== grupo) mostrar(Math.round(u)); });
for (const tipo of ['pointerup', 'pointercancel']) bola.addEventListener(tipo, () => { if (!segurando) return; segurando = false; bola.classList.remove('segura'); ir(grupo, 160); });
alca.addEventListener('keydown', e => {
  const novo = { ArrowRight: grupo + 1, ArrowUp: grupo + 1, ArrowLeft: grupo - 1, ArrowDown: grupo - 1, Home: 0, End: 4 }[e.key];
  if (novo === undefined) return; e.preventDefault(); assumir(); const g = Math.max(0, Math.min(4, novo)); ir(g); mostrar(g);
});
for (const b of document.querySelectorAll('[data-posicao]')) b.addEventListener('click', () => {
  assumir(); posicao = b.dataset.posicao;
  document.querySelectorAll('[data-posicao]').forEach(x => x.setAttribute('aria-pressed', x === b)); mostrar(grupo);
});

campo.medir(); porAlca(0); mostrar(0);
let largura = innerWidth, altura = innerHeight;
addEventListener('resize', () => { // no celular, a barra do navegador muda só a altura: não redesenha por isso
  if (innerWidth === largura && Math.abs(innerHeight - altura) < 120) return; largura = innerWidth; altura = innerHeight; campo.medir();
});
if (!parado()) espera = [setTimeout(() => ir(1, 700, true), 1300), setTimeout(() => mostrar(1, false), 1600), setTimeout(() => ir(0, 700, true), 4100), setTimeout(() => campo.mudar(dados.saida.RB[0]), 4120), setTimeout(() => mostrar(0), 4820)];
addEventListener('scroll', () => { if (espera.length && scrollY > 80) { espera.forEach(clearTimeout); espera = []; ir(0, 200); mostrar(0); } }, { passive: true });

criarSinais($('#risco'), $('#raias'), dados.sinais, parado);
criarDuelo($('#mesa'), $('#veredito'), dados.duelos);

// cena 4: a mesma pergunta, com cliente no lugar de jogador
let cliente = false; const corredor = criarCorredor($('#corredor'), parado);
$('#trocar').addEventListener('click', () => {
  cliente = !cliente; const partes = [$('#sujeito'), $('#acao')], textos = cliente ? ['cliente', 'cancelar'] : ['jogador', 'deixar a liga'];
  partes.forEach((p, i) => { p.classList.add('vira'); setTimeout(() => { p.textContent = textos[i]; p.classList.remove('vira'); }, parado() ? 0 : 280 + i * 90); });
  $('#trocar').textContent = cliente ? 'Trocar cliente por jogador' : 'Trocar jogador por cliente'; corredor.trocar(cliente);
});
