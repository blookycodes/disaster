import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const reportPath = resolve(projectRoot, 'test-results/qa-run.json')
const testRun = spawnSync('pnpm', ['test:all'], {
  cwd: projectRoot,
  encoding: 'utf8',
  env: process.env,
  timeout: 300_000,
})

if (testRun.error) {
  console.error(testRun.error)
  process.exit(1)
}

const output = `${testRun.stdout ?? ''}\n${testRun.stderr ?? ''}`
const readCount = (label) => Number(output.match(new RegExp(`# ${label} (\\d+)`))?.[1] ?? 0)
const api = {
  tests: readCount('tests'),
  passed: readCount('pass'),
  failed: readCount('fail'),
  skipped: readCount('skipped'),
}
const e2ePassed = Number(output.match(/(\d+) passed(?: \(|\n)/)?.[1] ?? 0)
const e2eFailed = Number(output.match(/(\d+) failed/)?.[1] ?? 0)
const e2eSkipped = Number(output.match(/(\d+) skipped/)?.[1] ?? 0)
const e2e = { tests: e2ePassed + e2eFailed + e2eSkipped, passed: e2ePassed, failed: e2eFailed, skipped: e2eSkipped }
const report = {
  generatedAt: new Date().toISOString(),
  baseUrl: process.env.QA_BASE_URL ?? 'http://localhost:3000',
  command: 'pnpm test:all',
  status: testRun.status === 0 ? 'passed' : 'failed',
  api,
  e2e,
  totals: {
    tests: api.tests + e2e.tests,
    passed: api.passed + e2e.passed,
    failed: api.failed + e2e.failed,
    skipped: api.skipped + e2e.skipped,
  },
  output,
}

mkdirSync(dirname(reportPath), { recursive: true })
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)
process.stdout.write(output)
process.stdout.write(`\nWrote ${reportPath}\n`)
process.exitCode = testRun.status ?? 1
