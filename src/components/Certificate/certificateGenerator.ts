import type { TrialResult } from '../../lib/agents'

export async function generateCertificate(
  trialResult: TrialResult,
  caseInput: string,
  caseId: string,
  submitterName?: string,
  memeText?: string
): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 800
  const ctx = canvas.getContext('2d')!

  const verdict = trialResult.finalVerdict
  const verdictColor = verdict === 'GUILTY' ? '#ff3b3b' : verdict === 'LEGIT' ? '#00ff88' : '#ffcc00'
  const verdictGlow = verdict === 'GUILTY' ? 'rgba(255,59,59,0.4)' : verdict === 'LEGIT' ? 'rgba(0,255,136,0.4)' : 'rgba(255,204,0,0.4)'

  // ── BACKGROUND ──
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 800)
  bgGrad.addColorStop(0, '#020408')
  bgGrad.addColorStop(0.5, '#060d0a')
  bgGrad.addColorStop(1, '#020408')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 1200, 800)

  // Grid pattern
  ctx.strokeStyle = 'rgba(0,255,136,0.04)'
  ctx.lineWidth = 1
  for (let x = 0; x < 1200; x += 50) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 800); ctx.stroke()
  }
  for (let y = 0; y < 800; y += 50) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1200, y); ctx.stroke()
  }

  // ── OUTER BORDER ──
  ctx.strokeStyle = verdictColor
  ctx.lineWidth = 2
  ctx.shadowColor = verdictGlow
  ctx.shadowBlur = 20
  roundRect(ctx, 30, 30, 1140, 740, 12)
  ctx.stroke()
  ctx.shadowBlur = 0

  // Inner border
  ctx.strokeStyle = 'rgba(0,255,136,0.15)'
  ctx.lineWidth = 1
  roundRect(ctx, 46, 46, 1108, 708, 8)
  ctx.stroke()

  // ── HEADER SECTION ──
  ctx.fillStyle = verdictColor
  ctx.shadowColor = verdictGlow
  ctx.shadowBlur = 15
  ctx.fillRect(60, 60, 1080, 2)
  ctx.shadowBlur = 0

  // Court seal circle (top center) — text-based, no emoji
  ctx.beginPath()
  ctx.arc(600, 130, 50, 0, Math.PI * 2)
  ctx.strokeStyle = verdictColor
  ctx.lineWidth = 2
  ctx.shadowColor = verdictGlow
  ctx.shadowBlur = 20
  ctx.stroke()
  ctx.shadowBlur = 0

  ctx.beginPath()
  ctx.arc(600, 130, 42, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(0,255,136,0.2)'
  ctx.lineWidth = 1
  ctx.stroke()

  // Draw "SC" text instead of emoji gavel
  ctx.font = '800 28px "Cinzel Decorative", serif'
  ctx.fillStyle = verdictColor
  ctx.textAlign = 'center'
  ctx.fillText('SC', 600, 140)

  // Title
  ctx.font = '800 42px "Cinzel Decorative", serif'
  ctx.fillStyle = verdictColor
  ctx.textAlign = 'center'
  ctx.shadowColor = verdictGlow
  ctx.shadowBlur = 20
  ctx.fillText('SHADOW COURT', 600, 220)
  ctx.shadowBlur = 0

  ctx.font = '600 18px "Cinzel", serif'
  ctx.fillStyle = 'rgba(0,255,136,0.5)'
  ctx.fillText('OFFICIAL VERDICT CERTIFICATE', 600, 252)

  // Separator
  ctx.strokeStyle = 'rgba(0,255,136,0.2)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(80, 270); ctx.lineTo(1120, 270)
  ctx.stroke()

  // Corner ornaments
  drawOrnament(ctx, 60, 60, verdictColor)
  drawOrnament(ctx, 1140, 60, verdictColor, true)
  drawOrnament(ctx, 60, 740, verdictColor, false, true)
  drawOrnament(ctx, 1140, 740, verdictColor, true, true)

  // ── CASE INFO ──
  ctx.textAlign = 'left'
  ctx.font = '500 11px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(0,255,136,0.4)'

  const dateStr = new Date().toLocaleString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
  })

  ctx.fillText(`CASE ID: ${caseId.toUpperCase().slice(0, 16)}`, 80, 300)
  ctx.fillText(`DATE: ${dateStr}`, 80, 318)
  ctx.fillText(`COURT: SHADOW COURT TRIBUNAL — DIVISION I`, 80, 336)

  // Case input
  ctx.font = '500 13px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(232,245,238,0.6)'
  ctx.fillText('CASE SUBMITTED:', 80, 366)
  ctx.font = '400 13px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(232,245,238,0.5)'
  const caseText = `"${caseInput.slice(0, 110)}${caseInput.length > 110 ? '...' : ''}"`
  wrapText(ctx, caseText, 80, 386, 1040, 18)

  // ── VERDICT STAMP (center) — text-based, no emoji ──
  const stampX = 600
  const stampY = 520
  const stampR = 100

  // Glow
  const glowGrad = ctx.createRadialGradient(stampX, stampY, 0, stampX, stampY, stampR * 2)
  glowGrad.addColorStop(0, verdictGlow)
  glowGrad.addColorStop(1, 'transparent')
  ctx.fillStyle = glowGrad
  ctx.fillRect(stampX - stampR * 2, stampY - stampR * 2, stampR * 4, stampR * 4)

  // Outer circle
  ctx.beginPath()
  ctx.arc(stampX, stampY, stampR, 0, Math.PI * 2)
  ctx.strokeStyle = verdictColor
  ctx.lineWidth = 3
  ctx.shadowColor = verdictGlow
  ctx.shadowBlur = 30
  ctx.stroke()
  ctx.shadowBlur = 0

  // Inner circle
  ctx.beginPath()
  ctx.arc(stampX, stampY, stampR - 12, 0, Math.PI * 2)
  ctx.strokeStyle = `${verdictColor}60`
  ctx.lineWidth = 1
  ctx.stroke()

  // Dots around stamp
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2
    const dx = stampX + Math.cos(angle) * (stampR - 6)
    const dy = stampY + Math.sin(angle) * (stampR - 6)
    ctx.beginPath()
    ctx.arc(dx, dy, 2, 0, Math.PI * 2)
    ctx.fillStyle = `${verdictColor}80`
    ctx.fill()
  }

  // Verdict text (replaces emoji) — large, centered
  ctx.font = '800 36px "Cinzel Decorative", serif'
  ctx.fillStyle = verdictColor
  ctx.textAlign = 'center'
  ctx.shadowColor = verdictGlow
  ctx.shadowBlur = 20
  ctx.fillText(verdict, stampX, stampY + 12)
  ctx.shadowBlur = 0

  // ── JUDGE SIGNATURES — initials V/C/M ──
  const judgeY = 640
  const judges = trialResult.judges

  ctx.font = '500 10px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(0,255,136,0.3)'
  ctx.textAlign = 'center'
  ctx.fillText('JUDGE SIGNATURES', 600, judgeY - 14)

  const positions = [250, 600, 950]
  const judgeColors = ['#ff3b3b', '#00ff88', '#ffcc00']
  const judgeInitials = ['V', 'C', 'M']

  judges.forEach((judge, i) => {
    const x = positions[i]
    const color = judgeColors[i]

    // Draw colored initial circle instead of emoji
    ctx.beginPath()
    ctx.arc(x, judgeY - 30, 14, 0, Math.PI * 2)
    ctx.fillStyle = `${color}20`
    ctx.fill()
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.font = '700 14px "Cinzel Decorative", serif'
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.fillText(judgeInitials[i], x, judgeY - 25)

    // Signature line
    ctx.strokeStyle = `${color}40`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(x - 80, judgeY + 10)
    ctx.lineTo(x + 80, judgeY + 10)
    ctx.stroke()

    // Signature squiggle
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x - 50, judgeY + 5)
    for (let j = 0; j < 5; j++) {
      ctx.quadraticCurveTo(
        x - 50 + j * 20 + 10, judgeY - 8 + (j % 2 === 0 ? -5 : 5),
        x - 50 + (j + 1) * 20, judgeY + 5
      )
    }
    ctx.stroke()

    ctx.font = '700 11px "Share Tech Mono", monospace'
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.fillText(judge.judge.toUpperCase(), x, judgeY + 28)

    ctx.font = '400 10px "Share Tech Mono", monospace'
    ctx.fillStyle = `${color}60`
    ctx.fillText(judge.verdict, x, judgeY + 42)
    ctx.fillText(`${judge.confidence}% conf.`, x, judgeY + 56)
  })

  // ── CONFIDENCE BAR ──
  const barY = 590
  const barW = 300
  const barX = 600 - barW / 2

  ctx.fillStyle = 'rgba(0,255,136,0.08)'
  ctx.fillRect(barX - 2, barY - 2, barW + 4, 14)
  ctx.strokeStyle = 'rgba(0,255,136,0.2)'
  ctx.lineWidth = 1
  ctx.strokeRect(barX - 2, barY - 2, barW + 4, 14)

  const fillGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY)
  fillGrad.addColorStop(0, `${verdictColor}60`)
  fillGrad.addColorStop(1, verdictColor)
  ctx.fillStyle = fillGrad
  ctx.fillRect(barX, barY, (barW * trialResult.finalConfidence) / 100, 10)

  ctx.font = '500 10px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(0,255,136,0.4)'
  ctx.textAlign = 'center'
  ctx.fillText(`COURT CONFIDENCE: ${trialResult.finalConfidence}%`, 600, barY - 6)

  // ── SUMMARY ──
  if (trialResult.summary) {
    ctx.font = 'italic 13px "Cinzel", serif'
    ctx.fillStyle = 'rgba(232,245,238,0.4)'
    ctx.textAlign = 'center'
    wrapText(ctx, `"${trialResult.summary}"`, 600, 448, 900, 20, true)
  }

  // ── BOTTOM BAR ──
  ctx.fillStyle = `${verdictColor}15`
  ctx.fillRect(60, 724, 1080, 1)

  ctx.font = '400 10px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(0,255,136,0.25)'
  ctx.textAlign = 'left'
  ctx.fillText('shadowcourt.xyz  |  @shadowcourtAI  |  This verdict is binding and eternal.', 80, 742)

  // Submitter name
  if (submitterName) {
    ctx.fillText(`Submitted by: ${submitterName}`, 80, 758)
  }

  ctx.textAlign = 'right'
  ctx.fillText('#ShadowCourtAI', 1120, 742)

  // NFT watermark
  ctx.font = '700 12px "Share Tech Mono", monospace'
  ctx.fillStyle = 'rgba(153,69,255,0.4)'
  ctx.textAlign = 'right'
  ctx.fillText('MINTABLE ON SOLANA', 1120, 720)
  ctx.fillStyle = 'rgba(238,238,238,0.2)'
  ctx.fillText('VERIFIED NFT CERTIFICATE', 1120, 705)

  // ── MEME OVERLAY ──
  if (memeText) {
    ctx.font = '900 80px Impact, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 10
    ctx.lineJoin = 'round'
    const lines = memeText.toUpperCase().split('\\n')
    lines.forEach((line, idx) => {
      const y = 800 - 40 - ((lines.length - 1 - idx) * 90)
      ctx.strokeText(line, 600, y)
      ctx.fillStyle = verdictColor
      ctx.fillText(line, 600, y)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(line, 600 - 2, y - 2)
    })
  }

  // ── DOWNLOAD ──
  const link = document.createElement('a')
  link.download = `shadow-court-${verdict.toLowerCase()}-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawOrnament(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, flipX = false, flipY = false) {
  const size = 20
  const sx = flipX ? -1 : 1
  const sy = flipY ? -1 : 1
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  ctx.strokeStyle = `${color}50`
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(4, 4)
  ctx.lineTo(size, 4)
  ctx.moveTo(4, 4)
  ctx.lineTo(4, size)
  ctx.stroke()
  ctx.fillStyle = `${color}60`
  ctx.beginPath()
  ctx.arc(4, 4, 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  center = false
) {
  const words = text.split(' ')
  let line = ''
  let currentY = y

  for (const word of words) {
    const testLine = line + word + ' '
    const metrics = ctx.measureText(testLine)
    if (metrics.width > maxWidth && line !== '') {
      ctx.fillText(line, center ? x : x, currentY)
      line = word + ' '
      currentY += lineHeight
    } else {
      line = testLine
    }
  }
  ctx.fillText(line, center ? x : x, currentY)
}
