# QRIS Credit Scoring — Demo Front End

A proof-of-concept web page for the
[QRIS credit scoring engine](../qris-credit-scoring-engine): pick a synthetic merchant, look at
or download its transactions, fill in (or auto-fill) basic merchant info, run the engine, and
see an explained result. All data is synthetic.

**Status:** decisions made, back-end APIs built, front-end skeleton working. The result
visuals (gauge, waterfall chart) and the Customize panel are placeholders for the next phase.
See [`docs/TECHNICAL_DECISIONS.md`](docs/TECHNICAL_DECISIONS.md).

## Running the back ends

The front end talks to two independent services. In two terminals:

```bash
cd ../qris-credit-scoring-engine && make install && make api       # http://localhost:8000/docs
cd ../qris_synthetic_data_generation && make install && make api   # http://localhost:8001/docs
```

`make install` is only needed once per repo.

## Running the front end

```bash
npm install         # once
npm run dev         # http://localhost:5173
```

The dev server forwards `/generator-api/*` to `localhost:8001` and `/engine-api/*` to
`localhost:8000`, so both back ends must be running.

| Script | What it does |
|---|---|
| `npm run dev` | development server with hot reload |
| `npm run build` | type-check and production build into `dist/` |
| `npm test` | unit tests (Vitest) |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | oxlint |
| `npm run format` | Prettier |

`postman/qris-local.postman_environment.json` is a Postman environment for trying the two APIs
directly.
