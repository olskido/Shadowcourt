import { useState, useEffect } from 'react'
import { getLeaderboard, hasSupabase, type TrialRecord } from '../../lib/supabase'
import './Leaderboard.css'

type Tab = 'guilty' | 'legit' | 'submitters'

const RANK_COLORS: Record<number, string> = { 1: '#ffcc00', 2: '#aaaaaa', 3: '#cd7f32' }

export default function Leaderboard() {
  const [tab, setTab] = useState<Tab>('guilty')
  const [data, setData] = useState<{
    topGuilty: TrialRecord[]
    topLegit: TrialRecord[]
    topSubmitters: { session_id: string; submitter_name: string; case_count: number }[]
    rugOfWeek: TrialRecord | null
  }>({ topGuilty: [], topLegit: [], topSubmitters: [], rugOfWeek: null })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getLeaderboard().then(d => {
      setData(d)
      setLoading(false)
    })
  }, [])

  const currentList = tab === 'guilty' ? data.topGuilty : tab === 'legit' ? data.topLegit : []

  return (
    <div className="leaderboard">
      <div className="lb-container">
        <div className="lb-hero">
          <div className="lb-badge"><span>THE COURT'S WALL OF SHAME</span></div>
          <h2 className="lb-title">LEADERBOARD</h2>
          <p className="lb-sub">The most notorious rugs, cleanest projects, and top submitters</p>
        </div>

        {!hasSupabase && (
          <div className="lb-mock-banner">
            <span className="mock-dot" />
            <span>Connect Supabase for live rankings</span>
          </div>
        )}

        {/* Rug of the Week */}
        {data.rugOfWeek && (
          <div className="rug-of-week">
            <div className="row-header">
              <span>RUG OF THE WEEK</span>
            </div>
            <div className="row-content">
              <span className={`verdict-pill ${data.rugOfWeek.final_verdict?.toLowerCase()}`}>{data.rugOfWeek.final_verdict}</span>
              <span className="row-case">
                {data.rugOfWeek.token_symbol && <span className="token-badge">${data.rugOfWeek.token_symbol}</span>}
                "{data.rugOfWeek.case_input?.slice(0, 80)}..."
              </span>
              <span className="row-conf" style={{ color: '#ff3b3b' }}>{data.rugOfWeek.final_confidence}%</span>
            </div>
            {data.rugOfWeek.summary && (
              <p className="row-summary">{data.rugOfWeek.summary}</p>
            )}
            {data.rugOfWeek.submitter_name && (
              <div className="row-submitter">Submitted by: {data.rugOfWeek.submitter_name}</div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="lb-tabs">
          <button className={`lb-tab ${tab === 'guilty' ? 'active' : ''}`} onClick={() => setTab('guilty')}>
            <span>TOP RUGS</span>
          </button>
          <button className={`lb-tab ${tab === 'legit' ? 'active' : ''}`} onClick={() => setTab('legit')}>
            <span>TOP LEGIT</span>
          </button>
          <button className={`lb-tab ${tab === 'submitters' ? 'active' : ''}`} onClick={() => setTab('submitters')}>
            <span>TOP SUBMITTERS</span>
          </button>
        </div>

        {loading ? (
          <div className="lb-loading">
            <div className="lb-spinner" />
            <span>Loading rankings...</span>
          </div>
        ) : tab === 'submitters' ? (
          /* Top Submitters */
          data.topSubmitters.length === 0 ? (
            <div className="lb-empty">No submitter data available yet.</div>
          ) : (
            <div className="lb-list">
              {data.topSubmitters.map((sub, i) => {
                const rank = i + 1
                const rankColor = RANK_COLORS[rank] || 'var(--text-dim)'
                return (
                  <div key={i} className={`lb-item ${rank <= 3 ? 'lb-item-top' : ''}`}>
                    <div className="lb-rank" style={{ color: rankColor }}>#{rank}</div>
                    <div className="lb-item-body">
                      <div className="lb-item-case" style={{ fontStyle: 'normal', fontWeight: 600 }}>
                        {sub.submitter_name || 'Anonymous'}
                      </div>
                      <div className="lb-item-meta">{sub.case_count} case{sub.case_count !== 1 ? 's' : ''} submitted</div>
                    </div>
                    <div className="lb-item-conf">
                      <span className="conf-num" style={{ color: rankColor }}>{sub.case_count}</span>
                      <span className="conf-label">CASES</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        ) : (
          /* Top Guilty / Legit */
          currentList.length === 0 ? (
            <div className="lb-empty">No cases to rank yet.</div>
          ) : (
            <div className="lb-list">
              {currentList.map((trial, i) => {
                const rank = i + 1
                const rankColor = RANK_COLORS[rank] || 'var(--text-dim)'
                const verdictColor = trial.final_verdict === 'GUILTY' ? '#ff3b3b'
                  : trial.final_verdict === 'LEGIT' ? '#00ff88' : '#ffcc00'
                return (
                  <div key={trial.id || i} className={`lb-item ${rank <= 3 ? 'lb-item-top' : ''}`}>
                    <div className="lb-rank" style={{ color: rankColor }}>#{rank}</div>
                    <div className="lb-item-body">
                      <div className="lb-item-case">
                        {trial.token_symbol && <span className="token-tag">${trial.token_symbol}</span>}
                        "{trial.case_input?.slice(0, 70)}{(trial.case_input?.length || 0) > 70 ? '...' : ''}"
                      </div>
                      {trial.summary && (
                        <div className="lb-item-summary">{trial.summary}</div>
                      )}
                      <div className="lb-item-meta">
                        {trial.submitter_name || 'Anonymous'} — {trial.court_mode?.toUpperCase() || 'SHADOW'} COURT
                      </div>
                    </div>
                    <div className="lb-item-conf">
                      <span className="conf-num" style={{ color: verdictColor }}>{trial.final_confidence}%</span>
                      <span className="conf-label">CONFIDENCE</span>
                      <div className="conf-bar-track">
                        <div className="conf-bar-fill" style={{ width: `${trial.final_confidence}%`, background: verdictColor }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        )}
      </div>
    </div>
  )
}
