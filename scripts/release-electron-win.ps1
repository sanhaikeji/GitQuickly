# 打包 Windows 安装包到 %TEMP%，避免 OneDrive 锁住 electron/release
param(
  [string]$Version = (Get-Content (Join-Path $PSScriptRoot '..\electron\package.json') -Raw | ConvertFrom-Json).version
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$electron = Join-Path $root 'electron'
$out = Join-Path $env:TEMP "GitQuickly-dist-$Version"

Write-Host "Building GitQuickly $Version -> $out"
Push-Location $electron
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; exit $LASTEXITCODE }
npx electron-builder --win --config.directories.output="$out"
$code = $LASTEXITCODE
Pop-Location
if ($code -ne 0) { exit $code }

$releaseDir = Join-Path $root 'electron\release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
Copy-Item -Path (Join-Path $out 'GitQuickly-Setup-*.exe') -Destination $releaseDir -Force
Copy-Item -Path (Join-Path $out 'GitQuickly-Portable-*.exe') -Destination $releaseDir -Force -ErrorAction SilentlyContinue
Write-Host "Artifacts copied to $releaseDir"
Get-ChildItem $releaseDir -Filter "GitQuickly-*$Version*.exe" | Format-Table Name, Length