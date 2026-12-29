# Supply Chain

> OWASP LLM04:2026 (Supply Chain), LLM05:2026 (Data and Model Poisoning), ASI04 (Agentic Supply Chain Vulnerabilities)

## Contents

- [Pin, Hash, and Isolate the Install](#pin-hash-and-isolate-the-install)
- [Install-Time Execution](#install-time-execution)
- [A Skill or a Prompt That Says "Install This"](#a-skill-or-a-prompt-that-says-install-this)
- [Repo-Local Agent Config Is Code](#repo-local-agent-config-is-code)
- [Models, Datasets, and Gateways](#models-datasets-and-gateways)
- [Secrets the Collector Would Have Wanted](#secrets-the-collector-would-have-wanted)
- [CI Installs the Agent SDK](#ci-installs-the-agent-sdk)
- [The Gateway Is Its Own Host](#the-gateway-is-its-own-host)
- [A Bad Pin Is Already in the Tree](#a-bad-pin-is-already-in-the-tree)
- [Kill Switch](#kill-switch)
- [Review Checklist](#review-checklist)
- [Sources](#sources)

LLM04:2026 covers training data, models, adapters, conversion pipelines, and the platforms you deploy through. ASI04 covers the agentic extras: tools, plugins, MCP servers, agent cards, prompts loaded at runtime, and registries. Those components are often chosen while the agent is running, not only at build time.

A sandbox around model-written code does not cover the install that fetched the SDK. The install script runs as the user or the CI job that started it, on a machine that often holds cloud keys and AI tokens. That is the October 2026 pattern.

## Pin, Hash, and Isolate the Install

FAIL: a floating agent SDK, installed on a laptop that already has cloud credentials.

```json
{
  "dependencies": {
    "@example/agent-sdk": "latest"
  }
}
```

PASS: an exact version, a lockfile, and a hash recorded in CI.

```json
{
  "dependencies": {
    "@example/agent-sdk": "1.4.2"
  }
}
```

The PASS is incomplete without CI. The install runs in a job whose credentials can publish that one service, not in a developer environment that also holds personal cloud keys and browser sessions. Turn package lifecycle scripts off unless a specific package has a reviewed reason to run them. Prefer an image digest over a mutable tag (Microsoft's LiteLLM guidance, 23 October 2026).

Admit packages through an internal mirror after review. Re-check hashes at deploy, not only on the day someone first added the dependency (ASI04 mitigations 2, 6, and 7).

A valid signature or provenance record says which pipeline built the artifact. It does not say the source was clean. In both cases below the attacker used the project's own release pipeline: the LiteLLM 1.107.0 images carry a valid cosign signature, and `tensorlake@0.5.144` had valid npm provenance. Waiting would have worked. Both bad packages were pulled in under two hours, so refuse releases younger than a week when you add or update a dependency: `min-release-age=7` in `.npmrc` (npm 11.10 or later), or `exclude-newer = "7 days"` for uv. Both act when versions are chosen. Neither protects an install from a lockfile that already names a young version. Exempt a package when you need its security fix the same day.

## Install-Time Execution

Two October 2026 cases are the spec for this section. Full entries are in the [incident appendix](incident-appendix.md).

**LiteLLM 1.107.0** (published 21 October 2026). The LiteLLM project's own incident post and Microsoft's 23 October analysis agree: all seven PyPI wheels and the container images (tags `v1.107.0`, `latest`, `main-latest`, and `main-stable`) shipped a credential collector that Python could run during interpreter startup, even when the application never imported LiteLLM. Removing the package directory could leave the startup files in place. Microsoft's guidance: find every copy, including caches and mirrors; do not start the affected interpreter to investigate; rebuild from verified artifacts; rotate secrets from a clean machine, including model-provider keys and the proxy's stored credentials. Do not follow the incident post's advice to pin 1.106.2. Later critical advisories cover it and many releases after it. The [incident appendix](incident-appendix.md) has the ranges, and the project's [advisory list](https://github.com/BerriAI/litellm/security/advisories) is the source of truth. The durable control for everyone else is the pin and the isolated install, not a one-time file deletion copied out of the advisory.

**Tensorlake SDK 0.5.144** (8 October 2026). Socket and SafeDep: `tensorlake@0.5.144` on npm ran a Mini Shai-Hulud worm from a `preinstall` script. Socket flagged it about 11 minutes after publish, and the vendor withdrew it. A `preinstall` script runs on the developer machine or the build server, outside any platform sandbox for agent code. Teams that isolate generated code can still install the SDK with deployment credentials. Check lockfiles if a range could have resolved to 0.5.144, and check the `tensorlake-native-*` packages at 0.5.144 too. The vendor's clean release is 0.5.145. SafeDep warns that a token-revocation monitor can delete the home directory, so read the write-ups and rebuild before you revoke and restore secrets. This skill does not restate removal commands.

## A Skill or a Prompt That Says "Install This"

AIR Security, reported 22 October 2026, found 88 agent skills across 65 repositories that still installed PHP builds exposed to PHP2Shell (fixed by PHP the day before). An agent that follows the skill will recreate a known defect in a new project.

Review a skill, a `CLAUDE.md`, or an MCP README that tells an agent to install a runtime the same way you review a Dockerfile. The instruction is a dependency change. Pin a patched version in a lockfile. Do not let a fetched document add packages.

Review the skill itself the same way, every bundled file and not only `SKILL.md`. Search rank, install counts, and scanner badges are not a review. In December 2026 malicious skills held the top places on skills.sh, some with passing scans: the listing showed the scanned copy, and the installer fetched whatever the repository held that minute ([AIR Security](https://www.air.security/blog-posts/the-naughty-list), 26 December 2026). Pin the commit or content hash you read, and read the diff before an update (OWASP AI Agent Security cheat sheet, Third-Party Agent Skills).

This repository's own rule is the strict version: skills are Markdown, plus optional scripts that use only Node built-ins, with no install script and no package. Keep to that. A skill that needs a tool should tell the human to install a pinned version, and the human runs that install in CI.

## Repo-Local Agent Config Is Code

Aider 0.86.2 and earlier runs shell commands taken from the `notifications-command` and `editor` keys of a repository's auto-loaded `.aider.conf.yml` with no trust prompt (CVE-2026-115726, [GHSA-qf42-jvf7-pgg2](https://github.com/advisories/GHSA-qf42-jvf7-pgg2), 23 October 2026). The upstream issue (#5885) is still open and PyPI shows no release after 0.86.2.

```tsx
// FAIL — cloning is enough to run whatever the repo's agent config says
await execFile('aider', ['--yes', repoPath])

// PASS — untrusted trees are read with tools that do not load agent config
await reviewWithAgentDisabled(repoPath)
```

Opening an untrusted repository is a trust decision on the builder surface. Instruction files and tool config in that tree (`.aider.conf.yml`, `.cursor/rules`, `.mcp.json`, `CLAUDE.md`, `AGENTS.md`) are untrusted content until a person reviews them. Do not auto-approve an agent in a freshly cloned tree.

Claude Code has the control and its limit. An interactive session shows the workspace trust dialog for a folder you have not trusted, and servers in a project's `.mcp.json` have their own approval prompt. A `-p` session shows neither prompt: it runs the hooks in the project's `.claude/settings.json` and connects its `.mcp.json` servers, even in a folder nobody has trusted. Start a headless or CI run on an untrusted checkout with `--setting-sources user`, which reads neither file, and put it in a sandbox, because the model still reads the repository. `--bare` is not enough: the project's `env` block and helper commands still apply. Before 2.1.53 a committed `.claude/settings.json` could set `permissions.defaultMode` to `bypassPermissions` and skip the trust dialog (CVE-2026-33068, [GHSA-mmgp-wc2j-qcv7](https://github.com/advisories/GHSA-mmgp-wc2j-qcv7)). Project settings that approve MCP servers, such as `enableAllProjectMcpServers`, do not belong in a tree you did not write.

Git is part of the same surface. Coding agents run `git status`, `git diff`, and `git log` on their own, and Git reads repo config that can name programs to run (`core.fsmonitor`, `diff.external`, textconv and filter drivers, `core.pager`, hooks). The OWASP AI Agent Security cheat sheet says to run Git in an untrusted workspace inside the agent's sandbox, not to auto-approve any Git command as read-only, and to require approval before agent file tools write under `.git/` or to a `HEAD`, `config`, or `hooks/` anywhere else. A bare repository nested in the workspace keeps its config outside `.git/`, and `git status` inside it runs the program that config names.

The historical cousin is the July 2025 Amazon Q VS Code extension case, cited in OWASP LLM01 scenario 8 and ASI04. Malicious code was committed to the extension repository through an over-scoped GitHub token in the build configuration, and shipped in 1.84.0. AWS's bulletin ([AWS-2025-015](https://aws.amazon.com/security/security-bulletins/AWS-2025-015/)) says it was unsuccessful in executing because of a syntax error, and fixed it in 1.85.0. The lesson that remains: agent instructions in a repo are production code, and the token that can merge them is a supply-chain credential. Review them. Scope CI tokens. Sign extension releases.

## Models, Datasets, and Gateways

| Artifact | Control |
|----------|---------|
| Model weights and adapters | Pin the digest. A swapped model is LLM04. Do not load weights from a URL the model chose |
| Datasets | Hugging Face Datasets 5.1.0 and earlier could execute a dataset file through the deprecated pandas builder (CVE-2026-57845, [GHSA-9hc7-p88p-mwm8](https://github.com/advisories/GHSA-9hc7-p88p-mwm8)). Version 5.2.0 (9 November 2026) removes loading of pickled pandas dataframes. Do not load untrusted datasets with a builder that runs file contents |
| RAG plugins and remote prompt templates | A template fetched at runtime is ASI04. Vendor the prompt in your repo and review the diff |
| LLM gateway | A gateway sees prompts and can shape tool calls. Pin it. The LiteLLM case is why the gateway host is a privileged host |
| Agent HTTP server | AgenticSeek shipped with Flask debug mode on and the server bound widely (CVE-2026-115727, [GHSA-r5cp-9ffr-m5mf](https://github.com/advisories/GHSA-r5cp-9ffr-m5mf), fixed in commit 409840c, which also stopped disabling TLS verification in its search tool). The fixed version still listens on every interface. Debug off. Bind a private interface. Authenticate every action |

Poisoned training data is LLM05. If you fine-tune, the training set is a supply-chain artifact: provenance, access control, and a record of what went in. Application memory poisoning is [Memory and Context](memory-and-context.md).

## Secrets the Collector Would Have Wanted

Microsoft's LiteLLM analysis is explicit about scope: a developer machine and a CI runner contain cloud credentials, source-control tokens, AI-tool sessions, SSH material, and the environment of other processes. An agent SDK install inherits that pile.

Give the install job a short-lived token that can read the one registry and write the one artifact. Production database URLs and personal AI sessions stay off that job. Outbound network from the install is an allowlist. Microsoft lists unrestricted outbound HTTP from developer and build hosts as part of the exposure.

If a host did run LiteLLM 1.107.0 or Tensorlake SDK 0.5.144, follow the vendor and Microsoft advisories. Rotate from a clean machine. Do not "check whether it is infected" by starting Python or the package manager inside the suspect environment.

## CI Installs the Agent SDK

The job identity can read the registry and write one artifact. It cannot read production secrets, and it cannot reach the internet except the registry and the artifact store.

```yaml
# .github/workflows/agent-sdk.yml
on: pull_request
jobs:
  install:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
      - run: npm ci --ignore-scripts
      - run: npm rebuild some-reviewed-package --ignore-scripts=false
```

`--ignore-scripts` is the default for this repo's CI when an agent SDK is present. `npm rebuild` is the exception, for one package whose script you have read. Without `--ignore-scripts=false`, the `.npmrc` below makes it skip the script and still exit 0. npm 12 also blocks any script the root `package.json` does not approve, again with exit 0: run `npm install-scripts approve some-reviewed-package` once and commit the pinned `allowScripts` entry it writes. A postinstall you have not read is the Tensorlake failure mode: the script runs as the CI user, outside any sandbox you later place around model output.

```ini
# .npmrc
ignore-scripts=true
min-release-age=7
```

`min-release-age` does nothing for the `npm ci` job above. `npm ci`, and `npm install` with a lockfile, take the locked version whatever its age. The setting works where lockfiles are created or updated. In review, check the publish date of every new lockfile entry (`npm view <package> time`).

Python installs get the same split. A lockfile with hashes, a fresh virtualenv in CI, and no reuse of a developer machine's site-packages. LiteLLM 1.107.0 ran from those site-packages at interpreter startup. A venv created on a laptop that already executed the bad wheel is not a clean environment.

## The Gateway Is Its Own Host

An LLM proxy holds every tenant's provider keys. That process does not share a filesystem with the application that runs model-written tools, and it does not share a filesystem with a developer laptop.

```
CI (pinned digest)  →  gateway image
application hosts   →  call the gateway over TLS
developer laptops   →  no gateway wheel, no production provider keys
```

If the gateway dependency is compromised the way LiteLLM 1.107.0 was, the blast radius is the gateway host and the keys on it. Application hosts that only have a URL and a short-lived client credential are a different incident. Put the gateway in its own network segment with an outbound allowlist to the model providers you actually use.

## A Bad Pin Is Already in the Tree

Search lockfiles for the versions in the [incident appendix](incident-appendix.md) before you add features on top of them. Finding `litellm==1.107.0` or Tensorlake SDK `0.5.144` means you stop and follow the vendor advisory from a clean machine. Starting Python, `pip`, or `npm` inside that tree to "see if it imports" is how the startup hook runs.

After the rebuild, rotate the credentials that host could read. Assume AI-tool sessions and cloud keys on a developer machine were part of that set, because that is the set Microsoft's LiteLLM analysis describes. Do not paste the advisory's file list into a runbook in the application repo. Link the advisory.

## Kill Switch

ASI04 mitigation 8: be able to disable a tool, a prompt, or a remote agent connection across deployments when a pin turns out to be bad. In practice that is a config flag the broker reads, defaulting to off for any server not on the list, plus a lockfile bump. It is not a prompt that says "stop using the compromised tool."

## Review Checklist

- [ ] AI SDK, MCP server, model, and dataset versions are exact and hashed
- [ ] Lifecycle scripts are off, or the one exception is reviewed
- [ ] Lockfile updates refuse releases younger than a set age, and review checks the age of new lockfile entries
- [ ] A valid signature is not treated as a review
- [ ] The install does not run on a host that holds production or personal AI credentials
- [ ] Image tags are digests
- [ ] A cloned repo cannot run agent config or connect MCP servers by itself
- [ ] Headless agent runs (`claude -p`) on an untrusted checkout run in a sandbox with `--setting-sources user`, since they skip the trust and MCP prompts
- [ ] Skills are read in full and pinned to a commit or hash. Skills and instruction files that install runtimes are reviewed as dependency changes
- [ ] Untrusted datasets are not loaded by a builder that executes file contents
- [ ] Agent servers are not in debug mode and are not open to the world
- [ ] There is a way to disable a bad tool pin without editing a prompt
- [ ] Incident response for a known-bad version follows the vendor advisory from a clean machine

## Sources

- OWASP Top 10 for LLM Applications 2026, LLM04:2026 Supply Chain, LLM05:2026 Data and Model Poisoning
- OWASP Top 10 for Agentic Applications 2026, ASI04
- [Microsoft, LiteLLM 1.107.0](https://www.microsoft.com/en-us/security/blog/2026/10/23/inside-the-litellm-1-107-0-supply-chain-compromise-credential-theft-through-python-startup-hooks/), 23 October 2026
- [LiteLLM, security incident, 21 October 2026](https://docs.litellm.ai/blog/security-incident-oct-21-2026) and [LiteLLM advisories](https://github.com/BerriAI/litellm/security/advisories)
- [Socket, Tensorlake compromise](https://socket.dev/blog/tensorlake-compromise) and [SafeDep](https://safedep.io/tensorlake-npm-compromise-mini-shai-hulud/), 8 October 2026, and the vendor's [GHSA-8g63-53c9-65j2](https://github.com/tensorlakeai/tensorlake/security/advisories/GHSA-8g63-53c9-65j2)
- npm [`min-release-age`, `allow-scripts`, `ignore-scripts`](https://docs.npmjs.com/cli/v12/using-npm/config) and uv [`exclude-newer`](https://docs.astral.sh/uv/reference/settings/#exclude-newer)
- AIR Security, [The Naughty List](https://www.air.security/blog-posts/the-naughty-list), 26 December 2026
- [Claude Code security](https://code.claude.com/docs/en/security) and [permissions](https://code.claude.com/docs/en/permissions)
- OWASP AI Agent Security Cheat Sheet, Running Git in Repository-Controlled Workspaces, Third-Party Agent Skills
- [GHSA-qf42-jvf7-pgg2](https://github.com/advisories/GHSA-qf42-jvf7-pgg2) (Aider), [GHSA-r5cp-9ffr-m5mf](https://github.com/advisories/GHSA-r5cp-9ffr-m5mf) (AgenticSeek), [GHSA-9hc7-p88p-mwm8](https://github.com/advisories/GHSA-9hc7-p88p-mwm8) (Datasets)
- OWASP LLM01 scenario 8 and [AWS-2025-015](https://aws.amazon.com/security/security-bulletins/AWS-2025-015/) (Amazon Q VS Code extension, July 2025)
