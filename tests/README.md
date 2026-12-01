# Test inventory

- `api/tn-api.test.mjs`: HTTP contract/invariant checks for routes present in the Tamil Nadu demo.
- `e2e/dashboard.spec.ts`: Playwright flow across Chromium, Firefox, WebKit, and 375 px mobile Chromium; captures screenshots, video, and trace per run under `/tmp/v0-workspace/playwright-results/`.
- Run the API and browser suite with `pnpm test:all`; use `pnpm qa:report` to rerun it and write `test-results/qa-run.json`. Browser binaries must be installed once with `pnpm exec playwright install chromium firefox webkit`; afterward the tests use only local app routes.
- The requested model, geospatial, file-upload and complete aftermath E2E paths are not implemented. See the `docs/TEST_REPORT.md` for status by requested test ID.
- Known mismatch: `e2e/dashboard.spec.ts` was written against the earlier `components/tn-dashboard.tsx` shell (heading "Coastal Flood Watch", "SYNTHETIC DEMO" pill). `app/page.tsx` now renders the SkySave UI in `components/skysave/`, so the E2E selectors need updating before that suite is trusted again. The API suite is unaffected.
