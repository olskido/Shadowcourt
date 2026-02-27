import { useState, useEffect, useRef } from 'react'
import { getAnalytics, hasSupabase, subscribeToLiveUpdates, supabase, type AnalyticsData } from '../../lib/supabase'
import './Analytics.css'

export default function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [animatedCI, setAnimatedCI] = useState(0)
  const ciAnimated = useRef(false)

  useEffect(() => {
    getAnalytics().then(d => {
      setData(d)
      setLoading(false)
    })

    // Auto-refresh every 30 seconds
    const t = setInterval(() => getAnalytics().then(setData), 30000)

    // Realtime subscription
    let channel: any = null
    if (hasSupabase) {
      channel = subscribeToLiveUpdates(() => {
        getAnalytics().then(setData)
      })
    }

    return () => {
      clearInterval(t)
      if (channel && hasSupabase) supabase.removeChannel(channel)
    }
  }, [])

  // Animate corruption index on first render
  useEffect(() => {
    if (data && !ciAnimated.current) {
      ciAnimated.current = true
      const target = data.corruptionIndex
      let current = 0
      const step = Math.max(1, Math.floor(target / 40))
      const interval = setInterval(() => {
        current += step
        if (current >= target) {
          current = target
          clearInterval(interval)
        }
        setAnimatedCI(current)
      }, 25)
      return () => clearInterval(interval)
    }
  }, [data])

  const guiltyPct = data && data.total > 0 ? Math.round((data.guilty / data.total) * 100) : 0
  const legitPct = data && data.total > 0 ? Math.round((data.legit / data.total) * 100) : 0
  const suspPct = data && data.total > 0 ? Math.round((data.suspicious / data.total) * 100) : 0

  const corruptColor = (data?.corruptionIndex || 0) > 70 ? '#ff3b3b'
    : (data?.corruptionIndex || 0) > 40 ? '#ffcc00' : '#00ff88'

  return (
    <div className="analytics">
      <div className="an-container">

        <div className="an-hero">
          <div className="an-badge"><span>LIVE COURT ANALYTICS</span></div>
          <h2 className="an-title">THE COURT'S LEDGER</h2>
          <p className="an-sub">Real-time statistics from every case ever judged. The numbers never lie.</p>
        </div>

        {!hasSupabase && (
          <div className="an-mock-banner">
            <span className="mock-dot" />
            <span>Connect Supabase for live data — showing demo stats</span>
          </div>
        )}

        {loading ? (
          <div className="an-loading">
            <div className="an-spinner" />
            <span>Pulling from the court archives...</span>
          </div>
        ) : data && data.total === 0 ? (
          <div className="an-empty">
            <p>No cases have been submitted yet. Be the first to bring a case to court.</p>
          </div>
        ) : data ? (
          <>
            {/* Corruption Index — the hero stat */}
            <div className="corruption-card" style={{ '--ci-color': corruptColor } as React.CSSProperties}>
              <div className="ci-label">CRYPTO CORRUPTION INDEX</div>
              <div className="ci-value" style={{ color: corruptColor }}>{animatedCI}%</div>
              <div className="ci-sub">
                {data.corruptionIndex > 70 ? 'Crypto is overwhelmingly corrupt right now'
                  : data.corruptionIndex > 40 ? 'Significant rug activity detected'
                    : 'Relatively low rug activity'}
              </div>
              <div className="ci-bar-track">
                <div className="ci-bar-fill" style={{ width: `${data.corruptionIndex}%`, background: corruptColor, boxShadow: `0 0 12px ${corruptColor}60` }} />
              </div>
              <div className="ci-updated">
                <span className="live-dot" />
                <span>LIVE — updates every 30 seconds</span>
              </div>
            </div>

            {/* Stats grid */}
            <div className="stats-grid">
              <StatCard value={data.total} label="TOTAL CASES JUDGED" color="var(--green-neon)" />
              <StatCard value={`${guiltyPct}%`} label="GUILTY RATE" color="#ff3b3b" />
              <StatCard value={`${data.avgConf}%`} label="AVG CONFIDENCE" color="var(--green-mid)" />
              <StatCard value={data.guilty} label="RUGS CONFIRMED" color="#ff3b3b" />
              <StatCard value={data.legit} label="CASES CLEARED" color="var(--green-neon)" />
              <StatCard value={data.suspicious} label="UNDER SCRUTINY" color="#ffcc00" />
            </div>

            {/* Verdict breakdown donut */}
            <div className="breakdown-card">
              <div className="bc-title">VERDICT BREAKDOWN</div>
              <div className="bc-body">
                <div className="donut-wrap">
                  <DonutChart guilty={guiltyPct} legit={legitPct} suspicious={suspPct} />
                </div>
                <div className="bc-legend">
                  <LegendItem color="#ff3b3b" label="GUILTY" pct={guiltyPct} count={data.guilty} />
                  <LegendItem color="#00ff88" label="LEGIT" pct={legitPct} count={data.legit} />
                  <LegendItem color="#ffcc00" label="SUSPICIOUS" pct={suspPct} count={data.suspicious} />
                </div>
              </div>
            </div>

            {/* Daily chart */}
            {data.dailyChart.length > 0 && (
              <div className="chart-card">
                <div className="chart-title">VERDICTS OVER TIME (LAST 14 DAYS)</div>
                <BarChart data={data.dailyChart} />
              </div>
            )}

            {/* Live feed */}
            <div className="feed-card">
              <div className="feed-header">
                <span className="live-dot" />
                <span>LIVE VERDICT FEED</span>
              </div>
              <div className="feed-list">
                {data.recentTrials.map((trial: any, i: number) => (
                  <div key={trial.id || i} className="feed-item" style={{ animationDelay: `${i * 50}ms` }}>
                    <div className={`verdict-pill ${(trial.final_verdict || '').toLowerCase()}`}>
                      {trial.final_verdict}
                    </div>
                    <div className="feed-case">
                      {trial.token_symbol && <span className="token-tag">${trial.token_symbol}</span>}
                      "{trial.case_input?.slice(0, 70)}{(trial.case_input?.length || 0) > 70 ? '...' : ''}"
                    </div>
                    <div className="feed-conf">{trial.final_confidence}%</div>
                    <div className="feed-submitter">
                      {trial.submitter_name || 'Anonymous'}
                    </div>
                    <div className="feed-time">
                      {trial.created_at ? new Date(trial.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="an-empty"><p>Connect Supabase to enable analytics.</p></div>
        )}
      </div>
    </div>
  )
}

function StatCard({ value, label, color }: { value: string | number; label: string; color: string }) {
  return (
    <div className="stat-card">
      <div className="sc-value" style={{ color }}>{value}</div>
      <div className="sc-label">{label}</div>
    </div>
  )
}

function LegendItem({ color, label, pct, count }: { color: string; label: string; pct: number; count: number }) {
  return (
    <div className="legend-item">
      <div className="legend-dot" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
      <div className="legend-info">
        <span className="legend-label" style={{ color }}>{label}</span>
        <span className="legend-count">{count} cases</span>
      </div>
      <div className="legend-pct" style={{ color }}>{pct}%</div>
    </div>
  )
}

function DonutChart({ guilty, legit, suspicious }: { guilty: number; legit: number; suspicious: number }) {
  const r = 60
  const circ = 2 * Math.PI * r
  const guiltyDash = (guilty / 100) * circ
  const legitDash = (legit / 100) * circ
  // const suspDash = (suspicious / 100) * circ
  const guiltyOffset = 0
  const legitOffset = -guiltyDash
  const suspOffset = -(guiltyDash + legitDash)

  return (
    <svg viewBox="0 0 160 160" className="donut-svg">
      <circle cx="80" cy="80" r={r} fill="none" stroke="var(--border)" strokeWidth="20" />
      {guilty > 0 && (
        <circle cx="80" cy="80" r={r} fill="none" stroke="#ff3b3b" strokeWidth="20"
          strokeDasharray={`${guiltyDash} ${circ - guiltyDash}`}
          strokeDashoffset={guiltyOffset}
          transform="rotate(-90 80 80)"
          style={{ filter: 'drop-shadow(0 0 4px #ff3b3b80)' }}
        />
      )}
      {legit > 0 && (
        <circle cx="80" cy="80" r={r} fill="none" stroke="#00ff88" strokeWidth="20"
          strokeDasharray={`${legitDash} ${circ - legitDash}`}
          strokeDashoffset={legitOffset}
          transform="rotate(-90 80 80)"
          style={{ filter: 'drop-shadow(0 0 4px #00ff8880)' }}
        />
      )}
      {suspicious > 0 && (
        <circle cx="80" cy="80" r={r} fill="none" stroke="#ffcc00" strokeWidth="20"
          strokeDasharray={`${(suspicious / 100) * circ} ${circ - (suspicious / 100) * circ}`}
          strokeDashoffset={suspOffset}
          transform="rotate(-90 80 80)"
          style={{ filter: 'drop-shadow(0 0 4px #ffcc0080)' }}
        />
      )}
      <text x="80" y="75" textAnchor="middle" fill="var(--text-bright)" fontSize="18" fontFamily="Cinzel Decorative">
        {guilty}%
      </text>
      <text x="80" y="95" textAnchor="middle" fill="var(--text-dim)" fontSize="9" fontFamily="Share Tech Mono">
        GUILTY
      </text>
    </svg>
  )
}

function BarChart({ data }: { data: { date: string; guilty: number; legit: number; suspicious: number }[] }) {
  const maxVal = Math.max(...data.map(d => d.guilty + d.legit + d.suspicious), 1)

  return (
    <div className="bar-chart">
      {data.map((d, i) => {
        const guiltyH = (d.guilty / maxVal) * 100
        const legitH = (d.legit / maxVal) * 100
        const suspH = (d.suspicious / maxVal) * 100
        const total = d.guilty + d.legit + d.suspicious
        return (
          <div key={i} className="bar-col">
            <div className="bar-stack">
              {d.suspicious > 0 && <div className="bar-seg suspicious" style={{ height: `${suspH}%` }} title={`Suspicious: ${d.suspicious}`} />}
              {d.legit > 0 && <div className="bar-seg legit" style={{ height: `${legitH}%` }} title={`Legit: ${d.legit}`} />}
              {d.guilty > 0 && <div className="bar-seg guilty" style={{ height: `${guiltyH}%` }} title={`Guilty: ${d.guilty}`} />}
            </div>
            <div className="bar-label">{d.date.slice(5)}</div>
            {total > 0 && <div className="bar-total">{total}</div>}
          </div>
        )
      })}
    </div>
  )
}
