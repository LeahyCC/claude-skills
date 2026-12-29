# Template

Three shapes, plus leaving it alone. Pick by size, not by how important the task feels.

| Shape | Use when | Length |
| --- | --- | --- |
| Already good | The draft names the change, the files, and a proof that can fail | The draft, with at most one line changed |
| [Short](#short) | The diff fits in one sentence | 3 to 6 lines |
| [Full](#full) | Multi-file, unfamiliar code, or the approach is unclear | 15 to 35 lines, more if the raw material is long |
| [Interview](#interview) | A new feature with open design questions | The interview prompt plus what you found |

## Short

```text
<the change, in one sentence, naming the file>
Follow <exemplar file> for the pattern.
Proof: run <command> after the last edit and show the output. Say what you did not check.
```

## Full

XML tags keep context, inputs, and instructions apart. Long inputs go at the top, the ask comes after them.

```xml
<context>
What this is, who uses it, and why the task matters now. One to three lines.
</context>

<raw_material>
Read these before planning:
- <files, with paths>
- Exemplar to follow: <an existing file that already does this well>
- <command that produces fresh evidence: a trace, a test run, a request log>
<pasted_log>
<each pasted block in its own tag>
</pasted_log>
Quote the parts that matter before acting on them.
</raw_material>

<task>
The one outcome. Same scope as the original ask.
Plan first and wait for my approval before editing.   <- multi-file or unclear, and only if someone can answer
</task>

<tools>
Available and useful here: <named tools, scripts, devtools, skills>.
Evidence to gather before changing code: <what to look at first>.
Choose the order yourself. <Ordered steps only when order is the point.>
</tools>

<proof>
- <command> passes, unchanged from before
- <metric> goes from <baseline> to <target>, measured the same way both times
- <third-party check: axe, contract test, screenshot diff, user task>
- New tests fail before the change and pass after; show both runs
Run these after the last edit. Show the command output as evidence, not a statement that it passed.
End with what was not checked, why, and the command that would settle it.
<If a stub or mock would let a check pass regardless, name it here and what it means for the proof.>
</proof>

<constraints>
- Do not change: <public API, file, behaviour>, because <reason>
- Non-goals: <out of scope>. Note bugs you find along the way as follow-ups; do not fix them here.
- Write a general fix, not one tuned to the test inputs. If a test looks wrong, stop and say so.
- If the request itself looks mistaken, say so in a sentence and continue as asked.
</constraints>

<output>
<what to hand back: diff, before and after table, follow-ups, open questions>
</output>
```

## Interview

Longer than the one in Claude Code's best practices, so the spec covers files, scope, and proof. Seed it with what step 1 found so the questions start from the real code.

```text
I want to build <one-line feature>. Relevant code: <paths found>. Exemplar: <file>.
Interview me in detail using the AskUserQuestion tool.
Ask about technical implementation, UI/UX, edge cases, concerns, and tradeoffs.
Don't ask obvious questions, dig into the hard parts I might not have considered.
Keep interviewing until we've covered everything, then write a complete spec to SPEC.md.
The spec must name the files and interfaces, state what is out of scope, and end with an end-to-end proof.
```

Then run SPEC.md in a fresh session.

## Enforcing the proof

| How long the run is | Put the proof here |
| --- | --- |
| One prompt, you are watching | In the `<proof>` block, as above |
| A whole session | A `/goal` condition: a separate model re-checks it after every turn. It only reads the conversation and runs nothing, so name the command whose output proves it |
| Unattended, must not finish failing | A Stop hook that runs the check and blocks the turn from ending, and the same check run again by whatever started Claude |
| Long run, high stakes | Also a fresh subagent reviewing the diff for correctness gaps only |

A Stop hook can be outlasted, and the run still exits 0. Claude Code ends the turn after 8 blocks in a row with no tool call between them (`CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` raises it), a reply that matches `--json-schema` can end it at once, and `--bare` skips hooks. A `/goal` can also stop unmet, again with exit 0 under `claude -p`: after several turns with no tool call, or when the evaluator judges it impossible.

## Why each section

| Section | Why it is there |
| --- | --- |
| `context` | The model generalises from a reason. "Read aloud by TTS, so no ellipses" works better than "no ellipses". |
| `raw_material` | Expert work starts from primary evidence. Long inputs above the ask improve results. Quoting first keeps it on the relevant parts. An exemplar file beats a description of a pattern. |
| `task` | One outcome stops scope creep. The plan gate is for work where a wrong approach is expensive. |
| `tools` | Naming tools gets them used. A toolbox, not a recipe: current models plan better than a fixed order. |
| `proof` | A check that does not depend on the model or the user saying "looks good". Evidence is faster to review than re-running it. Naming what was not checked stops one passing test from being reported as "it works". |
| `constraints` | Non-goals, follow-ups, and "general fix" guard against overbuilding and test gaming. |
| `output` | Says what finished looks like. |
