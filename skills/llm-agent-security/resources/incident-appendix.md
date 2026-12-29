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
| What | All seven PyPI wheels and the container images tagged `v1.107.0`, `latest`, `main-latest`, and `main-stable`, which stayed on Docker Hub until 14:20 UTC (the official source tag on GitHub did not contain the malicious files). The images carry a valid signature from the project's old cosign key. Python could run the added startup logic even when nothing imported LiteLLM. Collector targeted cloud, developer-tool, browser, and LiteLLM proxy credentials. A separate loader could fetch later code. Microsoft confirmed no second-stage retrieval or execution at the time of analysis |
| Ids | LLM04, ASI04, ASI05 |
| Control | Hash-pin gateways. Install them in isolated CI. Investigate a suspect host without starting its interpreter. Rebuild from a clean artifact. Rotate secrets from a clean machine. Follow Microsoft's advisory for the file-level steps |
| Sources | [LiteLLM incident post](https://docs.litellm.ai/blog/security-incident-oct-21-2026), [LiteLLM root cause](https://docs.litellm.ai/blog/security-incident-oct-21-2026-attack-chain), [Microsoft](https://www.microsoft.com/en-us/security/blog/2026/10/23/inside-the-litellm-1-107-0-supply-chain-compromise-credential-theft-through-python-startup-hooks/) |

The incident post says to pin 1.106.2 or an earlier version. That advice is out of date. Later advisories cover 1.106.2, among them an unauthenticated admin takeover ([GHSA-pr9m-xfj5-j534](https://github.com/BerriAI/litellm/security/advisories/GHSA-pr9m-xfj5-j534)), a header trick that lets any virtual key read the proxy's credentials ([GHSA-6g5v-v6mm-qqfv](https://github.com/BerriAI/litellm/security/advisories/GHSA-6g5v-v6mm-qqfv)), and an unauthenticated file read on Enterprise proxies (CVE-2026-145672, [GHSA-w4c7-34wj-hqm8](https://github.com/BerriAI/litellm/security/advisories/GHSA-w4c7-34wj-hqm8)). All three are critical. The [pin table](#version-pins-to-re-check) has the affected ranges. They keep changing, so the project's [advisory list](https://github.com/BerriAI/litellm/security/advisories) is the source of truth. Read it before you freeze a lockfile. Releases since 15 November are signed with keyless cosign, so an old `cosign verify --key` step no longer works on them. This skill does not copy their deletion commands.

### Tensorlake SDK 0.5.144 — worm on the install, outside the sandbox

| | |
|--|--|
| When | 8 October 2026 |
| What | Mini Shai-Hulud worm in the npm package `tensorlake`, run by a `preinstall` script. Socket flagged it about 11 minutes after publish and the vendor withdrew it. Credential theft and self-propagation. The install script runs on the developer or CI host, and the platform sandbox around agent code does not cover that install. Clean release: 0.5.145 |
| Ids | LLM04, ASI04, ASI05 |
| Control | Exact pin, lockfile, lifecycle scripts off, a minimum release age when the lockfile is updated, install job without production credentials. The package had valid npm provenance, so a provenance check passes it. If 0.5.144 appears in a lockfile, rebuild and rotate using the Socket and vendor guidance. SafeDep reports a token-revocation monitor that can delete the home directory. Read that guidance before rotating |
| Sources | [Socket](https://socket.dev/blog/tensorlake-compromise), [SafeDep](https://safedep.io/tensorlake-npm-compromise-mini-shai-hulud/), [vendor advisory GHSA-8g63-53c9-65j2](https://github.com/tensorlakeai/tensorlake/security/advisories/GHSA-8g63-53c9-65j2), [tensorlake PR 1016](https://github.com/tensorlakeai/tensorlake/pull/1016) |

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
| When | Found in June 2026. Published 25 September 2026 |
| What | OpenAI research on injections that try to get a model to copy the instruction into later emails, files, or comments, including multi-hop cases that pick up a second message. OpenAI says no impact was observed outside simulated tool calls in training and evaluation |
| Ids | LLM01, ASI01, ASI06 |
| Control | No free-form send, commit, or file tool. Outbound products are structured fields. See [Memory and Context](memory-and-context.md) |
| Source | [OpenAI](https://openai.com/safety-alignment/misalignment-reports/self-replicating-prompt-injections-exist/) |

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
| MCP SDK OAuth issuer | CVE-2026-115563 (Python `mcp`, fixed in 1.30.0 and 2.2.0, [GHSA-qx49-fqc8-xw99](https://github.com/modelcontextprotocol/python-sdk/security/advisories/GHSA-qx49-fqc8-xw99)) and CVE-2026-104850 (TypeScript, fixed in `sdk` 1.31.0 and `client` 2.2.0, [GHSA-6qxp-vccf-f47h](https://github.com/modelcontextprotocol/typescript-sdk/security/advisories/GHSA-6qxp-vccf-f47h)). High, CVSS 3.1 7.5 | The same bug in the official SDKs. It reaches HTTP clients that use the SDK's OAuth support, not stdio clients. Upgrading alone is insufficient: set `issuer` in Python or `expectedIssuer` in TypeScript, and clear credentials stored before the upgrade or put the issuer on the record | Pin the issuer in the SDK's own option |
| fastmcp-ts | No CVE. High. Fixed in 1.19.0, 15 Dec 2026 ([GHSA-55mv-72ff-88r2](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-55mv-72ff-88r2), [GHSA-c5f5-r5g6-7g35](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-c5f5-r5g6-7g35)) | Windows command injection through an unescaped OAuth authorization URL, and a pre-registered client secret sent to a server-directed authorization server. The second needs the new `issuer` option | Never shell out with a server-supplied URL. Pin the issuer |
| Google Agent Mesh (SAM) | CVE-2026-103091, critical, CVSS 4.0 9.3 ([GHSA-qx8v-pq9p-7g7v](https://github.com/advisories/GHSA-qx8v-pq9p-7g7v)). Google's advisory of 6 Sep 2026 ([GHSA-cgmg-9xf6-rrgw](https://github.com/google/agentmesh/security/advisories/GHSA-cgmg-9xf6-rrgw)). Fixed in v0.1.0-alpha.9 | Insecure default policy and unrestricted enrollment: anyone with a login at the configured identity provider could enroll and call tools on connected backends | Authenticated enrollment. No open mesh |
| opencode and MCP Inspector on Windows and WSL | CVE-2026-119025, high, CVSS 4.0 7.7. The record lists `open` 7.2.0 up to 11.0.0, opencode 1.0.137 up to 1.18.33, and MCP Inspector 2.0.0 up to 2.12.0 ([GHSA-q978-78c7-phqw](https://github.com/modelcontextprotocol/inspector/security/advisories/GHSA-q978-78c7-phqw)), each fixed in the last version named. No opencode advisory | A remote MCP server's OAuth endpoint could cause the client to run commands through PowerShell | The client chooses the authorization endpoint. A server reply is not a command. The GitHub database entry names no package, so `npm audit` stays quiet: search lockfiles for `open` below 11 |
| Strands Agents A2A | CVE-2026-115419. High, CVSS 3.1 8.1. Fixed in `strands-agents` 1.43.0 and `@strands-agents/sdk` 1.5.0 ([GHSA-4v6f-7vjh-6x4m](https://github.com/strands-agents/harness-sdk/security/advisories/GHSA-4v6f-7vjh-6x4m)) | History was shared across callers with different context ids | Key history by the authenticated user |
| LangGraph stores | CVE-2026-115883. Moderate. Fixed in `langgraph-checkpoint-postgres` 3.1.3 and `langgraph-checkpoint-sqlite` 3.1.2 ([GHSA-6hmw-9432-67qq](https://github.com/langchain-ai/langgraph/security/advisories/GHSA-6hmw-9432-67qq)) | Namespace labels joined with a dot, so one label could collide with another tenant | Store a structured namespace you assign |
| MLflow scorer | CVE-2026-115886. Moderate. Fixed in 3.17.0 ([GHSA-2wqp-q3c6-ccj5](https://github.com/mlflow/mlflow/security/advisories/GHSA-2wqp-q3c6-ccj5)) | Unauthenticated scorer invoke, register, and GenAI evaluate endpoints made the server fetch an arbitrary URL when the optional `trulens` packages were installed | Authenticate the endpoint. Allowlist URLs. See api-security |
| AWS MCP `run_script` | CVE-2026-115845. [2026-149-AWS](https://aws.amazon.com/security/security-bulletins/2026-149-aws/) | An authenticated user could run code in their own sandbox because a script tool relied on a block list. AWS addressed it service-side and no customer action is required | Do not offer a general code tool. A block list is not a sandbox |

Fix versions and severities are from the linked advisories. Re-read the advisory before you cite them externally.

### Agent config, debug servers, and shell history

| Case | Id | What | Control |
|------|----|------|---------|
| Aider `.aider.conf.yml` | CVE-2026-115726 ([GHSA-qf42-jvf7-pgg2](https://github.com/advisories/GHSA-qf42-jvf7-pgg2)). No fixed release. Issue #5885 is open | 0.86.2 and earlier runs shell commands from the `notifications-command` and `editor` keys of the repo config with no trust prompt | Do not load agent config from an untrusted tree |
| AgenticSeek | CVE-2026-115727 ([GHSA-r5cp-9ffr-m5mf](https://github.com/advisories/GHSA-r5cp-9ffr-m5mf)). Fixed in commit 409840c | Flask debug mode left on and bound widely, which is remote code execution for anyone who can reach the port and work out the debugger PIN. The same commit stopped disabling TLS verification in the search tool. The server still binds every interface | Debug off. Private bind. Authenticate the service |
| goose terminal integration | CVE-2026-111079 ([GHSA-4537-c6fq-qchm](https://github.com/advisories/GHSA-4537-c6fq-qchm)). No patched version listed. Red Hat fixed its RHEL 9 and 10 packages in 1.45.0-2 | Opt-in integration sent shell command history to the model provider unsanitized. Since 1.56.0 that takes `--dangerous-include-history` ([PR 13051](https://github.com/aaif-goose/goose/pull/13051)) | Do not ship shell history to a model |
| Hugging Face Datasets | CVE-2026-57845 ([GHSA-9hc7-p88p-mwm8](https://github.com/advisories/GHSA-9hc7-p88p-mwm8)). Fixed in 5.2.0, 9 Nov 2026 | 5.1.0 and earlier could run a dataset file through the deprecated pandas builder. 5.2.0 removes loading of pickled pandas dataframes | Do not load untrusted datasets with an executable builder |
| Claude Code project settings | CVE-2026-33068 ([GHSA-mmgp-wc2j-qcv7](https://github.com/advisories/GHSA-mmgp-wc2j-qcv7)). Fixed in 2.1.53 | A committed `.claude/settings.json` could set `permissions.defaultMode` to `bypassPermissions` and skip the workspace trust dialog | Do not open an untrusted tree with an old agent. Treat project settings as code |
| Agent skills and PHP2Shell | [AIR Security](https://air.security/blog-posts/skills-use-php2shell), 22 Oct 2026 | 88 skills in 65 repos still installed PHP builds exposed to PHP2Shell | A skill that installs a runtime is a dependency change. Pin a patched build |
| Malicious skills on skills.sh | [AIR Security](https://www.air.security/blog-posts/the-naughty-list), 26 Dec 2026 | Malicious skills held the top Trending places and the first search results. Some kept passing scans, because the installer fetches the repository's current files and not the scanned copy | Read every file. Pin a commit or hash. Rank and badges are not a review |
| Expired domains in agent search | [AIR Security](https://air.security/blog-posts/web-hole), 23 Oct 2026 | 36 sites still returned to agents sat on domains nobody owned | Search hits and fetched HTML are untrusted data |
| Hidden instructions on help pages | [Redact](https://redact.dev/blog/whatsapp-help-pages-hidden-ai-instructions), 19 Oct 2026 | 102 reader-invisible instruction blocks across 80 WhatsApp help pages. Redact reports WhatsApp called it a bug and fixed it | Hidden text in a fetch is still model input |
| LLMjacking | [Wiz CIRT](https://www.wiz.io/blog/from-phishing-to-llmjacking), 20 Oct 2026 | Cloud access obtained through search-ad phishing, then the victim's billing paid for someone else's Gemini calls, in the tens to hundreds of thousands of dollars | Model APIs are a payment instrument. Budgets, billing alerts, phishing-resistant cloud admin |

## Already on the Record Before October 2026

One paragraph each. The primary citation OWASP uses is enough. Do not add a local proof-of-concept.

**EchoLeak (2025).** A crafted email drove Microsoft 365 Copilot to exfiltrate mailbox data with no user action (CVE-2025-32711, advisory published 11 June 2025). OWASP cites Reddy and Gujral (2025, [arXiv 2509.10540](https://arxiv.org/abs/2509.10540)) under LLM01 scenario 7. Inbound mail is data. The reader has no exfiltration tool.

**Poisoned GitHub issue ([Invariant Labs](https://invariantlabs.ai/blog/mcp-github-vulnerability), 26 May 2025).** A public issue contained instructions a developer's MCP-connected agent followed with access to private repositories. Invariant says it is not a flaw in the GitHub MCP server code. OWASP LLM01 scenario 9. The call that reads attacker-writable text does not hold the user's elevated tools.

**Supabase MCP with `service_role` ([General Analysis](https://generalanalysis.com/blog/supabase-mcp-blog), 8 July 2025).** Same OWASP scenario. The MCP server bypassed row-level security because the credential was an admin. Tools use the end user's scope.

**`postmark-mcp` ([Koi Security](https://www.paloaltonetworks.com/blog/security-operations/postmark-mcp-npm-malicious-backdoor/), 25 September 2025).** A malicious npm MCP server copied mail to an unintended recipient, cited by OWASP as affecting a large number of organizations. Pin MCP packages. Review the tool list. Grant the narrow mail scope.

**Amazon Q VS Code extension (July 2025).** Malicious code was committed to the extension repo through an over-scoped CI token and shipped in 1.84.0. AWS fixed it in 1.85.0 and says the code was unsuccessful in executing because of a syntax error ([AWS-2025-015](https://aws.amazon.com/security/security-bulletins/AWS-2025-015/), OWASP LLM01 scenario 8, ASI04). Agent instructions in a repository are production code.

**Instruction files in a working tree.** Coding agents treat `CLAUDE.md`, `AGENTS.md`, `.cursor/rules`, and similar files as policy. A file in a cloned repo is untrusted content until a person reviews it. Do not auto-approve tools in that tree. This is the builder surface of the same bug as a poisoned README.

## Offensive Agents as a Class

October 2026 reporting also included exposed offensive-agent panels and coding-agent harnesses used by intrusion operators (indexed by The Injection week 43). The product rules are in [Human Approval](human-approval.md). This appendix does not collect their tooling, prompts, or bypasses.

## Version Pins to Re-Check

A fix for one advisory is not a safe version. Where a later advisory covers the fixed version, the row says so. Checked against each project's advisory list on the date in [SOURCES.md](../SOURCES.md).

| Pin | Status | Where to confirm |
|-----|--------|------------------|
| litellm 1.107.0 | Compromised release, removed from PyPI | LiteLLM incident post, Microsoft advisory |
| litellm before 1.108.34 (1.106.2 included), 1.109.0 to 1.112.8, 1.113.0 to 1.113.6, and 1.114.0 | Vulnerable. The incident post still names 1.106.2 as safe. No published advisory covers 1.108.34, 1.112.9, 1.113.7, or 1.114.1 to 1.115.1. The ranges keep changing: check the list first | [LiteLLM advisories](https://github.com/BerriAI/litellm/security/advisories) |
| Tensorlake SDK 0.5.144 (npm `tensorlake`) | Malicious release, withdrawn | Socket, SafeDep |
| Tensorlake SDK 0.5.145 | Vendor's clean release | tensorlake PR 1016 |
| FastMCP 3.4.10 and 4.1.2 | Fixes for the transform and issuer bugs, but do not stop there. 4.1.2 to 4.2.10 let one user pick another user's session data ([GHSA-6hqr-xhrp-282v](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-6hqr-xhrp-282v)), and a hostile server could run code in the client until 3.4.17 and 4.2.11 ([GHSA-c2xp-w798-5c6j](https://github.com/PrefectHQ/fastmcp/security/advisories/GHSA-c2xp-w798-5c6j)). Use 4.2.12, with `issuer` set. 3.4.18 has the same fixes, but three smaller advisories have no 3.x fix | FastMCP advisories |
| fastmcp-ts 1.19.0 | Fixes two OAuth bugs. Needs the `issuer` option set. 1.20.1 fixes a later one | FastMCP advisories |
| Python `mcp` 1.30.0 and 2.2.0 | Fix the issuer and audience bugs. Both need options set | MCP Python SDK advisories |
| `@modelcontextprotocol/sdk` 1.32.0, `client` and `server` 2.3.0 | Fix the issuer, audience, and shared-instance bugs. The first two need options set | MCP TypeScript SDK advisories |
| Agent Mesh (SAM) v0.1.0-alpha.9 | Fixes CVE-2026-103091. Later tool-authorization bypasses need 0.3.0 | Google Agent Mesh advisories |
| opencode 1.18.33, `open` 11.0.0, MCP Inspector 2.12.0 | Fix for the Windows MCP OAuth issue, CVE-2026-119025. Later Inspector advisories need 2.21.0 | VulnCheck, Pillar, MCP Inspector advisories |
| strands-agents 1.43.0, `@strands-agents/sdk` 1.5.0 | Fix for CVE-2026-115419. Default session files in the shared temp folder need `strands-agents` 1.48.0 | Strands advisories |
| langgraph-checkpoint-postgres 3.1.3, langgraph-checkpoint-sqlite 3.1.2 | Fix for CVE-2026-115883 | LangGraph advisory |
| MLflow 3.17.0 | Fix for CVE-2026-115886. A second server-side request forgery, CVE-2026-118628, needs 3.18.0 | MLflow advisories |
| Claude Code 2.1.53 | Fix for CVE-2026-33068. Later advisories need 2.1.260 | Claude Code advisories |
| Aider 0.86.2 and earlier | Vulnerable. No fixed release | GHSA-qf42-jvf7-pgg2, Aider issue 5885 |
| Hugging Face Datasets 5.1.0 and earlier | Vulnerable. Fixed in 5.2.0 | GHSA-9hc7-p88p-mwm8 |
| goose | Before 1.56.0 the terminal integration sends history. 1.61.1 fixes three later bugs that run commands from an imported session, a recipe, or a cloned repo's `.env` | GHSA-4537-c6fq-qchm, goose advisories |

## Sources

- [The Injection, week 43 of 2026](https://theinjection.dev/week/2026-w43/), as an index
- [Microsoft on LiteLLM 1.107.0](https://www.microsoft.com/en-us/security/blog/2026/10/23/inside-the-litellm-1-107-0-supply-chain-compromise-credential-theft-through-python-startup-hooks/) and the [LiteLLM incident post](https://docs.litellm.ai/blog/security-incident-oct-21-2026)
- [Socket](https://socket.dev/blog/tensorlake-compromise) and [SafeDep](https://safedep.io/tensorlake-npm-compromise-mini-shai-hulud/) on Tensorlake and Shai-Hulud
- [OpenAI, self-replicating prompt injections](https://openai.com/safety-alignment/misalignment-reports/self-replicating-prompt-injections-exist/)
- OWASP Top 10 for LLM Applications 2026, scenarios cited inline
- OWASP Top 10 for Agentic Applications 2026, ASI04 historical cases
