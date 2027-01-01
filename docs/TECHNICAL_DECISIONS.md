# Technical Decisions

Short records of the decisions behind the demo front end of the QRIS credit scoring engine, in
the same lightweight ADR shape as the engine's own `docs/TECHNICAL_DECISIONS.md`: context,
decision, consequences. Status on 2026-12-27: **decided; the back-end APIs are built; the
front end works end to end**, with wording for loan officers (FE-011), an action-oriented result
page with the gauge and waterfall (FE-007, FE-012), a phone layout (FE-013), the "Atur sendiri"
form (FE-015), dark mode (FE-016) and explanations for two readers (FE-017). All three services
can be started together with Docker Compose (FE-018).

---

## FE-001: Purpose and user flow

**Context:** The engine and the synthetic data generator are Python projects that previously
had only a CLI. We want a proof-of-concept web page that shows the whole loop to anyone,
including older and non-technical users.

**Decision:** One guided flow:
1. **Pilih Contoh** (pick a sample; originally "Pilih Data", renamed in FE-011): see every available synthetic merchant type, pick one; it
   is generated live and can be previewed and downloaded as CSV.
2. **Data Usaha** (originally "Info Merchant"): fill in basic merchant info, or press "Isi otomatis" to fill it from
   the chosen dataset.
3. **Hasil Analisa** (result): run the engine, see a short loading screen, then a readable, visual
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

**Decision:** A single page with a large step indicator (1 Pilih Contoh, 2 Data Usaha,
3 Hasil Analisa; FE-011) and large Back/Next buttons. Between steps 2 and 3, a loading screen of at least
about 2 seconds with three staged messages (Membaca transaksi, Menghitung pola, Menerapkan
aturan), even when the engine answers faster.

**Reasoning:** A wizard always shows where the user is and what comes next, which suits older
and non-technical users better than free navigation between pages.

---

## FE-007: Result visualisation

**Decision:** Three components, built as plain SVG/HTML rather than with Recharts:
- **Score gauge:** a 0–100 semicircle. The score is the large number in the middle; three
  zones (Belum Layak / Perlu Dicek / Layak) use the engine's thresholds (50, 80). The zone the
  score is in is drawn at full colour and the others are faded. A legend under the arc repeats
  each zone as icon + word + range, so colour is never the only cue. When a required check holds
  back a high score, a note under the gauge says which one.
- **Score waterfall:** horizontal rows on a shared 0–100 track. It starts at 50 and each scored
  check moves it by `points × 50 / best_possible` (`lib/score.ts`, which reproduces the engine's
  formula; engine TD-015). Each row prints the running total it lands on ("naik ke 67") rather
  than a rounded delta, so the rows always add up to the final score exactly. Checks that do not
  score (not applicable, or required checks) are listed under the chart.
- **Rule cards:** one per check, with a status icon + word, the 5C aspect it informs (FE-012),
  its effect on the score in words, and the engine's explanation. They double as the table view
  of the two charts.

A `not_assessed` result shows the reason and hides the gauge and waterfall; it is not an error
state.

**Why not Recharts:** a gauge is not a Recharts chart type, and a waterfall in Recharts puts
long Indonesian labels on an axis, which does not fit a 360px phone. Rows with the label above
the bar fit any width. Recharts stays installed for the sales-over-time chart that is planned.

**Colours:** the status palette from the dataviz reference (good `#0aac23`, warning `#fbb315`,
critical `#dc3c3d`), defined once in `features/assessment/status.ts`.

---

## FE-008: Accessibility for older users

**Decision:** 18px base font, high contrast, buttons at least 48px tall, every status shown
with an icon **and** text (never colour alone), no hover-only actions, plain words over
jargon.

---

## FE-009: Running locally

**Decision:** For development, each service runs natively in its own repo. To run all three
together without hot reload, use Docker Compose (FE-018).

| Service | Port | Start (from that repo's root) |
|---|---|---|
| engine API | 8000 | `make install` once, then `make api` |
| generator API | 8001 | `make install` once, then `make api` |
| front end | 5173 | `npm install` once, then `npm run dev` |

The Vite dev server proxies `/engine-api` to `:8000` and `/generator-api` to `:8001`
(override with the `ENGINE_URL` and `GENERATOR_URL` environment variables). Both
APIs also allow CORS from `http://localhost:5173`. Start order does not matter.

**Update:** the single `make dev` that was planned here is superseded by `docker compose up`
(FE-018).

To open the site from a phone, see FE-013.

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
  features/dataset/     DatasetStep, PresetCard, customize/ (the "Atur sendiri" form, FE-015),
                        DatasetPreview (rendered on step 2, FE-014)
  features/merchant/    MerchantStep, schema.ts (zod schema + autofill)
  lib/results.ts    result logic: gauge zone, rule→5C map, rule effect, next steps, monthly sales
  features/assessment/  ResultStep, useAssessment, RunningScreen, VerdictBanner, NextSteps,
                        ScoreGauge, ScoreWaterfall, BusinessFacts, RuleCard, status.ts (colours)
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

---

## FE-011: Wording for a rural bank (BPR) loan officer

**Context:** The intended user is a BPR loan officer. They know lending well (the 5C, field
surveys, credit committees) but not tech terms. "Synthetic dataset", "archetype", "CSV" and
"as_of" mean nothing to them.

**Decision:** All UI text uses the officer's vocabulary, kept in `i18n/locales/id.json` (with
`en.json` mirroring it; a test checks that the keys match):
- **Purpose:** the header says what the tool is: an analysis aid, where the decision stays with
  the officer and the credit committee.
- **Sample data:** a "Data contoh" badge is always visible, so sample data is never mistaken for
  a real applicant.
- **Steps:** Pilih Contoh → Data Usaha → Hasil Analisa. The applicant is a *calon debitur*.
- **Merchant types:** sales patterns are described in words ("Penjualan menurun", "Naik-turun
  tajam"), and scales show their meaning ("Usaha Mikro (UMI)").
- **Money and data:** money is *omzet* in rupiah. The download says "Unduh riwayat transaksi"
  with "bisa dibuka dengan Excel".
- **Verdicts:** Layak Dipertimbangkan / Perlu Dicek Lebih Lanjut / Belum Layak / Data Belum
  Cukup. They are softer than a yes/no, because the tool advises and does not decide.
- **Checks:** each engine rule is a plain question ("Apakah omzet bulanan tidak terus menurun?").
- **Form fields:** every field shows an example value as a placeholder.

The wording has not been checked with a real loan officer yet; that is the next validation step.

---

## FE-012: An action-oriented result page

**Decision:** The result page answers the officer's questions in this order:
1. **The verdict:** a banner with the business name.
2. **What to do next:** each failed check becomes a question to ask during the field survey,
   with required checks first. A `not_assessed` result asks for a longer history instead. A note
   says Capital and Collateral are outside this tool.
3. **Why:** the gauge and the waterfall (FE-007).
4. **The business in rupiah:** average sales per month and per open day, days with sales, and
   the data period. Monthly sales are total ÷ days × 30.4, because officers reason in monthly
   income.
5. **Each check in detail,** tagged with the 5C aspect it informs:

   | Check | 5C aspect |
   |---|---|
   | stability, trend | Capacity |
   | regular trading | Character |
   | recovery after closing, still trading | Condition |

   This mapping is a product judgement, not engine output. It lives in `RULE_ASPECT` in
   `lib/results.ts`, so it is easy to change.

The rule cards show each check's effect in words ("Menaikkan skor") instead of raw engine
points. The engine's points (+20) and the score movement (+16.7) are different numbers, and
showing both would confuse.

---

## FE-013: Phones

**Decision:** The site is built for a ~360px screen first. It is checked at 390px and 1280px in
headless Chrome, with no horizontal scrolling on any step.
- **Stepper:** labels sit under the circles, and "Langkah 2 dari 3" is spelled out.
- **Buttons:** Back/Next stack at full width, with the main action on top.
- **Layout:** cards are one column, and the gauge and waterfall stack. The waterfall puts each
  label above its bar.
- **Tables:** the long reference column of the sample table is hidden on phones.
- **Scrolling:** step 1's "Lanjut" button sits in a sticky bar, so it is reachable below ten
  cards (FE-014). Each step opens at the top of the page.
- **Slow connections:** the loading screen adds "Koneksi lambat, mohon tunggu" after 8 seconds.

**Opening it on a phone:** `npm run dev:lan` (`vite --host`) serves the site on the laptop's
network address, for example `http://192.168.1.20:5173`. A phone on the same Wi-Fi opens that
address. The back ends stay on `localhost`, because the Vite proxy on the laptop reaches them.
Notes:
- Vite allows only one dev server per project, so stop `npm run dev` first.
- macOS may ask to allow incoming connections for `node`.
- `dev:lan` exposes the dev server to everyone on that network, so use it only on a trusted
  network.

---

## FE-014: Select first, then one "Lanjut"; greyed-out Customize; page transitions

**Context:** User feedback on 2026-12-23. Tapping a card generated data immediately, which
felt abrupt, and the "Atur sendiri" card looked usable although it is not built yet.

**Decision:**
- **Select, then proceed.** Tapping a card only selects it. A sticky bar at the bottom of
  step 1 names the selection ("Dipilih: …"), or says to pick one first, and has the one
  "Lanjut" button. That button generates the data (showing "Menyiapkan data…") and moves to
  step 2. Going back and pressing "Lanjut" on the same card reuses the data already generated.
- **The transaction summary and download moved to step 2,** above the form. Data now exists
  only after "Lanjut", and the officer sees the business's numbers before filling in its
  details. The sample transactions are collapsed behind "Lihat 5 transaksi pertama".
- **"Atur sendiri" is greyed out** with a "Segera hadir" badge (`aria-disabled`, not focusable)
  until the Customize form is built.
- **Motion:**
  - Each step slides in (280 ms) from the side you came from: from the right going forward,
    from the left going back. The wizard store records the direction.
  - Result sections fade up one after another, 90 ms apart.
  - Cards shrink slightly when pressed.
  - Everything is plain CSS keyframes in `index.css`, with no animation library.
  - Users who set "reduce motion" on their device get no animation.
  - `main` uses `overflow-x: clip`, so the slide never causes sideways scrolling, without
    breaking the sticky bar.

## FE-015: The "Atur sendiri" form, with explained dropdowns

**Context:** The generator gained `POST /datasets/custom` (general settings plus optional
advanced ones) and `GET /glossary` (plain-language help for every param). The person filling
in a custom merchant should not need to know the API's keys, such as `event_based` or `UKE`.
This replaces the greyed-out card from FE-014.

**Decision:**
- **A selectable card like the presets.** "Atau buat sendiri" is a card in its own group.
  Selecting it opens the form under it. The sticky "Lanjut" submits that form through the
  button's `form` attribute (`StepNav` `nextForm`). A custom dataset is always generated anew.
  The form values are kept in the wizard store, so going back shows what was filled in.
- **Every choice is a dropdown filled from `GET /catalog`,** so the options always match the
  generator: sales pattern, business type, scale, location and recovery. These are native
  `<select>` elements (FE-008). Under each one, a sentence says what the chosen option means:
  - **Pattern:** the archetype description that the preset cards use, plus a note when the
    pattern is unusual for the chosen business type.
  - **Business type:** its MCC and the patterns that are common for it.
  - **Scale:** its typical daily revenue and number of transactions.
  - **Location and recovery:** how they change revenue.
- **Only fields that apply are shown.** For "Jualan saat ada acara", location, closure,
  revenue pattern and holidays are hidden and the event settings appear. `buildBody()` leaves
  the same fields out of the request, because the API rejects them.
- **"Opsi lanjutan" is collapsed** and every field in it is optional; empty means the default.
  Its labels, help, units, defaults, examples and min/max come from `GET /glossary` in the
  current language, so the form and the API cannot disagree. If the glossary fails, the
  fields still work and a message says the help could not be loaded.
- **Validation in the browser,** in plain words ("Isi angka antara 1 dan 500."). Each rule
  first checks that its field is still shown, because react-hook-form keeps the rules of
  hidden fields. An error inside the closed "Opsi lanjutan" opens it.
- **Numbers as people type them:** rupiah fields accept `1.200.000` and `Rp 350.000`; other
  fields accept `0,5` or `0.5`.
- **Code:** `src/features/dataset/customize/` contains `CustomizePanel.tsx`, `fields.tsx` and
  `buildBody.ts` (form → request, tested).

---

## FE-016: Dark mode

**Context:** Loan officers often work in the evening or in dim rooms, and many phones are set to
dark mode.

**Decision:**
- **One toggle in the header,** next to the language switch. It shows the mode you switch to,
  as icon + word ("Gelap" / "Terang"); on a phone only the icon shows (FE-013).
- **Default follows the device** (`prefers-color-scheme`), also when the device changes while
  the page is open. Once the toggle is used, that choice is saved in `localStorage` and wins.
- **No white flash:** an inline script in `index.html` sets the `dark` class on `<html>` before
  the first paint; `src/lib/theme.ts` keeps it in sync afterwards. `color-scheme` is set too, so
  native dropdowns and scrollbars turn dark.
- **Colours:** the shadcn tokens in `index.css` already had a `.dark` set. The status colours
  (gauge, waterfall, rule icons) moved from hex in `status.ts` to `--status-*` variables, with
  slightly lighter green and red in dark mode to keep their contrast. The amber, green, red and
  slate banners got `dark:` variants. Status still never relies on colour alone (FE-008).

---

## FE-017: Explanations for the loan officer or the business owner

**Context:** The engine now returns every explanation in two versions (engine TD-017): each
rule's `explanation` and a new `summary` are `{loan_officer, merchant}`. The merchant version
uses plain words with a tip when a check fails, so the officer can read it out or show the
screen to the business owner.

**Decision:**
- **A "Penjelasan untuk: Petugas | Pelaku usaha" switch** next to the result title. It looks
  like the language switch (icon + word). It starts on "Petugas" every time a result opens,
  because the officer is the main user (FE-011).
- **The switch changes only the engine's texts:** the new summary card under the verdict and
  the explanation in each rule card. The verdict, gauge, waterfall and next steps stay the
  officer's view, because they are the bank's working tools.
- **Summary card:** it shows `summary[audience]`. In the merchant view it adds a hint that the
  text is meant for the owner. It is hidden for `not_assessed` in the officer view, because
  there it equals the `reason` already shown in the verdict banner.
- Both versions are written by the engine in Bahasa Indonesia, so they keep `lang="id"` in the
  English UI too (FE-005).
- **Code:** `AudienceToggle.tsx` and `SummaryPanel.tsx` in `src/features/assessment/`. The
  audience is local state in `ResultStep`, and `RuleCard` takes an optional `audience` prop.

---

## FE-018: Docker image, Docker Compose and CI

**Context:** The engine and the generator already have Docker images and CI (engine TD-018,
TD-019). The front end had neither, and a demo needed three terminals.

**Decision:**
- **Two-stage image:** `node:26-slim` runs `npm ci` and the build, then
  `nginxinc/nginx-unprivileged:stable-alpine` serves `dist/` on port 8080 as a non-root user.
  The front end is only static files, so Node is not needed at runtime.
- **nginx replaces the Vite dev proxy** (`nginx/default.conf.template`). It forwards
  `/engine-api/` and `/generator-api/` with the prefix stripped, as `vite.config.ts` does, so the
  code is the same in both setups and the browser sees one origin (no CORS). The targets are the
  environment variables `ENGINE_URL` and `GENERATOR_URL`, read when the container starts.
- **Upload limit of 11 MB in nginx,** whose default is 1 MB. The engine's own 10 MB limit then
  applies, with its clearer error message.
- **Caching:** files in `/assets/` have a hash in their name and are cached for a year;
  `index.html` is always revalidated, so a new build shows up at once.
- **`docker-compose.yml` lives in this repo,** because the front end is the only service that
  needs the other two. It builds them from `../qris-credit-scoring-engine` and
  `../qris_synthetic_data_generation`, waits until both are healthy, and publishes only the front
  end. The parent folder is not a git repo, and a separate deployment repo is not worth it yet.
- **Port 3000 on the host, not 8080:** on Windows, WSL's relay can listen on 8080 as well, and
  requests to the container were reset.
- **CI** (`.github/workflows/ci.yml`), on pull requests and pushes to `main`: a `test` job (lint,
  unit tests, build with type-check), then a `docker` job that builds the image and checks that
  the page is served.

**Consequences:**
- The three repos must be cloned side by side under their current names.
- The containers do not hot-reload, so `npm run dev` stays the way to develop (FE-009).
- nginx looks up both API host names when it starts and exits if one cannot be found. On Linux, a
  front-end container run on its own therefore needs
  `--add-host=host.docker.internal:host-gateway`.
- CI does not start the two APIs, so it does not cover scoring through the front end.

## FE-019: The demo moves to credit-demo.regensa.my.id

**Context:** `regensa.my.id` pointed at this front end. It now has to be the homepage for the
owner's CV (`regensa_home_page`, a static site), and the CV's Projects tab links to the demo.

**Decision:**
- **The demo is on a subdomain,** `credit-demo.regensa.my.id`, not a sub-path such as `/demo/`. A
  sub-path would need a Vite `base`, prefixed API paths and nginx changes. A subdomain needs
  none, so the front end's code and image are unchanged.
- **Caddy serves the CV** with `file_server` from a read-only mount of the CV checkout
  (`../regensa_home_page:/srv/cv:ro` in `docker-compose.prod.yml`). It is a directory mount, so a
  `git pull` is live at once, with no restart. `.git`, `.github` and `README.md` are hidden.
- **The CV deploys on its own:** its repo has a deploy-only workflow that calls the same `deploy`
  command on the VM.

**Consequences:**
- DNS needs an A record for `credit-demo`, and the CV repo must be cloned next to this one on
  the VM.
- The `Caddyfile` is a single-file mount. After a `git pull` replaces it, Caddy keeps reading the
  old file until the container is restarted, so the deploy has to restart Caddy when it changes.

## FE-020: The preset card predicts the engine's decision

**Context:** each preset card showed "Perkiraan: layak / belum layak" from the generator's
`expected_eligible`, a yes/no label set per sales pattern. The engine has three outcomes, and the
label ignored closures. Two cards disagreed with the result page: the photocopy shop
(declining, "belum layak") scores 70, which is manual review, and the fried-chicken stall that
never reopens ("layak") scores 100 but is held back by the recent-activity check.

**Decision:**
- **The generator returns `expected_decision`:** `eligible`, `manual_review`, `not_eligible` or
  `unknown` (custom pattern), the engine's own decision names. It counts a closure that never
  reopens. The generator's tests fix the value of all 10 presets, checked against the engine.
- **The badge uses the verdict banner's icon and colour** (`DECISION_STYLE`), so a card and its
  result look alike when they agree. `unknown`, or a value the FE doesn't recognise, uses the
  grey "not assessed" style.

**Consequences:**
- The FE and the generator change together: an older generator sends no `expected_decision`,
  and the cards then say "belum diketahui" until it is updated.
- The prediction is still a rule of thumb. It is checked for the presets only, and a custom
  dataset can land in another band.

## FE-021: The result page follows the decision and leads with recent sales

**Context:** loan-officer feedback (engine TD-020). A warung with no sales for 82 days showed a
big 100 and a highlighted green "Layak" next to a "Perlu Dicek" banner. The business summary
showed only the whole-period average (Rp 7.1 million a month for a shop whose last month was
about Rp 4.5 million). "Menahan persetujuan" suggested the system approves loans.

**Decision:**
- **The gauge and the waterfall's final bar use the decision's zone** (`categoryOf` in
  `lib/results.ts`), not the score's. The marker still sits at the score, and the note under the
  gauge says a required check keeps the business out of "Layak" whatever the score.
- **The business summary leads with recent sales** from the engine's `revenue_facts`: the last
  30 days (outlined, first), the monthly average of the last 3 months, and the whole-period
  average with its change ("3 bulan terakhir turun 49% dibanding 3 bulan pertama"). A note says
  to size the loan on recent sales. Days with sales, the daily average and the period stay below.
  Without `revenue_facts` (an older engine) it shows the whole-period average as before.
- **Wording:** no text says the system approves; a required check "keeps the business out of
  the Layak category".

**Consequences:** the FE needs the engine from TD-020 for the recent figures; with an older
engine it still works, without them. "30 days" and "3 months" are counted back from the
assessment date, so they include any days without sales at the end.

## FE-022: No number for a business that has stopped selling

**Context:** the closed warung showed 70 while the open photocopy shop showed 55, and its page
disagreed with itself (sales "Baik" beside a 92% fall). The engine now holds the score of a
business that stopped selling and sends `score_hold` (engine TD-021).

**Decision:**
- **`ScoreHeldCard` replaces the gauge and the waterfall:** "Skor ditahan: tidak ada transaksi 82
  hari", and why an old score would not help.
- **The survey question names the date:** "Kenapa tidak ada penjualan sejak 11 Oktober?". The
  general question stays for businesses with scattered days without sales. The year is shown only
  when it differs from the assessment year.
- **Rule cards say "Skor ditahan, tidak dihitung"** instead of "Menaikkan / Menurunkan skor".

**Consequences:** `score_hold` is optional, so the page still works with an older engine. Deploy the
engine first: an older page with the new engine shows no gauge and no explanation for it.

## FE-023: The engine's texts follow the language switch

**Context:** in English mode the summary, the rule explanations and the not-assessed reason were
still in Bahasa Indonesia (FE-005, FE-017).

**Decision:** the engine now sends each text in English too (`explanation_en`, `summary_en`,
`reason_en`; engine TD-022). `EngineText` shows the version for the page language and sets `lang`.
This replaces the "engine texts stay in Bahasa Indonesia" part of FE-005 and FE-017.

**Consequences:** switching language needs no new request. With an older engine, English mode still
shows the Indonesian text.

## FE-024: Sales per month, and a sample without enough data

**Context:** the fall in sales was only written in words and averages, and no sample showed what
happens when there is too little data to score.

**Decision:**
- **`MonthlySalesChart`** shows the engine's `revenue_facts.monthly` (engine TD-023) right after the
  next steps. It uses plain HTML columns in one colour, which print as they look, and a table with the
  exact amounts. Months without sales are named under the chart, and a month the data covers only
  partly is lighter, so neither is mistaken for the other.
- **A "Kelengkapan data" group** on step 1 with a warung that has 4 months of history. Its card says
  "Perkiraan: data belum cukup" and describes the data, not the sales pattern.

**Consequences:** with an older engine or generator the chart or the group is simply not shown.

## FE-025: Step 4, the officer's decision, and a trail to print

**Context:** the demo stopped at the engine's result. A bank also has to show what its officer did
with that result, and why.

**Decision:**
- **The officer recommends, the committee decides:** "Teruskan ke komite", "Tunda, minta data
  tambahan" or "Tidak dilanjutkan", each with its own standard reasons. "Penjualan sehat" is only
  offered when the engine's category is Layak, and "Risiko sudah dijelaskan saat survei" only when
  every finding is in order.
- **Survey findings** answer the same questions as "Langkah berikutnya", plus whether the business is
  running at its location. They start as "Belum dicek", so nothing is claimed for the officer.
- **Going ahead despite a risk needs an explanation** of at least 20 characters. A risk is a category
  other than Layak, a failed check, or a finding that is risky or unchecked (`risksToExplain` in
  `lib/decision.ts`). The form and the trail list the risks.
- **"Jejak Keputusan"** is an ordinary page printed with the browser (`window.print()`), so no PDF
  library is needed. The `.paper` class gives it the light colours in dark mode too.
- The assessment shown in step 3 is kept and reused, so the trail is about the result the officer
  saw. A new dataset or a changed profile clears it.

**Consequences:** nothing is stored: a reload loses the trail, and the page says so. The number
(`JK-date-xxxx`) is random and only tells two printed versions apart. A real trail needs accounts,
storage and a record of the committee's decision.

## FE-026: One merchant, two payment apps

**Context:** a payment app can only score what it sees. The engine can combine several apps (engine
TD-024), and the demo has to show what that changes.

**Decision:**
- **`AppSwitch`** on the result page shows each app and "Gabungan" side by side with score, category
  and data period. Choosing one shows the whole page for it, including its own sales figures. It opens
  on Gabungan, the real picture of the business.
- All results are fetched together (`assessDataset`), so switching is instant. For Gabungan the front
  end sends both exports in one request: the engine does the combining, not the browser.
- **The decision always uses Gabungan**, whatever box was last open, and the trail lists the apps.
- "Penjualan berpindah dari App A ke App B" is only shown when the figures say so: one app down, one
  up, the total within 5% (`salesMoved` in `lib/apps.ts`).
- Step 2 offers one download per app.

**Consequences:** an engine before TD-024 reads only one of two files without saying so. The page
notices the missing `sources` and sends the whole history as one file instead. The sample is made to
show this effect; it is not evidence about real merchants.

## FE-027: Local context, front end only

**Context:** the same fall in sales means something else when every shop nearby fell too. The demo has to
show that without suggesting that the area changes the score.

**Decision:**
- **`AreaContextCard`** shows the photocopy shop sample in two fictional areas: one where the surrounding
  shops fell as well, one where they stayed steady. It is marked as a fictional example.
- **The score and category never change.** The engine does not receive the context, and the card says that
  the ability to repay still needs checking.
- A fall within 10 percentage points of the area's reads "sejalan dengan daerahnya", a larger one "khusus
  di usaha ini". The merchant's change is the engine's own (`change_first_to_last_90_days`), so it equals
  the figure in "Ringkasan usaha".
- **The officer chooses an area or none.** The chosen area's question joins the survey findings in step 4
  and the trail; unchecked, it is a risk to explain like the others. Choosing another area drops a saved
  decision and the answer about the earlier area.
- The area figures are in `lib/areaContext.ts`, keyed by preset. This is a demo, so the generator and the
  engine stay as they are.

**Consequences:** the figures are made up and the 10-point limit is not calibrated. Merchants set up with
"Atur sendiri" have no context. Real regional data would need a source and a backend service.

## FE-028: The conventional way, next to the QRIS analysis

**Context:** the demo has to show what the explainable QRIS result adds to the credit history check that
lenders already do. Its audience knows SLIK well, so the comparison has to be fair.

**Decision:**
- **`MethodToggle`** swaps the whole result page for `ConventionalView`: the credit history result, the
  loan record, what an officer can conclude, and a table of the questions each method answers.
- **The credit histories are made up** (`lib/creditHistory.ts`, keyed by preset) and the page says so. They
  are not derived from the engine's result: a credit history knows loans, not QRIS sales. The QRIS column
  of the table is the real result, always the combined one (FE-026).
- **Three stories:** no history (the default, also for "Atur sendiri"), a clean loan record next to falling
  or stopped sales, and late payments that QRIS cannot see. So each method has a case where it knows more.
- It shows a payment quality from 1 to 5, the scale officers know, without any bureau's name or layout.
  A missing history is "belum ada dasar untuk menilai", not a bad sign.

**Consequences:** nothing of it reaches the score, step 4 or the trail. A real comparison needs a bureau
connection and the applicant's consent.
