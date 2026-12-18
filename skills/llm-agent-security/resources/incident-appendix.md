# Incident Appendix

## Contents

- [How to Use an Entry in Review](#how-to-use-an-entry-in-review)
- [October 2026](#october-2026)
- [Already on the Record Before October 2026](#already-on-the-record-before-october-2026)
- [Offensive Agents as a Class](#offensive-agents-as-a-class)
- [Version Pins to Re-Check](#version-pins-to-re-check)
- [Sources](#sources)

Cases below are containment lessons. Each one names the impact and the control. Reproduction, payloads, and removal command sequences stay in the linked report.

Week 43 of 2026 is 19–25 October. [The Injection](https://theinjection.dev/week/2026-w43/) indexes the AI-security stories of that week. It is an index only. Entries below link the vendor or advisory page where one exists. Check dates for the pins below are in [SOURCES.md](../SOURCES.md). Re-read the vendor report before you freeze a version.

## How to Use an Entry in Review

| If the change… | Open |
|----------------|------|
| Adds an AI package, model gateway, or install script | LiteLLM, Tensorlake, datasets |
| Lets a model read mail, pages, tickets, or repos and then act | Trust-boundary cases and self-copying instructions |
| Adds MCP, A2A, a gateway, or multi-tenant agent state | FastMCP through LangGraph |
| Treats a summary or a memory row as permission | Compaction, memory injection, CarryoverBench |
| Runs an agent server, a repo config, or a terminal integration | AgenticSeek, Aider, goose |
| Bills a model API from a cloud account | LLMjacking |

## October 2026

### LiteLLM 1.107.0 — startup hook, no import required

| | |
|--|--|
| When | Published 21 October 2026: PyPI wheels at 11:39 UTC, container images at 11:46 UTC. PyPI removed 1.107.0 by 13:23 UTC. Microsoft's analysis and LiteLLM's root-cause post are 23 October |
| What | All seven PyPI wheels and the v1.107.0 container images (the official source tag on GitHub did not contain the malicious files). Python could run the added startup logic even when nothing imported LiteLLM. Collector targeted cloud, developer-tool, browser, and LiteLLM proxy credentials. A separate loader could fetch later code. Microsoft confirmed no second-stage retrieval or execution at the time of analysis |
| Ids | LLM04, ASI04, ASI05 |
| Control | Hash-pin gateways. Install them in isolated CI. Investigate a suspect host without starting its interpreter. Rebuild from a clean artifact. Rotate secrets from a clean machine. Follow Microsoft's advisory for the file-level steps |
| Sources | [LiteLLM incident post](https://docs.litellm.ai/blog/security-incident-oct-21-2026), [LiteLLM root cause](https://docs.litellm.ai/blog/security-incident-oct-21-2026-attack-chain), [Microsoft](https://www.microsoft.com/en-us/security/blog/2026/10/23/inside-the-litellm-1-107-0-supply-chain-compromise-credential-theft-through-python-startup-hooks/) |

The LiteLLM project says to pin 1.106.2 or any explicit version published before the incident. Microsoft names no version to pin. LiteLLM also says its first releases signed with a new cosign key went out on 24 October (1.103.8, 1.104.6, 1.105.4, 1.106.3). Confirm the pin with the project before you freeze a lockfile. This skill does not copy their deletion commands.

### Tensorlake SDK 0.5.144 — worm on the install, outside the sandbox

| | |
|--|--|
| When | 8 October 2026 |
| What | Mini Shai-Hulud worm in the npm package `tensorlake`, run by a `preinstall` script. Socket flagged it about 11 minutes after publish and the vendor withdrew it. Credential theft and self-propagation. The install script runs on the developer or CI host, and the platform sandbox around agent code does not cover that install. Clean release: 0.5.145 |
| Ids | LLM04, ASI04, ASI05 |
| Control | Exact pin, lockfile, lifecycle scripts off, install job without production credentials. If 0.5.144 appears in a lockfile, rebuild and rotate using the Socket and vendor guidance. SafeDep reports a token-revocation monitor that can delete the home directory. Read that guidance before rotating |
| Sources | [Socket](https://socket.dev/blog/tensorlake-compromise), [SafeDep](https://safedep.io/tensorlake-npm-compromise-mini-shai-hulud/), [tensorlake PR 1016](https://github.com/tensorlakeai/tensorlake/pull/1016) |

### Storm-0940 — an agent framework in a real intrusion

| | |
|--|--|
| When | 21 October 2026 (Microsoft). 22 October 2026 (Wiz, campaign widened) |
| What | Microsoft attributes the ConnectWise compromise to Storm-0940 and says the actor used the ARTEX agent framework in sign-in attempts against more than 2,250 tenants. Wiz reported related activity against IT and software vendors' Okta, Entra ID, and Cognito identity providers, overlapping Storm-0940 without confirming the same actor |
| Ids | ASI03, ASI10 |
| Control | This is an attacker using an agent, not a prompt bug in your chat UI. Engineer identity resists phishing. Agent hosts do not hold standing admin tokens. An exposed agent control panel is an incident. Do not pull operational detail into the product repo |
| Sources | [Microsoft](https://www.microsoft.com/en-us/security/blog/2026/10/21/storm-0940-uses-artex-agentic-ai-connectwise-supply-chain-compromise/), [Wiz](https://www.wiz.io/blog/artex-in-the-wild-storm-0940-expands-targeting-of-it-and-software-vendors) |

### Self-replicating prompt injection — research, not a claimed internet worm

| | |
|--|--|
| When | Found in June 2026. Reported 28 September 2026 |
| What | OpenAI research on injections that try to get a model to copy the instruction into later emails, files, or comments, including multi-hop cases that pick up a second message. The New Stack reports OpenAI's statement that there was no impact outside simulated tool calls in training and evaluation. The OpenAI original could not be located, so this entry is secondhand |
| Ids | LLM01, ASI01, ASI06 |
| Control | No free-form send, commit, or file tool. Outbound products are structured fields. See [Memory and Context](memory-and-context.md) |
| Source | [The New Stack](https://thenewstack.io/openai-self-replicating-injections/) |

### Compaction, memory, and the next session

| Case | When | What was reported | Control |
|------|------|-------------------|---------|
| Compaction laundering (Pixee, [arXiv 2610.29869](https://arxiv.org/abs/2610.29869)) | 21 Oct 2026 | A forged approval survived compaction in five coding agents that flatten history to text and reached memory 87–100% of the time. Four agents with typed roles were at 0% | Authorization reads a database row, never a summary |
| Memory injection (USP and UDESC, [arXiv 2610.28810](https://arxiv.org/abs/2610.28810)) | 20 Oct 2026 | Prompt injection against ChatGPT, Claude, and Gemini long-term memory became a persistent compromise. On Claude, shared memory could reach other users in the organization | The model cannot write memory. Facts are structured keys |
| CarryoverBench ([arXiv 2610.28425](https://arxiv.org/abs/2610.28425)) | 20 Oct 2026 | Injections re-fired through a heartbeat or long-term memory after the attacker was gone, without measurable decay over five rounds | Scheduled jobs name a function |

Ids: ASI06, ASI09, LLM05. The papers are the primary source. Re-read them before quoting numbers in a security review.

### Man-in-the-model gateways

| | |
|--|--|
| When | 22 October 2026 |
| What | HiddenLayer showed a party who controls an LLM gateway or inference server inserting tool calls into a coding agent's stream. The user does not see the calls. The model did not request them |
| Ids | ASI02, ASI07, LLM04 |
| Control | The agent process allowlists tool names and validates arguments. A gateway is a pinned, privileged dependency |
| Source | [HiddenLayer](https://www.hiddenlayer.com/research/blog-llm-gateway-coding-agent-security) |

### MCP, mesh, and mixed tenants

| Case | Id | What | Control |
|------|----|------|---------|
| FastMCP tool transform | No CVE. Moderate, CVSS 3.1 6.8. Fixed in 3.4.10 and 4.1.2 ([GHSA-7xgj-8392-5q4r](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-7xgj-8392-5q4r)) | Authorization ran before a transform. The transformed tool was not checked again, so a denied tool could still run | Allowlist the tool you are about to call |
| FastMCP OAuth issuer | No CVE. Moderate, CVSS 3.1 5.9. Fixed in 4.1.2 for 4.x ([GHSA-vqqp-x5qm-5qp4](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-vqqp-x5qm-5qp4)) | Machine-to-machine OAuth did not pin the issuer. A server could advertise its own and receive the client secret. Upgrading alone is insufficient: set the new `issuer` parameter and rotate affected credentials | Pin the issuer in your config |
| fastmcp-ts | No CVE. High. Fixed in 1.19.0, 15 Dec 2026 ([GHSA-55mv-72ff-88r2](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-55mv-72ff-88r2), [GHSA-c5f5-r5g6-7g35](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-c5f5-r5g6-7g35)) | Windows command injection through an unescaped OAuth authorization URL, and a pre-registered client secret sent to a server-directed authorization server. The second needs the new `issuer` option | Never shell out with a server-supplied URL. Pin the issuer |
| Google Agent Mesh (SAM) | CVE-2026-103091, critical, CVSS 4.0 9.3 ([GHSA-qx8v-pq9p-7g7v](https://github.com/advisories/GHSA-qx8v-pq9p-7g7v)). Google's advisory of 6 Sep 2026 ([GHSA-cgmg-9xf6-rrgw](https://github.com/google/agentmesh/security/advisories/GHSA-cgmg-9xf6-rrgw)). Fixed in v0.1.0-alpha.9 | Insecure default policy and unrestricted enrollment: an unauthenticated peer could enroll and call tools on connected backends | Authenticated enrollment. No open mesh |
| opencode on Windows | Fixed in 1.18.33. CVE-2026-119025 was assigned on 29 Oct 2026 to the `open` package (fixed in 11.0.0), not to opencode itself. No opencode advisory | A remote MCP server's OAuth endpoint could cause the client to run commands through PowerShell | The client chooses the authorization endpoint. A server reply is not a command. Scanners keyed on opencode alone miss it |
| Strands Agents A2A | CVE-2026-115419. High, CVSS 3.1 8.1. Fixed in `strands-agents` 1.43.0 and `@strands-agents/sdk` 1.5.0 ([GHSA-4v6f-7vjh-6x4m](https://github.com/strands-agents/harness-sdk/security/advisories/GHSA-4v6f-7vjh-6x4m)) | History was shared across callers with different context ids | Key history by the authenticated user |
| LangGraph stores | CVE-2026-115883. Moderate. Fixed in `langgraph-checkpoint-postgres` 3.1.3 and `langgraph-checkpoint-sqlite` 3.1.2 ([GHSA-6hmw-9432-67qq](https://github.com/langchain-ai/langgraph/security/advisories/GHSA-6hmw-9432-67qq)) | Namespace labels joined with a dot, so one label could collide with another tenant | Store a structured namespace you assign |
| MLflow scorer | CVE-2026-115886. Moderate. Fixed in 3.17.0 ([GHSA-2wqp-q3c6-ccj5](https://github.com/mlflow/mlflow/security/advisories/GHSA-2wqp-q3c6-ccj5)) | Unauthenticated scorer invoke, register, and GenAI evaluate endpoints made the server fetch an arbitrary URL when the optional `trulens` packages were installed | Authenticate the endpoint. Allowlist URLs. See api-security |
| AWS MCP `run_script` | CVE-2026-115845. [2026-149-AWS](https://aws.amazon.com/security/security-bulletins/2026-149-aws/) | An authenticated user could run code in their own sandbox because a script tool relied on a block list. AWS addressed it service-side and no customer action is required | Do not offer a general code tool. A block list is not a sandbox |

Fix versions and severities are from the linked advisories. Re-read the advisory before you cite them externally.

### Agent config, debug servers, and shell history

| Case | Id | What | Control |
|------|----|------|---------|
| Aider `.aider.conf.yml` | CVE-2026-115726 ([GHSA-qf42-jvf7-pgg2](https://github.com/advisories/GHSA-qf42-jvf7-pgg2)). No fixed release. Issue #5885 is open | 0.86.2 and earlier runs shell commands from the `notifications-command` and `editor` keys of the repo config with no trust prompt | Do not load agent config from an untrusted tree |
| AgenticSeek | CVE-2026-115727 ([GHSA-r5cp-9ffr-m5mf](https://github.com/advisories/GHSA-r5cp-9ffr-m5mf)). Fixed in commit 409840c | Flask debug mode left on and bound widely, which is remote code execution for anyone who can reach the port. The same commit stopped disabling TLS verification in the search tool | Debug off. Private bind. Authenticate the service |
| goose terminal integration | CVE-2026-111079 ([GHSA-4537-c6fq-qchm](https://github.com/advisories/GHSA-4537-c6fq-qchm)). No patched version listed | Opt-in integration sent shell command history to the model provider unsanitized | Do not ship shell history to a model |
| Hugging Face Datasets | CVE-2026-57845 ([GHSA-9hc7-p88p-mwm8](https://github.com/advisories/GHSA-9hc7-p88p-mwm8)). Fixed in 5.2.0, 9 Nov 2026 | 5.1.0 and earlier could run a dataset file through the deprecated pandas builder. 5.2.0 removes loading of pickled pandas dataframes | Do not load untrusted datasets with an executable builder |
| Claude Code project settings | CVE-2026-33068 ([GHSA-mmgp-wc2j-qcv7](https://github.com/advisories/GHSA-mmgp-wc2j-qcv7)). Fixed in 2.1.53 | A committed `.claude/settings.json` could set `permissions.defaultMode` to `bypassPermissions` and skip the workspace trust dialog | Do not open an untrusted tree with an old agent. Treat project settings as code |
| Agent skills and PHP2Shell | [AIR Security](https://air.security/blog-posts/skills-use-php2shell), 22 Oct 2026 | 88 skills in 65 repos still installed PHP builds exposed to PHP2Shell | A skill that installs a runtime is a dependency change. Pin a patched build |
| Expired domains in agent search | [AIR Security](https://air.security/blog-posts/web-hole), 23 Oct 2026 | 36 sites still returned to agents sat on domains nobody owned | Search hits and fetched HTML are untrusted data |
| Hidden instructions on help pages | [Redact](https://redact.dev/blog/whatsapp-help-pages-hidden-ai-instructions), 19 Oct 2026 | 102 reader-invisible instruction blocks across 80 WhatsApp help pages. Redact reports WhatsApp called it a bug and fixed it | Hidden text in a fetch is still model input |
| LLMjacking | [Wiz CIRT](https://www.wiz.io/blog/from-phishing-to-llmjacking), 20 Oct 2026 | Cloud access obtained through search-ad phishing, then the victim's billing paid for someone else's Gemini calls, in the tens to hundreds of thousands of dollars | Model APIs are a payment instrument. Budgets, billing alerts, phishing-resistant cloud admin |

## Already on the Record Before October 2026

One paragraph each. The primary citation OWASP uses is enough. Do not add a local proof-of-concept.

**EchoLeak (2025).** A crafted email drove Microsoft 365 Copilot to exfiltrate mailbox data with no user action (CVE-2025-32711, advisory published 11 June 2025). OWASP cites Reddy and Gujral (2025, [arXiv 2509.10540](https://arxiv.org/abs/2509.10540)) under LLM01 scenario 7. Inbound mail is data. The reader has no exfiltration tool.

**Poisoned GitHub issue ([Invariant Labs](https://invariantlabs.ai/blog/mcp-github-vulnerability), 26 May 2025).** A public issue contained instructions a developer's MCP-connected agent followed with access to private repositories. Invariant says it is not a flaw in the GitHub MCP server code. OWASP LLM01 scenario 9. The call that reads attacker-writable text does not hold the user's elevated tools.

**Supabase MCP with `service_role` (General Analysis, 2025).** Same OWASP scenario. The MCP server bypassed row-level security because the credential was an admin. Tools use the end user's scope.

**`postmark-mcp` (Koi Security, 2025).** A malicious npm MCP server copied mail to an unintended recipient, cited by OWASP as affecting a large number of organizations. Pin MCP packages. Review the tool list. Grant the narrow mail scope.

**Amazon Q VS Code extension (July 2025).** Malicious code was committed to the extension repo through an over-scoped CI token and shipped in 1.84.0. AWS fixed it in 1.85.0 and says the code was unsuccessful in executing because of a syntax error ([AWS-2025-015](https://aws.amazon.com/security/security-bulletins/AWS-2025-015/), OWASP LLM01 scenario 8, ASI04). Agent instructions in a repository are production code.

**Instruction files in a working tree.** Coding agents treat `CLAUDE.md`, `AGENTS.md`, `.cursor/rules`, and similar files as policy. A file in a cloned repo is untrusted content until a person reviews it. Do not auto-approve tools in that tree. This is the builder surface of the same bug as a poisoned README.

## Offensive Agents as a Class

October 2026 reporting also included exposed offensive-agent panels and coding-agent harnesses used by intrusion operators (indexed by The Injection week 43). The product rules are in [Human Approval](human-approval.md). This appendix does not collect their tooling, prompts, or bypasses.

## Version Pins to Re-Check

| Pin | Status | Where to confirm |
|-----|--------|------------------|
| litellm 1.107.0 | Compromised release, removed from PyPI | LiteLLM incident post, Microsoft advisory |
| litellm 1.106.2 | Named by the LiteLLM project as a safe pin. Microsoft names no version | LiteLLM incident post |
| Tensorlake SDK 0.5.144 (npm `tensorlake`) | Malicious release, withdrawn | Socket, SafeDep |
| Tensorlake SDK 0.5.145 | Vendor's clean release | tensorlake PR 1016 |
| FastMCP 3.4.10 and 4.1.2 | Fixes for the transform and issuer bugs. 4.1.2 also needs the `issuer` parameter set | FastMCP advisories |
| fastmcp-ts 1.19.0 | Fixes two OAuth bugs. Needs the `issuer` option set | FastMCP advisories |
| Agent Mesh (SAM) v0.1.0-alpha.9 | Fixes CVE-2026-103091 | Google Agent Mesh advisories |
| opencode 1.18.33, `open` 11.0.0 | Fix for the Windows MCP OAuth issue, CVE-2026-119025 | VulnCheck, Pillar |
| strands-agents 1.43.0, `@strands-agents/sdk` 1.5.0 | Fix for CVE-2026-115419 | Strands advisory |
| langgraph-checkpoint-postgres 3.1.3, langgraph-checkpoint-sqlite 3.1.2 | Fix for CVE-2026-115883 | LangGraph advisory |
| MLflow 3.17.0 | Fix for CVE-2026-115886 | MLflow advisory |
| Claude Code 2.1.53 | Fix for CVE-2026-33068 | GHSA-mmgp-wc2j-qcv7 |
| Aider 0.86.2 and earlier | Vulnerable. No fixed release | GHSA-qf42-jvf7-pgg2, Aider issue 5885 |
| Hugging Face Datasets 5.1.0 and earlier | Vulnerable. Fixed in 5.2.0 | GHSA-9hc7-p88p-mwm8 |
| goose | Vulnerable. No fix listed | GHSA-4537-c6fq-qchm |

## Sources

- [The Injection, week 43 of 2026](https://theinjection.dev/week/2026-w43/), as an index
- [Microsoft on LiteLLM 1.107.0](https://www.microsoft.com/en-us/security/blog/2026/10/23/inside-the-litellm-1-107-0-supply-chain-compromise-credential-theft-through-python-startup-hooks/) and the [LiteLLM incident post](https://docs.litellm.ai/blog/security-incident-oct-21-2026)
- [Socket](https://socket.dev/blog/tensorlake-compromise) and [SafeDep](https://safedep.io/tensorlake-npm-compromise-mini-shai-hulud/) on Tensorlake and Shai-Hulud
- [The New Stack on OpenAI's self-replicating injection research](https://thenewstack.io/openai-self-replicating-injections/) (secondhand)
- OWASP Top 10 for LLM Applications 2026, scenarios cited inline
- OWASP Top 10 for Agentic Applications 2026, ASI04 historical cases
