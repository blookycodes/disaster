'use client'

import { useState } from 'react'
import { Activity, ArrowDownToLine, ArrowUpRight, BadgeAlert, Building2, Clock3, Crosshair, MapPin, Radio, Route, ShieldCheck, Users, Waves } from 'lucide-react'
import { agentTrace, incident, metrics, zones } from '@/lib/tamilnadu'

type PlanResult = { assignments: Array<{ zoneId: string; zone: string; district: string; riskScore: number; priority: string; assignedTeams: number; route: string; etaMinutes: number; rationale: string }> }

const statCards = [
  { label: 'People in affected zones', value: metrics.peopleExposed.toLocaleString(), note: 'Across 4 Tamil Nadu districts', icon: Users, tone: 'orange' },
  { label: 'Structures affected', value: metrics.buildingsAffected.toLocaleString(), note: 'Satellite + UAV assessment', icon: Building2, tone: 'blue' },
  { label: 'Road links restricted', value: String(metrics.blockedRoads), note: 'Alternate access planned', icon: Route, tone: 'red' },
  { label: 'Area under assessment', value: `${metrics.affectedAreaKm2} km²`, note: 'Coastal flood footprint', icon: Waves, tone: 'teal' },
]

export function TamilNaduDashboard() {
  const [teams, setTeams] = useState(3)
  const [plan, setPlan] = useState<PlanResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function runPlan() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/tn/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teams, eventFrequencyHz: 2.5 }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Could not create response plan.')
      setPlan(result)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create response plan.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" aria-label="Tamil Nadu Response Desk home">
          <span className="brand-mark"><Waves size={22} strokeWidth={2.2} /></span>
          <span><strong>KAVAL</strong><small>TN RESPONSE DESK</small></span>
        </a>
        <div className="scope-label">OPERATIONAL AREA</div>
        <div className="region-select"><MapPin size={16} /><span>Tamil Nadu</span><span className="live-dot" /></div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className="nav-link active" href="#overview"><Activity size={17} /> Overview</a>
          <a className="nav-link" href="#zones"><MapPin size={17} /> Priority zones</a>
          <a className="nav-link" href="#agents"><Radio size={17} /> Agent activity</a>
          <a className="nav-link" href="#evaluation"><Crosshair size={17} /> Evaluation</a>
        </nav>
        <div className="sidebar-bottom"><div className="online-icon"><ShieldCheck size={17} /></div><div><strong>Offline-ready demo</strong><small>No external API key needed</small></div></div>
      </aside>

      <section className="main-panel" id="overview">
        <header className="topbar"><div className="breadcrumb">Tamil Nadu <span>/</span> Emergency operations</div><div className="topbar-right"><span className="demo-pill"><i /> SYNTHETIC DEMO</span><span className="top-date"><Clock3 size={14} /> 01 Dec 2026 · 08:45 IST</span></div></header>
        <div className="content-wrap">
          <section className="incident-banner">
            <div className="incident-copy"><div className="eyebrow"><span className="pulse-dot" /> ACTIVE INCIDENT <span className="incident-id">{incident.id}</span></div><h1>{incident.title}</h1><p>Cyclone-driven flooding · Tamil Nadu coast</p></div>
            <div className="incident-status"><span className="status-icon"><BadgeAlert size={18} /></span><span><strong>Assessment in progress</strong><small>District response coordination</small></span></div>
          </section>

          <div className="section-heading"><div><span className="eyebrow muted">SITUATION SNAPSHOT</span><h2>Impact at a glance</h2></div><span className="refresh-note"><i /> Updated just now</span></div>
          <section className="stats-grid" aria-label="Incident summary">
            {statCards.map(({ label, value, note, icon: Icon, tone }) => <article className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={18} /></div><p>{label}</p><strong>{value}</strong><small>{note}</small></article>)}
          </section>

          <div className="content-grid">
            <section className="panel zone-panel" id="zones"><div className="panel-heading"><div><span className="eyebrow muted">DISTRICT-LEVEL ASSESSMENT</span><h2>Priority zones</h2></div><span className="count-chip">{zones.length} zones</span></div>
              <div className="zone-list">{zones.map((zone, index) => <article className="zone-row" key={zone.id}><span className={`rank rank-${index + 1}`}>0{index + 1}</span><div className="zone-main"><strong>{zone.name}</strong><small>{zone.district} district · {zone.peopleExposed.toLocaleString()} people exposed</small></div><span className={`severity ${zone.severity.toLowerCase()}`}>{zone.severity}</span><div className="zone-access"><span className={zone.roadAccess === 'Open' ? 'access-open' : 'access-limited'} />{zone.roadAccess}</div><span className="zone-coords">{zone.lat.toFixed(2)}°N</span></article>)}</div>
              <a className="text-link" href="#plan">Open response plan <ArrowUpRight size={15} /></a>
            </section>

            <section className="panel plan-panel" id="plan"><div className="panel-heading"><div><span className="eyebrow muted">RULE-BASED · EXPLAINABLE</span><h2>Response planner</h2></div><span className="plan-status">READY</span></div><p className="panel-description">Allocate available field teams to Tamil Nadu zones by assessed risk and access constraints.</p>
              <label className="team-label" htmlFor="team-count">Available response teams <strong>{teams}</strong></label><input id="team-count" type="range" min="1" max="8" value={teams} onChange={(event) => setTeams(Number(event.target.value))} />
              <div className="range-labels"><span>1 team</span><span>8 teams</span></div>
              <button className="primary-button" type="button" onClick={runPlan} disabled={busy}>{busy ? 'Generating plan…' : 'Generate response plan'} <ArrowUpRight size={16} /></button>
              {error && <p className="form-error" role="alert">{error}</p>}
              {plan && <div className="plan-result" aria-live="polite"><strong>Plan generated</strong>{plan.assignments.slice(0, 2).map(item => <div className="assignment" key={item.zoneId}><span>{item.zone}</span><b>{item.priority} · {item.etaMinutes} min</b></div>)}</div>}
            </section>
          </div>

          <div className="content-grid lower-grid">
            <section className="panel agents-panel" id="agents"><div className="panel-heading"><div><span className="eyebrow muted">INCIDENT COMMANDER</span><h2>Agent activity</h2></div><span className="live-label"><i /> LIVE</span></div><div className="agent-list">{agentTrace.map((agent, index) => <div className="agent-row" key={agent.name}><span className="agent-check">✓</span><div><strong>{agent.name}</strong><small>{agent.detail}</small></div><span className="confidence">{Math.round(agent.confidence * 100)}%</span><span className="agent-step">0{index + 1}</span></div>)}</div></section>
            <section className="panel eval-panel" id="evaluation"><div className="panel-heading"><div><span className="eyebrow muted">POSITIONAL ACCURACY</span><h2>Evaluation</h2></div><span className="pass-badge">TARGET MET</span></div><div className="accuracy-value">{metrics.positionalMeanErrorM}<span>m</span></div><p className="panel-description">Mean location error · demo control points</p><div className="accuracy-track"><span style={{ width: `${Math.min(100, metrics.positionalMeanErrorM / metrics.targetErrorM * 100)}%` }} /></div><div className="accuracy-scale"><span>0 m</span><span>Target ≤ {metrics.targetErrorM} m</span><span>20 m</span></div><div className="metric-foot"><span>Detection precision <b>{Math.round(metrics.detectionPrecision * 100)}%</b></span><span>Damage F1 <b>{Math.round(metrics.damageF1 * 100)}%</b></span></div></section>
          </div>

          <footer className="page-footer"><span>காவல் <b>·</b> Tamil Nadu Disaster Assessment System</span><div><a href="/api/tn/overview">API overview</a><a href="/api/tn/export.geojson"><ArrowDownToLine size={13} /> GeoJSON</a><a href="/api/tn/export.csv"><ArrowDownToLine size={13} /> CSV</a></div><span>All scenario figures are synthetic</span></footer>
        </div>
      </section>
    </main>
  )
}
