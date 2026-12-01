# Contributing

1. Fork the repo and create a branch from `main`.
2. Install and run locally (see the README quick start).
3. Make your change, then run `pnpm typecheck` and, with the app running, `pnpm test:qa`.
4. Open a pull request using the template.

## Ground rules

- Keep demo data clearly labelled as synthetic. Do not present static values as measured model results.
- API routes live in `app/api/tn/`. Validate input and return readable 400 or 422 errors.
- Add or update a test in `tests/api/` for every API change.
- UI lives in `components/skysave/`. Keep the existing accessibility basics: labelled controls and keyboard focus.
