import { useState, useEffect } from 'react'
import type { Page } from '../App'
import './Header.css'

interface HeaderProps {
  currentPage: Page
  onPageChange: (page: Page) => void
  hasVerdict: boolean
}

const NAV_ITEMS: { id: Page; label: string; shortLabel: string; requiresVerdict?: boolean }[] = [
  { id: 'court', label: 'RUG COURT', shortLabel: 'RUG' },
  { id: 'counsel', label: 'SHADOW COUNSEL', shortLabel: 'COUNSEL', requiresVerdict: true },
  { id: 'leaderboard', label: 'LEADERBOARD', shortLabel: 'BOARD' },
  { id: 'analytics', label: 'ANALYTICS', shortLabel: 'STATS' },
]

export default function Header({ currentPage, onPageChange, hasVerdict }: HeaderProps) {
  const [glitch, setGlitch] = useState(false)

  useEffect(() => {
    const interval = setInterval(() => {
      setGlitch(true)
      setTimeout(() => setGlitch(false), 200)
    }, 8000)
    return () => clearInterval(interval)
  }, [])

  return (
    <header className="header">
      <div className="header-inner">
        <button className="header-brand" onClick={() => onPageChange('gallery')}>
          <div className="logo-container">
            <img src="/logo.png" alt="Shadow Court" className="header-logo" />
            <div className="logo-glow" />
          </div>
          <div className="brand-text">
            <h1 className={`brand-title ${glitch ? 'glitch' : ''}`} data-text="SHADOW COURT">
              SHADOW COURT
            </h1>
            <div className="brand-sub">
              <span className="blink-dot" />
              <span>ON-CHAIN JUSTICE</span>
              <span className="separator">|</span>
              <span>AI TRIBUNAL</span>
            </div>
          </div>
        </button>

        <nav className="header-nav">
          {NAV_ITEMS.map(item => {
            const locked = item.requiresVerdict && !hasVerdict
            return (
              <button
                key={item.id}
                className={`nav-tab ${currentPage === item.id ? 'active' : ''} ${locked ? 'locked' : ''}`}
                onClick={() => !locked && onPageChange(item.id)}
                title={locked ? 'Complete a trial first' : ''}
              >
                <span className="nav-label-full">{item.label}</span>
                <span className="nav-label-short">{item.shortLabel}</span>
                {locked && <span className="lock-hint">(locked)</span>}
              </button>
            )
          })}
        </nav>

        <div className="header-right">
          <div className="status-badge">
            <span className="status-dot" />
            <span>LIVE</span>
          </div>
        </div>
      </div>
      <div className="header-border">
        <div className="border-line" />
        <span className="border-gavel">⚖</span>
        <div className="border-line" />
      </div>
    </header>
  )
}
