import test from 'node:test'
import assert from 'node:assert/strict'

const baseUrl = process.env.QA_BASE_URL ?? 'http://localhost:3000'
const jsonHeaders = { 'content-type': 'application/json' }

async function plan(payload) {
  const response = await fetch(`${baseUrl}/api/tn/plan`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(payload),
  })
  return { response, body: await response.json() }
}

test('W5 / API: overview contract scopes incident to Tamil Nadu and labels synthetic data', async () => {
  const response = await fetch(`${baseUrl}/api/tn/overview`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.scope, 'Tamil Nadu only')
  assert.equal(body.dataLabel, 'Synthetic demonstration data')
  assert.equal(body.incident.region, 'Tamil Nadu, India')
  assert.equal(body.incident.synthetic, true)
  assert.ok(Array.isArray(body.zones) && body.zones.length > 0)
  for (const zone of body.zones) {
    assert.ok(zone.lat >= 8 && zone.lat <= 13.6)
    assert.ok(zone.lon >= 76 && zone.lon <= 80.5)
  }
})

test('F4/F5 / agents: deterministic offline trace is complete and confidence is bounded', async () => {
  const response = await fetch(`${baseUrl}/api/tn/agents`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.mode, 'deterministic offline demo')
  assert.ok(body.agents.length >= 5)
  for (const agent of body.agents) {
    assert.equal(typeof agent.name, 'string')
    assert.equal(typeof agent.detail, 'string')
    assert.ok(agent.confidence >= 0 && agent.confidence <= 1)
  }
})

test('P5/F1 / plan: increasing event frequency does not lower zone risk', async () => {
  const low = await plan({ teams: 4, eventFrequencyHz: 0.5 })
  const mid = await plan({ teams: 4, eventFrequencyHz: 2.5 })
  const high = await plan({ teams: 4, eventFrequencyHz: 20 })
  for (const result of [low, mid, high]) assert.equal(result.response.status, 200)
  const risks = (result) => new Map(result.body.assignments.map((item) => [item.zoneId, item.riskScore]))
  const lowRisks = risks(low)
  const midRisks = risks(mid)
  const highRisks = risks(high)
  for (const [zoneId, score] of lowRisks) {
    assert.ok(midRisks.get(zoneId) >= score, `${zoneId} risk should not fall from low to typical frequency`)
    assert.ok(highRisks.get(zoneId) >= midRisks.get(zoneId), `${zoneId} risk should not fall from typical to high frequency`)
  }
})

test('F1 / plan: identical inputs produce identical assignments', async () => {
  const first = await plan({ teams: 3, eventFrequencyHz: 4 })
  const second = await plan({ teams: 3, eventFrequencyHz: 4 })
  assert.deepEqual(first.body.assignments, second.body.assignments)
})

test('W6 / plan: malformed JSON returns a readable 400 error', async () => {
  const response = await fetch(`${baseUrl}/api/tn/plan`, {
    method: 'POST',
    headers: jsonHeaders,
    body: '{',
  })
  const body = await response.json()
  assert.equal(response.status, 400)
  assert.match(body.error, /valid JSON/)
})

test('F2 / plan: invalid event frequencies receive helpful 422 errors', async () => {
  for (const value of [0, -1, 101, '', 'not-a-number', 'NaN']) {
    const { response, body } = await plan({ teams: 2, eventFrequencyHz: value })
    assert.equal(response.status, 422, `frequency ${JSON.stringify(value)} should fail validation`)
    assert.match(body.error, /eventFrequencyHz/)
  }
})

test('P3 / plan: rejects invalid team counts and limits assignments to available teams', async () => {
  for (const teams of [0, -1, 1.5, 21]) {
    const { response, body } = await plan({ teams })
    assert.equal(response.status, 422)
    assert.match(body.error, /teams/)
  }
  const { response, body } = await plan({ teams: 1 })
  assert.equal(response.status, 200)
  assert.ok(body.assignments.reduce((total, item) => total + item.assignedTeams, 0) <= 1)
})

test('F2/G8 / plan: coordinates outside Tamil Nadu are rejected', async () => {
  const { response, body } = await plan({ lat: 35, lon: 139 })
  assert.equal(response.status, 422)
  assert.match(body.error, /Tamil Nadu/)
})

test('P5 / plan: a road closure changes the affected zone recommendation', async () => {
  const baseline = await plan({ teams: 4, eventFrequencyHz: 2.5 })
  const closed = await plan({ teams: 4, eventFrequencyHz: 2.5, closedRoads: ['CHE-03'] })
  const before = baseline.body.assignments.find((item) => item.zoneId === 'CHE-03')
  const after = closed.body.assignments.find((item) => item.zoneId === 'CHE-03')
  assert.notEqual(before.route, after.route)
  assert.match(after.route, /Alternate route/)
  assert.match(after.rationale, /road access constrained/)
})

test('G9/M8 / GeoJSON export: valid FeatureCollection uses [longitude, latitude] and synthetic labels', async () => {
  const response = await fetch(`${baseUrl}/api/tn/export.geojson`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.type, 'FeatureCollection')
  assert.ok(body.features.length > 0)
  for (const feature of body.features) {
    assert.equal(feature.geometry.type, 'Point')
    const [longitude, latitude] = feature.geometry.coordinates
    assert.ok(longitude >= 76 && longitude <= 80.5)
    assert.ok(latitude >= 8 && latitude <= 13.6)
    assert.equal(feature.properties.source, 'synthetic-demo')
  }
})

test('G9 / CSV export: response contains parseable header and records', async () => {
  const response = await fetch(`${baseUrl}/api/tn/export.csv`)
  const csv = await response.text()
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /text\/csv/)
  assert.match(csv.split('\n')[0], /latitude,longitude,severity/)
  assert.match(csv.split('\n')[0], /source/)
  assert.ok(csv.split('\n').slice(1).every((row) => row.endsWith('"synthetic-demo"')))
  assert.equal(csv.trim().split('\n').length, 5)
})

test('W2/W8/W9 / web shell: serves the Tamil Nadu demo without frontend secrets', async () => {
  const response = await fetch(baseUrl)
  const html = await response.text()
  assert.equal(response.status, 200)
  assert.match(html, /SkySave/)
  assert.match(html, /Tamil Nadu/)
  assert.match(html, /Offline Demo Ready/)
  assert.doesNotMatch(html, /AIza[\w-]{20,}|sk-[A-Za-z0-9]{20,}|GEMINI_API_KEY/)
})

test('W5 / analysis API: returns reproducible synthetic impact results for valid frequency', async () => {
  const request = (eventFrequencyHz = 2.5) => fetch(`${baseUrl}/api/tn/analyse`, {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ eventFrequencyHz }),
  })
  const firstResponse = await request()
  const first = await firstResponse.json()
  const second = await (await request()).json()
  const low = await (await request(0.5)).json()
  const high = await (await request(20)).json()
  assert.equal(firstResponse.status, 200)
  assert.equal(first.synthetic, true)
  assert.match(first.method, /synthetic/)
  assert.equal(first.eventFrequencyHz, 2.5)
  assert.equal(first.summary.zonesAssessed, first.zones.length)
  assert.ok(first.zones.length > 0)
  assert.deepEqual(first.zones, second.zones)
  const risksByZone = (result) => new Map(result.zones.map((zone) => [zone.zoneId, zone.impactScore]))
  const lowRisks = risksByZone(low)
  const highRisks = risksByZone(high)
  for (const [zoneId, score] of lowRisks) {
    assert.ok(highRisks.get(zoneId) >= score, `${zoneId} impact should not decrease as frequency rises`)
  }
  for (const zone of first.zones) {
    assert.equal(typeof zone.zoneId, 'string')
    assert.ok(zone.impactScore >= 0 && zone.impactScore <= 100)
    assert.ok(zone.location.lat >= 8 && zone.location.lat <= 13.6)
    assert.ok(zone.location.lon >= 76 && zone.location.lon <= 80.5)
  }
})

test('F2 / analysis API: rejects malformed and out-of-range frequencies', async () => {
  const malformed = await fetch(`${baseUrl}/api/tn/analyse`, { method: 'POST', headers: jsonHeaders, body: '{' })
  assert.equal(malformed.status, 400)
  assert.match((await malformed.json()).error, /valid JSON/)
  for (const eventFrequencyHz of [0, -1, 101, '', 'invalid']) {
    const response = await fetch(`${baseUrl}/api/tn/analyse`, {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ eventFrequencyHz }),
    })
    assert.equal(response.status, 422)
    assert.match((await response.json()).error, /eventFrequencyHz/)
  }
})

test('W5/D1 / detections API: exposes deterministic synthetic records with valid fields', async () => {
  const response = await fetch(`${baseUrl}/api/tn/detections`)
  const body = await response.json()
  assert.equal(response.status, 200)
  assert.equal(body.synthetic, true)
  assert.match(body.dataLabel, /Synthetic/)
  assert.match(body.peopleDetectionNote, /no people detector/)
  assert.equal(body.count, body.detections.length)
  assert.ok(body.detections.length > 0)
  for (const detection of body.detections) {
    assert.ok(['building', 'person', 'vehicle', 'flooded_road'].includes(detection.class))
    assert.ok(detection.confidence >= 0 && detection.confidence <= 1)
    assert.ok(['uav-demo', 'satellite-demo'].includes(detection.source))
    assert.ok(detection.boundingBox.xMin < detection.boundingBox.xMax)
    assert.ok(detection.boundingBox.yMin < detection.boundingBox.yMax)
    assert.ok(detection.location.lat >= 8 && detection.location.lat <= 13.6)
    assert.ok(detection.location.lon >= 76 && detection.location.lon <= 80.5)
    assert.equal(detection.synthetic, true)
  }
})

test('W5 / upload and evaluation remain explicit known gaps', async () => {
  const endpoints = [
    ['/api/tn/upload', { method: 'POST' }],
    ['/api/tn/evaluation', {}],
  ]
  for (const [path, options] of endpoints) {
    const response = await fetch(`${baseUrl}${path}`, options)
    assert.equal(response.status, 404, `${path} should remain explicitly reported as unimplemented`)
  }
})
