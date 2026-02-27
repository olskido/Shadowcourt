import { useEffect, useState } from 'react'
import './VerdictStamp.css'

interface VerdictStampProps {
  verdict: 'GUILTY' | 'LEGIT' | 'SUSPICIOUS'
  color: string
}

const VERDICT_ICONS = {
  GUILTY: '💀',
  LEGIT: '✅',
  SUSPICIOUS: '⚠️',
}

const VERDICT_SUBTEXTS = {
  GUILTY: 'RUG CONFIRMED',
  LEGIT: 'CLEARED BY COURT',
  SUSPICIOUS: 'UNDER SCRUTINY',
}

export default function VerdictStamp({ verdict, color }: VerdictStampProps) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className={`verdict-stamp ${visible ? 'stamp-visible' : ''}`} style={{ '--stamp-color': color } as React.CSSProperties}>
      <div className="stamp-outer">
        <div className="stamp-inner">
          <div className="stamp-icon">{VERDICT_ICONS[verdict]}</div>
          <div className="stamp-text">{verdict}</div>
          <div className="stamp-subtext">{VERDICT_SUBTEXTS[verdict]}</div>
          <div className="stamp-dots">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="stamp-dot" style={{ transform: `rotate(${i * 45}deg) translateY(-30px)` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
