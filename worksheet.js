const $ = id => document.getElementById(id);
const questionsEl = $('questions');
let showAnswers = false;
let exercises = [];
let orientation = 'portrait';

const printPageStyle = document.createElement('style');
document.head.appendChild(printPageStyle);

const aPools = {
  basic: [1, -1],
  mixed: [1, -1, 2, -2],
  challenge: [1, -1, 2, -2, 3, -3]
};

function fmt(value) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2))).replace('.', ',');
}

function term(coefficient, power, first = false) {
  if (!coefficient) return '';
  const sign = coefficient < 0 ? '-' : first ? '' : '+';
  const abs = Math.abs(coefficient);
  const number = abs === 1 && power ? '' : abs;
  const variable = power === 2 ? 'x^2' : power === 1 ? 'x' : '';
  return `${first ? sign : sign}${number}${variable}`;
}

function functionTex(ex) {
  return `f(x)=${term(ex.a, 2, true)}${term(ex.b, 1)}${term(ex.c, 0)}`;
}

function answerData(ex) {
  const xv = -ex.b / (2 * ex.a);
  const yv = ex.a * xv * xv + ex.b * xv + ex.c;
  return {
    a: ex.a, b: ex.b, c: ex.c,
    roots: `${ex.roots[0]} e ${ex.roots[1]}`,
    vertex: `(${fmt(xv)}, ${fmt(yv)})`
  };
}

function generateExercises() {
  const count = Number($('countSelect').value);
  const pool = aPools[$('levelSelect').value];
  const used = new Set();
  exercises = [];
  while (exercises.length < count) {
    const roots = [];
    while (roots.length < 2) {
      const root = Math.floor(Math.random() * 9) - 4;
      if (!roots.includes(root)) roots.push(root);
    }
    roots.sort((x, y) => x - y);
    const a = pool[Math.floor(Math.random() * pool.length)];
    const b = -a * (roots[0] + roots[1]);
    const c = a * roots[0] * roots[1];
    const key = `${a}-${b}-${c}`;
    if (used.has(key)) continue;
    used.add(key);
    exercises.push({ a, b, c, roots });
  }
  render();
}

function render() {
  const perPage = orientation === 'landscape' ? 6 : 5;
  const pageSizes = [];
  for (let remaining = exercises.length; remaining > 0; remaining -= perPage) {
    pageSizes.push(Math.min(perPage, remaining));
  }
  let offset = 0;
  questionsEl.innerHTML = pageSizes.map((pageSize, pageIndex) => {
    const pageExercises = exercises.slice(offset, offset + pageSize);
    const pageStart = offset;
    offset += pageSize;
    return `<section class="question-page">
      ${pageIndex ? `<div class="continuation-title">FUNÇÃO QUADRÁTICA — ANALISE E CONSTRUA <span>Página ${pageIndex + 1}</span></div>` : ''}
      <div class="questions-grid">${pageExercises.map((ex, localIndex) => {
        const index = pageStart + localIndex;
        const ans = answerData(ex);
        return `<article class="question">
          <div class="question-info">
            <div class="question-heading"><span class="number">${index + 1}</span><span class="function">\\(${functionTex(ex)}\\)</span></div>
            ${[
              ['a', 'Coeficiente a:'], ['b', 'Coeficiente b:'], ['c', 'Coeficiente c:'],
              ['roots', 'Raízes:'], ['vertex', 'Vértice:']
            ].map(([key, label]) => `<div class="response"><label>${label}</label><div class="blank">${showAnswers ? ans[key] : ''}</div></div>`).join('')}
          </div>
          <canvas class="graph" data-index="${index}" aria-label="Plano cartesiano da questão ${index + 1}"></canvas>
        </article>`;
      }).join('')}</div>
    </section>`;
  }).join('');
  $('sheet').classList.toggle('show-answers', showAnswers);
  $('answersBtn').textContent = showAnswers ? 'Ocultar gabarito' : 'Mostrar gabarito';
  window.MathJax?.typesetPromise?.([questionsEl]).catch(() => {});
  requestAnimationFrame(drawAllGraphs);
}

function drawAllGraphs() {
  document.querySelectorAll('.graph').forEach(drawGrid);
}

function drawGrid(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = rect.width, h = rect.height, pad = 12, range = 10;
  const scale = Math.min((w - pad * 2) / 20, (h - pad * 2) / 20);
  const cx = w / 2, cy = h / 2;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.font = '7px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let i = -range; i <= range; i++) {
    const x = cx + i * scale, y = cy - i * scale;
    ctx.strokeStyle = i === 0 ? '#111827' : '#D9ECFA';
    ctx.lineWidth = i === 0 ? 1.2 : .7;
    ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, h - pad); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
    if (i && i % 2 === 0) {
      ctx.fillStyle = '#172B4D'; ctx.fillText(i, x, cy + 2);
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(i, cx - 3, y);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    }
  }
  if (!showAnswers) return;
  const ex = exercises[Number(canvas.dataset.index)];
  ctx.save(); ctx.beginPath(); ctx.rect(pad, pad, w - pad * 2, h - pad * 2); ctx.clip();
  ctx.strokeStyle = '#F47B5F'; ctx.lineWidth = 2; ctx.beginPath();
  for (let px = pad, started = false; px <= w - pad; px++) {
    const x = (px - cx) / scale;
    const y = ex.a * x * x + ex.b * x + ex.c;
    const py = cy - y * scale;
    if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
  }
  ctx.stroke(); ctx.restore();
}

function updateOrientation() {
  orientation = $('orientationSelect').value;
  document.documentElement.classList.toggle('print-landscape', orientation === 'landscape');
  printPageStyle.textContent = `@media print { @page { size: A4 ${orientation}; margin: 6mm; } }`;
  render();
}

$('generateBtn').addEventListener('click', generateExercises);
$('countSelect').addEventListener('change', generateExercises);
$('levelSelect').addEventListener('change', generateExercises);
$('orientationSelect').addEventListener('change', updateOrientation);
$('answersBtn').addEventListener('click', () => { showAnswers = !showAnswers; render(); });
$('printBtn').addEventListener('click', () => window.print());
window.addEventListener('resize', drawAllGraphs);
window.addEventListener('beforeprint', drawAllGraphs);
generateExercises();
updateOrientation();
