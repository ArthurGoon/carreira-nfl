// O Cox da tese, com os números de docs/dados.json: risco relativo = exp(soma de beta * (valor - média) / desvio).
// Aqui ficam também os nomes de gente, os limites observados na base e o que não pode acontecer junto.
const virgula = (v, casas = 1) => v.toFixed(casas).replace('.', ',');
const jogos = v => v < 0.5 ? 'nenhum jogo perdido' : v < 1.5 ? '1 jogo perdido' : `${Math.round(v)} jogos perdidos`;

// de, ate: percentis 5 e 95 da base. firme: significativo no Cox, no Aalen e no Cox-Aalen (síntese do capítulo 4).
export const SINAIS = {
  RB: [
    { nome: 'games_missed', de: 0, ate: 15, passo: 1, firme: true, texto: jogos, rotulo: 'Jogos perdidos' },
    { nome: 'team_rushing_yards_share', de: 0.65, ate: 0.01, passo: 0.01, texto: v => `${Math.round(v * 100)}% das jardas corridas do time`, rotulo: 'Parte das jardas corridas do time' },
    { nome: 'observed_career_lag_ypc', de: 5.3, ate: 3.5, passo: 0.1, firme: true, texto: v => `${virgula(v)} jardas por corrida`, rotulo: 'Jardas por corrida na carreira' },
    { nome: 'depth_team', de: 1, ate: 3, passo: 1, firme: true, texto: v => ['titular', 'primeiro reserva', 'segundo reserva'][Math.round(v) - 1], rotulo: 'Lugar no elenco' },
  ],
  QB: [
    // abaixo de 7% (percentil 25) está quem quase não entrou em campo, e ali as duas medidas deixam de andar juntas
    { nome: 'team_pass_attempts_share', de: 1, ate: 0.07, passo: 0.01, firme: true, junto: { nome: 'offense_pct', a: 0.369, b: 0.633 }, texto: v => `${Math.round(v * 100)}% dos passes do time`, rotulo: 'Parte dos passes do time que ele lançou' },
    { nome: 'passer_rating', de: 115, ate: 41, passo: 1, firme: true, texto: v => `nota de passe ${Math.round(v)} de 158`, rotulo: 'Nota de passe, de 0 a 158' },
    { nome: 'observed_career_lag_td_pct', de: 0.063, ate: 0.024, passo: 0.001, texto: v => `${virgula(v * 100)}% de touchdowns`, rotulo: 'Passes que viraram touchdown na carreira' },
  ],
  WR: [
    { nome: 'team_targets_share', de: 0.28, ate: 0.01, passo: 0.01, firme: true, texto: v => `alvo de ${Math.round(v * 100)}% dos passes`, rotulo: 'Parte dos passes do time lançados para ele' },
    { nome: 'age', de: 22, ate: 31, passo: 1, firme: true, texto: v => `${Math.round(v)} anos, mesmo tempo de liga`, rotulo: 'Idade, com os mesmos anos de liga' },
    { nome: 'games_missed', de: 0, ate: 15, passo: 1, firme: true, texto: jogos, rotulo: 'Jogos perdidos' },
    { nome: 'height', de: 68, ate: 76, passo: 1, texto: v => `${virgula(v * 0.0254, 2)} m de altura`, rotulo: 'Altura' },
  ],
};
// quem perde jogos não concentra a bola: teto da fatia (percentil 95 da base) = a - b * jogos perdidos
const TETO = { RB: { fatia: 'team_rushing_yards_share', a: 0.77, b: 0.048 }, WR: { fatia: 'team_targets_share', a: 0.34, b: 0.0235 } };

export function criarCox(modelo) {
  const um = (p, nome, v) => { const q = modelo[p][nome]; return q.beta * (v - q.media) / q.dp; };
  const cox = {
    media: p => Object.fromEntries(SINAIS[p].map(s => [s.nome, modelo[p][s.nome].media])),
    // quanto um sinal move o logaritmo do risco
    peso(p, s, v) {
      let w = um(p, s.nome, v);
      if (s.junto) { // quem lança mais também joga mais: a participação segue a reta da base, e o médio tem a participação típica da fatia dele
        const { nome, a, b } = s.junto, q = x => um(p, nome, Math.min(1, a * x + b)); w += q(v) - q(modelo[p][s.nome].media);
      }
      return w;
    },
    risco: (p, estado) => Math.exp(SINAIS[p].reduce((soma, s) => soma + cox.peso(p, s, estado[s.nome]), 0)),
    // um perfil da base, dentro do alcance dos controles
    perfil: (p, valores) => SINAIS[p].reduce((e, s) => cox.mudar(p, e, s, valores[s.nome]), cox.media(p)),
    // devolve o estado com o sinal mudado e, se a combinação não existe na base, com o outro empurrado junto
    mudar(p, estado, s, v) {
      const a = Math.min(s.de, s.ate), b = Math.max(s.de, s.ate), novo = { ...estado, [s.nome]: Math.max(a, Math.min(b, v)) }, t = TETO[p];
      if (!t) return novo; const teto = Math.max(0.01, t.a - t.b * novo.games_missed);
      if (novo[t.fatia] > teto) { if (s.nome === t.fatia) novo.games_missed = Math.max(0, Math.floor((t.a - novo[t.fatia]) / t.b)); else novo[t.fatia] = teto; }
      return novo;
    },
  };
  return cox;
}

// abaixo de 2, com duas casas, para bater com a porcentagem ao lado
export const vezes = r => r >= 10 ? '10+' : virgula(r, r === 1 || r >= 1.995 ? 1 : 2);
// o efeito de um sinal como multiplicador: ×1,63 aumenta o risco em 63%
export const fator = w => virgula(Math.exp(w), 2);
// o valor sozinho, para as pontas do trilho
export const ponta = (s, v) => s.nome === 'depth_team' ? (v < 2 ? 'titular' : '2º reserva') : s.nome === 'games_missed' ? `${v}` : s.nome === 'height' ? `${virgula(v * 0.0254, 2)} m` : s.nome === 'age' ? `${v} anos` : s.texto(v).match(/[\d,]+%?/)[0];
