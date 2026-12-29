# Metrics & Analytics

> Sources: Amplitude ("North Star Playbook"), Dave McClure (AARRR / Pirate Metrics), Brian Balfour / Reforge (growth loops, Four Fits), David Skok / ForEntrepreneurs (SaaS unit economics), Lenny Rachitsky (retention benchmarks), Mark Roberge (activation examples)

## Contents

- [North Star Framework](#north-star-framework)
- [AARRR (Pirate Metrics)](#aarrr-pirate-metrics)
- [Retention Analysis](#retention-analysis)
- [Unit Economics](#unit-economics)
- [Reforge Four Fits Framework](#reforge-four-fits-framework)
- [Growth Loops vs. Funnels](#growth-loops-vs-funnels)
- [Experiment Analysis](#experiment-analysis)
- [Metrics Anti-Patterns](#metrics-anti-patterns)

Metrics tell you if you're winning. But most products track too many metrics and act on none of them. Start with one North Star, add 3-5 input metrics, and ignore everything else until those are healthy.

## North Star Framework

### What Is a North Star Metric?

A single metric that captures the core value your product delivers to customers. It must be:

1. **A leading indicator of revenue** (not revenue itself)
2. **Reflective of customer value** (not just business value)
3. **Measurable, and movable through its input metrics**, not directly

### Examples by Product Type

| Product Type | North Star Metric | Why |
|---|---|---|
| Marketplace | Transactions completed | Value exchange happened |
| SaaS (collaboration) | Teams completing the core action weekly | Teams = stickiness = retention. Plain "active users" says nothing about value (Amplitude) |
| SaaS (productivity) | Tasks completed per user per week | Users getting value = retention |
| Content/media | Time spent consuming | Engagement = value = ad/subscription revenue |
| E-commerce | Purchases per buyer per month | Repeat purchases = product-market fit |
| Developer tool | Projects using the tool weekly | Integration = switching cost = retention |
| AI product | Successful AI outputs per user per week | Users getting value from AI = retention |

### Input Metrics

Your North Star leads revenue, but teams can't move it directly. Input metrics are the few factors that produce it, and teams can influence those day to day:

```
North Star: Teams completing the core action weekly
    │
    ├── Input 1: New team sign-ups per week (acquisition)
    ├── Input 2: % of teams that invite 2nd member within 7 days (activation)
    ├── Input 3: % of teams active in week 4 (retention)
    └── Input 4: Average team size (expansion)
```

Each team owns 1-2 input metrics. Changes to input metrics should move the North Star within weeks.

### FAIL vs. PASS

FAIL — North Star is a vanity or business metric:
```
North Star: Monthly page views
Problem: Page views ≠ customer value. A bot can generate page views.

North Star: MRR
Problem: MRR is a lagging business metric, not a product metric.
Teams can't move MRR directly in a sprint.
```

PASS — North Star reflects customer value:
```
North Star: Weekly users who complete a full WCAG audit
Why: Completing an audit = getting the core value. Correlates with
retention (validated) and revenue (users who audit → 3x more likely to upgrade).

Input metrics:
- New installs per week (acquisition)
- % of installs that run first audit within 24h (activation)
- % of users who audit in week 2+ (retention)
- Average criteria checked per audit (depth of engagement)
```

## AARRR (Pirate Metrics)

Dave McClure's funnel — the starting framework for understanding your growth engine:

```
Acquisition ──→ Activation ──→ Retention ──→ Referral ──→ Revenue
"How do users   "Do they have   "Do they     "Do they       "Do they
 find us?"       a great first   come back?"   tell others?"  pay?"
                 experience?"
```

### Metrics for Each Stage

| Stage | Metric | Good Signal | Bad Signal |
|---|---|---|---|
| **Acquisition** | Sign-ups, installs, visits from target segment | Growing from target channels | Growing but wrong audience |
| **Activation** | % who complete key action within [timeframe] | Rising over time (no universal target) | Users sign up but never use core feature |
| **Retention** | % active in week 2, week 4, week 8 | Retention curve flattens (not → 0) | Continuous decline — no sticky users |
| **Referral** | NPS, referral rate, viral coefficient | Users mention you without prompting | Need incentives for every referral |
| **Revenue** | Conversion rate, ARPU, expansion revenue | Willing to pay without heavy sales | Only convert with discounts |

### Where to Focus

| Symptom | Broken Stage | Fix |
|---|---|---|
| "We get lots of sign-ups but nobody sticks" | Activation | Fix onboarding. Reduce time-to-first-value |
| "Users love us but we can't grow" | Acquisition | Fix channel strategy. You have product-market fit, not channel-market fit |
| "Users activate but churn after month 1" | Retention | Find the engagement loop. What brings them back? |
| "Everyone uses the free tier" | Revenue | Fix value metric or upgrade trigger. Free tier may be too generous |
| "Growth has stalled" | Referral + Acquisition | Add a referral mechanism. Explore new channels |

**Fix in this order** (our judgement, not McClure's): Retention → Activation → Acquisition → Revenue → Referral. Acquiring users into a leaky bucket is waste. Charging users who don't retain is churn.

## Retention Analysis

### Cohort Analysis

Track weekly or monthly cohorts — group users by sign-up date, measure % still active over time:

```
         Week 0   Week 1   Week 2   Week 4   Week 8   Week 12
Jan cohort  100%    45%      30%      22%      18%      17%
Feb cohort  100%    50%      35%      28%      24%      --
Mar cohort  100%    55%      40%      --       --       --
```

What to look for:
- **Flattening curve**: Good. Some users stick permanently. Your product has value.
- **Continuous decline toward 0**: Bad. No user finds enough ongoing value.
- **Improving cohorts over time**: Great. Your product/onboarding is getting better.
- **Declining cohorts over time**: Alarming. Something changed (market, product, audience).

### Retention Benchmarks (Lenny Rachitsky, June 2020)

Six-month user/customer retention, not day-1, day-7, or day-30. The cohort denominator varies: registered users for consumer social, users who transacted for transactional products, and paying subscribers for consumer SaaS. Define the cohort before comparing. From ["What is good retention" (June 9, 2020)](https://www.lennysnewsletter.com/p/what-is-good-retention-issue-29).

| Product type | Good | Great |
|---|---|---|
| Consumer social | ~25% | ~45% |
| Consumer transactional | ~30% | ~50% |
| Consumer SaaS | ~40% | ~70% |
| SMB / mid-market SaaS | ~60% | ~80% |
| Enterprise SaaS | ~70% | ~90% |

These are approximate. Your market and use case matter more than the benchmarks.

### Activation Metrics ("Aha Moment")

The activation metric is an early behavior that causes long-term retention, not one that only goes along with it. Find it by:

1. **List candidate behaviors** (completed onboarding, invited teammate, created first project, used feature X)
2. **Correlate each with 30-day retention** (users who did X retain at Y% vs. Z% for those who didn't)
3. **Take the strongest correlation as a candidate, not the answer.** Keen users do more of everything
4. **Run experiments that push more users to that behavior.** If retention rises too, it is your activation metric. If not, go back to step 1 ([Rachitsky, 2022](https://www.lennysnewsletter.com/p/how-to-determine-your-activation))

Famous examples, not targets to copy. A full one has a share of customers, an event and a time limit. Dropbox and HubSpot have all three here, Slack and Facebook only part:

| Product | Activation Metric | Source |
|---|---|---|
| Facebook (early) | 7 friends in 10 days | Chamath Palihapitiya (widely repeated, no primary page checked) |
| Slack | 2,000 messages exchanged by a team, ever. 93% of those teams were still using it | Stewart Butterfield, [First Round Review](https://review.firstround.com/from-0-to-1b-slacks-founder-shares-their-epic-launch-strategy/) |
| Dropbox | 85% of customers upload 1 file in 1 folder on 1 device, within 1 hour | Mark Roberge, [The Science of Scaling](https://f.hubspotusercontent10.net/hubfs/6575667/Stage%202s%20Science%20of%20Scaling.pdf) (not a Dropbox source) |
| HubSpot | 80% of customers use 5 of the platform's 25 features, within 60 days | Mark Roberge, former HubSpot CRO, same paper |

Once you find yours, optimize the entire onboarding to get users there as fast as possible.

## Unit Economics

### Key Metrics

| Metric | Formula | Healthy Range (SaaS) | Source |
|---|---|---|---|
| **CAC** (Customer Acquisition Cost) | Total sales & marketing spend / New customers | Varies by ACV | Skok |
| **LTV** (Lifetime Value) | ARPA × Gross Margin / Churn, same period | LTV:CAC > 3:1. Skok states it for LTV without the gross margin term, at 80%+ margin, so this formula is a stricter test | Skok |
| **CAC Payback** | CAC / (ARPA × Gross Margin) | < 12 months was Skok's original guideline. He now writes that ~20 months is common for healthy SaaS and above 24 is worth improving | Skok |
| **Net Revenue Retention** | (Start MRR + Expansion - Contraction - Churn) / Start MRR | ~100% good, ~120% great (bottom-up SaaS, 12-month NRR) | Lenny Rachitsky, 2020 |
| **Gross Margin** | (Revenue - COGS) / Revenue | Skok: above 80% in most SaaS (his LTV:CAC and payback guidelines assume 80%+) | Skok |
| **Burn Multiple** | Net Burn / Net New ARR | ~2x is reasonable early on; 3x or more is a warning sign; it should trend toward 0 | David Sacks, Craft Ventures, 2020 (inverts Bessemer's Efficiency Score) |

### LTV:CAC by Growth Stage

Skok's guideline is LTV:CAC above 3. The stage ladder below is a rule of thumb, unsourced.

| Stage | Acceptable LTV:CAC | Why |
|---|---|---|
| Pre-PMF (< $1M ARR) | Don't optimize yet | Focus on finding PMF, not efficiency |
| Early growth ($1M-$10M ARR) | > 2:1 | Investing in growth, some inefficiency OK |
| Scaling ($10M+ ARR) | > 3:1 | Must be efficient to reach profitability |
| Mature (public/late-stage) | > 5:1 | Investors expect efficiency |

### FAIL vs. PASS

FAIL — tracking revenue without understanding economics:
```
"We grew MRR from $10k to $50k!"
But: CAC is $3000, monthly revenue is $100 (ACV $1200), churn is 8%/month.
LTV = $100 × 0.80 / 0.08 = $1,000
LTV:CAC = 0.33:1
CAC payback = $3000 / ($100 × 0.80) = 37.5 months ← terrible

Reality: You'll run out of cash before customers pay back CAC.
```

PASS — tracking the full picture:
```
MRR: $50k (+$40k this quarter)
CAC: $800 (improved from $3000 via content marketing)
Monthly revenue: $100 (ACV $1200)
Monthly churn: 3%
LTV = $100 × 0.80 / 0.03 = $2,667
LTV:CAC = 3.3:1
CAC payback = $800 / ($100 × 0.80) = 10 months ✓
Burn multiple: 0.8x ✓ (lower is better)

Reality: Efficient growth. Sustainable path to profitability.
```

## Reforge Four Fits Framework

Brian Balfour's "Four Fits" model — all four must align for sustainable growth:

```
Market ──→ Product ──→ Channel ──→ Model ──→ (back to Market)
```

| Fit | Question | Misfit Signal |
|---|---|---|
| **Market-Product Fit** | Does the product solve a real problem for a defined market? | High churn, low NPS, users sign up but don't activate |
| **Product-Channel Fit** | Does the product naturally fit the channels you can use? | High CAC, channels don't convert, viral product but using sales team |
| **Channel-Model Fit** | Does the channel economics work with your revenue model? | CAC exceeds what the model can support (e.g., paid ads for $10/mo product) |
| **Model-Market Fit** | Is the market big enough at your price? ARPU × customers in the market × share you can win ≥ your revenue goal (Balfour uses $100M a year) | The sum falls short, or only works if you win half the market. Balfour starts from 10% for SaaS without strong network effects |

### How to Diagnose

| Symptom | Likely Broken Fit |
|---|---|
| "People love us but we can't grow" | Product-Channel Fit — right product, wrong distribution |
| "We get lots of traffic but nobody converts" | Market-Product Fit — wrong audience, or product doesn't match their need |
| "Growth is unprofitable" | Channel-Model Fit — channel is too expensive for your price point |
| "We're winning our market but revenue is capped" | Model-Market Fit: too few customers at this price |
| "Enterprise wants us but won't buy" | More than one. Moving up market can mean changing product, channel and model together |

Form a hypothesis for all four at once. Don't try to prove them all at once: early on, spend most of your effort proving Market-Product Fit. The fits depend on each other, so when one changes, recheck the other three ([Balfour, 2017](https://brianbalfour.com/essays/key-lessons-for-100m-growth)).

## Growth Loops vs. Funnels

Reforge's key insight: sustainable growth comes from **loops** (output becomes input), not **funnels** (linear, require constant refilling).

### Loop Types

| Loop | How It Works | Example |
|---|---|---|
| **Viral** | User → invites others → new users → invite more | Dropbox (invite for storage), Calendly (recipient sees branding) |
| **Content** | User creates content → indexed/shared → new users find it → create more | Stack Overflow, Pinterest, Notion templates |
| **Paid** | Revenue → reinvest in ads → new users → more revenue | Performance marketing (runs only as fast as CAC is paid back) |
| **Sales** | Revenue → hire more reps → more deals → more revenue | Enterprise SaaS |
| **Product** | Users use product → data improves product → more users → more data | Waze (more drivers = better traffic), Spotify (more plays = better recs) |

### Identifying Your Loop

Ask: "If we stopped all marketing spend tomorrow, would we still grow?"
- **Yes** → You have a viral or product loop (strong position)
- **Slowly** → You have organic content or word-of-mouth (decent position)
- **No** → You're dependent on paid/sales loops (fragile position)

## Experiment Analysis

### Statistical Significance

For A/B tests, don't call results early. Work out the sample from your baseline rate and the smallest lift you care about. Users needed **per variant** for a conversion rate (two-sided test, p < 0.05, 80% power, from unrounded z values):

| Baseline rate | To detect +10% (relative) | +20% | +50% |
|---|---|---|---|
| 2% | 80,682 | 21,109 | 3,826 |
| 5% | 31,234 | 8,158 | 1,471 |
| 10% | 14,751 | 3,841 | 686 |
| 30% | 3,763 | 963 | 163 |

With baseline `p` and target `q`, and `m` halfway between them: `n = (1.96 × √(2m(1−m)) + 0.84 × √(p(1−p) + q(1−q)))² / (q − p)²`. Duration = 2n ÷ daily eligible users, rounded up to whole weeks. If that takes months, test a bigger change or don't run an A/B test. 100 conversions per variant only finds lifts of about 40%.

Rules:
- **Never peek and stop early** when the result looks good. It inflates false positive rates. Checking daily for 3 weeks and stopping at the first p<0.05 finds a "winner" about 1 time in 4 when there is no difference
- **Set decision criteria before starting** — "We'll run for 3 weeks. If variant B has >10% lift with p<0.05, we ship it"
- **Account for weekly cycles** — always run in multiples of 7 days
- **Segment results** — an average improvement may hide regression in key segments

## Metrics Anti-Patterns

| Anti-Pattern | Why It Fails | Fix |
|---|---|---|
| **Vanity metrics** (total users, page views, downloads) | Don't reflect value delivered or business health | Focus on active users, retention, revenue per user |
| **Too many metrics** | Teams can't act on 50 numbers | One North Star + 3-5 input metrics per team |
| **Output metrics** ("features shipped", "story points") | Measure activity, not impact | Track outcome metrics: retention, activation, NPS |
| **Metrics without baseline** | "We improved retention" means nothing without the starting point | Always state: metric, baseline, target, current |
| **Annual NPS survey** | Too infrequent, too late to act | Continuous in-app NPS, triggered by milestones |
| **Averages without distributions** | Average session length of 10 min could mean 50% at 1 min, 50% at 19 min | Use medians, percentiles, cohort breakdowns |
