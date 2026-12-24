// Desenha o jogador: parado de frente, correndo de costas (sai), de frente (volta) e de lado.
// Os quadros são desenhados uma vez e depois só copiados, para o campo inteiro andar a 60 quadros por segundo.
const CREME = '#f6ead0', SOMBRA = '#cbb48c', COURO = '#8f3d1f', FUNDO = '#54200f', PELE = '#7d4d32', TINTA = '#2a120a';
// o primeiro não tem número: vai nas fileiras do fundo, onde ele não se lê
const NUMEROS = ['', '20', '33', '7', '44', '28', '15'];
export const QUADROS = 8;

function membro(c, x0, y0, x1, y1, x2, y2, largura, cor) {
  c.strokeStyle = cor; c.lineWidth = largura; c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}

// Frente ou costas. A altura vai de 0 (pé) a 1 (alto do capacete); passo entre 0 e 1, ou null para parado.
function deFrente(c, passo, costas, numero) {
  const f = passo === null ? 0 : Math.sin(passo * 2 * Math.PI), corre = passo !== null;
  const perna = (lado, s) => {
    const sobe = corre ? Math.max(0, s) * 0.14 : 0, x = lado * 0.08;
    membro(c, x * 0.9, -0.44, x * 1.5, -0.25 - sobe * 0.7, x * 1.45, -0.17 - sobe, 0.125, lado > 0 ? FUNDO : COURO);
    membro(c, x * 1.5, -0.16 - sobe, x * 1.5, -0.1 - sobe, x * 1.5, -0.05 - sobe, 0.085, lado > 0 ? SOMBRA : CREME);
    c.fillStyle = TINTA; c.beginPath(); c.ellipse(x * 1.6, -0.028 - sobe, 0.065, 0.036, 0, 0, 7); c.fill();
  };
  perna(-1, f); perna(1, -f);
  for (const [lado, s] of [[-1, -f], [1, f]]) {
    const m = corre ? s * 0.08 : 0;
    membro(c, lado * 0.25, -0.68, lado * 0.3, -0.53 + m * 0.3, lado * (corre ? 0.2 : 0.265), -0.41 - m, 0.075, PELE);
  }
  c.fillStyle = CREME; c.beginPath(); // ombreira larga, cintura fina
  c.moveTo(-0.3, -0.66); c.bezierCurveTo(-0.33, -0.8, -0.2, -0.85, -0.09, -0.845); c.lineTo(0.09, -0.845); c.bezierCurveTo(0.2, -0.85, 0.33, -0.8, 0.3, -0.66);
  c.lineTo(0.185, -0.655); c.lineTo(0.135, -0.41); c.lineTo(-0.135, -0.41); c.lineTo(-0.185, -0.655); c.closePath(); c.fill();
  c.fillStyle = SOMBRA; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(0.09, -0.845); c.bezierCurveTo(0.2, -0.85, 0.33, -0.8, 0.3, -0.66);
  c.lineTo(0.185, -0.655); c.lineTo(0.135, -0.41); c.lineTo(0.06, -0.41); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.fillStyle = COURO; c.fillRect(-0.3, -0.7, 0.1, 0.035); c.fillRect(0.2, -0.7, 0.1, 0.035);
  c.save(); c.scale(0.01, 0.01); c.font = '700 21px Heros, sans-serif'; c.textAlign = 'center'; c.fillText(numero, 0, costas ? -54 : -51); c.restore();
  c.fillStyle = COURO; c.beginPath(); c.ellipse(0, -0.89, 0.108, 0.112, 0, 0, 7); c.fill();
  c.fillStyle = FUNDO; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(0.05, -0.88, 0.056, 0.092, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  c.fillStyle = CREME; c.fillRect(-0.016, -1, 0.032, costas ? 0.2 : 0.09);
  if (!costas) {
    c.fillStyle = TINTA; c.beginPath(); c.ellipse(0, -0.862, 0.074, 0.056, 0, 0, 7); c.fill();
    c.strokeStyle = CREME; c.lineWidth = 0.017;
    for (const y of [-0.86, -0.824]) { c.beginPath(); c.moveTo(-0.07, y); c.quadraticCurveTo(0, y + 0.024, 0.07, y); c.stroke(); }
  }
}

// De perfil, com a bola debaixo do braço.
function deLado(c, passo) {
  const corre = passo !== null, a = corre ? passo * 2 * Math.PI : 0, i = corre ? 0.1 : 0.03;
  const perna = (s, frente) => {
    const q = corre ? Math.sin(s) * 0.95 : frente ? -0.12 : 0.22, dobra = corre ? 0.25 + Math.max(0, Math.cos(s)) * 1.25 : 0.12;
    const jx = Math.sin(q) * 0.22, jy = -0.42 + Math.cos(q) * 0.2, px = jx + Math.sin(q - dobra) * 0.2, py = jy + Math.cos(q - dobra) * 0.19;
    membro(c, 0, -0.42, jx * 0.9, jy, jx + (px - jx) * 0.25, jy + (py - jy) * 0.25, 0.15, frente ? COURO : FUNDO);
    membro(c, jx + (px - jx) * 0.4, jy + (py - jy) * 0.4, px, py, px, py, 0.088, frente ? CREME : SOMBRA);
    c.save(); c.translate(px, py + 0.015); c.rotate(-(q - dobra) * 0.6); c.fillStyle = TINTA; c.beginPath(); c.ellipse(0.04, 0, 0.08, 0.037, 0, 0, 7); c.fill(); c.restore();
  };
  const balanco = corre ? Math.sin(a) * 0.9 : 0.1;
  { const ox = i, oy = -0.7, ex = ox + Math.sin(-balanco) * 0.17, ey = oy + Math.cos(balanco) * 0.16; membro(c, ox, oy, ex, ey, ex + 0.13, ey - (corre ? 0.04 : -0.1), 0.075, PELE); }
  perna(corre ? a : 0, false); perna(corre ? a + Math.PI : 0, true);
  c.fillStyle = CREME; c.beginPath(); c.moveTo(-0.17 + i, -0.68); c.bezierCurveTo(-0.17 + i, -0.82, -0.07 + i, -0.86, 0.04 + i, -0.85);
  c.bezierCurveTo(0.17 + i, -0.84, 0.21 + i, -0.74, 0.16 + i, -0.64); c.lineTo(0.12, -0.4); c.lineTo(-0.13, -0.4); c.closePath(); c.fill();
  c.fillStyle = SOMBRA; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-0.17 + i, -0.68); c.quadraticCurveTo(-0.06, -0.6, -0.02, -0.4); c.lineTo(-0.13, -0.4); c.closePath(); c.fill(); c.globalAlpha = 1;
  c.fillStyle = TINTA; c.fillRect(-0.13, -0.425, 0.25, 0.03);
  // bola e braço da frente
  c.save(); c.translate(0.13 + i, -0.52); c.rotate(-0.5); c.fillStyle = '#b4582f'; c.beginPath(); c.moveTo(-0.14, 0); c.quadraticCurveTo(0, -0.14, 0.14, 0); c.quadraticCurveTo(0, 0.14, -0.14, 0); c.fill();
  c.strokeStyle = CREME; c.lineWidth = 0.016; c.beginPath(); c.moveTo(-0.05, -0.03); c.lineTo(0.05, -0.03); c.stroke(); c.restore();
  membro(c, i - 0.03, -0.7, i - 0.06, -0.53, i + 0.13, -0.47, 0.08, PELE);
  c.fillStyle = CREME; c.beginPath(); c.ellipse(i - 0.02, -0.72, 0.115, 0.105, 0.2, 0, 7); c.fill();
  c.strokeStyle = COURO; c.lineWidth = 0.034; c.beginPath(); c.moveTo(i - 0.125, -0.655); c.quadraticCurveTo(i - 0.03, -0.6, i + 0.08, -0.65); c.stroke();
  // capacete com grade
  const x = 0.07 + i * 1.3; c.save(); c.translate(x, -0.905); c.rotate(corre ? 0.1 : 0);
  c.fillStyle = TINTA; c.beginPath(); c.ellipse(0.07, 0.035, 0.065, 0.075, 0, 0, 7); c.fill();
  c.fillStyle = COURO; c.beginPath(); c.moveTo(0.045, 0.1); c.lineTo(-0.06, 0.1); c.bezierCurveTo(-0.17, 0.07, -0.16, -0.115, 0, -0.12); c.bezierCurveTo(0.1, -0.12, 0.14, -0.05, 0.13, -0.02); c.lineTo(0.05, 0); c.closePath(); c.fill();
  c.strokeStyle = CREME; c.lineWidth = 0.024; c.beginPath(); c.arc(-0.012, -0.005, 0.105, Math.PI * 1.02, Math.PI * 1.72); c.stroke();
  c.fillStyle = TINTA; c.beginPath(); c.arc(-0.03, 0.03, 0.018, 0, 7); c.fill();
  c.lineWidth = 0.017; c.beginPath(); c.moveTo(0.04, 0.035); c.lineTo(0.15, 0.035); c.lineTo(0.142, 0.1); c.lineTo(0.045, 0.085); c.moveTo(0.13, -0.02); c.lineTo(0.15, 0.035); c.stroke(); c.restore();
}

// O cliente do fecho, com o celular na mão, no mesmo traço dos jogadores.
function cliente(c, passo) {
  const anda = passo !== null, f = anda ? Math.sin(passo * 2 * Math.PI) * 0.13 : 0;
  for (const [s, cor] of [[-1, '#1b482c'], [1, '#2a6a42']]) {
    const x = s * (anda ? f : 0.055); membro(c, s * 0.03, -0.44, x * 1.2, -0.24, x * 1.6, -0.06, 0.13, cor);
    c.fillStyle = TINTA; c.beginPath(); c.ellipse(x * 1.6 + 0.035, -0.025, 0.08, 0.034, 0, 0, 7); c.fill();
  }
  membro(c, 0.06, -0.72, 0.13, -0.56, 0.22, -0.63, 0.085, SOMBRA);
  c.fillStyle = CREME; c.beginPath(); c.moveTo(-0.15, -0.72); c.bezierCurveTo(-0.14, -0.82, -0.05, -0.83, 0, -0.83); c.bezierCurveTo(0.09, -0.83, 0.14, -0.79, 0.14, -0.7);
  c.lineTo(0.12, -0.4); c.lineTo(-0.13, -0.4); c.closePath(); c.fill();
  c.fillStyle = SOMBRA; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-0.15, -0.72); c.quadraticCurveTo(-0.05, -0.6, -0.03, -0.4); c.lineTo(-0.13, -0.4); c.closePath(); c.fill(); c.globalAlpha = 1;
  membro(c, 0.02, -0.84, 0.022, -0.82, 0.025, -0.8, 0.075, PELE);
  c.save(); c.translate(0.245, -0.655); c.rotate(-0.28); c.fillStyle = TINTA; c.beginPath(); c.roundRect(-0.035, -0.08, 0.07, 0.135, 0.012); c.fill(); c.fillStyle = '#f7c52d'; c.fillRect(-0.035, -0.066, 0.024, 0.104); c.restore();
  membro(c, 0, -0.71, 0.045, -0.545, 0.215, -0.625, 0.062, PELE); // antebraço e mão
  c.fillStyle = PELE; c.beginPath(); c.ellipse(0.225, -0.632, 0.042, 0.034, -0.5, 0, 7); c.fill();
  membro(c, -0.012, -0.72, -0.002, -0.68, 0.018, -0.625, 0.098, SOMBRA); membro(c, 0, -0.725, 0.006, -0.685, 0.024, -0.63, 0.092, CREME); // manga curta
  c.fillStyle = PELE; c.beginPath(); c.ellipse(0.04, -0.915, 0.075, 0.088, 0.1, 0, 7); c.fill(); c.beginPath(); c.ellipse(0.115, -0.9, 0.018, 0.015, 0.3, 0, 7); c.fill();
  c.fillStyle = TINTA; c.beginPath(); c.moveTo(0.1, -0.965); c.bezierCurveTo(0.09, -1.04, -0.04, -1.04, -0.06, -0.95); c.bezierCurveTo(-0.075, -0.9, -0.05, -0.85, -0.015, -0.85); c.bezierCurveTo(0, -0.9, 0.02, -0.945, 0.1, -0.965); c.fill();
  c.beginPath(); c.arc(0.082, -0.915, 0.008, 0, 7); c.fill();
}
export const folhaDoCliente = altura => folha(altura, cliente);
export const folhaDeFrente = (altura, camisa) => folha(altura, (c, p) => deFrente(c, p, false, camisa));

function folha(altura, desenhar) {
  const lado = Math.ceil(altura * 1.2), passos = [null, ...Array.from({ length: QUADROS }, (_, i) => i / QUADROS)];
  const tela = document.createElement('canvas'); tela.width = lado * passos.length; tela.height = lado;
  const c = tela.getContext('2d');
  passos.forEach((p, i) => { c.save(); c.translate(lado * (i + 0.5), altura * 1.08); c.scale(altura, altura); desenhar(c, p); c.restore(); });
  return { tela, lado, altura };
}

export function criarFolhas(altura) {
  return { frente: NUMEROS.map(n => folha(altura, (c, p) => deFrente(c, p, false, n))), costas: NUMEROS.map(n => folha(altura, (c, p) => deFrente(c, p, true, n))), lado: folha(altura, deLado) };
}

// quadro: null para parado, ou de 0 a QUADROS - 1
export function carimbar(c, folha, quadro, x, y, altura, espelho = false) {
  const { tela, lado } = folha, e = altura / folha.altura, i = quadro === null ? 0 : 1 + quadro, m = lado * e;
  if (espelho) { c.save(); c.translate(x, 0); c.scale(-1, 1); c.drawImage(tela, i * lado, 0, lado, lado, -m / 2, y - altura * 1.08, m, m); c.restore(); }
  else c.drawImage(tela, i * lado, 0, lado, lado, x - m / 2, y - altura * 1.08, m, m);
}
