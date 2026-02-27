import { useState, useRef, useEffect } from 'react'
import { askCounsel, type TrialResult } from '../lib/agents'
import './CounselChat.css'

interface CounselChatProps {
  trialResult: TrialResult
  trialInput: string
}

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const COUNSEL_STARTERS = [
  "How can I recover from this verdict?",
  "What are my legal options here?",
  "Is there a way to appeal this ruling?",
  "What evidence should I have presented?",
  "How do I rebuild trust after this?",
]

export default function CounselChat({ trialResult, trialInput }: CounselChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [msgCount, setMsgCount] = useState(0)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const verdictColor = trialResult.finalVerdict === 'GUILTY' ? '#ff3b3b'
    : trialResult.finalVerdict === 'LEGIT' ? '#00ff88' : '#ffcc00'

  useEffect(() => {
    const greeting = `The Shadow Court has spoken. Your case has been ruled **${trialResult.finalVerdict}** with ${trialResult.finalConfidence}% certainty.\n\nI am your Shadow Counsel. I operate in the grey zones where the judges dare not look. My sessions are **unlimited** — I never sleep, and I never abandon a client.\n\nWhat do you seek?`
    setMessages([{ role: 'assistant', content: greeting }])
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text?: string) => {
    const messageText = text || input.trim()
    if (!messageText || loading) return

    const userMsg: Message = { role: 'user', content: messageText }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    setMsgCount(c => c + 1)

    try {
      // Build history for API (exclude greeting)
      const apiMessages = newMessages
        .slice(1) // skip initial greeting
        .map(m => ({ role: m.role, content: m.content }))

      const reply = await askCounsel(apiMessages, trialInput, trialResult.finalVerdict)
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'The shadows have consumed my words... The connection falters. Try again, client.'
      }])
    } finally {
      setLoading(false)
    }
  }

  const handlePrecedentSearch = () => {
    const precedents = [
      { case: 'The People v. HoneyPot Finance', outcome: 'GUILTY', note: 'Dev wallets drained 3 days post-launch.' },
      { case: 'In re: MoonToken LLC', outcome: 'GUILTY', note: 'Liquidity removed silently at ATH.' },
      { case: 'State v. LegitSwap Protocol', outcome: 'LEGIT', note: 'Audited, team known, community-owned LP.' },
    ]
    const r = precedents[Math.floor(Math.random() * precedents.length)]
    const msg = `**[PRECEDENT FOUND]**\n\n📁 *${r.case}*\nVerdict: **${r.outcome}**\nNote: ${r.note}\n\nThis may inform your current case strategy.`
    setMessages(prev => [...prev, { role: 'assistant', content: msg }])
  }

  return (
    <div className="counsel-chat">
      <div className="counsel-container">

        {/* Header */}
        <div className="counsel-header">
          <div className="counsel-identity">
            <div className="counsel-avatar">🤫</div>
            <div className="counsel-info">
              <div className="counsel-name">SHADOW COUNSEL</div>
              <div className="counsel-subtitle">Confidential · Cryptic · Complicit</div>
            </div>
          </div>
          <div className="counsel-context">
            <div className="context-item">
              <span className="context-label">CASE VERDICT</span>
              <span className="context-verdict" style={{ color: verdictColor }}>
                {trialResult.finalVerdict}
              </span>
            </div>
            <div className="context-item">
              <span className="context-label">MESSAGES</span>
              <span className="context-value" style={{ color: 'var(--green-mid)' }}>
                {msgCount} sent
              </span>
            </div>
          </div>
        </div>

        {/* Case reference */}
        <div className="case-reference">
          <span className="case-ref-label">📜 ACTIVE CASE:</span>
          <span className="case-ref-text">"{trialInput.slice(0, 100)}{trialInput.length > 100 ? '...' : ''}"</span>
        </div>

        {/* Messages */}
        <div className="messages-container">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`message ${msg.role}`}
              style={{ animation: `waveIn 0.3s ease ${i === messages.length - 1 ? '0ms' : '0ms'} both` }}
            >
              {msg.role === 'assistant' && (
                <div className="message-avatar counsel-msg-avatar">🤫</div>
              )}
              <div className="message-bubble">
                <MessageText text={msg.content} />
              </div>
              {msg.role === 'user' && (
                <div className="message-avatar user-msg-avatar">👤</div>
              )}
            </div>
          ))}

          {loading && (
            <div className="message assistant">
              <div className="message-avatar counsel-msg-avatar">🤫</div>
              <div className="message-bubble typing-bubble">
                <span /><span /><span />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {messages.length <= 1 && (
          <div className="starters">
            <div className="starters-label">⚡ QUICK QUESTIONS</div>
            <div className="starters-grid">
              {COUNSEL_STARTERS.map((s, i) => (
                <button key={i} className="starter-btn" onClick={() => sendMessage(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Precedent Search button */}
        <div style={{ padding: '0 0 12px', display: 'flex', gap: '10px' }}>
          <button
            className="action-btn counsel-btn"
            onClick={handlePrecedentSearch}
            style={{ fontSize: '0.65rem', padding: '8px 14px' }}
          >
            📚 SEARCH PRECEDENTS
          </button>
        </div>

        {/* Input always visible — no message limit */}
        <div className="counsel-input-wrap">
          <textarea
            ref={inputRef}
            className="counsel-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                sendMessage()
              }
            }}
            placeholder="Ask the Shadow Counsel... (Enter to send)"
            rows={2}
            disabled={loading}
          />
          <button
            className={`counsel-send-btn ${!input.trim() || loading ? 'disabled' : ''}`}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
          >
            <span>{loading ? '⏳' : '📤'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

function MessageText({ text }: { text: string }) {
  // Parse **bold** markdown
  const parts = text.split(/(\*\*[^*]+\*\*)/)
  return (
    <span>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**')
          ? <strong key={i} style={{ color: 'var(--green-neon)' }}>{part.slice(2, -2)}</strong>
          : part
      )}
    </span>
  )
}
