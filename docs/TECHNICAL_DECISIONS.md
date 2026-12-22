# Technical Decisions

Short records of the decisions behind the demo front end of the QRIS credit scoring engine, in
the same lightweight ADR shape as the engine's own `docs/TECHNICAL_DECISIONS.md`: context,
decision, consequences. Status on 2026-12-22: **decided; the back-end APIs are built; the
front-end skeleton is built** (wizard, API client, i18n and state work end to end; the gauge,
waterfall chart and Customize panel are placeholders for the next phase).

---

## FE-001: Purpose and user flow

**Context:** The engine and the synthetic data generator are Python projects that previously
had only a CLI. We want a proof-of-concept web page that shows the whole loop to anyone,
including older and non-technical users.

**Decision:** One guided flow:
1. **Pilih Data** (choose data): see every available synthetic merchant type, pick one; it
   is generated live and can be previewed and downloaded as CSV.
2. **Info Merchant**: fill in basic merchant info, or press "Isi otomatis" to fill it from
   the chosen dataset.
3. **Hasil** (result): run the engine, see a short loading screen, then a readable, visual
   result.

**Consequences:** The merchant info is mostly for display. The engine's `MerchantProfile`
(`years_operated`, `location`) is a placeholder that no rule uses yet, and the UI should say so
rather than imply the info changes the score.

---

## FE-002: Stack: React + TypeScript + Vite, Tailwind, shadcn/ui, Recharts

**Decision:** React 19 with TypeScript, built with Vite. Tailwind CSS for styling, shadcn/ui
for components, Recharts for charts. Supporting libraries: Zustand for the wizard state,
TanStack Query for API calls, react-hook-form + zod for the merchant form, react-i18next for
translations. Tooling: npm, oxlint, Prettier, Vitest.

As scaffolded (December 2026): the current `create-vite` React template ships oxlint rather
than ESLint, and the current shadcn default style (`base-nova`) builds on Base UI rather than
Radix. Both were kept as the tools' defaults; Base UI is likewise an accessible headless
library, so the reasoning below is unchanged. The app lives at the repository root (no `web/`
folder, since there is no API folder beside it).

**Reasoning:** A widely used, modern and simple single-page setup. Streamlit was considered
(pure Python), but its look and layout are too limited for custom result visuals. Next.js was
considered and rejected: server rendering and server components add concepts this local demo
does not need, because the back ends are Python services.

---

## FE-003: Two independent back-end APIs; the browser relays the data

**Context:** A browser cannot run the Python CLIs.

**Decision:** Each back-end repo exposes its own FastAPI service (built; see each repo's README
"HTTP API" section and the engine's TD-013 to TD-016). The front end calls both. The
generator's CSV is downloaded by the browser and uploaded to the engine; the two services never
call each other.

```
            ┌──────────────── browser (React, :5173) ────────────────┐
            │                                                        │
  presets, datasets, CSV                                  CSV upload │ result
            ▼                                                        ▼
  generator API :8001                                      engine API :8000
  qris_synthetic_data_generation                           qris-credit-scoring-engine
```

**Consequences:** Each back end stays independently testable and usable. The front end owns
the hand-off, which is a few lines: fetch the CSV as a Blob and post it as `multipart/form-data`
together with `as_of = summary.suggested_as_of`.

### Endpoints the front end uses (all under `/api/v1`)

| Service | Method & path | Used for |
|---|---|---|
| generator | `GET /health` | service check |
| generator | `GET /catalog` | the Customize panel's options; badges on cards |
| generator | `GET /presets` | the step-1 card grid (10 merchants) |
| generator | `POST /datasets` | a card click or a custom "Generate": `{preset_id}` or `{params}` |
| generator | `GET /datasets/{id}` | step 2 summary, autofill (`suggested_profile`), `suggested_as_of` |
| generator | `GET /datasets/{id}/transactions` | preview table |
| generator | `GET /datasets/{id}/csv` | download button, and the file sent to the engine |
| engine | `GET /health` | service check |
| engine | `GET /rules` | rule limits shown on cards, gauge bands (thresholds) |
| engine | `POST /assessments` | "Run" button |

Contract details: Swagger at `http://localhost:8001/docs` and `http://localhost:8000/docs`.

---

## FE-004: Data picker: preset cards plus a Customize panel

**Decision:** Show the 10 presets (7 archetypes + 3 with a closure) as large cards with an
icon, a plain-language description and the expected outcome. An optional "Customize" panel
lets a curious user choose archetype, business type, scale, location and a closure.

**Consequences:** Display text (titles, descriptions, translations) lives in the front end's
i18n files, keyed by archetype key and preset id; the APIs return structured data only.

---

## FE-005: Language: Bahasa Indonesia by default, English toggle

**Decision:** UI text in Bahasa Indonesia by default with an EN switch. The engine's
explanations stay in Bahasa Indonesia (that is how it produces them); each rule card adds a
translated rule title and a short plain-language summary.

---

## FE-006: Layout: a three-step wizard with a short loading screen

**Decision:** A single page with a large step indicator (1 Pilih Data, 2 Info Merchant,
3 Hasil) and large Back/Next buttons. Between steps 2 and 3, a loading screen of at least
about 2 seconds with three staged messages (Membaca transaksi, Menghitung pola, Menerapkan
aturan), even when the engine answers faster.

**Reasoning:** A wizard always shows where the user is and what comes next, which suits older
and non-technical users better than free navigation between pages.

---

## FE-007: Result visualisation

**Decision:** Three components:
- **Score gauge + verdict banner:** a 0–100 semicircle with bands at the engine's thresholds
  (50, 80 from `GET /rules`) and a plain-word verdict: Layak, Perlu Ditinjau, Tidak Layak,
  Tidak Dapat Dinilai.
- **Score waterfall:** starts at 50 (neutral) and moves by `points × 50 / best_possible` for
  each applicable rule, which reproduces the engine's score exactly (engine TD-015).
- **Rule checklist cards:** one per rule, with a pass/fail/not-applicable icon, points out of
  `max_points`, the explanation, and approval blockers highlighted.

A `not_assessed` result shows the reason instead of a score; it is not an error state.

---

## FE-008: Accessibility for older users

**Decision:** 18px base font, high contrast, buttons at least 48px tall, every status shown
with an icon **and** text (never colour alone), no hover-only actions, plain words over
jargon.

---

## FE-009: Running locally

**Decision:** Each service runs natively in its own repo; there is no Docker yet.

| Service | Port | Start (from that repo's root) |
|---|---|---|
| engine API | 8000 | `make install` once, then `make api` |
| generator API | 8001 | `make install` once, then `make api` |
| front end | 5173 | `npm install` once, then `npm run dev` |

The Vite dev server proxies `/engine-api` to `:8000` and `/generator-api` to `:8001`
(override with the `ENGINE_URL` and `GENERATOR_URL` environment variables). Both
APIs also allow CORS from `http://localhost:5173`. Start order does not matter. A single
`make dev` here that starts all three is planned together with the front-end code.

---

## FE-010: Code structure

**Decision:** Organised by feature, one folder per wizard step:

```
src/
  lib/api/          types.ts (mirrors both backends' schemas), http.ts, generator.ts, engine.ts
  lib/score.ts      waterfall maths, reproduces the engine's score formula (unit-tested)
  lib/format.ts     IDR currency, dates, numbers
  i18n/             i18next setup, locales/id.json and en.json (same keys, checked)
  store/wizard.ts   Zustand: step, dataset, merchant profile
  features/wizard/      WizardShell, Stepper, StepNav, LanguageToggle, ErrorPanel
  features/dataset/     DatasetStep, PresetCard, CustomizePanel (placeholder), DatasetPreview
  features/merchant/    MerchantStep, schema.ts (zod schema + autofill)
  features/assessment/  ResultStep, useAssessment, RunningScreen, VerdictBanner,
                        ScoreGauge (placeholder), ScoreWaterfall (placeholder), RuleCard
  components/ui/    shadcn components (button has an extra `xl` size for FE-008)
```

Notes:
- **The assessment is modelled as a query, not a mutation** (`useAssessment`). It runs when
  step 3 opens, React StrictMode's double effect cannot send it twice, and retry comes built
  in. It waits for at least `MIN_LOADING_MS` (2.2 s) so the loading screen is always seen.
- **Native `<select>` elements** in the merchant form rather than a custom dropdown: large,
  familiar on every device and accessible by default (FE-008).
- **Engine explanations are marked `lang="id"`**, so screen readers pronounce them correctly
  when the UI is in English.
