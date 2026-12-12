# Release the video toolkit individually. Default to a read-only registry preview.
[CmdletBinding()]
param([switch]$Publish, [string]$ClawHub = 'clawhub')

$ErrorActionPreference = 'Stop'
$release = @(
    'pixmind-video-background-remover'
    'pixmind-ai-video-editor'
    'pixmind-video-remake'
    'pixmind-advanced-video-remake'
    'pixmind-video-editor'
    'pixmind-video-splitter'
    'pixmind-video-enhancer'
    'pixmind-video-upscaler'
    'pixmind-video-to-gif'
    'pixmind-video-downloader'
    'pixmind-remove-video-subtitle'
    'pixmind-video-to-prompt'
    'pixmind-drama-storyboard'
    'pixmind-video-to-script'
    'pixmind-video-analyzer'
    'pixmind-ugc-ad-analyzer'
    'pixmind-facebook-ad-analyzer'
    'pixmind-tiktok-ad-analyzer'
    'pixmind-ugc-ad-examples'
    'pixmind-video-to-text'
    'pixmind-video-to-srt'
    'pixmind-video-summary'
    'pixmind-youtube-transcript'
    'pixmind-youtube-summary'
    'pixmind-tiktok-transcript'
    'pixmind-tiktok-summary'
)
Push-Location (Join-Path $PSScriptRoot '..')
try {
    node scripts/sync-video-scripts.mjs --check
    if ($LASTEXITCODE) { throw 'Rebuild the standalone helpers first.' }
    if ($Publish) {
        & $ClawHub whoami
        if ($LASTEXITCODE) { throw 'Sign in with the Pixmind publisher before releasing.' }
    }
    foreach ($slug in $release) {
        $path = "skills/$slug"
        $title = Get-Content -LiteralPath "$path/SKILL.md" -Encoding UTF8 |
            Where-Object { $_.StartsWith('# ') } | Select-Object -First 1
        if (-not $title) { throw "No display name for $slug" }
        $version = '1.0.0'
        $notes = 'First standalone release of ' + $title.Substring(2) + '.'
        if ($slug -eq 'pixmind-video-to-prompt') {
            $version = '1.0.2'
            $notes = 'Clarify Lite billing units and the confirmation step.'
        }
        $params = @('publish', $path, '--slug', $slug, '--name', $title.Substring(2),
                    '--version', $version, '--changelog', $notes, '--json')
        $result = & $ClawHub @params --dry-run
        if ($LASTEXITCODE) { throw "Preflight failed for $slug" }
        $preview = $result | ConvertFrom-Json
        if (!$preview.ok -or $preview.slug -ne $slug) { throw "Check registry response for $slug" }
        if ($preview.latestVersion -eq $version) {
            Write-Output "$slug $version already exists, skipping"
            continue
        }
        if ($preview.latestVersion -and !($slug -eq 'pixmind-video-to-prompt' -and $preview.latestVersion -eq '1.0.1')) {
            throw "Unexpected registry version for $slug"
        }
        Write-Output "$slug $version $($preview.status) $($preview.fileCount) files"
        if ($Publish) {
            & $ClawHub @params --owner fuyunzhishang
            if ($LASTEXITCODE) { throw "Publish failed for $slug. Check registry state before resuming." }
        }
    }
}
finally {
    Pop-Location
}
