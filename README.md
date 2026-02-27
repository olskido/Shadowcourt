# ⚖️ Shadow Court Hub

**On-Chain Justice. AI Tribunal. Off-Chain Drama.**

Built for the [@shadowcourtAI](https://twitter.com/shadowcourtAI) contest.

## 🔥 Features

- **🎭 Gallery Page** — Epic animated intro with your artwork. Judge figures toss images to each other. Your 5 artworks cycle as the first thing users see.
- **⚖️ Rug Court** — Submit any token CA or crypto drama. Three AI judges debate and deliver a binding verdict: GUILTY / LEGIT / SUSPICIOUS.
- **🤫 Shadow Counsel** — Private chat with a shadowy AI lawyer after your verdict. 10 exchanges per session.
- **📊 Supabase Backend** — All verdicts saved to database. Recent cases shown on the court page. Verdict stats tracked.

## 🚀 Quick Start

```bash
# 1. Install
npm install

# 2. Set up environment (optional — Supabase)
cp .env.example .env
# Edit .env with your Supabase credentials (see below)

# 3. Run
npm run dev

# 4. In the app, click SET API KEY and enter your Anthropic API key
```

## 🗄️ Supabase Setup (Optional but Recommended)

Enables: trial history, recent cases display, verdict statistics.

### Step 1: Create project
Go to [supabase.com](https://supabase.com) → New Project (free tier works)

### Step 2: Run SQL
In the SQL Editor, run:

```sql
CREATE TABLE trials (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  case_input TEXT,
  final_verdict TEXT,
  final_confidence INTEGER,
  summary TEXT,
  sentence TEXT,
  judge_vex_verdict TEXT,
  judge_vex_confidence INTEGER,
  judge_cipher_verdict TEXT,
  judge_cipher_confidence INTEGER,
  judge_mara_verdict TEXT,
  judge_mara_confidence INTEGER
);

ALTER TABLE trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read" ON trials FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON trials FOR INSERT WITH CHECK (true);
```

### Step 3: Get credentials
Go to **Project Settings → API** and copy:
- Project URL
- anon/public key

### Step 4: Add to `.env`
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## 🌐 Deploy to Vercel

```bash
npm run build
npx vercel --prod
```

Add environment variables in Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

**Note:** The Anthropic API key is entered by users in the UI and stored only in their browser's localStorage. No server needed.

## 🎨 Tech Stack

- Vite + React + TypeScript
- Vanilla CSS with CSS variables
- Anthropic Claude API (claude-haiku for speed)
- Supabase (PostgreSQL for trial storage)
- Google Fonts: Cinzel Decorative + Share Tech Mono

## 🏛️ Architecture

```
User Browser
├── Gallery Page (art carousel + judge animations)
├── Rug Court Page
│   ├── Calls Anthropic API directly (3 judges in parallel)
│   └── Saves verdict to Supabase
├── Shadow Counsel Page
│   └── Calls Anthropic API directly (counsel persona)
└── localStorage (API key only)

Supabase DB
└── trials table (all verdicts, public read)
```

## Color Palette

| Token | Value | Use |
|-------|-------|-----|
| `--green-neon` | `#00FF88` | Primary accent |
| `--bg-void` | `#020408` | Background |
| `--red-verdict` | `#FF3B3B` | GUILTY |
| `--yellow-verdict` | `#FFCC00` | SUSPICIOUS |

---

Built with ❤️ for Shadow Court. Court is in session. 🔨
