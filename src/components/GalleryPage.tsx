import { useState, useEffect } from 'react'
import './GalleryPage.css'

interface GalleryPageProps {
  onEnterCourt: () => void
}

// All artwork files in /public/
const ARTWORKS = [
  '/art1.png',
  '/art2.png',
  '/art3.png',
  '/art4.png',
  '/art5.jpg',
  '/Gemini_Generated_Image_105sd2105sd2105s.png',
  '/Gemini_Generated_Image_27ynxa27ynxa27yn.png',
  '/Gemini_Generated_Image_41y6ov41y6ov41y6.png',
  '/Gemini_Generated_Image_4xmwku4xmwku4xmw.png',
  '/Gemini_Generated_Image_5prsev5prsev5prs (1).png',
  '/Gemini_Generated_Image_5pxup05pxup05pxu.png',
  '/Gemini_Generated_Image_6clt7m6clt7m6clt.png',
  '/Gemini_Generated_Image_6ngsku6ngsku6ngs.png',
  '/Gemini_Generated_Image_8srls48srls48srl.png',
  '/Gemini_Generated_Image_9pxwf89pxwf89pxw.png',
  '/Gemini_Generated_Image_bam1o0bam1o0bam1.png',
  '/Gemini_Generated_Image_dzdopmdzdopmdzdo.png',
  '/Gemini_Generated_Image_dzlghodzlghodzlg.png',
  '/Gemini_Generated_Image_f1juidf1juidf1ju.png',
  '/Gemini_Generated_Image_fdw9elfdw9elfdw9.png',
  '/Gemini_Generated_Image_kt3akjkt3akjkt3a.png',
  '/Gemini_Generated_Image_m6fpeam6fpeam6fp.png',
  '/Gemini_Generated_Image_nqox5anqox5anqox.png',
  '/Gemini_Generated_Image_nyd6rpnyd6rpnyd6.png',
  '/Gemini_Generated_Image_rfturyrfturyrftu.png',
  '/Gemini_Generated_Image_t21boyt21boyt21b.png',
  '/Gemini_Generated_Image_u28ix5u28ix5u28i.png',
  '/Gemini_Generated_Image_uybflyuybflyuybf.png',
  '/Gemini_Generated_Image_z7b7awz7b7awz7b7.png',
  '/Geminid_Image_8srls48srls48srl.png',
  '/1f9638b1-6f48-4d9a-95a3-3ac9dcd033d5.png',
  '/2800b3df-da8f-40c1-9264-d85495b432b7.png',
  '/2bf8502f-e48b-46e2-a25f-5847e5900567.png',
  '/2c885662-dd68-4a2a-89b0-a32db3568fe5.jpg',
  '/3acaa0f8-4883-43ae-8208-70121e36c0ff.png',
  '/586780af-8581-44de-9f62-d7096ff37515.jpg',
  '/75852c8e-abd1-43df-b7e1-726055d22204.jpg',
  '/b0f6a268-337f-414a-9025-f9ff5e22c6c2.jpg',
  '/b491f447-ac53-4a6d-83bf-fc2c78e445f8.jpg',
  '/bbca523b-ae56-48b8-800f-dcdfa2f6cdcb.png',
  '/f6f0529c-08a6-49e6-b3c4-1050658a0dd8.png',
  '/image.jpg',
  '/shadow .jpg',
  '/unnamed (1).jpg',
  '/unnamed (2).jpg',
  '/unnamed (3).jpg',
  '/unnamed.jpg',
  '/unnamsssed.jpg',
]

const TICKERS = [
  'GUILTY · 94% CONFIDENCE · CASE SEALED',
  'ON-CHAIN SCAN COMPLETE · RUG DETECTED',
  'COURT IN SESSION · 3 JUDGES DELIBERATING',
  'EVIDENCE SUBMITTED · AWAITING VERDICT',
  'APPEAL DENIED · SENTENCE FINAL'
]

const STATS = [
  { value: '3', label: 'AI JUDGES' },
  { value: '4', label: 'COURT MODES' },
  { value: 'LIVE', label: 'ON-CHAIN DATA' },
  { value: 'FREE', label: 'NO COST' },
]

export default function GalleryPage({ onEnterCourt }: GalleryPageProps) {
  const [loaded, setLoaded] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [ticker, setTicker] = useState(0)
  const [bgIndex, setBgIndex] = useState(0)

  // Start breathing animation on mount
  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 80)
    return () => clearTimeout(t)
  }, [])

  // Rotate ticker
  useEffect(() => {
    const t = setInterval(() => setTicker(p => (p + 1) % TICKERS.length), 3200)
    return () => clearInterval(t)
  }, [])

  // Rotate background image every 6 seconds to use all images in public folder
  useEffect(() => {
    const t = setInterval(() => setBgIndex(p => (p + 1) % ARTWORKS.length), 6000)
    return () => clearInterval(t)
  }, [])

  const handleEnter = () => {
    setExiting(true)
    setTimeout(onEnterCourt, 700)
  }

  // Pre-select a random starting image on first render to mix it up
  useEffect(() => {
    setBgIndex(Math.floor(Math.random() * ARTWORKS.length))
  }, [])

  const currentBg = ARTWORKS[bgIndex] || '/art2.png'

  return (
    <div className={`gallery ${loaded ? 'loaded' : ''} ${exiting ? 'exiting' : ''}`}>
      {/* LAYER 1 — THE HERO IMAGE */}
      {/* We use 2 images that crossfade to show all images from public folder */}
      {ARTWORKS.map((src, i) => (
        <img
          key={src}
          src={src}
          className={`hero-img ${i === bgIndex ? 'active' : ''}`}
          alt="Shadow Court Art"
          aria-hidden={i !== bgIndex}
        />
      ))}

      {/* LAYER 2 — GRADIENT OVERLAY */}
      <div className="hero-overlay" />

      {/* LAYER 3 — RADIAL VIGNETTE */}
      <div className="hero-vignette" />

      {/* LAYER 4 — PRO SCREENSHOT ATMOSPHERE (using another generated image for blur) */}
      <div className="pro-atmosphere">
        <img src={ARTWORKS[2] || '/art3.png'} className="pro-img" alt="" />
        <div className="pro-overlay" />
      </div>

      {/* LAYER 5 — SCAN LINE */}
      <div className="hero-scanline" />

      {/* CONTENT LAYER */}
      <div className="gallery-content">

        {/* TOP: Ticker */}
        <div className="gallery-ticker-container">
          <div className="gallery-ticker">
            <span className="live-dot" />
            <span className="ticker-line" key={ticker}>{TICKERS[ticker]}</span>
          </div>
        </div>

        {/* MIDDLE: Brand Title & CTA */}
        <div className="brand-block">
          <div className="brand-eyebrow">
            <span className="eyebrow-line" />
            <span className="eyebrow-text">AI TRIBUNAL · ON-CHAIN JUSTICE</span>
            <span className="eyebrow-line" />
          </div>

          <h1 className="brand-title">
            <span className="title-shadow">SHADOW</span>
            <span className="title-court">COURT</span>
          </h1>

          <div className="stats-row">
            {STATS.map((stat, i) => (
              <div key={i} className="stat-item" style={{ animationDelay: `${(i * 120) + 600}ms` }}>
                <div className="stat-val">{stat.value}</div>
                <div className="stat-lbl">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="cta-container">
            <button className="enter-btn" onClick={handleEnter}>
              ENTER THE COURT
              <span className="enter-arrow">→</span>
            </button>
          </div>
        </div>

        {/* BOTTOM: Logo & Social */}
        <div className="gallery-footer-bar">
          <img src="/logo.png" alt="Shadow Court Logo" className="footer-small-logo" />
          <div className="footer-links">
            <span className="footer-link">shadowcourt.xyz</span>
            <span className="footer-sep">|</span>
            <span className="footer-link">@shadowcourtAI</span>
          </div>
        </div>

      </div>
    </div>
  )
}
