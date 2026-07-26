const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 4173;
const ROOT = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 20000) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, Number(v) || 0));
}

function extractJson(text) {
  const trimmed = String(text || '').trim();
  try {
    return JSON.parse(trimmed);
  } catch {}
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON object found in model output');
  return JSON.parse(match[0]);
}

function validateScenarioPayload(payload) {
  if (!payload || !Array.isArray(payload.timelines) || payload.timelines.length !== 2) {
    throw new Error('Model response missing timelines');
  }
  payload.timelines = payload.timelines.map((timeline, index) => ({
    id: timeline.id || (index === 0 ? 'A' : 'B'),
    label: timeline.label || `Timeline ${index === 0 ? 'A' : 'B'}`,
    tone: String(timeline.tone || (index === 0 ? 'Wenn du es tust' : 'Wenn du es nicht tust')),
    summary: String(timeline.summary || ''),
    opposite: String(timeline.opposite || ''),
    scores: {
      geld: clamp(timeline?.scores?.geld, 0, 100),
      beziehungen: clamp(timeline?.scores?.beziehungen, 0, 100),
      belastung: clamp(timeline?.scores?.belastung, 0, 100),
      chancen: clamp(timeline?.scores?.chancen, 0, 100),
    },
    steps: Array.isArray(timeline.steps) ? timeline.steps.slice(0, 4).map((step, stepIndex) => ({
      label: String(step.label || ['In 7 Tagen', 'In 3 Monaten', 'In 1 Jahr', 'In 5 Jahren'][stepIndex] || `Schritt ${stepIndex + 1}`),
      title: String(step.title || ''),
      text: String(step.text || ''),
      bullets: Array.isArray(step.bullets) ? step.bullets.slice(0, 4).map((item) => String(item)) : [],
    })) : [],
  }));
  payload.disclaimer = String(payload.disclaimer || 'Szenario-Simulator, keine Vorhersage.');
  payload.shareHook = String(payload.shareHook || '„ChatGPT zeigte mir meine Zukunft nach dieser Entscheidung.“');
  payload.model = String(payload.model || 'unknown');
  payload.provider = String(payload.provider || 'unknown');
  return payload;
}

function buildMessages(decision, context) {
  const contextLine = context ? `Kontext: ${context}` : 'Kontext: keiner angegeben';
  return [
    {
      role: 'system',
      content: [
        'Du bist ein deutscher Produkt-AI-Writer für eine App namens ONE DECISION.',
        'WICHTIG: Verkaufe nichts als echte Zukunftsvorhersage.',
        'Erzeuge stattdessen zwei plausible, psychologisch glaubwürdige Szenarien.',
        'Schreibe konkret, klar, teilbar, leicht viral, aber nicht esoterisch.',
        'Antworte AUSSCHLIESSLICH als JSON ohne Markdown.',
        'JSON-Format:',
        '{',
        '  "disclaimer": "...",',
        '  "shareHook": "...",',
        '  "timelines": [',
        '    {',
        '      "id": "A",',
        '      "label": "Timeline A",',
        '      "tone": "Wenn du es tust",',
        '      "summary": "max 140 Zeichen",',
        '      "opposite": "kurze Gegenkraft",',
        '      "scores": { "geld": 0-100, "beziehungen": 0-100, "belastung": 0-100, "chancen": 0-100 },',
        '      "steps": [',
        '        { "label": "In 7 Tagen", "title": "...", "text": "2-3 Sätze", "bullets": ["...","...","...","..."] },',
        '        { "label": "In 3 Monaten", ... },',
        '        { "label": "In 1 Jahr", ... },',
        '        { "label": "In 5 Jahren", ... }',
        '      ]',
        '    },',
        '    {',
        '      "id": "B",',
        '      "label": "Timeline B",',
        '      "tone": "Wenn du es nicht tust",',
        '      "summary": "max 140 Zeichen",',
        '      "opposite": "kurze Gegenkraft",',
        '      "scores": { "geld": 0-100, "beziehungen": 0-100, "belastung": 0-100, "chancen": 0-100 },',
        '      "steps": [ ... vier Schritte ... ]',
        '    }',
        '  ]',
        '}',
      ].join('\n')
    },
    {
      role: 'user',
      content: `Entscheidung: ${decision}\n${contextLine}\nSprache: Deutsch.`
    }
  ];
}

async function callOpenAI(messages) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.9,
      response_format: { type: 'json_object' },
      messages,
    }),
  });
  if (!response.ok) throw new Error(`OpenAI ${response.status}: ${await response.text()}`);
  const data = await response.json();
  return { text: data.choices?.[0]?.message?.content || '{}', provider: 'openai', model: data.model || process.env.OPENAI_MODEL || 'gpt-4o-mini' };
}

async function callOpenRouter(messages) {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
      temperature: 0.9,
      response_format: { type: 'json_object' },
      messages,
    }),
  });
  if (!response.ok) throw new Error(`OpenRouter ${response.status}: ${await response.text()}`);
  const data = await response.json();
  return { text: data.choices?.[0]?.message?.content || '{}', provider: 'openrouter', model: data.model || process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini' };
}

async function callGemini(messages) {
  const prompt = messages.map((m) => `${m.role.toUpperCase()}:\n${m.content}`).join('\n\n');
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      generationConfig: {
        temperature: 0.9,
        responseMimeType: 'application/json',
      },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    }),
  });
  if (!response.ok) throw new Error(`Gemini ${response.status}: ${await response.text()}`);
  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '{}';
  return { text, provider: 'gemini', model };
}

async function generateScenario(decision, context) {
  const messages = buildMessages(decision, context);
  const providers = [
    process.env.OPENAI_API_KEY && callOpenAI,
    process.env.OPENROUTER_API_KEY && callOpenRouter,
    process.env.GEMINI_API_KEY && callGemini,
  ].filter(Boolean);

  if (!providers.length) throw new Error('No AI provider key configured');

  let lastError;
  for (const provider of providers) {
    try {
      const result = await provider(messages);
      const payload = validateScenarioPayload(extractJson(result.text));
      payload.provider = result.provider;
      payload.model = result.model;
      return payload;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('All AI providers failed');
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      providers: {
        openai: Boolean(process.env.OPENAI_API_KEY),
        openrouter: Boolean(process.env.OPENROUTER_API_KEY),
        gemini: Boolean(process.env.GEMINI_API_KEY),
      }
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/simulate') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const decision = String(body.decision || '').trim();
      const context = String(body.context || '').trim();
      if (!decision) return sendJson(res, 400, { error: 'decision_required' });
      const result = await generateScenario(decision.slice(0, 300), context.slice(0, 800));
      return sendJson(res, 200, result);
    } catch (error) {
      return sendJson(res, 500, { error: 'simulation_failed', message: error.message });
    }
  }

  let filePath = path.join(ROOT, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!filePath.startsWith(ROOT)) {
    res.statusCode = 403;
    return res.end('Forbidden');
  }
  if (!fs.existsSync(filePath)) filePath = path.join(ROOT, 'index.html');
  const ext = path.extname(filePath);
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  fs.createReadStream(filePath).pipe(res);
}).listen(PORT, () => {
  console.log(`Nemesis Know Future running on http://localhost:${PORT}`);
});
