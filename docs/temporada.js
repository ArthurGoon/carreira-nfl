// Cena 2: a pessoa monta a temporada de um jogador e o Cox diz para onde ele vai no campo.
// A distância é o logaritmo do risco, então as setas somam: cada linha marcada dobra ou corta o risco pela metade.
import { criarFolhas, carimbar, QUADROS } from './jogador.js';
import { SINAIS, vezes, fator, ponta } from './cox.js';
import { prende, suave } from './mundo.js';
import { emCena } from './passagem.js';

const DOBRO = Math.log(2), LIMITE = Math.log(10), GENTE = { QB: 'lançador', RB: 'corredor', WR: 'recebedor' };
const RARO = { QB: [0.08, 10], RB: [0.105, 6.5], WR: [0.04, 10] }; // percentil 1 e percentis 97 a 99 do risco na base
const TITULO = { RB: 'Quem perde jogos sai\u00a0antes', QB: 'Quem passa muito e bem fica\u00a0mais', WR: 'Quem é o alvo dos passes fica\u00a0mais' };
const PERFIL = { // [botão, na frase]
  QB: { titular: ['Titular absoluto', 'titular'], reserva: ['Reserva que quase não lança', 'reserva'] },
  RB: { titular: ['Titular sempre em campo', 'titular'], reserva: ['Reserva que perdeu jogos', 'reserva'] },
  WR: { titular: ['Titular, alvo principal', 'titular'], reserva: ['Reserva que perdeu jogos', 'reserva'] },
};
export const AMARELO = '#f7c52d', GIZ = '#fbf0dc', AZUL = '#a9dcea'; // mais risco, neutro, menos risco

// régua comum às cenas 2 e 4: de log-risco para jardas, e o desenho dela no gramado
export function criarRegua(m, largas = 15) {
  const r = { jardas: () => m.estreito ? 5 : largas }; // jardas para dobrar o risco
  r.x = w => w / DOBRO * r.jardas();
  r.w = (X, z) => { const [a] = m.projetar(0, z), [b] = m.projetar(10, z); return (X - a) / (b - a) * 10 / r.jardas() * DOBRO; };
  r.vista = topo => m.deCima({ s: m.estreito ? m.W / 39 : m.W / 116, topo });
  r.pintar = (c, forca, zNumeros, zMeio, altura, esquerda = true) => {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = GIZ;
    const [, , e] = m.projetar(0, zNumeros), corpo = prende(e * 3.1, m.baixo ? 19 : 25, 46);
    for (const [v, texto] of [[-2, '¼'], [-1, '½'], [0, '1'], [1, '2'], [2, '4'], [3, '8']]) {
      const [x, y] = m.projetar(v * r.jardas(), zNumeros); c.globalAlpha = forca * 0.8; c.font = `700 ${corpo}px Bonum, serif`; const t = m.estreito ? texto : texto + '×'; c.strokeStyle = '#2b6137'; c.lineWidth = corpo * 0.42; c.lineJoin = 'round'; c.globalAlpha = forca; c.strokeText(t, x, y); c.fillText(t, x, y);
    }
    if (m.estreito) for (const s of [-1, 1]) { // no celular a ponta do campo fica fora da tela: a faixa entra por cima
      const [x] = m.projetar(s * 17.4, zMeio), g = c.createLinearGradient(x, 0, s < 0 ? 0 : m.W, 0), cor = s < 0 ? '5,20,10' : '214,120,40';
      g.addColorStop(0, `rgba(${cor},0)`); g.addColorStop(1, `rgba(${cor},.75)`); c.globalAlpha = forca; c.fillStyle = g;
      const [, a] = m.projetar(0, 79), [, b] = m.projetar(0, 26); c.fillRect(Math.min(x, s < 0 ? 0 : m.W), a, Math.abs((s < 0 ? 0 : m.W) - x), b - a);
    } else for (const [x0, texto, giro] of [[-55, 'MENOS RISCO', -1], [55, 'MAIS RISCO', 1]].slice(esquerda ? 0 : 1)) {
      const [x, y, q] = m.projetar(x0, zMeio); c.globalAlpha = forca * 0.92; c.save(); c.translate(x, y); c.rotate(giro * Math.PI / 2); const corpo = Math.min(q * 4, 50); c.font = `700 ${corpo}px Bonum, serif`; c.font = `700 ${corpo * Math.min(1, altura * 0.96 / c.measureText('MENOS RISCO').width)}px Bonum, serif`; c.fillStyle = GIZ; c.fillText(texto, 0, 0); c.restore();
    }
    c.restore();
  };
  // um jogador que corre até onde o risco manda
  r.boneco = () => {
    let aqui = 0, antes = 0;
    return { get w() { return aqui; }, por(w) { aqui = w; }, andar(alvo, agora, parado) {
      const dt = Math.min(50, agora - antes); antes = agora; if (parado) { aqui = alvo; return false; }
      const falta = alvo - aqui, passo = Math.sign(falta) * Math.min(Math.abs(falta), dt * (0.0007 + Math.abs(falta) * 0.0035)); aqui += passo; return Math.abs(falta) > 0.004;
    } };
  };
  r.jogador = (c, folhas, x, y, alto, anda, paraTras, agora, camisa = 3, foge = false) => {
    c.save(); c.fillStyle = 'rgba(4,20,9,.5)'; c.beginPath(); c.ellipse(x, y, alto * 0.28, alto * 0.06, 0, 0, 7); c.fill(); c.restore();
    if (anda) carimbar(c, folhas.lado, Math.floor(agora / 55) % QUADROS, x, y, alto, paraTras); else if (foge) carimbar(c, folhas.lado, 1, x, y, alto); else carimbar(c, folhas.frente[camisa], null, x, y, alto);
  };
  return r;
}

export function criarTemporada(m, no, cox, perfis, parado, aoTrocar) {
  const $ = s => no.querySelector(s), regua = criarRegua(m), boneco = regua.boneco(), folha = $('.sinais'), botoes = [...no.querySelectorAll('[data-perfil]')];
  let p = 'RB', perfil = null, inteiro = false, estado = cox.media(p), estados = {}, linhas = [], folhas, altoJogador = 100, zNumeros, zPista, zMeio, vista, visto = false, mexeu = false, demo = 0;

  function montar() {
    folha.innerHTML = SINAIS[p].map((s, i) => `<div class="sinal${s.firme ? '' : ' leve'}" data-i="${i}"><p class="jogada"><span></span> <b></b></p><div class="puxador" role="slider" tabindex="0" aria-label="${s.rotulo}" aria-valuemin="${Math.min(s.de, s.ate)}" aria-valuemax="${Math.max(s.de, s.ate)}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M23 20 11 32l12 12M41 20l12 12-12 12"/></svg></div></div>`).join('');
    linhas = SINAIS[p].map((s, i) => ({ s, no: folha.children[i], punho: folha.children[i].querySelector('.puxador'), fala: folha.children[i].querySelector('.jogada') }));
    linhas.forEach(ligar); $('h2').textContent = TITULO[p]; no.querySelectorAll('.quem').forEach(n => { n.textContent = GENTE[p]; });
    for (const b of botoes) if (b.dataset.perfil !== 'medio') b.querySelector('span').textContent = PERFIL[p][b.dataset.perfil][0];
  }

  function medir() {
    const cima = $('.cabeca').offsetHeight + (m.estreito ? 8 : 14); vista = regua.vista(cima);
    const alto = 50 * vista.s, fundo = Math.min(cima + alto, m.H - $('.rodape').offsetHeight - 6);
    const tira = m.estreito ? 34 : m.baixo ? 32 : 48, pista = prende((fundo - cima) * 0.26, m.baixo ? 62 : 96, 180);
    zNumeros = m.zEm(vista, cima + tira * 0.62); const passo = (fundo - cima - tira - pista) / 4;
    medir.y = i => cima + tira + passo * (i + 0.5) * (4 / linhas.length) + (m.estreito ? 14 : 4); medir.pista = fundo - 14; altoJogador = pista - (m.baixo ? 22 : 30);
    zPista = m.zEm(vista, medir.pista); zMeio = m.zEm(vista, (cima + fundo) / 2); folhas = criarFolhas(Math.ceil(altoJogador * m.dpr)); medir.fundo = fundo; medir.altura = fundo - cima;
    arrumar();
  }

  function arrumar() { // a pista de cada sinal: z no chão e as duas pontas, em log-risco
    linhas.forEach((l, i) => { l.z = m.zEm(vista, medir.y(i)); l.a = cox.peso(p, l.s, l.s.de); l.b = cox.peso(p, l.s, l.s.ate); });
    escrever();
  }

  const naTela = (w, z) => vista.sx + (m.estreito ? m.W / 39 : m.W / 116) * regua.x(w) * escala(z);
  const escala = z => { const c = Math.cos(vista.incl), s = Math.sin(vista.incl), d = q => vista.h * s + (q - vista.cz) * c; return d(52.5) / d(z); };

  function escrever() {
    if (!vista) return;
    for (const l of linhas) {
      const v = estado[l.s.nome], w = cox.peso(p, l.s, v), x = naTela(w, l.z), y = medir.y(linhas.indexOf(l));
      l.w = w; l.punho.style.transform = `translate(${x}px, ${y}px)`;
      const [texto, efeito] = l.fala.children; texto.textContent = l.s.texto(v); efeito.textContent = Math.abs(w) < 0.02 ? 'na média' : `×${fator(w)}`;
      l.fala.className = `jogada ${Math.abs(w) < 0.02 ? '' : w > 0 ? 'mais' : 'menos'}`;
      const largo = l.largo = l.fala.offsetWidth, meia = largo / 2 + 10; // no celular a fala fica em cima do punho; na tela larga, do lado de fora da seta
      const [a, b] = [-51, 51].map(j => vista.sx + m.W / 116 * j * escala(l.z)), cabe = w < 0 ? x - 34 - largo > a : x + 34 + largo < b;
      const lado = (w < 0) === cabe ? (cabe ? x : vista.sx + 20) - 34 - largo : (cabe ? x + 20 : vista.sx) + 14; l.falaDe = lado; // sem espaço na ponta da seta, vai para o outro lado do meio
      l.fala.style.transform = m.estreito ? `translate(${prende(x, meia, m.W - meia) - largo / 2}px, ${y - l.punho.offsetHeight / 2}px) translateY(-100%)` : `translate(${lado}px, ${y}px) translateY(-52%)`;
      l.punho.setAttribute('aria-valuenow', +v.toFixed(3)); l.punho.setAttribute('aria-valuetext', `${l.s.texto(v)}: risco vezes ${fator(w)}`);
    }
    const r = cox.risco(p, estado), q = Math.abs(Math.log(r)) < 0.03 ? 1 : r; $('.vezes').textContent = vezes(q);
    $('.palavra').textContent = q < 1.995 ? 'vez' : 'vezes';
    $('.nota').textContent = perfil && inteiro ? naBase() : r < RARO[p][0] || r > RARO[p][1] ? 'Raro: poucas temporadas reais chegam aqui.' : q === 1 ? 'Todos os sinais na média.' : menosOuMais(q);
    m.pedir();
  }

  const outro = () => perfil === 'titular' ? 'reserva' : 'titular', riscoDe = q => cox.risco(p, cox.perfil(p, perfis[p][q]));
  const menosOuMais = q => `${Math.round(Math.abs(q - 1) * 100)}% ${q > 1 ? 'mais' : 'menos'} risco que o ${GENTE[p]} médio.`;
  // o que aconteceu de verdade com temporadas assim
  const naBase = () => { const { titular: t, reserva: r } = perfis[p]; return `No fim do ano, saíram ${r.sairam} em 100 reservas e ${t.sairam} em 100 titulares.`; };
  function partir(q) { assumir(); inteiro = true; perfil = q === 'medio' ? null : q; estado = perfil ? cox.perfil(p, perfis[p][q]) : cox.media(p); marcar(q); escrever(); }
  const marcar = q => botoes.forEach(b => b.setAttribute('aria-pressed', b.dataset.perfil === q));

  function achar(s, w) { // o valor que tem aquele peso, na grade de cada sinal
    let a = 0, b = 1; for (let i = 0; i < 24; i++) { const t = (a + b) / 2; if (cox.peso(p, s, s.de + (s.ate - s.de) * t) < w) a = t; else b = t; }
    return arredondar(s, s.de + (s.ate - s.de) * a);
  }
  const arredondar = (s, v) => Math.round(v / s.passo) * s.passo;
  function por(s, v) { marcar(''); inteiro = false; estado = cox.mudar(p, estado, s, v); escrever(); }
  function assumir() { cancelAnimationFrame(demo); demo = 0; mexeu = true; no.classList.add('mexeu'); }

  function ligar(l) {
    let preso = false;
    const mover = e => por(l.s, achar(l.s, regua.w(e.clientX - no.getBoundingClientRect().left, l.z)));
    l.punho.addEventListener('pointerdown', e => { if (e.button) return; assumir(); preso = true; l.punho.setPointerCapture(e.pointerId); l.no.classList.add('segura'); });
    l.punho.addEventListener('pointermove', e => { if (preso) mover(e); });
    for (const t of ['pointerup', 'pointercancel']) l.punho.addEventListener(t, () => { preso = false; l.no.classList.remove('segura'); });
    l.punho.addEventListener('keydown', e => {
      const s = l.s, rumo = Math.sign(s.ate - s.de), v = arredondar(s, estado[s.nome]);
      const novo = { ArrowRight: v + rumo * s.passo, ArrowUp: v + rumo * s.passo, ArrowLeft: v - rumo * s.passo, ArrowDown: v - rumo * s.passo, Home: s.de, End: s.ate }[e.key];
      if (novo === undefined) return; e.preventDefault(); assumir(); por(s, novo);
    });
  }

  function demonstrar() { // cinco jogos perdidos a mais, o exemplo da tese: 55% mais risco
    if (visto || mexeu) return; visto = true; const s = SINAIS.RB[0], de = estado.games_missed, ate = 11; let t0 = 0;
    if (parado()) return por(s, 11);
    const passo = t => { t0 ||= t + 500; const f = prende((t - t0) / 1100); por(s, f < 1 ? de + (ate - de) * f * f * (3 - 2 * f) : 11); demo = f < 1 ? requestAnimationFrame(passo) : 0; };
    demo = requestAnimationFrame(passo);
  }

  function seta(c, l, y, x0, x1, forca) {
    const cor = l.w > 0 ? AMARELO : AZUL, s = Math.sign(x1 - x0); if (Math.abs(x1 - x0) < 6) return;
    c.globalAlpha = forca; c.strokeStyle = 'rgba(6,26,12,.55)'; c.lineCap = 'butt'; c.lineWidth = 16; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    c.strokeStyle = cor; c.lineWidth = 11; c.beginPath(); c.moveTo(x0 + s * 2, y); c.lineTo(x1, y); c.stroke();
  }

  function pintar(pos, agora) {
    const forca = suave(0.62, 0.95, pos) * (1 - suave(1.05, 1.35, pos)); if (forca <= 0) return false; if (pos > 0.97 && pos < 1.03) demonstrar();
    const c = m.c; regua.pintar(c, forca, zNumeros, zMeio, medir.altura);
    const beira = m.estreito ? m.W / 2 : m.projetar(51, zMeio)[0] - m.W / 2; // dali para fora está escrito MENOS RISCO e MAIS RISCO
    for (const l of linhas) {
      const [x0, y] = m.projetar(0, l.z), [xa] = m.projetar(regua.x(l.a), l.z), [xb] = m.projetar(regua.x(l.b), l.z), [x1] = m.projetar(regua.x(l.w), l.z);
      c.globalAlpha = forca * 0.75; c.strokeStyle = GIZ; c.lineWidth = 3; c.lineCap = 'butt'; c.setLineDash(l.s.firme ? [] : [7, 8]); c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y); c.stroke(); c.setLineDash([]);
      c.beginPath(); for (const x of [xa, xb]) { c.moveTo(x, y - 9); c.lineTo(x, y + 9); } c.stroke();
      c.globalAlpha = forca * 0.9; c.fillStyle = GIZ; c.font = `400 ${m.miudo ? 14 : 18}px Heros, sans-serif`; c.textBaseline = 'middle';
      for (const [x, v, lado] of [[xa, l.s.de, -1], [xb, l.s.ate, 1]]) { if (Math.abs(x + lado * 20 - x1) < 48) continue; const t = ponta(l.s, v), cabe = Math.abs(x + lado * (12 + c.measureText(t).width) - m.W / 2) < beira; const larga = c.measureText(t).width, tx = (lado < 0) === cabe ? x - 8 - larga : x + 8; if (!m.estreito && tx + larga > l.falaDe - 4 && tx < l.falaDe + l.largo + 4) continue; c.textAlign = (lado < 0) === cabe ? 'right' : 'left'; c.fillText(t, x + (cabe ? lado * 8 : -lado * 4), cabe ? y : y + 16); } // até onde dá para arrastar
      seta(c, l, y, x0, x1, forca); c.globalAlpha = forca; c.fillStyle = GIZ; c.beginPath(); c.arc(x0, y, 6, 0, 7); c.fill();
    }
    if (perfil && emCena(pos, 1)) { // o outro jogador fica no lugar dele, para comparar
      const q = riscoDe(outro()), [x, y] = m.projetar(regua.x(prende(Math.log(q), -LIMITE, LIMITE)), zPista), texto = `${PERFIL[p][outro()][1]} ${vezes(q)}×`;
      c.globalAlpha = 0.5; carimbar(c, folhas.frente[1], null, prende(x, 40, m.W - 40), y, altoJogador * 0.86); c.globalAlpha = 1; c.font = `700 ${m.estreito ? 16 : m.baixo ? 14 : 20}px Heros, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const L = c.measureText(texto).width, folga = m.estreito ? 14 : m.projetar(-52, zPista)[0] + 9, tx = prende(x, L / 2 + folga, m.W - L / 2 - folga), ty = y - altoJogador * 0.86 - 10; c.fillStyle = 'rgba(13,38,21,.82)'; c.fillRect(tx - L / 2 - 7, ty - 19, L + 14, 26); c.fillStyle = GIZ; c.fillText(texto, tx, ty);
    }
    const mexidos = linhas.filter(l => Math.abs(l.w) >= 0.02);
    if (!m.estreito && mexidos.length > 1 && emCena(pos, 1)) { // a conta, do outro lado do meio de campo
      const [x, y] = m.projetar(0, zPista), lado = cox.risco(p, estado) > 1 ? -1 : 1; c.globalAlpha = 1; c.textAlign = lado < 0 ? 'right' : 'left'; c.textBaseline = 'middle'; c.fillStyle = GIZ; c.font = `700 ${m.baixo ? 15 : 21}px Heros, sans-serif`; c.shadowColor = 'rgba(4,20,9,.9)'; c.shadowBlur = 6;
      c.fillText(`${mexidos.map(l => fator(l.w)).join(' × ')} ≈ ${vezes(cox.risco(p, estado))}`, x + lado * 20, y + 4); c.shadowBlur = 0;
    }
    // o jogador vai para onde os pesos juntos mandam
    const alvo = prende(Math.log(cox.risco(p, estado)), -LIMITE, LIMITE), anda = boneco.andar(alvo, agora, parado());
    const [x0, y] = m.projetar(0, zPista), x = prende(m.projetar(regua.x(boneco.w), zPista)[0], 40, m.W - 40), corAqui = boneco.w > 0 ? AMARELO : AZUL;
    c.globalAlpha = forca * 0.9; c.strokeStyle = corAqui; c.lineWidth = 5; c.setLineDash([15, 10]); c.beginPath(); c.moveTo(x0, y + 5); c.lineTo(x, y + 5); c.stroke(); c.setLineDash([]);
    c.fillStyle = GIZ; c.beginPath(); c.arc(x0, y + 5, 7, 0, 7); c.fill(); c.globalAlpha = forca;
    if (emCena(pos, 1)) regua.jogador(c, folhas, x, y, altoJogador, anda, alvo < boneco.w, agora, 3, boneco.w > 0.6); c.globalAlpha = 1;
    return anda;
  }

  function trocar(q) { if (q === p) return; cancelAnimationFrame(demo); demo = 0; estados[p] = estado; p = q; if (perfil) estado = cox.perfil(p, perfis[p][perfil]); else estado = estados[q] || cox.media(q); montar(); m.refazer(1); }
  no.querySelectorAll('[data-posicao]').forEach(b => b.addEventListener('click', () => { assumir(); aoTrocar(b.dataset.posicao); }));
  botoes.forEach(b => b.addEventListener('click', () => partir(b.dataset.perfil)));
  montar();
  return { n: 1, medir, vista: () => vista, pintar, trocar, heroi: () => { const [x, y] = m.naVista(vista, regua.x(boneco.w), zPista); return { x: prende(x, 40, m.W - 40), y, alto: altoJogador }; } };
}
