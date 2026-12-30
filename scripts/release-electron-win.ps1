# 打包 Windows 安装包；默认输出到 %TEMP%，避免 OneDrive 锁住 electron/release
param(
  [string]$Version = (Get-Content (Join-Path $PSScriptRoot '..\electron\package.json') -Raw | ConvertFrom-Json).version
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $env:TEMP "GitQuickly-dist-$Version"

Write-Host "GitQuickly $Version -> $out (via gitquickly-release CLI)"
node (Join-Path $PSScriptRoot 'gitquickly-release.mjs') build --platform win --out $out
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$releaseDir = Join-Path $root 'electron\release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null
Copy-Item -Path (Join-Path $out 'GitQuickly-Setup-*.exe') -Destination $releaseDir -Force
Copy-Item -Path (Join-Path $out 'GitQuickly-Portable-*.exe') -Destination $releaseDir -Force -ErrorAction SilentlyContinue
Copy-Item -Path (Join-Path $out 'latest.yml') -Destination $releaseDir -Force -ErrorAction SilentlyContinue
Copy-Item -Path (Join-Path $out '*.blockmap') -Destination $releaseDir -Force -ErrorAction SilentlyContinue
Write-Host "Artifacts copied to $releaseDir"
Get-ChildItem $releaseDir -Filter "GitQuickly-*$Version*.exe" | Format-Table Name, Length