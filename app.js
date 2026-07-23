const canvas = document.getElementById('graphCanvas');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

const fields = {
  fn: $('functionAnswer'),
  a: $('aAnswer'),
  b: $('bAnswer'),
  c: $('cAnswer'),
  roots: $('rootsAnswer'),
  vertex: $('vertexAnswer')
};

const modes = [
  {
    title: 'Decifre a parábola',
    prompt: 'Observe o gráfico e determine a função, os coeficientes, as raízes e o vértice.',
    instruction: 'As raízes e o vértice estão destacados para ajudar na leitura.'
  },
  {
    title: 'Conecte os coeficientes',
    prompt: 'A função já foi informada. Identifique seus coeficientes e os pontos notáveis.',
    instruction: 'Use a expressão e confira os resultados no gráfico.'
  },
  {
    title: 'Encontre o vértice',
    prompt: 'Algumas informações estão prontas. Complete o que falta usando a simetria da parábola.',
    instruction: 'Observe o eixo de simetria tracejado e o ponto de máximo ou mínimo.'
  }
];

const state = {
  round: 1, score: 0, streak: 0, modeIndex: 0,
  a: 1, b: -4, c: 3, roots: [1, 3],
  range: 8, viewCenter: { x: 0, y: 0 }, checked: false
};

function randomChallenge() {
  const roots = [];
  while (roots.length < 2) {
    const value = Math.floor(Math.random() * 9) - 4;
    if (!roots.includes(value)) roots.push(value);
  }
  roots.sort((x, y) => x - y);
  const aPool = [-2, -1, 1, 2];
  const a = aPool[Math.floor(Math.random() * aPool.length)];
  return { a, b: -a * (roots[0] + roots[1]), c: a * roots[0] * roots[1], roots };
}

function fmt(value) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2))).replace('.', ',');
}

function term(coefficient, power, first = false) {
  if (coefficient === 0) return '';
  const sign = coefficient < 0 ? '−' : first ? '' : '+';
  const abs = Math.abs(coefficient);
  const number = abs === 1 && power ? '' : abs;
  const variable = power === 2 ? 'x²' : power === 1 ? 'x' : '';
  return `${first ? sign : ` ${sign} `}${number}${variable}`;
}

function expression(a, b, c) {
  return `${term(a, 2, true)}${term(b, 1)}${term(c, 0)}`.trim();
}

function vertex() {
  const x = -state.b / (2 * state.a);
  return { x, y: state.a * x * x + state.b * x + state.c };
}

function setVisible(ids) {
  ['functionField', 'aField', 'bField', 'cField', 'rootsField', 'vertexField']
    .forEach(id => $(id).classList.toggle('hidden', !ids.includes(id)));
}

function startChallenge() {
  Object.assign(state, randomChallenge());
  state.modeIndex = (state.round - 1) % modes.length;
  state.checked = false;
  const mode = modes[state.modeIndex];
  Object.values(fields).forEach(input => {
    input.value = '';
    input.classList.remove('is-correct', 'is-wrong');
  });
  document.querySelector('.answer-wrap').classList.remove('is-correct', 'is-wrong');
  $('feedback').className = 'hidden rounded-2xl p-3 text-sm';
  $('roundNumber').textContent = state.round;
  $('modeTitle').textContent = mode.title;
  $('difficulty').textContent = state.round < 3 ? 'Aquecimento' : state.round < 6 ? 'Em movimento' : 'Subindo o nível';
  $('graphInstruction').textContent = mode.instruction;
  $('resetPointsBtn').classList.add('hidden');
  setVisible(['functionField', 'aField', 'bField', 'cField', 'rootsField', 'vertexField']);

  if (state.modeIndex === 1) {
    $('prompt').innerHTML = `Analise <strong class="text-ink">f(x) = ${expression(state.a, state.b, state.c)}</strong> e complete todos os dados.`;
    $('functionField').classList.add('hidden');
  } else if (state.modeIndex === 2) {
    $('prompt').innerHTML = `As raízes são <strong class="text-ink">${state.roots[0]} e ${state.roots[1]}</strong>, e <strong class="text-ink">a = ${state.a}</strong>. Encontre os demais dados.`;
    $('aField').classList.add('hidden');
    $('rootsField').classList.add('hidden');
  } else {
    $('prompt').textContent = mode.prompt;
  }
  draw();
  window.MathJax?.typesetPromise?.().catch(() => {});
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(Math.max(rect.width * .56, parseFloat(getComputedStyle(canvas).minHeight)) * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function metrics() {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.width / dpr, h = canvas.height / dpr, pad = 28;
  const scale = Math.min((w - pad * 2) / (state.range * 2), (h - pad * 2) / (state.range * 2));
  return { w, h, scale, cx: w / 2 - state.viewCenter.x * scale, cy: h / 2 + state.viewCenter.y * scale };
}

function toPx(x, y, m) { return [m.cx + x * m.scale, m.cy - y * m.scale]; }

function draw() {
  const m = metrics();
  ctx.clearRect(0, 0, m.w, m.h);
  ctx.fillStyle = '#FBFCFC';
  ctx.fillRect(0, 0, m.w, m.h);
  ctx.font = '10px Inter, sans-serif';
  for (let i = -20; i <= 20; i++) {
    const [x] = toPx(i, 0, m);
    const [, y] = toPx(0, i, m);
    ctx.strokeStyle = i === 0 ? '#183153' : '#E5ECEF';
    ctx.lineWidth = i === 0 ? 1.7 : 1;
    if (x >= 18 && x <= m.w - 18) {
      ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, m.h - 18); ctx.stroke();
      if (i && i % 2 === 0) { ctx.fillStyle = '#8B9AA9'; ctx.textAlign = 'center'; ctx.fillText(i, x, m.cy + 5); }
    }
    if (y >= 18 && y <= m.h - 18) {
      ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(m.w - 18, y); ctx.stroke();
      if (i && i % 2 === 0) { ctx.fillStyle = '#8B9AA9'; ctx.textAlign = 'right'; ctx.fillText(i, m.cx - 6, y + 3); }
    }
  }

  const v = vertex();
  const [vx] = toPx(v.x, 0, m);
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = '#18A999';
  ctx.beginPath(); ctx.moveTo(vx, 18); ctx.lineTo(vx, m.h - 18); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.rect(18, 18, m.w - 36, m.h - 36); ctx.clip();
  ctx.strokeStyle = '#F47B5F'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath();
  let started = false;
  for (let px = 18; px <= m.w - 18; px += 1.5) {
    const x = (px - m.cx) / m.scale;
    const y = state.a * x * x + state.b * x + state.c;
    const py = m.cy - y * m.scale;
    if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
  }
  ctx.stroke(); ctx.restore();

  state.roots.forEach(root => drawPoint(root, 0, m, '#183153', `(${root}, 0)`));
  drawPoint(v.x, v.y, m, '#18A999', `V(${fmt(v.x)}, ${fmt(v.y)})`);
  drawPoint(0, state.c, m, '#F47B5F', `(0, ${state.c})`);
}

function drawPoint(x, y, m, color, label) {
  const [px, py] = toPx(x, y, m);
  if (px < 15 || px > m.w - 15 || py < 15 || py > m.h - 15) return;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, px + 9, py - 10);
}

function number(value) {
  return Number(String(value).trim().replace(',', '.').replace(/−/g, '-'));
}

function numbers(value) {
  return (String(value).replace(/−/g, '-').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
}

function parseFunction(value) {
  let text = String(value).toLowerCase().replace(/\s/g, '').replace(/,/g, '.').replace(/−/g, '-')
    .replace(/^f\(x\)=|^y=/, '').replace(/x²/g, 'x^2');
  const match = text.match(/^([+-]?(?:\d*\.?\d*)?)x\^2([+-](?:\d*\.?\d*)x)?([+-]\d*\.?\d+)?$/);
  if (!match) return null;
  const coefficient = raw => raw === '' || raw === '+' ? 1 : raw === '-' ? -1 : Number(raw);
  return {
    a: coefficient(match[1]),
    b: match[2] ? coefficient(match[2].slice(0, -1)) : 0,
    c: match[3] ? Number(match[3]) : 0
  };
}

const near = (x, y) => Number.isFinite(x) && Math.abs(x - y) < .015;

function checkAnswers() {
  const v = vertex();
  const parsed = parseFunction(fields.fn.value);
  const rootValues = numbers(fields.roots.value).sort((x, y) => x - y);
  const vertexValues = numbers(fields.vertex.value);
  const checks = {
    fn: !!parsed && near(parsed.a, state.a) && near(parsed.b, state.b) && near(parsed.c, state.c),
    a: near(number(fields.a.value), state.a),
    b: near(number(fields.b.value), state.b),
    c: near(number(fields.c.value), state.c),
    roots: rootValues.length === 2 && rootValues.every((value, i) => near(value, state.roots[i])),
    vertex: vertexValues.length === 2 && near(vertexValues[0], v.x) && near(vertexValues[1], v.y)
  };
  if (state.modeIndex === 1) delete checks.fn;
  if (state.modeIndex === 2) { delete checks.a; delete checks.roots; }
  const elements = { fn: document.querySelector('.answer-wrap'), a: fields.a, b: fields.b, c: fields.c, roots: fields.roots, vertex: fields.vertex };
  Object.entries(checks).forEach(([key, correct]) => {
    elements[key].classList.toggle('is-correct', correct);
    elements[key].classList.toggle('is-wrong', !correct);
  });
  const correct = Object.values(checks).every(Boolean);
  const feedback = $('feedback');
  feedback.classList.remove('hidden');
  if (correct) {
    if (!state.checked) { state.score += 100 + state.streak * 10; state.streak++; }
    state.checked = true;
    $('score').textContent = state.score; $('streak').textContent = state.streak;
    feedback.className = 'rounded-2xl bg-mist p-3 text-sm text-teal celebrate';
    feedback.innerHTML = `<strong>Muito bem!</strong> A parábola tem raízes ${state.roots.join(' e ')} e vértice V(${fmt(v.x)}, ${fmt(v.y)}).`;
    $('checkBtn').textContent = 'Próximo desafio →';
  } else {
    state.streak = 0; $('streak').textContent = 0;
    feedback.className = 'rounded-2xl bg-[#FFF3EE] p-3 text-sm text-[#B84E37]';
    feedback.innerHTML = '<strong>Quase lá.</strong> Revise os campos destacados e use a dica se precisar.';
  }
}

$('answerForm').addEventListener('submit', event => {
  event.preventDefault();
  if (state.checked) { state.round++; $('checkBtn').textContent = 'Verificar resposta'; startChallenge(); }
  else checkAnswers();
});
$('newChallengeBtn').addEventListener('click', () => { state.round++; $('checkBtn').textContent = 'Verificar resposta'; startChallenge(); });
$('hintBtn').addEventListener('click', () => {
  const feedback = $('feedback');
  feedback.className = 'rounded-2xl bg-[#FFF8DF] p-3 text-sm text-[#82661D]';
  feedback.innerHTML = '<strong>Dica:</strong> use Δ = b² − 4ac. Depois calcule xᵥ = −b/(2a) e yᵥ = f(xᵥ).';
});

const modal = $('conceptModal');
function toggleModal(open) { modal.classList.toggle('hidden', !open); modal.classList.toggle('flex', open); }
$('conceptBtn').addEventListener('click', () => toggleModal(true));
$('closeModal').addEventListener('click', () => toggleModal(false));
$('understoodBtn').addEventListener('click', () => toggleModal(false));
modal.addEventListener('click', event => { if (event.target === modal) toggleModal(false); });
window.addEventListener('keydown', event => { if (event.key === 'Escape') toggleModal(false); });
window.addEventListener('resize', resizeCanvas);
startChallenge();
requestAnimationFrame(resizeCanvas);
