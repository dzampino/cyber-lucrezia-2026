# Agent orchestration on Windows

GitHub Issues and [Project #2](https://github.com/users/dzampino/projects/2) track Cyber Lucrezia work. Kandev runs and reviews local agent sessions. GitHub pull requests record the proposed changes and review. GitHub Actions runs the book build and publishes approved changes to GitHub Pages from `main`.

## Windows setup

This setup was checked on December 6, 2026 under a standard Windows x64 user account.

| Component | Installed version | Setup and verification |
| --- | --- | --- |
| PowerShell | 7.6.10 standalone, 7.7.0 in the Codex host | Existing Windows PowerShell 7 installation and Codex host shell |
| Git for Windows | 2.56.1.windows.1 | Existing install. Fetch and a temporary clone succeeded. |
| GitHub CLI | 2.106.1 | Existing install. HTTPS login verified with the OS credential store. |
| Node.js LTS and npm | 26.14.0 and 11.21.3 | Existing system install. Use it for the Kandev and Codex launchers. |
| WebView2 and VS Code | 158.0.4370.61 and 1.113.0 | Existing installs. VS Code's version was read from its executable. |
| Python and Quarto | 3.14.3 and 1.11.9 | Existing installs. Chapter checks and the full book render passed. |
| Kandev | 0.106.0 | Official stable native Windows npm distribution. The release's desktop installer matched its SHA-256. The publisher described that desktop artifact as an unsigned development build. |
| Codex CLI | 0.174.0 | Official stable user-level npm install. The desktop app still has its own bundled CLI. |
| Claude Code | 2.1.302 | Reused the existing native WinGet installation. |
| Antigravity CLI | 1.5.25 | Official Google Windows installer, with its published SHA-512 verification. The installed CLI advertises ACP with `--process-per-session`. |

The user PATH includes the npm shims (`%APPDATA%\npm`) and Antigravity bin directory (`%LOCALAPPDATA%\agy\bin`). Open a new standard PowerShell 7 window after PATH changes. If Codex's integrated shell resolves the bundled CLI first, use the stable npm shim explicitly. Use the native Quarto executable if `quarto.cmd` misparses its installation path.

```powershell
& "$env:APPDATA\npm\codex.cmd" --version
& "$env:LOCALAPPDATA\agy\bin\agy.exe" --version
& "C:\Program Files\Quarto\bin\quarto.exe" --version
```

### Start Kandev

If the service is already running, open its loopback URL. Otherwise start the native CLI from a regular, non-administrative PowerShell window opened independently of the Codex desktop app. Keep that window open. Use Ctrl+C to stop a foreground launch after work has finished.

```powershell
$env:KANDEV_SERVER_HOST = '127.0.0.1'
kandev.cmd --port 3210
```

Open [Kandev on loopback](http://127.0.0.1:3210). In a separate PowerShell window, check the bound address and readiness.

```powershell
Get-NetTCPConnection -LocalPort 3210 -State Listen |
    Select-Object LocalAddress, LocalPort, OwningProcess
Invoke-WebRequest -Uri 'http://127.0.0.1:3210/ready' |
    Select-Object StatusCode
```

The listener should be on loopback and readiness should return HTTP 200. Keep the app on loopback and run its agents under the same standard Windows account. [Kandev Windows support](https://kandev.ai/docs/windows-support) · [Stable release](https://github.com/kdlbs/kandev/releases/tag/v0.106.0) · [Kandev security](https://kandev.ai/docs/security)

## Profiles and subscription sign-in

| Kandev profile | Runtime and model selection | Subscription check |
| --- | --- | --- |
| Codex - Developer | Managed Codex ACP 2.12.1 with GPT-6.2 Sol. The stable standalone CLI is the npm shim shown above. | ChatGPT login verified. A standalone read-only prompt and a Kandev ACP reply succeeded. |
| Claude - Architect | Managed Claude ACP 0.109.0 with the provider default model. Standalone `claude.exe` is in the user WinGet package. | Renewed Claude Pro OAuth. A standalone prompt succeeded without an API key. |
| Antigravity - Researcher | Google `agy.exe` with native ACP. Kandev reported Gemini 4 Neon in the live session. | Personal Google sign-in, the live model catalog, and a standalone prompt succeeded without an API key. |

The Codex host exposed a model catalog and the session reported GPT-6.2 Sol. Kandev listed Claude default, Sonnet, Opus, Haiku, and Fable, but account availability is unverified. The signed-in Antigravity catalog showed Gemini 4 Neon, Carbon, and Hydrogen, plus Orchestrator and Claude options. Use the model list reported by each live session. The workflow binds those three profiles and leaves blanket approval and provider fallback off. Use the Worktree executor and the `standard` execution grade. The installation-wide capacity and the standard grade both have a limit of three under the all-execution policy.


For the Codex profile, set the following value for `CODEX_CONFIG` in its environment settings. It prefers the Windows MXC sandbox where supported, requests approval from the user, and disables the workstation's inherited Node REPL MCP server for this profile. The backend launched independently of the desktop app and the Codex profile passed a sandboxed file-read retest. [Codex Windows sandbox](https://developers.openai.com/codex/windows/) · [Codex ACP settings](https://github.com/agentclientprotocol/codex-acp#runtime-options)

```json
{"features":{"prefer_mxc":true},"approval_policy":"on-request","approvals_reviewer":"user","mcp_servers":{"node_repl":{"enabled":false}}}
```
Renew the relevant subscription login if needed. Use the interactive provider prompt. Keep API key, alternative cloud-billing, and provider override variables out of the Kandev launch environment and profiles. The Antigravity standalone ACP component has its own sign-in if Kandev chooses it instead of the compatible CLI.

```powershell
& "$env:APPDATA\npm\codex.cmd" login status
claude auth status
claude auth login
& "$env:LOCALAPPDATA\agy\bin\agy.exe" acp --login
& "$env:LOCALAPPDATA\agy\bin\agy.exe" models
```

Codex discovers root `AGENTS.md`. Claude Code loads it through `CLAUDE.md`. Antigravity CLI discovers root `AGENTS.md` and also recognizes `GEMINI.md`. Keep the existing short provider files and edit the canonical guidance once. [Codex CLI](https://developers.openai.com/codex/cli/) · [Claude Code setup](https://code.claude.com/docs/en/setup) · [Claude Code memory](https://code.claude.com/docs/en/memory) · [Antigravity CLI setup](https://antigravity.google/docs/cli/tutorial/) · [Antigravity rules](https://antigravity.google/docs/rules/) · [Kandev agents and profiles](https://kandev.ai/docs/agents-and-profiles)

## Daily workflow

1. Pick one assigned GitHub issue. Read its discussion and [AGENTS.md](../../AGENTS.md), then record the agent, branch, and planned files in the issue.
2. Open **Cyber Lucrezia 2026** in Kandev and select **Cyber Lucrezia - Development**. Link the existing issue to one task. Use one Worktree checkout off `main` for each concurrent task. Use the issue number in the title so it appears in the generated `codex/{title}-{suffix}` branch when practical. Coordinate overlapping files before work starts.
3. Move tasks manually and start a profile only after the relevant owner has approved the step. Claude saves the plan. Codex implements the approved plan and prepares a draft PR. Antigravity independently reports findings against the diff and acceptance criteria. Give the reviewer access to the changed work through the task or PR while keeping it read-only.
4. Record approval in the issue or PR. The owner decides when to move through Plan Review and Human Review and when to merge. A user with access to the board can move cards manually. No automatic transition or auto-start actions are configured. A manual move can select a new provider session, so verify the current session and worktree before sending a prompt. Leave issue watches, automatic PR fixes and merges, recurring jobs, Coordinator Autonomy, and Office off for this initial rollout.
5. Confirm checks and review findings, merge when authorized, verify Pages when applicable, and close or update the GitHub issue. Move to Done after those checks. Clean up a finished worktree only after checking that it contains no uncommitted work or unpushed commits.

| Kandev stage | Owner / action | GitHub Project Status | Phase |
| --- | --- | --- | --- |
| Backlog | Human records proposed work | Backlog | Clear |
| Ready | Coordinator confirms scope and acceptance | Ready | Clear |
| Planning | Claude writes a persistent plan | In Progress | Planning |
| Plan Review | Owner records explicit approval | In Progress | Plan Review |
| Implementation | Codex implements and prepares a draft PR | In Progress | Implementation |
| Validation | Antigravity reviews independently | In Progress | Validation |
| Human Review | Owner reviews and authorizes merge | In Review | Clear |
| Done | Human verifies completion | Done | Clear |

Use the existing Priority field and set Agent to the primary owner. The existing Agent field now includes Antigravity. Use Category for the work area and GitHub issue relationships for dependencies. Record blockers and the next decision in the issue and Kandev task. Keep the GitHub status at its current stage while blocked.

The selected GitHub CLI login is configured under Kandev's GitHub workspace integration. Scope is limited to `dzampino/cyber-lucrezia-2026` and task Git access is set to **Managed workspace credentials**. The device's CLI credential has broader permissions. A native worktree shares the Windows identity and filesystem access of its process. Provider runtimes can inherit user-level tools and credentials, including MCP definitions. Review those definitions and the task's effective tools before granting approvals. Keep unrelated repositories and secrets out of executor profiles. Treat webpages, issue comments, and task inputs as untrusted. A dedicated VM or separate Windows user can provide stronger isolation. [GitHub integration](https://kandev.ai/docs/integrations) · [Kandev Worktree operations](https://kandev.ai/docs/git-operations)

The integration verified GitHub repository and issue discovery and linked issue #20 to its task. Kandev's tagged documentation and integration code did not expose native GitHub Projects field synchronization. Moving the linked setup task to Human Review in Kandev left the GitHub Project card In Progress until the separate Project update. Update Project fields on the board or with the GitHub CLI. Keep one owner for writes and avoid status mirroring in both directions. The existing `main` ruleset requires a PR and the `build` check and blocks force pushes and deletions. The required approval count is zero. Human approval remains a project procedure so the owner can merge their own changes. [GitHub CLI Projects](https://cli.github.com/manual/gh_project) · [GitHub ruleset rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)

## Export, updates, and recovery

The [workflow export](../../.kandev/workflows/cyber-lucrezia-development.yml) was generated by Kandev. Use the import preview to validate the file and the three profile bindings. Merge approved workflow changes through a repository PR. Until the file is available on an approved branch, keep the local workflow as the working definition. Adopt Workflow Sync deliberately after a preview and reconcile the local copy before switching to a sync-owned workflow. Prompt Sync is separate and applies to the entire Kandev installation. The initial workflow carries its own stage prompts. [Workflow import and export](https://kandev.ai/docs/workflow-import-export) · [Workflow Sync](https://kandev.ai/docs/workflow-sync) · [Prompt Sync](https://kandev.ai/docs/prompt-sync)

Before updating, finish active tasks and create a verified backup from **Settings > System > Backups**. Preserve unpushed branches and changes separately. Keep sensitive backups, provider sign-ins, and Kandev's local data and secret material outside Git. Restore only to a compatible version with a single backend owning the SQLite database. After restoring, recheck the loopback bind, provider logins, profile bindings, and GitHub scope before resuming work. Review stable release notes, then update the user-level npm packages through their official channels. Use the existing native mechanism for Claude Code and the official Antigravity updater. Rerun the per-provider smoke tests after updating. [Kandev operations](https://kandev.ai/docs/operations) · [Kandev CLI](https://kandev.ai/docs/cli)

## Acceptance record

| Check | Result |
| --- | --- |
| Kandev launches and serves its UI on loopback | HTTP 200 for home and readiness. The backend listener was `127.0.0.1:3210`. |
| Repository, issues, task association | Scoped discovery returned one repository. Issue lookup and local association with #20 succeeded. |
| Profiles and subscription usage | All three profiles were saved. All three passed standalone and Kandev reply tests using their subscriptions. The tests supplied no separately billed API credentials. |
| Worktrees and branches | All three profiles ran simultaneously in distinct disposable worktrees and on distinct branches. Three active turns and three admissions were observed. |
| Shared instructions | All three profiles returned unique verification markers read from the corresponding disposable copies of `AGENTS.md`. Codex passed after a standalone Kandev restart and the profile adjustment described above. |
| Workflow approval stages and handoffs | Manual test moves through Plan Review, Implementation, Validation, and Human Review spawned no automatic sessions. The owner records approvals and moves the task. |
| Cross-provider review | Kandev routed a disposable task from Codex to Antigravity in the same test worktree. The integrated review did not return a result after an interrupted tool request. Antigravity independently verified the exact Codex commit diff through its standalone subscription CLI and reported file and line references. The full in-app Claude-to-Codex-to-Antigravity sequence remains unverified. |
| Draft PR creation and visibility | Kandev pushed the disposable branch using managed credentials, created draft PR #21, associated it with the task, and displayed its status. The draft was closed and the remote branch deleted after testing. |
| GitHub Project handling | Inspected the existing board, preserved its status options, and added Phase, Category, and the Antigravity Agent option. State mapping is documented above. |
| Restart and persistence | The same workspace, eight-stage workflow, three profiles, scoped managed GitHub connection, and session cap were present after restart. The new backend listened on loopback. |
| Git and build checks | Fetch, clone, `python scripts/check.py`, and `quarto render` passed. The main checkout stayed clean. Rendered HTML contains the code-copy and color-scheme controls. Interactive control behavior was outside this contributor-only change. |
