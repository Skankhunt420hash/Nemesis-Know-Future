const decisionEl = document.getElementById('decision');
const contextEl = document.getElementById('context');
const outputEl = document.getElementById('output');
const template = document.getElementById('scenario-template');
const simulateBtn = document.getElementById('simulate');
const copyBtn = document.getElementById('copy');
const shareHeadlineEl = document.getElementById('shareHeadline');
const shareBodyEl = document.getElementById('shareBody');
const statusEl = document.getElementById('status');
const providerEl = document.getElementById('providerBadge');

const defaultDecision = 'Soll ich diese Entscheidung wirklich treffen?';
const quickPromptButtons = Array.from(document.querySelectorAll('[data-prompt]'));

decisionEl.value = defaultDecision;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, Number(v) || 0));
}

function hashScore(text) {
  let n = 0;
  for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return n;
}

function setStatus(text, tone = 'neutral') {
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;
}

function setProvider(provider, model) {
  providerEl.textContent = provider ? `AI: ${provider}${model ? ` · ${model}` : ''}` : 'AI: lokal';
}

function buildBullets(kind, decision) {
  const direct = kind === 'A';
  const subject = decision.toLowerCase();
  return {
    geld: direct ? 'Kurzfristig mehr finanzielle Bewegung, evtl. Wechselkosten oder Übergangslücken.' : 'Finanziell erstmal stabiler, aber mögliche Opportunitätskosten bleiben im Hintergrund.',
    beziehungen: direct ? 'Beziehungen sortieren sich hart, aber ehrlicher.' : 'Weniger externer Bruch, dafür mehr unausgesprochene Spannung.',
    risiko: direct ? 'Akute Reibung, Gegenreaktionen, Einsamkeitsfenster.' : 'Langes Verharren kann Selbstvertrauen und Momentum langsam aushöhlen.',
    unerwartet: direct ? `Unerwartet könnte genau ${subject} eine neue Tür öffnen, weil du klarer wirkst.` : `Unerwartet kann das Nicht-Tun rund um „${decision}“ später größer wirken als heute.`
  };
}

function classifyDecision(decision) {
  const text = decision.toLowerCase();
  if (/künd|job|arbeit|chef|firma|selbstst/.test(text)) return 'career';
  if (/freund|freundin|beziehung|trennung|ehe|partner/.test(text)) return 'relationship';
  if (/auswand|umzieh|stadt|land|wegziehen/.test(text)) return 'move';
  if (/ausbildung|studium|uni|schule|kurs|lernen/.test(text)) return 'education';
  return 'general';
}

function buildLocalScenario(decision, context, kind) {
  const seed = hashScore(`${kind}|${decision}|${context}`);
  const category = classifyDecision(decision);
  const tone = kind === 'A' ? 'Wenn du es tust' : 'Wenn du es nicht tust';
  const opposite = kind === 'A' ? 'mutig, aber teuer' : 'sicherer, aber zäh';
  const title = kind === 'A' ? 'Timeline A' : 'Timeline B';
  const summaryByCategory = {
    career: kind === 'A' ? 'Mehr Autonomie, mehr kurzfristiger Druck, dafür schnellerer Kurswechsel.' : 'Mehr finanzielle Ruhe, aber wachsende innere Reibung im Arbeitsalltag.',
    relationship: kind === 'A' ? 'Mehr Ehrlichkeit, mehr emotionale Wucht, dafür weniger Selbstbetrug.' : 'Mehr äußerer Frieden, aber mehr schleichende Spannung im Inneren.',
    move: kind === 'A' ? 'Mehr Aufbruch, mehr Unsicherheit, dafür größere neue Optionen.' : 'Mehr Vertrautheit, aber steigende Frage, ob du dich klein hältst.',
    education: kind === 'A' ? 'Mehr Lernchance, mehr Aufwand, dafür ein klarerer Wachstumspfad.' : 'Mehr Komfort, aber das Gefühl, eine Tür bewusst zuzulassen.',
    general: kind === 'A' ? 'Mehr Klarheit, mehr Reibung, schneller Bruch mit dem Alten.' : 'Mehr Stabilität, mehr Zweifel, langsamer Verlust von Momentum.'
  };

  const direct = kind === 'A';
  const bullets = buildBullets(kind, decision);

  return {
    id: kind,
    label: title,
    tone,
    summary: summaryByCategory[category],
    opposite,
    scores: {
      geld: clamp(55 + (seed % 18) * (kind === 'A' ? 1 : -1), 0, 100),
      beziehungen: clamp(52 + ((seed >> 3) % 20) * (kind === 'A' ? -1 : 1), 0, 100),
      belastung: clamp(48 + ((seed >> 5) % 26) * (kind === 'A' ? 1 : -1), 0, 100),
      chancen: clamp(50 + ((seed >> 7) % 24) * (kind === 'A' ? 1 : -1), 0, 100),
    },
    steps: [
      {
        label: 'In 7 Tagen',
        title: kind === 'A' ? 'Erleichterung + Chaos' : 'Ruhe + offene Schleife',
        text: kind === 'A'
          ? 'Du spürst Druckabfall, aber die ersten Folgen sind real. Gespräche werden ehrlich, nicht angenehm.'
          : 'Nach außen bleibt vieles gleich, innerlich wächst die Reibung. Du verschiebst das Gespräch, nicht das Problem.',
        bullets: [bullets.geld, bullets.beziehungen, bullets.risiko, bullets.unerwartet],
      },
      {
        label: 'In 3 Monaten',
        title: kind === 'A' ? 'Neustrukturierung' : 'Erosion durch Stillstand',
        text: kind === 'A'
          ? 'Neue Routinen entstehen. Kosten sind sichtbar, aber du gewinnst Handlungsspielraum zurück.'
          : 'Die ursprüngliche Unsicherheit bleibt. Du zahlst mit Energie, weil Unentschlossenheit ein stiller Mieter ist.',
        bullets: [
          direct ? 'Chancen werden sichtbarer, weil du wieder aktiv kalibrieren kannst.' : 'Komfort bleibt, aber der Preis ist oft diffuse psychische Belastung.',
          direct ? 'Die erste neue Stabilität kommt meist aus Struktur, nicht aus Motivation.' : 'Du bleibst funktional, aber weniger lebendig.',
        ],
      },
      {
        label: 'In 1 Jahr',
        title: kind === 'A' ? 'Identitätsschub' : 'Verpasster Pivot',
        text: kind === 'A'
          ? 'Die Entscheidung wird Teil deiner Biografie. Nicht alles ist besser, aber es ist deins.'
          : 'Du hast Stabilität gehalten, aber ein Teil von dir fragt weiter, was möglich gewesen wäre.',
        bullets: [
          direct ? 'Mehr Identität durch Handlung, weniger durch Ausrede.' : 'Mehr Selbstschutz, aber weniger Expansion.',
          direct ? 'Beziehungen, Geld und Stress sind nicht perfekt — nur klarer verteilt.' : 'Die Risiken werden leiser, aber nicht kleiner.',
        ],
      },
      {
        label: 'In 5 Jahren',
        title: kind === 'A' ? 'Klarer Kurs' : 'Konservierte Unsicherheit',
        text: kind === 'A'
          ? 'Mehr Wahrscheinlichkeit für eine saubere Geschichte: schmerzhafte Abzweigung, aber weniger Selbstbetrug.'
          : 'Du profitierst von dem, was du bewahrt hast — und trägst zugleich die Rechnung des Nicht-Entscheidens.',
        bullets: [
          direct ? 'Die Entscheidung wirkt später oft kleiner als der Mut, sie damals zu treffen.' : 'Das Nicht-Tun schützt vor Schock, aber nicht vor später Reue.',
          direct ? 'Unerwartete Folge: Du vertraust deiner eigenen Handlungsfähigkeit mehr.' : 'Unerwartete Folge: du gewöhnst dich daran, dein Bauchgefühl zu übergehen.',
        ],
      },
    ],
  };
}

function buildLocalResponse(decision, context) {
  return {
    disclaimer: 'Szenario-Simulator, keine Vorhersage.',
    shareHook: `„ChatGPT zeigte mir meine Zukunft, wenn ich ${decision.replace(/[?.!]+$/,'')}.“`,
    provider: 'lokal',
    model: 'fallback',
    timelines: [buildLocalScenario(decision, context, 'A'), buildLocalScenario(decision, context, 'B')],
  };
}

function meterLabel(key) {
  return { geld: 'Geld', beziehungen: 'Beziehungen', belastung: 'Belastung', chancen: 'Chancen' }[key];
}

function meterColor(key, value, kind) {
  if (key === 'belastung') return kind === 'A' ? 'linear-gradient(90deg,#ff6b8a,#ffb36b)' : 'linear-gradient(90deg,#57e39f,#7c6cff)';
  return value >= 60 ? 'linear-gradient(90deg,#57e39f,#4fd1ff)' : 'linear-gradient(90deg,#ffcc66,#ff6b8a)';
}

function renderSimulation(result, context = '') {
  outputEl.innerHTML = '';
  result.timelines.forEach((scenario) => {
    const node = template.content.cloneNode(true);
    node.querySelector('.scenario-label').textContent = scenario.tone;
    node.querySelector('.scenario-title').textContent = scenario.label || scenario.title;
    node.querySelector('.scenario-summary').textContent = `${scenario.summary} · ${scenario.opposite}`;

    const meterGrid = node.querySelector('.meter-grid');
    for (const [key, value] of Object.entries(scenario.scores || {})) {
      const meter = document.createElement('div');
      meter.className = 'meter';
      meter.innerHTML = `<span>${meterLabel(key)}: ${value}%</span><div class="bar"><i style="width:${value}%;background:${meterColor(key, value, scenario.id)}"></i></div>`;
      meterGrid.appendChild(meter);
    }

    const stepsEl = node.querySelector('.steps');
    (scenario.steps || []).forEach((step) => {
      const stepEl = document.createElement('div');
      stepEl.className = 'step';
      stepEl.innerHTML = `<h3>${step.label} · ${step.title}</h3><p>${step.text}</p>${step.bullets?.length ? `<ul>${step.bullets.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''}`;
      stepsEl.appendChild(stepEl);
    });

    outputEl.appendChild(node);
  });

  shareHeadlineEl.textContent = result.shareHook;
  shareBodyEl.textContent = result.timelines.map((item) => `${item.label}: ${item.summary}`).join(' | ');
  copyBtn.dataset.clipboard = `${result.shareHook}\n${context ? `Kontext: ${context}\n` : ''}${shareBodyEl.textContent}\n\nHinweis: ${result.disclaimer}`;
  setProvider(result.provider, result.model);
}

async function fetchSimulation(decision, context) {
  const response = await fetch('/api/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, context }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.error || 'Simulation fehlgeschlagen');
  return data;
}

async function runSimulation() {
  const decision = decisionEl.value.trim() || defaultDecision;
  const context = contextEl.value.trim();

  simulateBtn.disabled = true;
  simulateBtn.textContent = 'Simuliert...';
  setStatus('AI analysiert gerade beide Zukunftslinien...', 'loading');

  try {
    const result = await fetchSimulation(decision, context);
    renderSimulation(result, context);
    setStatus('Echte AI-Simulation geladen.', 'success');
  } catch (error) {
    const fallback = buildLocalResponse(decision, context);
    renderSimulation(fallback, context);
    setStatus(`AI gerade nicht erreichbar — lokaler Fallback aktiv.`, 'warning');
    console.error(error);
  } finally {
    simulateBtn.disabled = false;
    simulateBtn.textContent = 'Simulation starten';
  }
}

quickPromptButtons.forEach((button) => {
  button.addEventListener('click', () => {
    decisionEl.value = button.dataset.prompt || defaultDecision;
    decisionEl.focus();
  });
});

simulateBtn.addEventListener('click', runSimulation);
copyBtn.addEventListener('click', async () => {
  const text = copyBtn.dataset.clipboard || '';
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    copyBtn.textContent = 'Kopiert ✓';
    setTimeout(() => (copyBtn.textContent = 'Screenshot-Text kopieren'), 1200);
  } catch {
    copyBtn.textContent = 'Kopieren nicht möglich';
    setTimeout(() => (copyBtn.textContent = 'Screenshot-Text kopieren'), 1200);
  }
});

renderSimulation(buildLocalResponse(defaultDecision, ''), '');
setStatus('Bereit für echte AI-Simulation.', 'neutral');
