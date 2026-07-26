# Nemesis Know Future · ONE DECISION

Sicherer, teilbarer MVP für einen Entscheidungs-Szenario-Simulator.

## Positioning
Die App verkauft **keine Zukunftsvorhersage**, sondern simuliert zwei plausible Entwicklungslinien:
- **Timeline A:** du tust es
- **Timeline B:** du tust es nicht

## Features
- Entscheidungsinput + optionaler Kontext
- echter AI-Backend-Call über `/api/simulate`
- Provider-Fallback: OpenAI → OpenRouter → Gemini
- Schnellstart-Prompts für Kündigung, Beziehung, Auswandern, Ausbildung
- Zeithorizonte: 7 Tage, 3 Monate, 1 Jahr, 5 Jahre
- Faktoren: Geld, Beziehungen, psychische Belastung, Chancen
- Risiko- und Unerwartete-Folgen-Bullets
- viraler Share-/Screenshot-Hook
- klarer Disclaimer: Szenario-Simulator, keine Vorhersage
- lokaler Fallback, falls API gerade ausfällt

## Start
```bash
cd projects/decision-simulator
npm install
npm start
```
Dann im Browser öffnen: `http://localhost:4173`

## Environment
Mindestens einer dieser Keys sollte gesetzt sein:
- `OPENAI_API_KEY`
- `OPENROUTER_API_KEY`
- `GEMINI_API_KEY`

Optional:
- `OPENAI_MODEL`
- `OPENROUTER_MODEL`
- `GEMINI_MODEL`

## Tech
- `index.html` – UI-Struktur
- `styles.css` – visuelles Layout
- `app.js` – Frontend, API-Call, Rendering, lokaler Fallback
- `server.js` – Static Server + `/api/health` + `/api/simulate`

## Nächste sinnvolle Schritte
1. echtes AI-Backend für differenziertere Szenarien
2. Share-Card als exportierbares Bild
3. Mobile Packaging / App Shell
4. Analytics für virale Hooks und häufige Entscheidungen
