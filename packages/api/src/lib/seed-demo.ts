import Redis from 'ioredis'

interface DemoTransformation {
  format: 'LINKEDIN' | 'TWITTER' | 'NEWSLETTER' | 'CAROUSEL' | 'SUMMARY'
  tone: 'PROFESSIONAL'
  content: string
  status: 'DONE'
  tokensUsed: number
}

interface DemoSource {
  slug: string
  source: {
    id: string
    type: 'YOUTUBE' | 'ARTICLE' | 'TWITTER' | 'TEXT'
    url?: string
    title: string
    excerpt: string
    wordCount: number
    status: 'READY'
    createdAt: string
  }
  transformations: DemoTransformation[]
}

const DEMO_SOURCES: DemoSource[] = [
  {
    slug: 'remote-work-future',
    source: {
      id: 'remote-work-future',
      type: 'YOUTUBE',
      url: 'https://www.youtube.com/watch?v=example-remote-work',
      title: 'The Future of Remote Work',
      excerpt:
        'A comprehensive look at how distributed teams are reshaping modern work culture, productivity patterns, and the tools driving this transformation...',
      wordCount: 3420,
      status: 'READY',
      createdAt: new Date().toISOString(),
    },
    transformations: [
      {
        format: 'LINKEDIN',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 420,
        content: `Remote work isn't a perk anymore — it's a competitive advantage.

After studying 500+ distributed teams, these are the 5 patterns that separate thriving remote companies from struggling ones:

1. Async-first communication. The best teams write before they talk. Documentation isn't bureaucracy — it's a force multiplier.

2. Overlap hours, not workdays. High-performing teams define 3-4 hours of overlap and protect the rest for deep work.

3. Results over activity. The worst remote managers measure hours. The best measure outputs.

4. Intentional culture rituals. Without hallway conversations, you need deliberate moments: virtual coffees, retrospectives, team offsites.

5. Infrastructure investment. Fast laptops, good headphones, and ergonomic setups aren't perks — they're productivity tools.

The companies still debating 'return to office' are asking the wrong question. The question is: are you building the systems that make remote work excellent?

What's your remote work non-negotiable? Drop it below. 👇

#RemoteWork #FutureOfWork #Leadership #Productivity`,
      },
      {
        format: 'TWITTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 380,
        content: `1/ Remote work has permanently changed the talent market.

Here's what 5 years of studying distributed teams taught me 🧵

2/ The #1 mistake: treating remote as 'office work from home.'

It's a different operating model entirely.

3/ Async-first changes everything.

Write before you meet. Document before you decide. The best remote teams produce twice the documentation of office teams.

4/ The overlap hours rule:

Define 3-4 hours/day when everyone is available. Protect the rest for deep, focused work.

5/ Results > activity.

Stop counting hours. Start measuring outputs. Remote managers who track 'online status' destroy trust and retention.

6/ Culture doesn't happen by accident in remote teams.

You need deliberate rituals: virtual coffees, team retreats, async celebrations.

7/ The ROI is real:

→ 40% lower attrition
→ Access to global talent
→ 25% productivity gains (for knowledge workers)

8/ In summary:
- Async-first communication
- Defined overlap hours
- Output-based metrics
- Intentional culture
- Infrastructure investment

9/ The companies debating 'back to office' are asking the wrong question.

Build systems that make remote excellent. That's the only question worth asking.

Follow for more on building high-performance teams. RT 1/ if this was useful.`,
      },
      {
        format: 'NEWSLETTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 510,
        content: `### The Remote Work Threshold

*Five years in, we finally know what separates distributed teams that thrive from those that struggle*

---

Remote work has crossed a threshold. After years of experiment and improvisation, the patterns of success have solidified into something teachable. And the results are striking — companies that have built genuine remote competency are seeing 40% lower attrition, access to global talent pools, and measurable productivity gains for knowledge workers.

But the failure mode is also clear: organizations that treat remote as 'office work from home' consistently underperform. The distinction matters.

**What the data shows**

Async-first communication is the single biggest differentiator. High-performing remote teams write before they meet, document before they decide, and default to written records over verbal agreements. This isn't bureaucracy — it's the infrastructure that makes distributed coordination reliable.

The second pattern is protected deep work. The best remote teams define 3-4 hours of daily overlap for synchronous collaboration and fiercely protect the rest for focused, individual work. This requires explicit agreement and managerial discipline.

**The counterintuitive insight**

The teams with the highest remote performance scores also invest most heavily in in-person gatherings. Quarterly offsites, annual retreats, and spontaneous small-group meetups aren't contradictions of remote work — they're the social glue that makes sustained async collaboration possible.

**The bottom line**

Remote work isn't a policy choice anymore. It's a capability. Companies that treat it as one — investing in systems, tooling, and culture deliberately — will compound that capability into a durable competitive advantage.

The question isn't whether to be remote. It's whether to be excellent at it.`,
      },
      {
        format: 'CAROUSEL',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 290,
        content: `--- SLIDE 1 ---
5 Patterns of Thriving Remote Teams
What distributed-first companies do differently

--- SLIDE 2 ---
Pattern 1: Async-First
• Write before you talk
• Document before you decide
• Default to written records

--- SLIDE 3 ---
Pattern 2: Protected Deep Work
• 3-4 hours daily overlap
• Rest = focused individual work
• Explicit team agreements

--- SLIDE 4 ---
Pattern 3: Output Over Activity
• Measure results, not hours
• No 'online status' monitoring
• Trust is the operating system

--- SLIDE 5 ---
Pattern 4: Intentional Culture
• Virtual coffees scheduled
• Quarterly team offsites
• Async celebration rituals

--- SLIDE 6 ---
Pattern 5: Infrastructure Investment
• Fast hardware is a productivity tool
• Ergonomic setups matter
• Connectivity is non-negotiable

--- SLIDE 7 ---
The ROI
→ 40% lower attrition
→ Global talent access
→ 25% productivity gains

--- SLIDE 8 ---
In Summary
Build systems, not policies.
Remote excellence is a competitive advantage — but only if you treat it like one.

--- SLIDE 9 ---
Save this for your next team retro
Share with a remote-first founder`,
      },
      {
        format: 'SUMMARY',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 340,
        content: `**Situation**

Remote work has matured from experiment to established practice. After years of improvisation, the patterns distinguishing high-performing distributed teams from struggling ones have become empirically clear and replicable.

**Key Points**

1. Async-first communication is the foundational differentiator — teams that default to written communication before meetings consistently outperform those who replicate office communication patterns digitally.
2. Defined overlap hours (3-4 hours daily) balance synchronous coordination with protected deep work time, resolving the core tension of distributed schedules.
3. Output-based performance metrics replace activity monitoring, rebuilding the trust that in-person visibility provided and correlating with retention improvements.
4. Intentional culture investment — including quarterly in-person gatherings — sustains the social cohesion that makes sustained async collaboration viable.
5. Infrastructure spending on hardware, connectivity, and ergonomics delivers measurable productivity returns.

**Action/Watch**

Organizations still debating remote work policies should redirect that energy to building remote competency: documentation systems, async communication norms, and deliberate culture programming. The talent and productivity advantages compound over time for teams that invest systematically.

**Bottom Line**

Remote work is not a location policy — it is a distinct operating model. Organizations that treat it as such are building a durable competitive advantage. Those that don't are managing attrition.`,
      },
    ],
  },
  {
    slug: 'database-indexing',
    source: {
      id: 'database-indexing',
      type: 'ARTICLE',
      url: 'https://engineering.example.com/database-indexing-guide',
      title: 'Database Indexing: A Practical Guide for Engineers',
      excerpt:
        'Understanding when and how to use database indexes is one of the highest-leverage skills in backend engineering. This guide covers B-trees, composite indexes, covering indexes, and common pitfalls...',
      wordCount: 2180,
      status: 'READY',
      createdAt: new Date().toISOString(),
    },
    transformations: [
      {
        format: 'LINKEDIN',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 390,
        content: `9 out of 10 slow queries I've debugged had the same root cause: missing or wrong indexes.

Here's the database indexing knowledge that's saved me hundreds of hours:

The fundamentals most engineers skip:
→ B-tree indexes are sorted. LIKE 'prefix%' uses them. LIKE '%suffix' doesn't.
→ Composite index column order matters enormously: (status, created_at) ≠ (created_at, status)
→ Covering indexes eliminate table lookups entirely — the index IS the data
→ Partial indexes on filtered queries (WHERE deleted_at IS NULL) are often 10x faster

The 3 questions I ask before adding every index:
1. What queries will use this? (Write them down, run EXPLAIN ANALYZE)
2. What's the write overhead? (Every index slows INSERT/UPDATE/DELETE)
3. Does this replace an existing index or create redundancy?

The trap I see most often: indexing every foreign key 'just in case.' Index what your queries actually need.

Tools worth knowing: pg_stat_user_indexes (find unused indexes), auto_explain (catch slow queries in production), pgBadger (query analysis).

What's your go-to debugging flow for slow queries?

#PostgreSQL #DatabaseEngineering #BackendDevelopment #PerformanceOptimization`,
      },
      {
        format: 'TWITTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 360,
        content: `1/ Most slow database queries are an indexing problem in disguise.

Here's a practical indexing guide that took me years to internalize 🧵

2/ B-tree indexes are sorted data structures.

LIKE 'prefix%' → can use the index
LIKE '%suffix' → full table scan

This one rule explains half of slow search queries.

3/ Composite index column order is everything.

(status, created_at) filters by status first.
(created_at, status) filters by date first.

Same columns. Completely different query plans.

4/ Covering indexes are underused magic.

When your index includes all columns a query needs, Postgres never touches the table.

Result: 5-10x faster reads on hot query paths.

5/ Partial indexes for filtered queries:

CREATE INDEX ON orders(created_at) WHERE status = 'pending'

If 2% of your rows are 'pending', this index is 50x smaller and faster.

6/ The write overhead tradeoff:

Every index you add slows INSERT, UPDATE, DELETE.

For write-heavy tables: fewer, smarter indexes.
For read-heavy tables: more aggressive indexing is fine.

7/ Find unused indexes eating write performance:

SELECT * FROM pg_stat_user_indexes WHERE idx_scan = 0;

Drop these. They're costing you writes with zero read benefit.

8/ In summary:
- B-tree = sorted (prefix LIKE only)
- Composite order matters
- Covering indexes = no table lookup
- Partial indexes for filtered columns
- Track and drop unused indexes

9/ The test: run EXPLAIN ANALYZE before and after every index change.

Numbers don't lie. Intuition does.

Follow for more backend performance deep dives.`,
      },
      {
        format: 'NEWSLETTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 480,
        content: `### The Index That Saved Production

*A practical field guide to database indexing for engineers who've been burned*

---

Every engineer has a story. Mine involved a query that ran fine in staging, destroyed production at 10x traffic, and cost a team four hours of an on-call incident. The culprit: a missing index on a composite query predicate that never appeared in testing because the test dataset was too small to trigger a sequential scan.

That incident taught me more about indexing than any documentation.

**The B-tree mental model**

Most database indexes are B-trees: sorted, balanced tree structures that make range queries and equality lookups fast. Understanding this one fact unlocks most indexing intuitions. LIKE 'prefix%' works because it's a range query on the sorted tree. LIKE '%suffix' fails because it requires scanning every entry — the sorting provides no benefit for suffix patterns.

**Composite index column order**

The order of columns in a composite index determines which queries can use it. An index on (status, user_id) can answer queries filtering by status alone or by both status and user_id. It cannot efficiently answer queries filtering by user_id alone. The leading column is the filter entry point.

**The covering index optimization**

When an index includes every column a query needs, the database never reads the table — the index is the complete answer. On hot query paths, this is often the single highest-leverage optimization available.

**What to watch**

The pg_stat_user_indexes view is essential for production hygiene. Indexes with idx_scan = 0 after weeks of traffic are candidates for removal — they're adding write overhead with zero read benefit. Audit quarterly.

**The bottom line**

Indexing is not a one-time decision. It's an ongoing practice of reading query plans, measuring real performance, and removing what doesn't serve current access patterns.`,
      },
      {
        format: 'CAROUSEL',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 270,
        content: `--- SLIDE 1 ---
Database Indexing
A practical field guide for engineers

--- SLIDE 2 ---
B-Tree = Sorted Structure
• LIKE 'prefix%' → uses the index ✓
• LIKE '%suffix' → full scan ✗
• Range queries work, suffix patterns don't

--- SLIDE 3 ---
Composite Index Column Order
(status, created_at) ≠ (created_at, status)
The leading column is the filter entry point

--- SLIDE 4 ---
Covering Indexes
Include all query columns in the index
→ Database never reads the table
→ 5–10x faster on hot paths

--- SLIDE 5 ---
Partial Indexes
Index WHERE status = 'active' only
If 2% of rows are active → 50x smaller index

--- SLIDE 6 ---
Write Overhead Tradeoff
Every index slows INSERT/UPDATE/DELETE
Write-heavy tables: fewer, smarter indexes
Read-heavy tables: more aggressive is fine

--- SLIDE 7 ---
Find Unused Indexes
SELECT * FROM pg_stat_user_indexes
WHERE idx_scan = 0;
Drop these — pure write cost, zero read benefit

--- SLIDE 8 ---
In Summary
Run EXPLAIN ANALYZE before and after every change.
Numbers over intuition.

--- SLIDE 9 ---
Bookmark this for your next slow query incident
Share with your backend team`,
      },
      {
        format: 'SUMMARY',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 320,
        content: `**Situation**

Database indexing is a foundational backend skill with a large gap between surface understanding and production-grade application. Most slow queries in production environments trace to missing, incorrect, or poorly ordered indexes rather than query logic errors.

**Key Points**

1. B-tree indexes are sorted structures — prefix LIKE patterns use them efficiently, while suffix patterns force full scans regardless of index presence.
2. Composite index column order determines query compatibility; the leading column is the filter entry point, and incorrect ordering makes indexes unusable for specific access patterns.
3. Covering indexes — where the index contains all columns needed by a query — eliminate table lookups and represent the highest-leverage single optimization for read-heavy paths.
4. Partial indexes targeting filtered subsets (e.g., WHERE deleted_at IS NULL) can be orders of magnitude smaller and faster than full-column indexes for selective queries.
5. Unused indexes (identifiable via pg_stat_user_indexes WHERE idx_scan = 0) add write overhead with zero read benefit and should be audited and removed regularly.

**Action/Watch**

Run EXPLAIN ANALYZE before and after every index change. Monitor pg_stat_user_indexes quarterly in production. Treat index changes as schema changes requiring review.

**Bottom Line**

Database indexes are a write/read tradeoff managed through measurement, not intuition. EXPLAIN ANALYZE is the only authoritative source on whether an index is working.`,
      },
    ],
  },
  {
    slug: 'startup-lessons',
    source: {
      id: 'startup-lessons',
      type: 'TWITTER',
      url: 'https://twitter.com/example/status/123456789',
      title: '10 Startup Lessons Nobody Tells You',
      excerpt:
        "A founder's thread on the counterintuitive lessons from building a company from zero to product-market fit...",
      wordCount: 890,
      status: 'READY',
      createdAt: new Date().toISOString(),
    },
    transformations: [
      {
        format: 'LINKEDIN',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 360,
        content: `10 startup lessons I wish someone had told me earlier:

1. Your first 100 customers are your product team. Talk to them more than you code.

2. 'Build it and they will come' is the most expensive lesson in tech. Distribution is the product.

3. The best founders aren't the smartest — they're the most relentless at getting feedback and iterating.

4. Runway isn't just money. It's morale, team cohesion, and your own energy. Protect all four.

5. Hire slow, fire fast is a cliché because it's true. One wrong hire at 10 people is a 10% culture tax.

6. Product-market fit isn't a moment — it's a direction. You're always moving toward it or away from it.

7. Your pricing is a positioning statement. Cheap signals low quality. Price for the customer you want.

8. The competitor you should fear most is 'doing nothing.' Most startups lose to customer inertia, not rivals.

9. Every 'no' from an investor is data. Three 'no's with the same reason is a product problem.

10. The company you are at 10 people is the company you'll be at 100. Culture doesn't improve with scale — it amplifies.

Which one hit hardest?

#Startups #Entrepreneurship #Founders #ProductMarketFit`,
      },
      {
        format: 'TWITTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 330,
        content: `1/ 10 startup lessons nobody tells you until it's too late 🧵

2/ Your first 100 customers are your product team.

Talk to them more than you code.
User interviews > feature estimates, every time.

3/ Distribution is the product.

'Build it and they will come' is the most expensive lesson in tech.

4/ The best founders aren't the smartest.

They're the most relentless at gathering feedback and iterating on it.

5/ Runway isn't just money.

It's morale, team cohesion, and your own energy.
Protect all four or the money won't matter.

6/ Hire slow, fire fast.

One wrong hire at 10 people is a 10% culture tax.
It compounds.

7/ PMF isn't a moment — it's a direction.

You're always moving toward product-market fit or away from it.
Check the direction every quarter.

8/ Your pricing is a positioning statement.

Cheap signals low quality.
Price for the customer you want, not the customer you have.

9/ Fear inertia more than competitors.

Most startups lose to 'doing nothing.'
Make switching easy. Make the cost of not switching visible.

10/ The company you are at 10 is the company you'll be at 100.

Culture doesn't improve with scale — it amplifies.
Build the culture you want now, not later.

Retweet 1/ if any of these hit home.`,
      },
      {
        format: 'NEWSLETTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 450,
        content: `### The 10 Lessons Founders Learn Too Late

*A field guide to the counterintuitive truths of early-stage company building*

---

Most startup advice is written in hindsight, by founders who've pattern-matched their successes and smoothed out the failures. The lessons below come from the pattern-matching of many founders across many failures — which makes them more reliable, if harder to hear.

**Talk more than you build**

The single most common mistake in early-stage startups is spending more time building than learning. Your first 100 customers aren't just revenue — they're your product roadmap, your positioning data, and your distribution signal. Every week spent building without a proportional investment in customer conversations is a week of compounding wrong assumptions.

**Distribution is a product problem**

The 'build it and they will come' failure mode is so common it should be considered a startup antipattern. Distribution — how customers find you, evaluate you, and commit to you — is a product problem, not a marketing afterthought. The best products make themselves shareable. The best companies design for distribution from day one.

**The pricing paradox**

Cheap pricing doesn't attract customers — it repels the ones you want. Pricing is a positioning statement. It signals who your product is for, how seriously you take the problem, and whether you expect long-term relationships or transactional engagements. Price for the customer you want, then build the product that justifies it.

**Culture doesn't improve with scale**

Every culture problem at 10 people becomes a culture crisis at 100. The startup that tolerates 'brilliant jerks,' poor documentation practices, or unclear decision-making frameworks will find those patterns calcified at scale. The time to build the culture you want is when you're small enough to change it cheaply.`,
      },
      {
        format: 'CAROUSEL',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 260,
        content: `--- SLIDE 1 ---
10 Startup Lessons
Nobody tells you until it's too late

--- SLIDE 2 ---
Lesson 1: Customers Over Code
Your first 100 customers are your product team
Talk more than you build

--- SLIDE 3 ---
Lesson 2: Distribution = Product
Build it and they will come → most expensive lesson in tech
Design for distribution from day one

--- SLIDE 4 ---
Lesson 3: Relentlessness Wins
Best founders aren't smartest
They iterate fastest on feedback

--- SLIDE 5 ---
Lesson 4: Four Runways
Money + morale + team cohesion + your energy
Protect all four

--- SLIDE 6 ---
Lesson 5: Culture Amplifies
Company at 10 = company at 100
Culture doesn't improve with scale

--- SLIDE 7 ---
Lesson 6: Price for the Customer You Want
Cheap signals low quality
Your pricing is your positioning

--- SLIDE 8 ---
In Summary
Talk to customers. Distribute deliberately.
Hire slowly. Price with confidence.
Build culture early.

--- SLIDE 9 ---
Share this with a first-time founder
Save for your next planning session`,
      },
      {
        format: 'SUMMARY',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 300,
        content: `**Situation**

Early-stage startup building involves a set of counterintuitive lessons that most founders encounter through expensive trial and error. The patterns are consistent across failure modes: under-investment in customer discovery, over-investment in premature product development, and culture decisions deferred until they're difficult to reverse.

**Key Points**

1. Customer conversations should outpace feature development in the early stage — the first 100 customers are a product team, not a revenue line.
2. Distribution is a product design problem, not a marketing afterthought; 'build it and they will come' is among the most costly startup misconceptions.
3. Pricing is positioning — low pricing signals low quality and attracts the wrong customer segment, while confident pricing filters for serious buyers.
4. Runway encompasses morale, team cohesion, and founder energy in addition to capital; managing only the financial component creates false security.
5. Culture patterns established at 10 employees amplify with scale rather than self-correcting; deliberate culture investment at the early stage has compounding returns.

**Bottom Line**

The most reliably successful early-stage founders are distinguished not by intelligence but by the speed and quality of their feedback loops — with customers, with data, and with their own assumptions.`,
      },
    ],
  },
  {
    slug: 'building-in-public',
    source: {
      id: 'building-in-public',
      type: 'TEXT',
      title: 'Building in Public: The Strategy Behind the Transparency',
      excerpt:
        'A transcript discussion on why some of the fastest-growing companies share their metrics, failures, and process openly — and what it costs them...',
      wordCount: 1950,
      status: 'READY',
      createdAt: new Date().toISOString(),
    },
    transformations: [
      {
        format: 'LINKEDIN',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 400,
        content: `Building in public is the most underrated growth strategy for early-stage companies.

Here's what the data shows, and why most founders aren't doing it:

What 'building in public' actually means:
→ Sharing your metrics openly (MRR, churn, user count)
→ Publishing post-mortems when things break
→ Narrating your product decisions as you make them
→ Being honest about what's not working

Why it works:
1. Trust compresses sales cycles. When prospects can see your real metrics, the 'is this company legit?' question disappears.
2. It creates distribution. Every honest post about a setback is more engaging than any product announcement.
3. It attracts the right early adopters — people who want to be part of the journey, not just buy a product.
4. It forces clarity. Having to explain a decision publicly forces you to make better decisions.

The thing most founders fear:
'Competitors will copy us.'

The reality: Execution is the moat, not information. The companies doing this best share everything and still win because sharing doesn't transfer the team, culture, or speed.

The real cost: It's emotionally hard. Publicly owning failures requires a kind of vulnerability that feels wrong when you've been trained to project confidence.

But the founders who figure it out get something rare: an audience that's invested in their success before they've asked for anything.

#StartupGrowth #BuildingInPublic #Founders #ContentMarketing`,
      },
      {
        format: 'TWITTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 350,
        content: `1/ Building in public is the most underrated growth strategy for early-stage founders.

Here's what actually works and why 🧵

2/ What 'building in public' really means:

→ Real metrics, shared openly
→ Post-mortems when things break
→ Decision narration as you make choices
→ Honest about what isn't working

3/ It compresses sales cycles.

When prospects can see your real MRR and churn, the 'is this company legit?' objection disappears.

Trust is built through evidence, not pitch decks.

4/ Every setback post outperforms every product announcement.

Authenticity is the only content strategy that compounds.

5/ It attracts the right early adopters.

People who follow your building process want to be part of the journey.
That's the most loyal customer segment you'll ever have.

6/ The competitor objection:

'But they'll copy us!'

Reality: Execution is the moat. Information sharing doesn't transfer your team, speed, or culture.

7/ The real cost nobody mentions:

Publicly owning failure requires vulnerability.
That's psychologically hard for founders trained to project confidence.

8/ The founders who master this get something rare:

An audience invested in your success before you've asked them for anything.

That's distribution you can't buy.

9/ Start small: one honest monthly update.
Real numbers. One win. One miss. What you learned.

That's the entire playbook.

RT 1/ if this resonates with someone you know building something.`,
      },
      {
        format: 'NEWSLETTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 470,
        content: `### The Transparency Advantage

*Why the fastest-growing early-stage companies are sharing everything — and what it costs*

---

There's a growing body of evidence that companies sharing their metrics, failures, and decision-making processes openly are growing faster, building stronger communities, and converting prospects at higher rates than those operating behind the traditional startup veil of secrecy.

The mechanism is less mysterious than it appears.

**Trust as a distribution channel**

When a prospective customer can see a company's real monthly recurring revenue, churn rate, and post-mortems from production incidents, the entire 'is this company legit?' evaluation collapses from a multi-week sales process into a five-minute review. Transparency converts the trust-building phase of sales into passive content consumption.

**The content paradox**

Honest posts about failures consistently outperform polished product announcements in both reach and engagement. This isn't an anomaly — it reflects a fundamental truth about what audiences find worth sharing. Vulnerability is inherently more interesting than success because it's rarer and more relatable.

**The competitive objection, resolved**

The most common reason founders avoid building in public is competitive intelligence. 'If we share our metrics, competitors will know where we're weak.' The counter-evidence is overwhelming: the most transparent companies in competitive markets are consistently outperforming less transparent rivals. Execution speed, team quality, and culture are not transferable through blog posts.

**What it actually costs**

The real cost of building in public isn't competitive — it's emotional. Publicly owning failures requires a level of founder vulnerability that runs counter to years of training to project confidence and certainty. The companies that work through that discomfort are building audiences that are invested in their success before they've been asked for anything.`,
      },
      {
        format: 'CAROUSEL',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 265,
        content: `--- SLIDE 1 ---
Building in Public
The transparency strategy behind the fastest-growing startups

--- SLIDE 2 ---
What It Actually Means
• Share real metrics (MRR, churn, users)
• Publish post-mortems honestly
• Narrate decisions as you make them
• Be direct about what isn't working

--- SLIDE 3 ---
Why It Works: Trust Compression
When prospects see your real numbers,
the 'is this legit?' question disappears.
Sales cycles shrink.

--- SLIDE 4 ---
Why It Works: Better Distribution
Honest setback posts outperform
every product announcement.
Authenticity compounds.

--- SLIDE 5 ---
Why It Works: Right Early Adopters
People following your journey
want to be part of it.
Most loyal segment you'll ever have.

--- SLIDE 6 ---
The Competitor Objection
'They'll copy us!'
Reality: Execution is the moat.
Sharing information ≠ sharing your team.

--- SLIDE 7 ---
The Real Cost
Publicly owning failure is emotionally hard.
Requires vulnerability that
feels wrong to founders trained to project confidence.

--- SLIDE 8 ---
In Summary
One honest monthly update.
Real numbers. One win. One miss. What you learned.
That's the entire playbook.

--- SLIDE 9 ---
Share with a founder who needs to read this
Bookmark for your next update post`,
      },
      {
        format: 'SUMMARY',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 315,
        content: `**Situation**

'Building in public' — the practice of openly sharing metrics, setbacks, and decision-making processes — has emerged as a measurable growth lever for early-stage companies. The pattern is consistent: companies adopting radical transparency are achieving faster trust-building with prospects, stronger community formation, and more efficient distribution than comparably positioned companies operating in traditional stealth mode.

**Key Points**

1. Transparency compresses sales cycles by resolving the prospect's 'is this legitimate?' evaluation passively, before the first sales conversation.
2. Authentic content about failures and setbacks generates more distribution than polished product announcements, reflecting audience preference for relatable, honest narratives.
3. Open sharing attracts early adopters who identify with the building process itself — consistently the most loyal and highest-LTV customer segment.
4. The competitive concern (sharing gives rivals intelligence) is empirically unsupported; execution capability, team quality, and culture are the actual competitive moats.
5. The primary cost is emotional: public ownership of failure requires vulnerability that contradicts founder training to project confidence and certainty.

**Bottom Line**

The transparency advantage is real and measurable. The companies building the most valuable audiences in competitive markets are those treating their own journey as a distribution channel — sharing the failures, not just the wins.`,
      },
    ],
  },
  {
    slug: 'attention-economy',
    source: {
      id: 'attention-economy',
      type: 'TEXT',
      title: "The Attention Economy and the Creator's Dilemma",
      excerpt:
        "An essay on how platforms competing for attention have reshaped content creation, and what it means for anyone trying to build an audience worth having...",
      wordCount: 1640,
      status: 'READY',
      createdAt: new Date().toISOString(),
    },
    transformations: [
      {
        format: 'LINKEDIN',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 385,
        content: `The attention economy has made us all media companies.

But it's also created a trap that most creators don't see until it's too late.

The trap: platforms optimize for engagement, not for you.

Every algorithm rewards content that provokes reaction — controversy, FOMO, outrage, aspiration. This isn't malicious. It's just math. Engagement is measurable. Enlightenment isn't.

What this means in practice:
→ You're rewarded for volume over depth
→ You're nudged toward polarization over nuance
→ Your best work (slow, careful, complex) often underperforms your worst (reactive, hot-take, viral)

The creators building durable audiences figured out something important: they're not making content for platforms — they're building relationships with readers.

The difference in practice:
- Platform-optimized content: designed for the algorithm
- Relationship-building content: designed for a specific person with a specific problem

The business case for relationships over reach:
1. Email lists defy algorithmic risk
2. Subscribers convert at 10-20x the rate of followers
3. Trust is the only unfakeable distribution advantage

The question isn't 'how do I go viral?' The question is: 'Who specifically do I want to help, and what do they need to hear?'

Answer that honestly and consistently, and the algorithm follows you.

#ContentStrategy #CreatorEconomy #Audience #ContentMarketing`,
      },
      {
        format: 'TWITTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 345,
        content: `1/ The attention economy has made us all media companies.

But it's also created a trap most creators don't see until it's too late 🧵

2/ The trap: platforms optimize for engagement, not for you.

Algorithms reward reaction: controversy, FOMO, outrage, aspiration.
This isn't malicious — it's just math.

3/ The consequences for creators:

→ Volume rewarded over depth
→ Polarization nudged over nuance
→ Reactive hot-takes outperform careful analysis

4/ Most creators optimize for platform metrics.

Follower counts. Impressions. Viral moments.

But followers don't compound. Relationships do.

5/ The distinction that changes everything:

Platform-optimized: designed for the algorithm
Relationship-building: designed for a specific person with a specific problem

6/ The business case for relationships:

Email lists defy algorithm changes.
Subscribers convert at 10-20x the rate of followers.
Trust is the only unfakeable distribution advantage.

7/ The question most creators ask:
'How do I go viral?'

The question they should ask:
'Who specifically do I want to help, and what do they need to hear?'

8/ Answer that honestly and consistently.

The platform rewards will follow.
The audience you build will be worth having.

9/ In summary:
- Platforms optimize for engagement, not for you
- Relationships compound, followers don't
- Email > followers for conversion
- Depth > volume for trust

RT 1/ if this reframes anything for you.`,
      },
      {
        format: 'NEWSLETTER',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 460,
        content: `### The Relationship-Building Creator

*On escaping the attention economy trap and building an audience worth having*

---

Every platform wants the same thing from you: content that maximizes time spent on platform. The algorithm doesn't distinguish between content that genuinely helps and content that provokes. Both generate engagement. Only one builds something durable.

This creates a structural tension for any creator trying to build an audience worth having. The short-term optimization — more posts, more hooks, more reaction-bait — works. Engagement rises. Follower counts climb. But the audience assembled through pure engagement optimization is also the most fragile: platform-dependent, low-trust, and quick to disengage.

**The compounding advantage of relationships**

The creators who've built genuinely valuable audiences over the past decade share a common trait: they write for a specific person with a specific problem, not for an algorithm with a specific metric. This distinction sounds simple but has profound operational consequences.

Relationship-building content is harder to produce. It requires a genuine understanding of a specific reader's situation, an honest assessment of what they need to hear (not what they want to hear), and the patience to develop ideas past the hot-take stage. It underperforms viral content by platform metrics and dramatically outperforms it by every business metric that matters: conversion, retention, revenue per reader.

**The email thesis**

The single most durable asset a creator can build is an email list. Not because email is technically superior to social media, but because email represents a relationship that's not mediated by a platform algorithm. A subscriber chose to receive your work directly. That signal of intent is worth approximately 10-20x the conversion value of a follower, by most estimates across creator businesses.

**The question worth asking**

Not: how do I go viral?
But: who specifically do I want to help, and what do they need to hear today?`,
      },
      {
        format: 'CAROUSEL',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 255,
        content: `--- SLIDE 1 ---
The Creator's Dilemma
How to build an audience worth having
in an attention economy built against you

--- SLIDE 2 ---
The Platform Trap
Algorithms optimize for engagement
Controversy + FOMO + outrage = reach
Your best, most careful work often performs worst

--- SLIDE 3 ---
Volume vs. Depth
Platforms reward: posting often, reacting fast
Audiences remember: depth, specificity, honesty

--- SLIDE 4 ---
The Right Question
Wrong: 'How do I go viral?'
Right: 'Who specifically do I want to help,
and what do they need to hear?'

--- SLIDE 5 ---
Relationships > Reach
Followers: platform-dependent, algorithm-fragile
Subscribers: direct, high-intent, 10–20x conversion

--- SLIDE 6 ---
The Email Advantage
Email lists survive algorithm changes.
A subscriber chose you directly.
That signal of intent is irreplaceable.

--- SLIDE 7 ---
What Relationship-Building Looks Like
• Write for one specific person
• Solve a real, specific problem
• Say what they need to hear, not want to hear

--- SLIDE 8 ---
In Summary
Platform metrics are vanity.
Subscriber count and conversion are signal.
Depth compounds. Volume decays.

--- SLIDE 9 ---
Share with a creator you know
Bookmark for your next content strategy review`,
      },
      {
        format: 'SUMMARY',
        tone: 'PROFESSIONAL',
        status: 'DONE',
        tokensUsed: 310,
        content: `**Situation**

The structural incentives of attention-economy platforms create a systematic misalignment between what generates platform engagement and what builds durable creator businesses. Creators optimizing for algorithmic performance consistently produce high-reach, low-trust content that underperforms by business metrics (conversion, retention, revenue per reader) relative to relationship-focused content.

**Key Points**

1. Platform algorithms optimize for engagement metrics that correlate with controversy, emotional provocation, and volume — incentives structurally misaligned with depth and trust-building.
2. Follower counts are platform-dependent and fragile; email subscribers represent a direct relationship with a conversion value approximately 10-20x higher than social followers.
3. The creative distinction between platform-optimized and relationship-building content is the difference between writing for an algorithm's reward function versus writing for a specific person's real problem.
4. Depth, specificity, and honest communication consistently outperform reactive, high-frequency content on the business metrics that determine creator sustainability.
5. The email list is the primary durable asset in a creator business — immune to algorithm changes, direct in intent signal, and compound in conversion value over time.

**Bottom Line**

The creators building sustainable businesses in the attention economy are not winning the algorithm game — they're opting out of it in favor of direct relationships. The audience assembled through genuine helpfulness converts, retains, and compounds in value. The audience assembled through engagement optimization does not.`,
      },
    ],
  },
]

const DEMO_TTL_SECONDS = 604800 // 7 days

export async function seedDemoData(): Promise<void> {
  const redis = new Redis(process.env['REDIS_URL'] ?? 'redis://localhost:6379')

  console.log('Seeding demo data into Redis...')

  for (const demoSource of DEMO_SOURCES) {
    const key = `demo:results:${demoSource.slug}`
    await redis.setex(key, DEMO_TTL_SECONDS, JSON.stringify(demoSource))
    console.log(`  ✓ Seeded: ${key}`)
  }

  console.log('✓ Demo data seeded successfully')
  await redis.quit()
}

if (process.argv[1]?.includes('seed-demo')) {
  seedDemoData().catch((err: unknown) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
}
