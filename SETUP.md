# Windows setup and collaboration

## Prerequisites

Install Git for Windows, GitHub CLI, Python 3 and Quarto >=1.7. Node.js LTS is optional for CLI agents. Reopen PowerShell after installation. See https://quarto.org/docs/get-started/ and https://cli.github.com/.

```powershell
winget install --id Git.Git -e
winget install --id GitHub.cli -e
winget install --id Posit.Quarto -e
winget install --id Python.Python.3.13 -e
# Optional for agent CLIs:
winget install --id OpenJS.NodeJS.LTS -e
```

Confirm `git --version`, `gh --version`, `quarto --version`, `python --version`. If a package ID has changed, use the vendor installer. Extract this archive into your preferred source directory (not a synced network drive), then enter the project folder.

## Local validation and GitHub

```powershell
python scripts/check.py
quarto render
quarto preview --port 4200
```

Press Ctrl+C to stop preview. Review rank graphics and draft content before making a public repository; use a private repository for staging if desired (public Pages availability differs by plan). Review the Git diff and choose an original-content license first. Configure Git identity if not already configured. The following creates a NEW public repository; do not use if the name already exists.

```powershell
gh auth login
git init -b main
git add .
git diff --cached --stat
git commit -m "Initialize Cyber Lucrezia 2026 reference book"
gh repo create dzampino/cyber-lucrezia-2026 --public --source . --remote origin --push
```

Open repository Settings > Pages and select GitHub Actions as Source. If the first deploy ran before Pages was enabled, rerun it under Actions. Confirm Pages URL and successful deploy. Configure a main branch ruleset requiring pull requests and the build check where available. Avoid requiring an independent approval if you are the only reviewer with permission. Restrict direct pushes and force pushes where supported. The initial workflow uses major action tags and a fixed Quarto release; review SHA pinning before production use.

## GitHub Projects

At https://github.com/users/dzampino/projects create a Board named Cyber Lucrezia 2026. Customize Status: Backlog, Ready, In Progress, In Review, Done. Optional single-select Agent: David, Codex, Claude, Gemini, Other; Priority: P0, P1, P2. Link the repository to the project. Under project Workflows enable auto-add for the repository with `is:issue is:open`; configure newly added items as Backlog and closed issues as Done. Board filter `is:issue` avoids duplicate PR cards. If a workflow is unavailable, add issues manually. Seed only after reviewing planning/issues.json:

```powershell
.\scripts\seed-issues.ps1 -WhatIf
.\scripts\seed-issues.ps1
```

Move selected issues to Ready. An agent claims an issue via comment, then the coordinator sets Agent and In Progress. A pull request with `Closes #N` closes the issue when merged into main. Set In Review when PR is ready. Do not treat board columns as locking mechanisms.

## Parallel worktrees

From the primary checkout on main, fetch and create one isolated checkout per actual assigned issue. Replace sample issue numbers with the real ones. The directories below are siblings of the main checkout.

```powershell
git fetch origin
git worktree add -b issue/12-wireshark ..\lucrezia-i12 origin/main
git worktree add -b issue/13-ranks ..\lucrezia-i13 origin/main
git worktree add -b issue/14-powershell ..\lucrezia-i14 origin/main
git worktree list
```

Open one folder per agent. Use Codex coding mode/CLI (not ordinary ChatGPT chat), Claude Code desktop Code or CLI, Gemini CLI. Use existing manually-created worktrees in local mode; do not create a second worktree inside one. If an app lacks local file access, provide AGENTS.md and use it for review only. CLI install options: https://developers.openai.com/codex/cli/ ; https://code.claude.com/docs/en/overview ; https://geminicli.com/docs/get-started/installation/ . Gemini CLI can be installed with `npm install -g @google/gemini-cli` and launched with `gemini` in its assigned folder. Authenticate each independently. GitHub CLI authentication is shared by local agents, so grant only appropriate permissions and review requested commands. No API key belongs in the repository.

Example prompt: `Read AGENTS.md and issue #12. Work only on that issue in this worktree. Claim it in an issue comment, validate against official sources, run static checks and render, report untested commands, and prepare a pull request. Do not merge or modify unrelated files.`

For previews use different ports (4201, 4202, 4203). Separate worktrees share Git objects but not checked-out files. They do not share chat memory. Coordinate edits to _quarto.yml and shared files through the owner. For an agent that cannot reach GitHub, the coordinator handles issue updates and PRs.

## Review and cleanup

From each worktree, after authorized edits and validation:

```powershell
git status
git add tools/wireshark.qmd
git commit -m "Document Wireshark workflows"
git push -u origin HEAD
gh pr create --base main --title "Document Wireshark workflows" --body "Closes #12"
```

Use the actual filenames and issue numbers. Review source claims, permissions, lab safety and the CI result before merging from GitHub. Update other agents before they touch overlapping files. After merge and after confirming no uncommitted changes, remove that worktree from the main checkout (`git worktree remove ..\lucrezia-i12`), then `git switch main; git pull --ff-only`. Never force-remove an active worktree.
