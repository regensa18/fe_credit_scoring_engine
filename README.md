# QRIS Credit Scoring — Demo Front End

A proof-of-concept web page for the
[QRIS credit scoring engine](../qris-credit-scoring-engine): pick a synthetic merchant or set up
your own, look at or download its transactions, fill in (or auto-fill) basic merchant info, run
the engine, and see an explained result. All data is synthetic.

**Status:** works end to end, worded for a rural bank (BPR) loan officer, on desktop and phones.

- **Data:** preset merchants, or your own through the "Atur sendiri" form (FE-015).
- **Result page:** the verdict, next steps for the field survey, sales per month (FE-024), a score gauge and a score
  waterfall.
- **Several payment apps:** a merchant with two apps shows the result of each app next to the combined
  one (FE-026).
- **Local context:** the photocopy shop sample is shown in two fictional areas. The area changes the
  reading and the survey question, never the score (FE-027).
- **Conventional way:** a switch on the result page shows what a credit history would have said about the
  same merchant, with a table of what each method answers. The credit histories are fictional (FE-028).
- **Decision:** step 4 records the survey findings, the officer's recommendation and its reason, and
  requires an explanation when a merchant goes to the committee despite a risk. The result is a
  "Jejak Keputusan" to print or save as a PDF; it is not stored anywhere (FE-025).
- **Two readers:** a switch shows the engine's summary and explanations for the loan officer
  ("Petugas") or in plain words for the business owner ("Pelaku usaha") (FE-017).
- **Display:** Bahasa Indonesia or English, light or dark (FE-005, FE-016). The engine's own
  texts follow the chosen language (FE-023).

The FE-numbers refer to [`docs/TECHNICAL_DECISIONS.md`](docs/TECHNICAL_DECISIONS.md).

## Ways to run it

| | Use it for | Address |
|---|---|---|
| [Docker Compose](#run-everything-with-docker-compose) | a demo: all three services with one command | http://localhost:3000 |
| [npm](#run-for-development) | writing code, with hot reload | http://localhost:5173 |

Both need the three repositories cloned side by side, under these names:

```
masters_project/
  fe_credit_scoring_engine/          this repo
  qris-credit-scoring-engine/        scoring API
  qris_synthetic_data_generation/    data generator API
```

## Run everything with Docker Compose

```bash
docker compose up --build -d --wait   # build, start, and wait until all three are healthy
# open http://localhost:3000
docker compose logs -f                # follow the logs
docker compose down                   # stop and remove the containers
```

Only the front end is published to your machine. The engine and the generator are reached through
it, under `/engine-api/` and `/generator-api/`. After changing code in any of the repositories, run
the first command again: the containers do not hot-reload.

If port 3000 is taken, change the first number in `ports: ["3000:8080"]` in
[`docker-compose.yml`](docker-compose.yml). Port 8080 is avoided on purpose: on Windows, WSL can
listen on it too, and requests to the container are then reset.

## Run for development

The front end talks to two independent services. In two terminals:

```bash
cd ../qris-credit-scoring-engine && make install && make api       # http://localhost:8000/docs
cd ../qris_synthetic_data_generation && make install && make api   # http://localhost:8001/docs
```

In a third terminal:

```bash
npm install         # once
npm run dev         # http://localhost:5173
```

`make install` is also only needed once per repo. The dev server forwards `/engine-api/*` to
`localhost:8000` and `/generator-api/*` to `localhost:8001`, so both back ends must be running.
Set `ENGINE_URL` or `GENERATOR_URL` to point it somewhere else.

| Script | What it does |
|---|---|
| `npm run dev` | development server with hot reload |
| `npm run dev:lan` | the same, reachable from a phone on the same Wi-Fi (stop `npm run dev` first; see FE-013) |
| `npm run build` | type-check and production build into `dist/` |
| `npm test` | unit tests (Vitest) |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | oxlint |
| `npm run format` | Prettier |

`postman/qris-local.postman_environment.json` is a Postman environment for trying the two APIs
directly.

## The Docker image

To run only the front end in a container, with both APIs already on ports 8000 and 8001:

```bash
docker build -t qris-frontend .
docker run --rm -p 3000:8080 qris-frontend
```

On Linux, add `--add-host=host.docker.internal:host-gateway` to `docker run`. Without it nginx
cannot find the default API addresses and exits.

| Variable | Default | Meaning |
|---|---|---|
| `ENGINE_URL` | `http://host.docker.internal:8000` | where `/engine-api/` is forwarded (no trailing slash) |
| `GENERATOR_URL` | `http://host.docker.internal:8001` | where `/generator-api/` is forwarded (no trailing slash) |

They are read when the container starts, so changing them does not need a new build.

Why it is set up this way:

- **Two stages.** Node builds the static files, and only those go into the nginx image, which runs
  as a non-root user.
- **nginx replaces the Vite dev proxy.** It uses the same paths, so the code is the same in
  development and in Docker, and the browser sees a single origin, so CORS is not involved.
- **Uploads up to 11 MB** pass through nginx, so that the engine's own 10 MB limit, with its
  clearer error message, is the one that applies.
- **The compose file lives here** because the front end is the only service that needs the other
  two. The engine and the generator each run on their own with `docker run`.

## Continuous integration

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on every push to
`main` and on every pull request:

| Job | What it checks |
|---|---|
| `test` | `npm ci`, lint, unit tests, and the production build (which includes the type-check) |
| `docker` | Runs after `test` passes: builds the image, starts it, and checks that the page is served. The two APIs are not started, so scoring is not covered here |

## Production

On the VM, `docker-compose.prod.yml` adds Caddy in front, which handles HTTPS for two hostnames
([`Caddyfile`](Caddyfile)):

| Address | Served by |
|---|---|
| https://regensa.my.id | the CV homepage: static files from a checkout of `regensa_home_page`, cloned next to this repo |
| https://credit-demo.regensa.my.id | this front end (the `frontend` container) |

Merging to `main` here runs the `deploy` job in CI. The CV repo deploys itself the same way, and
its files are live as soon as the VM pulls them. Caddy must be restarted after the `Caddyfile`
changes. See FE-019 in [`docs/TECHNICAL_DECISIONS.md`](docs/TECHNICAL_DECISIONS.md).
