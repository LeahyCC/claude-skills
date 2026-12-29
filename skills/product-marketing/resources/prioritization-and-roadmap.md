# Prioritization & Roadmap

> Sources: Intercom (RICE), Sean Ellis (ICE), Don Reinertsen / SAFe (WSJF), DSDM (MoSCoW), Noriaki Kano (Kano model), John Doerr ("Measure What Matters"), Christina Wodtke ("Radical Focus"), Ryan Singer ("Shape Up")

## Contents

- [The Prioritization Ladder](#the-prioritization-ladder)
- [RICE Scoring](#rice-scoring)
- [ICE Scoring](#ice-scoring)
- [WSJF (Weighted Shortest Job First)](#wsjf-weighted-shortest-job-first)
- [MoSCoW](#moscow)
- [Kano Model](#kano-model)
- [Roadmap Formats](#roadmap-formats)
- [OKRs (Objectives and Key Results)](#okrs-objectives-and-key-results)
- [Saying No](#saying-no)
- [Shape Up (Alternative to Scrum)](#shape-up-alternative-to-scrum)

Prioritization is the most contentious part of product management. Every stakeholder thinks their request is the most important. Frameworks don't eliminate politics, but they make the reasoning visible and debatable.

## The Prioritization Ladder

Use frameworks appropriate to your context:

| Context | Framework | When |
|---|---|---|
| Quick triage, small team | **ICE** | Brainstorms, weekly planning |
| Cross-functional alignment, medium team | **RICE** | Quarterly planning, feature comparison |
| Enterprise, SAFe environment | **WSJF** | Planning Interval (PI) planning. Called Program Increment before SAFe 6.0 |
| New initiative validation | **Assumption mapping** | Before committing resources |
| Workshop, visual alignment | **Value vs. Effort 2x2** | Team workshops, quick alignment |
| Release scoping | **MoSCoW** | Sprint/release planning |
| User delight analysis | **Kano** | Feature categorization |

## RICE Scoring

| Component | Definition | Scale |
|---|---|---|
| **R**each | How many users will this impact per quarter? | Actual number (100, 1000, 10000) |
| **I**mpact | How much will it impact each user? | 3 = massive, 2 = high, 1 = medium, 0.5 = low, 0.25 = minimal |
| **C**onfidence | How sure are you about R, I, and E estimates? | 100% = high, 80% = medium, 50% = low |
| **E**ffort | How many person-months? | Actual number (0.5, 1, 2, 5) |

**Score = (Reach × Impact × Confidence) / Effort**

### Example

| Feature | Reach | Impact | Confidence | Effort | Score |
|---|---|---|---|---|---|
| Onboarding tour | 5000 | 2 | 80% | 2 | 4000 |
| Dark mode | 3000 | 0.5 | 100% | 1 | 1500 |
| Team permissions | 500 | 3 | 50% | 3 | 250 |
| Search improvements | 4000 | 1 | 80% | 1.5 | 2133 |

Decision: Onboarding tour > Search > Dark mode > Permissions

### When RICE Fails

| Problem | Fix |
|---|---|
| Everyone gives Impact = 3 | Calibrate: force-rank the top 5 items, then assign scores relatively |
| Reach estimates are wild guesses | Use data: analytics for existing features, survey data for new ones |
| Effort estimates are optimistic | Add 50% buffer, or use T-shirt sizes mapped to person-months |
| Confidence is always "80%" | Force the question: "What evidence do we have?" — interviews, data, prototype tests, or just intuition? |

## ICE Scoring

Simpler than RICE. Use for rapid prioritization:

| Component | Scale |
|---|---|
| **I**mpact | 1-10 (how much will this move the metric?) |
| **C**onfidence | 1-10 (how sure are we?) |
| **E**ase | 1-10 (how easy is this to build?) |

**Score = Impact × Confidence × Ease**

Some teams average the three instead. The two can rank ideas differently: 10/1/10 loses to 5/5/5 when multiplied (100 vs 125) and wins when averaged (7 vs 5). Multiplying punishes one weak score harder. Pick one and use it for the whole list.

Best for: growth experiments, brainstorming sessions, quick sorting.

## WSJF (Weighted Shortest Job First)

From Don Reinertsen / SAFe. Based on cost of delay economics.

**WSJF = Cost of Delay / Job Size**

Cost of Delay = User-Business Value + Time Criticality + Risk Reduction / Opportunity Enablement

SAFe defines WSJF as cost of delay over job duration. Job size stands in for duration, so swap in duration when a small job will still take a long time.

| Component | Question | Scale |
|---|---|---|
| User-Business Value | How much do users and the business need this? | 1, 2, 3, 5, 8, 13, 20 (Fibonacci) |
| Time Criticality | Is there a deadline or will value decay? | Same scale |
| Risk Reduction / Opportunity Enablement | Does this reduce risk or open up later work? | Same scale |
| Job Size | How long will this take? | Same scale |

Use relative sizing (compare items to each other), not absolute estimates.

## MoSCoW

For release scoping — deciding what's in vs. out:

| Priority | Meaning | Rule |
|---|---|---|
| **Must** | Release fails without this | Non-negotiable. If you can't deliver all Musts, rescope the release |
| **Should** | Important but workaround exists | Include if capacity allows. Painful to defer |
| **Could** | Nice to have | Include only if zero risk to Musts and Shoulds |
| **Won't** | Agreed to not do this time | Explicitly listed to prevent scope creep. May come later |

Rule (DSDM): Must-haves should be no more than about 60% of effort. If Musts consume 100%, you have no slack and will miss the deadline.

## Kano Model

Categorize features by customer reaction:

| Category | No Feature | Basic Feature | Excellent Feature | Example |
|---|---|---|---|---|
| **Basic** (must-be) | Angry | Neutral | Neutral | Login works, pages load |
| **Performance** (linear) | Dissatisfied | Satisfied | Very satisfied | Speed, coverage, accuracy |
| **Delight** (attractive) | Neutral | Neutral | Thrilled | Unexpected helpful feature |

Strategy: Cover ALL basics first. Then invest in performance features. Add delight features sparingly for differentiation.

## Roadmap Formats

### Now / Next / Later (Recommended Default)

```markdown
# Product Roadmap — Q2 2026

## Now (This Quarter — Committed)
Theme: Activation & onboarding

- [Initiative 1]: [Problem it solves] → [Metric we'll move]
- [Initiative 2]: [Problem it solves] → [Metric we'll move]
- [Initiative 3]: [Problem it solves] → [Metric we'll move]

## Next (Next Quarter — High Confidence)
Theme: Expansion & team features

- [Initiative 4]: [Problem it solves]
- [Initiative 5]: [Problem it solves]

## Later (Future — Exploratory)
Theme: Platform & ecosystem

- [Direction 1]: [Opportunity we're exploring]
- [Direction 2]: [Opportunity we're exploring]
```

Why this format:
- Communicates **commitment levels** — stakeholders know "Later" doesn't mean "promised"
- Organized by **themes/outcomes**, not features — harder to nitpick implementation
- No dates for Next/Later — prevents false precision

### Outcome-Based Roadmap

```markdown
# Outcome Roadmap — 2026

## Outcome 1 (business outcome): Increase 30-day retention from 40% to 55%
Current: 40% | Target: 55% | Owner: [product leader]
Product outcome: new accounts that finish a core task in week 1, 30% → 45% | Owner: [team]

Bets:
- [Bet A]: Interactive onboarding → reduce time-to-first-value
- [Bet B]: Weekly digest email → re-engagement

## Outcome 2 (business outcome): Grow to $500k ARR
Current: $200k | Target: $500k | Owner: [product leader]
Product outcome: accounts that invite a second member within 7 days, 20% → 35% | Owner: [team]

Bets:
- [Bet C]: Team/enterprise tier → increase ACV
- [Bet D]: Referral program → reduce CAC
```

### Roadmap Anti-Patterns

| Anti-Pattern | Why It Fails | Fix |
|---|---|---|
| Feature roadmap with dates | Creates commitments to outputs, not outcomes | Use Now/Next/Later with themes |
| Public roadmap with specific features | Competitors copy, customers wait instead of buying | Share themes and directions, not features |
| "Everything is P0" | If everything is a priority, nothing is | Force-stack-rank: if you could only ship one thing this quarter, what is it? |
| Stakeholder-driven roadmap | Loudest voice wins, not best opportunity | Use RICE/ICE with data. Present the scoring, not just the decision |
| No "what we won't do" section | Scope creep. No strategic focus | Explicitly list what you're saying no to and why |

## OKRs (Objectives and Key Results)

### Structure

```markdown
## Objective: [Qualitative, inspiring, time-bound]
"Make onboarding so good that new users become weekly active users"

### Key Results:
- KR1: Increase activation rate (core action within 24h) from 30% to 50%
- KR2: Reduce median time-to-first-value from 45 min to 10 min
- KR3: Increase 7-day retention from 35% to 50%

### Planning confidence: 5/10 (Wodtke's habit: start at 5/10 and update it weekly. Not Doerr's end-of-quarter score)

### Initiatives (inputs, not measured):
- Build interactive onboarding tour
- Simplify first-run experience (reduce steps from 7 to 3)
- Send "getting started" email sequence
```

### OKR Rules

| Rule | Why |
|---|---|
| Few objectives per quarter (Google: 3-5. Wodtke: start with one) | Focus. More = dilution |
| About 3 key results per objective (Google and Wodtke) | Measurable, not overwhelming |
| Mark each OKR as committed or aspirational | They are graded differently, and teams staff them differently |
| Key results are outcomes, not outputs | "Launch feature X" is an output. "Increase metric from A to B" is an outcome |
| Planning confidence 5/10 at the start | Wodtke's habit, not Doerr's score. 1 = never going to happen. 10 = sandbagging |
| End-of-quarter score (Doerr, 0.0-1.0) | Aspirational: 0.7 on average is success, and always scoring 1.0 means the goals are too easy. Committed: 1.0 is expected, and anything less needs an explanation |
| Separate OKRs from performance reviews | If OKRs affect compensation, people sandbag |

Sources: [Google's OKR playbook](https://www.whatmatters.com/resources/google-okr-playbook), [re:Work](https://rework.withgoogle.com/intl/en/guides/set-goals-with-okrs), [Wodtke](https://eleganthack.com/the-art-of-the-okr/).

### FAIL vs. PASS

FAIL — output-focused OKRs:
```
Objective: Improve the product

KR1: Launch dark mode
KR2: Ship 10 features
KR3: Reduce bugs by 50%
```

PASS — outcome-focused OKRs:
```
Objective: Make our product the default choice for Series A startups

KR1: Increase monthly active users from 500 to 1,500
KR2: Achieve NPS > 50 among target segment
KR3: 3 inbound enterprise inquiries per month (from 0)
```

## Saying No

The hardest PM skill. A framework for declining requests without destroying relationships:

### The Saying-No Framework

1. **Acknowledge the request**: "I understand why X would be valuable."
2. **Share the context**: "Here's what we're optimizing for this quarter: [OKR/metric]."
3. **Explain the trade-off**: "If we do X, we'd need to cut [Y] which directly impacts [metric]."
4. **Offer an alternative**: "What if we [smaller version / workaround / later timeline]?"
5. **Document the decision**: Add to "Won't do (this quarter)" in the roadmap.

### Common Stakeholder Requests and Responses

| Request | Response Framework |
|---|---|
| "Customer X needs this or they'll churn" | "Let's verify: what's their ARR? Have they confirmed in writing? Can we solve it differently?" |
| "Our competitor just launched this" | "Are our customers asking for it? Does it serve our target segment's job?" |
| "The CEO wants this" | "Let me understand the goal behind the request. Often there's a faster way to achieve it." |
| "This is a quick win" | "How do we measure 'win'? Quick to build ≠ impactful. Let's score it." |
| "We promised this to the board" | "What was the outcome promised? There may be a better way to deliver that outcome." |

## Shape Up (Alternative to Scrum)

Ryan Singer's framework from Basecamp — an alternative to sprint-based development:

| Concept | Shape Up | Scrum |
|---|---|---|
| Work period | 6-week cycle, then a 2-week cool-down | Sprint of one month or less (2 weeks is common) |
| Planning | Shaping (senior) → Betting (leadership) | Backlog refinement → Sprint planning |
| Scope management | Fixed time, variable scope | Fixed time too. The Sprint Goal holds, scope is renegotiated as you learn |
| Backlog | No backlog. If it matters, it'll come up again | Maintained backlog |
| Tracking | Hill charts (uphill = figuring out, downhill = executing) | Burndown charts |

Use Shape Up when: small team, product-led, can commit to 6-week chunks (it was written for Basecamp's small team).
Use Scrum when: larger teams, external deadlines, regulatory requirements, need sprint-level predictability.
