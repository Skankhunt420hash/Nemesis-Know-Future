const decisionEl = document.getElementById('decision');
const contextEl = document.getElementById('context');
const outputEl = document.getElementById('output');
const template = document.getElementById('scenario-template');
const simulateBtn = document.getElementById('simulate');
const copyBtn = document.getElementById('copy');
const shareHeadlineEl = document.getElementById('shareHeadline');
const shareBodyEl = document.getElementById('shareBody');

const defaultDecision = 'Soll ich diese Entscheidung wirklich treffen?';
const quickPromptButtons = Array.from(document.querySelectorAll('[data-prompt]'));
decisionEl.value = defaultDecision;

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function hashScore(text) {
  let n = 0;
  for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return n;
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

function buildScenario(decision, context, kind) {
  const seed = hashScore(`${kind}|${decision}|${context}`);
  const category = classifyDecision(decision);
  const tone = kind === 'A' ? 'Wenn du es tust' : 'Wenn du es lässt';
  const opposite = kind === 'A' ? 'mutig, aber teuer' : 'sicherer, aber zäh';
  const title = kind === 'A' ? 'Timeline A' : 'Timeline B';
  const summaryByCategory = {
    career: kind === 'A' ? 'Mehr Autonomie, mehr kurzfristiger Druck, dafür schnellerer Kurswechsel.' : 'Mehr finanzielle Ruhe, aber wachsende innere Reibung im Arbeitsalltag.',
    relationship: kind === 'A' ? 'Mehr Ehrlichkeit, mehr emotionale Wucht, dafür weniger Selbstbetrug.' : 'Mehr äußerer Frieden, aber mehr schleichende Spannung im Inneren.',
    move: kind === 'A' ? 'Mehr Aufbruch, mehr Unsicherheit, dafür größere neue Optionen.' : 'Mehr Vertrautheit, aber steigende Frage, ob du dich klein hältst.',
    education: kind === 'A' ? 'Mehr Lernchance, mehr Aufwand, dafür ein klarerer Wachstumspfad.' : 'Mehr Komfort, aber das Gefühl, eine Tür bewusst zuzulassen.',
    general: kind === 'A' ? 'Mehr Klarheit, mehr Reibung, schneller Bruch mit dem Alten.' : 'Mehr Stabilität, mehr Zweifel, langsamer Verlust von Momentum.'
  };
  const summary = summaryByCategory[category];

  const score = {
    geld: clamp(55 + (seed % 18) * (kind === 'A' ? 1 : -1), 0, 100),
    beziehungen: clamp(52 + ((seed >> 3) % 20) * (kind === 'A' ? -1 : 1), 0, 100),
    belastung: clamp(48 + ((seed >> 5) % 26) * (kind === 'A' ? 1 : -1), 0, 100),
    chancen: clamp(50 + ((seed >> 7) % 24) * (kind === 'A' ? 1 : -1), 0, 100),
  };

  const direct = kind === 'A';
  const bullets = buildBullets(kind, decision);
  const steps = [
    {
      label: 'In 7 Tagen',
      title: kind === 'A' ? 'Erleichterung + Chaos' : 'Ruhe + offene Schleife',
      text: kind === 'A'
        ? `Du spürst Druckabfall, aber die ersten Folgen sind real. Gespräche werden ehrlich, nicht angenehm.`
        : `Nach außen bleibt vieles gleich, innerlich wächst die Reibung. Du verschiebst das Gespräch, nicht das Problem.`,
      bullets: [bullets.geld, bullets.beziehungen, bullets.risiko, bullets.unerwartet]
    },
    {
      label: 'In 3 Monaten',
      title: kind === 'A' ? 'Neustrukturierung' : 'Erosion durch Stillstand',
      text: kind === 'A'
        ? `Neue Routinen entstehen. Kosten sind sichtbar, aber du gewinnst Handlungsspielraum zurück.`
        : `Die ursprüngliche Unsicherheit bleibt. Du zahlst mit Energie, weil Unentschlossenheit ein stiller Mieter ist.`,
      bullets: [
        direct ? 'Chancen werden sichtbarer, weil du wieder aktiv kalibrieren kannst.' : 'Komfort bleibt, aber der Preis ist oft diffuse psychische Belastung.',
        direct ? 'Die erste neue Stabilität kommt meist aus Struktur, nicht aus Motivation.' : 'Du bleibst funktional, aber weniger lebendig.',
      ]
    },
    {
      label: 'In 1 Jahr',
      title: kind === 'A' ? 'Identitätsschub' : 'Verpasster Pivot' ,
      text: kind === 'A'
        ? `Die Entscheidung wird Teil deiner Biografie. Nicht alles ist besser, aber es ist deins.`
        : `Du hast Stabilität gehalten, aber ein Teil von dir fragt weiter, was möglich gewesen wäre.`,
      bullets: [
        direct ? 'Mehr Identität durch Handlung, weniger durch Ausrede.' : 'Mehr Selbstschutz, aber weniger Expansion.',
        direct ? 'Beziehungen, Geld und Stress sind nicht perfekt — nur klarer verteilt.' : 'Die Risiken werden leiser, aber nicht kleiner.',
      ]
    },
    {
      label: 'In 5 Jahren',
      title: kind === 'A' ? 'Klarer Kurs' : 'Konservierte Unsicherheit',
      text: kind === 'A'
        ? `Mehr Wahrscheinlichkeit für eine saubere Geschichte: schmerzhafte Abzweigung, aber weniger Selbstbetrug.`
        : `Du profitierst von dem, was du bewahrt hast — und trägst zugleich die Rechnung des Nicht-Entscheidens.`,
      bullets: [
        direct ? 'Die Entscheidung wirkt später oft kleiner als der Mut, sie damals zu treffen.' : 'Das Nicht-Tun schützt vor Schock, aber nicht vor später Reue.',
        direct ? 'Unerwartete Folge: Du vertraust deiner eigenen Handlungsfähigkeit mehr.' : 'Unerwartete Folge: du gewöhnst dich daran, dein Bauchgefühl zu übergehen.',
      ]
    },
  ];

  return { title, tone, opposite, summary, score, steps, category };
}

function meterLabel(key) {
  return { geld: 'Geld', beziehungen: 'Beziehungen', belastung: 'Belastung', chancen: 'Chancen' }[key];
}

function meterColor(key, value, kind) {
  if (key === 'belastung') return kind === 'A' ? 'linear-gradient(90deg,#ff6b8a,#ffb36b)' : 'linear-gradient(90deg,#57e39f,#7c6cff)';
  return value >= 60 ? 'linear-gradient(90deg,#57e39f,#4fd1ff)' : 'linear-gradient(90deg,#ffcc66,#ff6b8a)';
}

function render() {
  const decision = decisionEl.value.trim() || defaultDecision;
  const context = contextEl.value.trim();
  const scenarios = [buildScenario(decision, context, 'A'), buildScenario(decision, context, 'B')];

  outputEl.innerHTML = '';
  for (const scenario of scenarios) {
    const node = template.content.cloneNode(true);
    node.querySelector('.scenario-label').textContent = scenario.tone;
    node.querySelector('.scenario-title').textContent = scenario.title;
    node.querySelector('.scenario-summary').textContent = `${scenario.summary} · ${scenario.opposite}`;

    const meterGrid = node.querySelector('.meter-grid');
    for (const [key, value] of Object.entries(scenario.score)) {
      const meter = document.createElement('div');
      meter.className = 'meter';
      meter.innerHTML = `<span>${meterLabel(key)}: ${value}%</span><div class="bar"><i style="width:${value}%;background:${meterColor(key, value, scenario.title === 'Timeline A' ? 'A' : 'B')}"></i></div>`;
      meterGrid.appendChild(meter);
    }

    const stepsEl = node.querySelector('.steps');
    scenario.steps.forEach((step) => {
      const stepEl = document.createElement('div');
      stepEl.className = 'step';
      stepEl.innerHTML = `<h3>${step.label} · ${step.title}</h3><p>${step.text}</p>${step.bullets?.length ? `<ul>${step.bullets.map((item) => `<li>${item}</li>`).join('')}</ul>` : ''}`;
      stepsEl.appendChild(stepEl);
    });

    outputEl.appendChild(node);
  }

  const headline = `„ChatGPT zeigte mir meine Zukunft, wenn ich ${decision.replace(/[?.!]+$/,'')}.“`;
  const body = `${scenarios[0].title}: ${scenarios[0].summary} | ${scenarios[1].title}: ${scenarios[1].summary}`;
  shareHeadlineEl.textContent = headline;
  shareBodyEl.textContent = body;
  copyBtn.dataset.clipboard = `${headline}\n${context ? `Kontext: ${context}\n` : ''}${body}\n\nHinweis: Szenario-Simulator, keine Vorhersage.`;
}

simulateBtn.addEventListener('click', render);
quickPromptButtons.forEach((button) => {
  button.addEventListener('click', () => {
    decisionEl.value = button.dataset.prompt || defaultDecision;
    decisionEl.focus();
    render();
  });
});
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

decisionEl.addEventListener('input', render);
contextEl.addEventListener('input', render);
render();
