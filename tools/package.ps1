# The First Relics release packager.
#
# Usage (PowerShell 7, from anywhere):
#   pwsh tools/package.ps1
#
# Builds dist/the-first-relics-v<version>.zip containing only the files the module needs at runtime.
# The manifest sits at the zip root, as Foundry's installer expects. Development files
# (tools/, tests/, .git*, dist/) are never included because only allow-listed paths are packed.
#
# Uses node when it is on PATH; otherwise falls back to Foundry's bundled Electron
# (set FOUNDRY_EXE if Foundry is not in its default Windows location).

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $PSScriptRoot
$manifest = Get-Content (Join-Path $root 'module.json') -Raw | ConvertFrom-Json
$version = $manifest.version

$foundryExe = if ($env:FOUNDRY_EXE) { $env:FOUNDRY_EXE } else { 'C:\Foundry Virtual Tabletop\Foundry Virtual Tabletop.exe' }
if (Get-Command node -ErrorAction SilentlyContinue) {
  function Invoke-Node { node @args }
} elseif (Test-Path $foundryExe) {
  # Electron is a GUI program: PowerShell only waits for it (and sets $LASTEXITCODE) when its output is piped.
  function Invoke-Node { $env:ELECTRON_RUN_AS_NODE = '1'; try { & $foundryExe @args | Write-Output } finally { Remove-Item Env:ELECTRON_RUN_AS_NODE } }
} else {
  throw 'Neither node nor Foundry''s Electron was found; install Node or set FOUNDRY_EXE.'
}

# Release consistency checks (mirrors FirstRelics.runReleaseCheck's version checks).
$problems = @()
$script = Get-Content (Join-Path $root 'src/00-core.js') -Raw
if ($script -notmatch "const TFR_VERSION = `"$([regex]::Escape($version))`";") { $problems += "src/00-core.js TFR_VERSION != $version" }
$readme = Get-Content (Join-Path $root 'README.md') -Raw
if (-not $readme.Contains("# The First Relics v$version")) { $problems += "README.md title is not v$version" }
if (-not $readme.Contains("Current public version: ``$version``")) { $problems += "README.md 'Current public version' is not $version" }
$changelog = Get-Content (Join-Path $root 'CHANGELOG.md') -Raw
if (-not $changelog.Contains("## v$version")) { $problems += "CHANGELOG.md has no '## v$version' entry" }
Invoke-Node (Join-Path $root 'tools/check-load.mjs') | Out-Null
if ($LASTEXITCODE -ne 0) { $problems += "the module does not load; run node tools/check-load.mjs" }
Push-Location $root
$tests = Get-ChildItem (Join-Path $root 'tests') -Filter *.test.mjs | ForEach-Object FullName
Invoke-Node --test @tests | Out-Null
if ($LASTEXITCODE -ne 0) { $problems += "tests fail; run node --test `"tests/*.test.mjs`"" }
Pop-Location
Invoke-Node (Join-Path $root 'tools/i18n-extract.cjs') --check | Out-Null
if ($LASTEXITCODE -ne 0) { $problems += "translations are incomplete; run node tools/i18n-extract.cjs and node tools/i18n-build-lang.cjs <lang>" }
if ($problems) { throw "Release check failed:`n - " + ($problems -join "`n - ") }

$include = @('module.json', 'README.md', 'CHANGELOG.md', 'LICENSE.md', 'scripts', 'src', 'styles', 'lang', 'data', 'art')
$exclude = @()

$files = foreach ($entry in $include) {
  $path = Join-Path $root $entry
  if (-not (Test-Path $path)) { throw "Missing release path: $entry" }
  if ((Get-Item $path).PSIsContainer) { Get-ChildItem $path -Recurse -File } else { Get-Item $path }
}

$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
$zipPath = Join-Path $dist "the-first-relics-v$version.zip"
if (Test-Path $zipPath) { Remove-Item -LiteralPath $zipPath }

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
$count = 0
try {
  foreach ($file in $files) {
    # Forward slashes keep the archive valid on Linux-hosted Foundry servers.
    $relative = [System.IO.Path]::GetRelativePath($root, $file.FullName).Replace('\', '/')
    if ($exclude -contains $relative) { continue }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $relative, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    $count++
  }
} finally {
  $zip.Dispose()
}

$sizeMb = [math]::Round((Get-Item $zipPath).Length / 1MB, 1)
"Built $([System.IO.Path]::GetRelativePath($root, $zipPath)) ($count files, $sizeMb MB)"
