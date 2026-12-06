[CmdletBinding(SupportsShouldProcess, PositionalBinding = $false)]
param([string]$Repository = 'dzampino/cyber-lucrezia-2026')
$ErrorActionPreference = 'Stop'
$Issues = Get-Content -Raw (Join-Path $PSScriptRoot '../planning/issues.json') | ConvertFrom-Json
foreach ($Label in @('content', 'tools', 'infrastructure')) {
    if ($PSCmdlet.ShouldProcess($Repository, "Ensure label $Label")) {
        gh label create $Label --repo $Repository --force
        if ($LASTEXITCODE) { throw "Label failed: $Label" }
    }
}
$Existing = @(gh issue list --repo $Repository --state all --limit 1000 --json title | ConvertFrom-Json)
if ($LASTEXITCODE) { throw 'Could not list issues' }
foreach ($Issue in $Issues) {
    if ($Existing.title -contains $Issue.title) { continue }
    if ($PSCmdlet.ShouldProcess($Repository, "Create issue: $($Issue.title)")) {
        gh issue create --repo $Repository --title $Issue.title --body $Issue.body --label ($Issue.labels -join ',')
        if ($LASTEXITCODE) { throw "Issue failed: $($Issue.title)" }
    }
}
