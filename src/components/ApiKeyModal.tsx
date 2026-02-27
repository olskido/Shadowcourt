import { useState } from 'react'
import './ApiKeyModal.css'

interface ApiKeyModalProps {
  currentKey: string
  onSave: (key: string) => void
  onClose: () => void
}

export default function ApiKeyModal({ currentKey, onSave, onClose }: ApiKeyModalProps) {
  const [key, setKey] = useState(currentKey)
  const [show, setShow] = useState(false)

  const handleSave = () => {
    if (key.trim()) onSave(key.trim())
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon">🔑</span>
            <div>
              <div className="modal-title">CONNECT TO THE COURT</div>
              <div className="modal-subtitle">Free API key required to summon the Shadow Judges</div>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Free badge */}
          <div className="free-banner">
            <span className="free-badge">100% FREE</span>
            <span>No credit card. No payment. Completely free tier.</span>
          </div>

          <div className="modal-info">
            <p>Shadow Court uses <strong>Groq AI</strong> — a free, blazing-fast API running <strong>Llama 3 70B</strong>. Get your key in under 2 minutes:</p>
          </div>

          {/* Steps */}
          <div className="steps">
            <div className="step">
              <div className="step-num">1</div>
              <div className="step-content">
                <span>Go to </span>
                <a href="https://console.groq.com" target="_blank" rel="noopener noreferrer" className="modal-link">
                  console.groq.com →
                </a>
              </div>
            </div>
            <div className="step">
              <div className="step-num">2</div>
              <div className="step-content">Sign up free (Google login works)</div>
            </div>
            <div className="step">
              <div className="step-num">3</div>
              <div className="step-content">Click <strong>"API Keys"</strong> → <strong>"Create API Key"</strong></div>
            </div>
            <div className="step">
              <div className="step-num">4</div>
              <div className="step-content">Paste it below ↓</div>
            </div>
          </div>

          <div className="modal-field">
            <label className="modal-label">GROQ API KEY</label>
            <div className="modal-input-wrap">
              <input
                type={show ? 'text' : 'password'}
                className="modal-input"
                value={key}
                onChange={e => setKey(e.target.value)}
                placeholder="gsk_..."
                onKeyDown={e => e.key === 'Enter' && handleSave()}
                autoFocus
              />
              <button className="toggle-visibility" onClick={() => setShow(s => !s)} type="button">
                {show ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          <div className="modal-security-note">
            <span>🔒</span>
            <span>Your key is stored only in your browser's localStorage — never sent anywhere except directly to Groq's API.</span>
          </div>
        </div>

        <div className="modal-footer">
          <button className="modal-cancel-btn" onClick={onClose}>CANCEL</button>
          <button
            className={`modal-save-btn ${!key.trim() ? 'disabled' : ''}`}
            onClick={handleSave}
            disabled={!key.trim()}
          >
            ⚖️ ENTER THE COURT
          </button>
        </div>
      </div>
    </div>
  )
}
