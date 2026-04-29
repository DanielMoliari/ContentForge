import { useState } from 'react'
import { clsx } from 'clsx'

import api from '@/lib/api'
import type { TransformationFormat } from '@/types'

// ---------------------------------------------------------------------------
// Demo types
// ---------------------------------------------------------------------------

interface DemoTransformation {
  format: TransformationFormat
  content: string
}

interface DemoSource {
  id: string
  title: string
  transformations: DemoTransformation[]
}

// ---------------------------------------------------------------------------
// Static demo content (fallback)
// ---------------------------------------------------------------------------

const DEMO_CONTENT: Record<TransformationFormat, string> = {
  LINKEDIN: `🚀 AI productivity tools have crossed a major threshold.

After analyzing hundreds of workflows, here's what the most effective teams have in common:

1. They treat AI as a collaborator, not a replacement
2. They build feedback loops around every AI-generated output
3. They invest in prompt libraries as a competitive asset

The teams that are winning right now aren't using more AI tools — they're using fewer tools, better.

What's your team's approach? Drop a comment below. 👇

#Productivity #AI #Leadership`,

  TWITTER: `1/ AI productivity tools just crossed a major threshold — here's what that means for your work 🧵

2/ The most effective teams treat AI as a collaborator, not a replacement.

The subtle difference: they always put a human in the loop before anything ships.

3/ Feedback loops are the secret weapon.

Top teams build review cycles around every AI output. Not to slow things down — to make AI outputs trustworthy.

4/ Prompt libraries are becoming a competitive asset.

One well-crafted prompt, reused 1000x, beats 1000 mediocre prompts.

5/ The paradox: winning teams use *fewer* AI tools, not more.

Deep integration > tool sprawl.

6/ Bottom line:
→ Collaborate, don't automate people out
→ Build review loops
→ Invest in prompts as IP
→ Go deep, not wide`,

  NEWSLETTER: `## The AI Productivity Paradox

*What separates the teams winning with AI from the rest*

---

There's a quiet revolution happening in how the best teams work with AI tools — and it doesn't look the way most people expect.

**The threshold has been crossed.** After years of hype and cautious experimentation, AI productivity tools have reached a level of reliability that changes the calculus for serious teams. Not because the tools are perfect — they're not — but because the workflows around them have matured.

Here's what we're seeing from teams at the frontier:

**Collaboration over substitution.** The teams getting the most leverage treat AI as a collaborator with specific, constrained responsibilities. They've moved past the "replace the human" framing toward "amplify the human."

**Feedback loops as infrastructure.** The most effective AI workflows have review cycles baked in. Not to slow things down — to make AI outputs trustworthy enough to ship.

**Prompt libraries as IP.** One remarkable insight from recent research: organizations that invest in curated prompt libraries show dramatically higher ROI on AI tools than those treating prompts as throwaway inputs.

The counterintuitive conclusion? The teams winning right now are using *fewer* AI tools, not more. Deep integration beats tool sprawl every time.

Until next week,
*The ContentForge Team*`,

  CAROUSEL: `--- SLIDE 1 ---
AI Productivity Has Crossed a Major Threshold
Here's what separates the teams winning with AI

--- SLIDE 2 ---
THE OLD PLAYBOOK
- "Replace humans with AI"
- Add more tools
- One-shot AI outputs
- Speed over quality

--- SLIDE 3 ---
THE NEW PLAYBOOK
- Collaborate with AI
- Go deep on fewer tools
- Build review loops
- Quality over volume

--- SLIDE 4 ---
SECRET #1: TREAT AI AS A COLLABORATOR
The best teams constrain AI to specific, well-defined tasks
Always keep a human in the loop before anything ships

--- SLIDE 5 ---
SECRET #2: BUILD FEEDBACK LOOPS
Every AI output goes through a review cycle
Not to slow down — to make outputs trustworthy

--- SLIDE 6 ---
SECRET #3: INVEST IN PROMPT LIBRARIES
One great prompt, reused 1000x
Beats 1000 mediocre prompts
Prompts are becoming competitive IP

--- SLIDE 7 ---
THE PARADOX
Teams using fewer AI tools are winning
Deep integration > tool sprawl
Focus beats breadth

--- SLIDE 8 ---
In Summary
Key Takeaways
- Collaborate, don't automate people out
- Build review cycles into every workflow
- Curate prompt libraries as IP
- Depth over breadth wins

--- SLIDE 9 ---
Ready to transform your content workflow?
Try ContentForge free — no credit card required`,

  SUMMARY: `## AI Productivity Tools: Executive Summary

**Key Finding:** AI productivity tools have reached a reliability threshold that fundamentally changes team workflows.

**Three Critical Success Factors:**

1. **Collaboration Model** — Effective teams treat AI as a collaborator with defined, constrained roles rather than a human replacement

2. **Feedback Infrastructure** — Review loops embedded in AI workflows dramatically increase output trustworthiness and reduce errors

3. **Prompt Investment** — Organizations with curated prompt libraries report 3-5x higher ROI on AI tooling vs. ad-hoc prompt usage

**Counterintuitive Insight:** High-performing teams use *fewer* AI tools with deeper integration, not broader tool adoption.

**Recommended Actions:**
- Audit current AI tools and consolidate to highest-value integrations
- Establish prompt libraries as organizational knowledge assets
- Build human review checkpoints into all AI-assisted workflows`,
}

// ---------------------------------------------------------------------------
// Tab config
// ---------------------------------------------------------------------------

const TABS: { value: TransformationFormat; label: string; icon: string }[] = [
  { value: 'LINKEDIN', label: 'LinkedIn', icon: 'in' },
  { value: 'TWITTER', label: 'Twitter', icon: '𝕏' },
  { value: 'NEWSLETTER', label: 'Newsletter', icon: '✉' },
  { value: 'CAROUSEL', label: 'Carousel', icon: '⧉' },
  { value: 'SUMMARY', label: 'Summary', icon: '≡' },
]

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Nav() {
  return (
    <nav className="flex items-center gap-6 py-5">
      <a href="/" className="flex items-center gap-2 mr-auto">
        <span className="text-amber-500 text-xl">⚡</span>
        <span className="font-bold text-zinc-100 text-base tracking-tight">
          ContentForge
        </span>
      </a>
      <a href="#features" className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors">
        Features
      </a>
      <a href="#pricing" className="text-sm text-zinc-400 hover:text-zinc-100 transition-colors">
        Pricing
      </a>
      <a
        href="/login"
        className="btn-ghost text-sm"
      >
        Sign in
      </a>
      <a
        href="/register"
        className="btn-primary text-sm"
      >
        Get started →
      </a>
    </nav>
  )
}

function ProofBadges() {
  const items = [
    'No credit card required',
    '5 formats at once',
    '2 LLM providers',
  ]
  return (
    <div className="flex flex-wrap justify-center gap-3 mt-6">
      {items.map((item) => (
        <span key={item} className="badge-zinc text-xs">
          ✓ {item}
        </span>
      ))}
    </div>
  )
}

function DemoSection() {
  const [url, setUrl] = useState('https://youtube.com/watch?v=example')
  const [isLoading, setIsLoading] = useState(false)
  const [hasResult, setHasResult] = useState(false)
  const [activeTab, setActiveTab] = useState<TransformationFormat>('LINKEDIN')
  const [content, setContent] = useState<Record<TransformationFormat, string>>(DEMO_CONTENT)

  async function handleTransform() {
    if (!url.trim()) return
    setIsLoading(true)
    try {
      const res = await api.get<DemoSource>('/demo/sources/ai-productivity')
      const map: Record<string, string> = {}
      for (const t of res.data.transformations) {
        map[t.format] = t.content
      }
      if (Object.keys(map).length > 0) {
        setContent((prev) => ({ ...prev, ...(map as Record<TransformationFormat, string>) }))
      }
      setHasResult(true)
    } catch {
      // Fallback to static demo content
      setHasResult(true)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="mt-20">
      <div className="max-w-2xl mx-auto">
        {/* URL input row */}
        <div className="flex gap-3">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="input flex-1"
            placeholder="Paste a URL…"
          />
          <button
            type="button"
            onClick={handleTransform}
            disabled={isLoading || !url.trim()}
            className="btn-primary shrink-0"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-zinc-950/30 border-t-zinc-950 rounded-full animate-spin" />
            ) : null}
            Transform →
          </button>
        </div>

        {/* Results */}
        {hasResult && (
          <div className="mt-6 card">
            {/* Tabs */}
            <div className="flex border-b border-zinc-800 overflow-x-auto">
              {TABS.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={clsx(
                    'flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors shrink-0',
                    activeTab === tab.value
                      ? 'border-amber-500 text-amber-400'
                      : 'border-transparent text-zinc-500 hover:text-zinc-300',
                  )}
                >
                  <span>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>
            {/* Content */}
            <div className="p-4">
              <pre className="text-sm text-zinc-300 whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto">
                {content[activeTab]}
              </pre>
            </div>
            {/* CTA */}
            <div className="px-4 pb-4">
              <div className="divider-amber mb-4" />
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <p className="text-sm text-zinc-400 flex-1">
                  Try with your own content
                </p>
                <a href="/register" className="btn-primary text-sm">
                  Create free account →
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function FeaturesSection() {
  const features = [
    {
      icon: '⧉',
      title: '5 formats, one click',
      desc: 'From one source to LinkedIn, Twitter, Newsletter, Carousel & Summary — all at once.',
    },
    {
      icon: '🎙',
      title: 'Your tone, your voice',
      desc: 'Professional, Casual, Technical, or Storytelling — always sounds like you.',
    },
    {
      icon: '⚡',
      title: 'Two AI providers',
      desc: 'Anthropic Claude primary with OpenAI fallback. Best quality, no downtime.',
    },
  ]

  return (
    <section id="features" className="mt-24">
      <h2 className="text-2xl font-bold text-zinc-100 text-center mb-10">
        Everything you need to repurpose content at scale
      </h2>
      <div className="grid sm:grid-cols-3 gap-5">
        {features.map((f) => (
          <div key={f.title} className="card-hover p-6 space-y-3">
            <span className="text-3xl">{f.icon}</span>
            <h3 className="font-semibold text-zinc-100">{f.title}</h3>
            <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function PricingSection() {
  const plans = [
    {
      name: 'Free',
      price: '$0',
      period: '/mo',
      features: ['50k tokens/month', '1 concurrent job', 'All 5 formats', 'Community support'],
      cta: 'Get started',
      href: '/register',
      highlight: false,
      badge: null,
    },
    {
      name: 'Pro',
      price: '$19',
      period: '/mo',
      features: ['500k tokens/month', '5 concurrent jobs', 'All 5 formats', 'Custom templates', 'Priority support'],
      cta: 'Start Pro →',
      href: '/register?plan=pro',
      highlight: true,
      badge: 'Most Popular',
    },
    {
      name: 'Team',
      price: '$79',
      period: '/mo',
      features: ['5M tokens/month', '20 concurrent jobs', 'All 5 formats', 'Custom templates', 'Shared workspace', 'Dedicated support'],
      cta: 'Start Team →',
      href: '/register?plan=team',
      highlight: false,
      badge: null,
    },
  ]

  return (
    <section id="pricing" className="mt-24">
      <h2 className="text-2xl font-bold text-zinc-100 text-center mb-2">
        Simple, transparent pricing
      </h2>
      <p className="text-center text-zinc-400 text-sm mb-10">
        No surprises. Cancel anytime.
      </p>
      <div className="grid sm:grid-cols-3 gap-5 items-start">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={clsx(
              'card p-6 flex flex-col gap-5',
              plan.highlight && 'border-amber-500/60 bg-amber-500/5',
            )}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-zinc-100">{plan.name}</h3>
                {plan.badge && (
                  <span className="badge-amber text-xs">{plan.badge}</span>
                )}
              </div>
              <div className="flex items-baseline gap-0.5">
                <span className="text-3xl font-bold text-zinc-100">{plan.price}</span>
                <span className="text-zinc-500 text-sm">{plan.period}</span>
              </div>
            </div>

            <ul className="space-y-2 flex-1">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-zinc-400">
                  <span className="text-amber-500 mt-0.5 shrink-0">✓</span>
                  {f}
                </li>
              ))}
            </ul>

            <a
              href={plan.href}
              className={clsx(
                'text-center py-2 rounded-lg text-sm font-medium transition-all',
                plan.highlight
                  ? 'btn-primary w-full justify-center'
                  : 'btn-secondary w-full justify-center',
              )}
            >
              {plan.cta}
            </a>
          </div>
        ))}
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-zinc-800 py-10">
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="flex items-center gap-2 mr-auto">
          <span className="text-amber-500">⚡</span>
          <span className="font-semibold text-zinc-400 text-sm">ContentForge</span>
          <span className="text-zinc-600 text-sm">— Turn one piece of content into ten.</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">GitHub</a>
          <a href="#" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">Twitter</a>
          <a href="#" className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors">Docs</a>
        </div>
      </div>
      <p className="text-zinc-600 text-xs mt-4 text-center sm:text-left">
        © 2024 ContentForge. MIT License.
      </p>
    </footer>
  )
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Hero radial glow */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(245,158,11,0.05) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        <Nav />

        {/* Hero */}
        <section className="pt-16 pb-8 text-center">
          <h1 className="text-5xl sm:text-6xl font-bold text-zinc-100 tracking-tight leading-tight">
            Turn one piece of content{' '}
            <span className="text-amber-400">into ten.</span>
          </h1>
          <p className="mt-6 text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Paste a URL. ContentForge extracts, analyzes, and generates LinkedIn
            posts, Twitter threads, newsletters, and more — in seconds.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="/register" className="btn-primary px-6 py-3 text-base">
              Start for free →
            </a>
            <a href="#demo" className="btn-ghost px-6 py-3 text-base">
              See how it works ↓
            </a>
          </div>
          <ProofBadges />
        </section>

        {/* Demo */}
        <div id="demo">
          <DemoSection />
        </div>

        <div className="mt-24 divider-amber" />

        <FeaturesSection />

        <div className="mt-24 divider-amber" />

        <PricingSection />

        <Footer />
      </div>
    </div>
  )
}
