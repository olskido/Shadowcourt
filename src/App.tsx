import { useState } from 'react'
import GalleryPage from './components/GalleryPage'
import Header from './components/Header'
import RugCourt from './components/RugCourt'
import CounselChat from './components/CounselChat'
import Leaderboard from './components/Leaderboard/Leaderboard'
import Analytics from './components/Analytics/Analytics'
import type { TrialResult } from './lib/agents'
import './App.css'

export type Page = 'gallery' | 'court' | 'counsel' | 'leaderboard' | 'analytics'

function App() {
  const [page, setPage] = useState<Page>('gallery')
  const [trialResult, setTrialResult] = useState<TrialResult | null>(null)
  const [trialInput, setTrialInput] = useState('')
  const [pageKey, setPageKey] = useState(0)

  const handleVerdictReady = (result: TrialResult, input: string) => {
    setTrialResult(result)
    setTrialInput(input)
  }

  const handlePageChange = (newPage: Page) => {
    setPage(newPage)
    setPageKey(k => k + 1)
  }

  const handleNewCase = () => {
    setTrialResult(null)
    setTrialInput('')
  }

  return (
    <div className="app">
      <div className="bg-ambient">
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />
      </div>

      {page !== 'gallery' && (
        <Header
          currentPage={page}
          onPageChange={handlePageChange}
          hasVerdict={!!trialResult}
        />
      )}

      {page === 'gallery' && <GalleryPage onEnterCourt={() => handlePageChange('court')} />}

      {page === 'court' && (
        <main className="main-content" key={`court-${pageKey}`}>
          <RugCourt
            onVerdictReady={handleVerdictReady}
            onGoToCounsel={() => handlePageChange('counsel')}
            onNewCase={handleNewCase}
          />
        </main>
      )}

      {page === 'counsel' && trialResult && (
        <main className="main-content" key={`counsel-${pageKey}`}>
          <CounselChat
            trialResult={trialResult}
            trialInput={trialInput}
          />
        </main>
      )}

      {page === 'leaderboard' && (
        <main className="main-content" key={`lb-${pageKey}`}>
          <Leaderboard />
        </main>
      )}

      {page === 'analytics' && (
        <main className="main-content" key={`an-${pageKey}`}>
          <Analytics />
        </main>
      )}

      {page !== 'gallery' && (
        <footer className="footer">
          <div className="footer-inner">
            <img src="/logo.png" alt="Shadow Court" className="footer-logo" />
            <div className="footer-text">
              <span className="footer-title">SHADOW COURT HUB</span>
              <span className="footer-sub">On-Chain Justice. AI Tribunal. Zero Mercy.</span>
            </div>
            <div className="footer-links">
              <a href="https://shadowcourt.xyz" target="_blank" rel="noopener noreferrer">shadowcourt.xyz</a>
              <span>|</span>
              <a href="https://twitter.com/shadowcourtAI" target="_blank" rel="noopener noreferrer">@shadowcourtAI</a>
            </div>
          </div>
        </footer>
      )}
    </div>
  )
}

export default App
