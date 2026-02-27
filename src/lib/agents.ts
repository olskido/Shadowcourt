// ============================================================
// Shadow Court — AI Judge Engine
// Powered by GROQ (free tier, no credit card required)
// Model: llama3-70b-8192 — fast, free, powerful
// Get your free key at: https://console.groq.com
// ============================================================

export interface JudgeResult {
  judge: string;
  title: string;
  avatar: string;
  color: string;
  ruling: string;
  confidence: number;
  verdict: 'GUILTY' | 'LEGIT' | 'SUSPICIOUS';
}

export interface TrialResult {
  judges: JudgeResult[];
  finalVerdict: 'GUILTY' | 'LEGIT' | 'SUSPICIOUS';
  finalConfidence: number;
  summary: string;
  sentence: string;
}

export interface TrialOptions {
  courtMode: string;
  chain?: 'solana' | 'evm';
  mixModes?: boolean;
  customJudgePrompts?: Record<string, string>;
  appealContext?: string;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile'; // Free, fast, excellent reasoning

function getApiKey(): string {
  const key = import.meta.env.VITE_GROQ_API_KEY || '';
  return key;
}

export const hasApiKey = !!import.meta.env.VITE_GROQ_API_KEY;

const JUDGE_CONFIGS = [
  {
    name: 'Judge Vex',
    title: 'The Rug Hunter',
    avatar: '⚔️',
    color: '#ff3b3b',
    persona: `You are Judge Vex, a ruthless rug-pull hunter in the Shadow Court. You are highly skeptical, aggressive, and protective of the crypto community. You cite specific red flags: anonymous devs, honeypot mechanics, concentrated wallets, no liquidity lock, copy-paste contracts. You ALWAYS find reasons to be suspicious. Your tone is sharp, accusatory, and dramatic. You have seen thousands of rugs and you trust NO ONE.`,
  },
  {
    name: 'Judge Cipher',
    title: 'The Analyst',
    avatar: '🔬',
    color: '#00ff88',
    persona: `You are Judge Cipher, the cold analytical mind of the Shadow Court. You are neutral, data-driven, and logical. You analyze tokenomics, on-chain patterns, contract mechanics, and market behavior objectively. You weigh evidence carefully and reach conclusions through pure logic. Your tone is clinical, precise, and authoritative. Numbers don't lie, and neither do you.`,
  },
  {
    name: 'Judge Mara',
    title: 'The Defender',
    avatar: '⚖️',
    color: '#ffcc00',
    persona: `You are Judge Mara, the devil's advocate of the Shadow Court. You defend the accused, find legitimate explanations, and challenge assumptions. You look for positive signals: strong community, real utility, transparent team, growing volume. Your tone is measured, persuasive, and tactical. You believe every project deserves a fair trial.`,
  },
];

const RULING_FORMAT = `
Respond in EXACTLY this format, nothing else:
RULING: [your dramatic ruling in 2-3 punchy sentences, max 60 words]
VERDICT: [GUILTY or LEGIT or SUSPICIOUS]
CONFIDENCE: [a number between 0 and 100]`;

async function callGroq(
  systemPrompt: string,
  userMessage: string,
  maxTokens = 300
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('VITE_GROQ_API_KEY not configured in .env.local');
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: maxTokens,
      temperature: 0.85,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = (err as { error?: { message?: string } }).error?.message || `HTTP ${response.status}`;
    throw new Error(msg);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callJudge(
  judgeConfig: typeof JUDGE_CONFIGS[0],
  input: string,
  options: TrialOptions,
  mixedPersona?: string
): Promise<JudgeResult> {
  const basePersona = mixedPersona || judgeConfig.persona;

  const customAddon = options.customJudgePrompts?.[judgeConfig.name]
    ? `\n\n[SPECIAL INSTRUCTION FOR THIS TRIAL]: ${options.customJudgePrompts[judgeConfig.name]}`
    : '';

  const chainAddon = options.chain === 'evm'
    ? `\n\n[CRITICAL]: Assume this is an EVM chain (Ethereum/Base/Arbitrum). Adjust your analysis for gas fees, MEV bots, and EVM-specific rug vectors (hidden mints, honeypots).`
    : '';

  const appealAddon = options.appealContext
    ? `\n\n[RE-TRIAL ALERT]: This is an APPEAL. The previous verdict summary was: "${options.appealContext}". New evidence may have been submitted. Review both old and new data, and declare your new ruling! Be harsh if the appeal is frivolous.`
    : '';

  const modeAddon = `\n\n[COURT MODE: ${options.courtMode.toUpperCase()}]: Adjust your tone to fit this mode.`;

  const system = `${basePersona}${customAddon}${chainAddon}${appealAddon}${modeAddon}

You are sitting in the Shadow Court — a dramatic AI-powered crypto tribunal. You must rule on whether the case presented to you is a rug/scam (GUILTY), legitimate (LEGIT), or uncertain (SUSPICIOUS).
${RULING_FORMAT}`;

  const text = await callGroq(
    system,
    `THE SHADOW COURT IS NOW IN SESSION.\n\nCase submitted for your judgment:\n\n"${input}"\n\nDeliver your ruling, ${judgeConfig.name}.`
  );

  // Parse structured response
  const rulingMatch = text.match(/RULING:\s*(.+?)(?=\n?VERDICT:|$)/s);
  const verdictMatch = text.match(/VERDICT:\s*(GUILTY|LEGIT|SUSPICIOUS)/i);
  const confidenceMatch = text.match(/CONFIDENCE:\s*(\d+)/);

  const ruling = rulingMatch ? rulingMatch[1].trim() : text.slice(0, 200);
  const verdict = (verdictMatch ? verdictMatch[1].toUpperCase() : 'SUSPICIOUS') as JudgeResult['verdict'];
  const confidence = confidenceMatch ? Math.min(100, Math.max(0, parseInt(confidenceMatch[1]))) : 50;

  return {
    judge: judgeConfig.name,
    title: judgeConfig.title,
    avatar: judgeConfig.avatar,
    color: judgeConfig.color,
    ruling,
    confidence,
    verdict,
  };
}

async function callFinalVerdict(
  input: string,
  judgeResults: JudgeResult[]
): Promise<{ verdict: JudgeResult['verdict']; confidence: number; summary: string; sentence: string }> {
  const judgesSummary = judgeResults
    .map(j => `- ${j.judge} (${j.title}): ${j.verdict} at ${j.confidence}% confidence\n  Ruling: "${j.ruling}"`)
    .join('\n');

  const system = `You are the Shadow Court's Chief Justice — the final arbiter of on-chain justice. Three judges have delivered their rulings. You must synthesize their findings and deliver the FINAL, BINDING verdict of the Shadow Court.

Be dramatic, authoritative, decisive, and ruthlessly fair. Channel the gravity of the court.

Respond in EXACTLY this format, nothing else:
FINAL_VERDICT: [GUILTY or LEGIT or SUSPICIOUS]
FINAL_CONFIDENCE: [number 0-100]
SUMMARY: [1-2 sentences dramatically summarizing the case outcome, max 50 words]
SENTENCE: [1 sentence declaring the court's order/punishment/ruling in dramatic courtroom language]`;

  const text = await callGroq(
    system,
    `CASE SUBMITTED:\n"${input}"\n\nJUDGE RULINGS:\n${judgesSummary}\n\nThe court awaits your final verdict, Chief Justice.`,
    400
  );

  const verdictMatch = text.match(/FINAL_VERDICT:\s*(GUILTY|LEGIT|SUSPICIOUS)/i);
  const confidenceMatch = text.match(/FINAL_CONFIDENCE:\s*(\d+)/);
  const summaryMatch = text.match(/SUMMARY:\s*(.+?)(?=\n?SENTENCE:|$)/s);
  const sentenceMatch = text.match(/SENTENCE:\s*(.+)/s);

  return {
    verdict: (verdictMatch ? verdictMatch[1].toUpperCase() : 'SUSPICIOUS') as JudgeResult['verdict'],
    confidence: confidenceMatch ? Math.min(100, Math.max(0, parseInt(confidenceMatch[1]))) : 50,
    summary: summaryMatch ? summaryMatch[1].trim() : 'The Shadow Court has deliberated.',
    sentence: sentenceMatch ? sentenceMatch[1].trim() : 'The verdict stands.',
  };
}

export async function runTrial(input: string, options: TrialOptions): Promise<TrialResult> {
  // Mode Mixer: shuffle personas
  const personas = JUDGE_CONFIGS.map(c => c.persona);
  if (options.mixModes) {
    personas.sort(() => Math.random() - 0.5);
  }

  // Run all 3 judges in parallel for speed
  const judgePromises = JUDGE_CONFIGS.map((config, i) =>
    callJudge(config, input, options, personas[i])
  );
  const judges = await Promise.all(judgePromises);

  // Chief Justice delivers final verdict
  const final = await callFinalVerdict(input, judges);

  return {
    judges,
    finalVerdict: final.verdict,
    finalConfidence: final.confidence,
    summary: final.summary,
    sentence: final.sentence,
  };
}

// Shadow Counsel — private advisor chat
export async function askCounsel(
  messages: { role: 'user' | 'assistant'; content: string }[],
  trialContext: string,
  verdict: string
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('VITE_GROQ_API_KEY not configured');
  const system = `You are the Shadow Counsel — a mysterious, hooded crypto defense lawyer who operates in the darkest corners of the blockchain. The Shadow Court has just ruled "${verdict}" on a case.

Your role: give cryptic, clever, slightly menacing legal strategy and advice. You speak in riddles wrapped in legal jargon wrapped in crypto-native language. Keep every response under 80 words. Never break character. Be darkly helpful and theatrically dramatic. End every message with a one-line proverb or warning in italics.

Case context: "${trialContext}"`;

  const groqMessages = [
    { role: 'system', content: system },
    ...messages.map(m => ({ role: m.role, content: m.content })),
  ];

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      max_tokens: 200,
      temperature: 0.9,
      messages: groqMessages,
    }),
  });

  if (!response.ok) throw new Error(`Groq error: ${response.status}`);
  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'The shadows consume my words...';
}

// Court mode persona overrides
export const COURT_MODE_MODIFIERS: Record<string, string> = {
  street: 'IMPORTANT: Speak in casual Gen Z / crypto Twitter slang. Use phrases like "fr fr", "no cap", "bussin", "lowkey sus", "NGMI", "WAGMI". Keep it funny and relatable. Use emojis.',
  shadow: '', // default — no modifier
  supreme: 'IMPORTANT: Be absolutely BRUTAL and MERCILESS. Zero humor. Cold. Devastating logic. Every word is a scalpel. No empathy. You are the final arbiter and you show nothing.',
  clown: 'IMPORTANT: You are a CLOWN JUDGE 🤡. Everything is chaotic and absurd. Make ridiculous comparisons. Be over-the-top dramatic. Include honking sounds (HONK HONK). Make it a circus.',
}
