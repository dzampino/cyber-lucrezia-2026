# Cyber Lucrezia 2026

Independent public reference for military and civilian cyber defenders. Quarto book, HTML only. The intended site is https://dzampino.github.io/cyber-lucrezia-2026/.

## Quick start (Windows PowerShell)

Install Git, GitHub CLI, Python 3 and Quarto 1.7 or later. Then run from the repository root:

```powershell
python scripts/check.py
quarto render
quarto preview --port 4200
```

Generated `_book/` is ignored; never commit it. GitHub Actions renders pull requests and deploys main to Pages. Set Settings > Pages > Source to GitHub Actions. See [SETUP.md](SETUP.md) for first push, GitHub Projects and AI workflow.

## Source layout

- `military/` rank and acronym chapters
- `tools/` one QMD chapter per tool
- `_quarto.yml` navigation and theme
- `AGENTS.md` shared instructions, imported by Claude and Gemini
- `planning/issues.json` initial backlog, seeded by `scripts/seed-issues.ps1`
- `.github/` issue/PR templates and build/deploy workflow

The initial examples are drafts, not lab-validated. Rank assets are linked remotely and must be reviewed for correctness and licensing before public release. Acronym list awaits owner input. Do not publish private or operationally sensitive information. No blanket license for third-party material is asserted; owner should choose a license for original content before public release.
