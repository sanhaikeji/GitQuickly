# 将 Motrix 官方源码放入 motrix/（MIT，与 GitQuickly 并列）
# 用法: .\scripts\clone-motrix.ps1
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root "motrix"
$zip = Join-Path $env:TEMP "Motrix-main.zip"
$unpack = Join-Path $env:TEMP "Motrix-main-unpack"

if (Test-Path $target) {
  $hasPkg = Test-Path (Join-Path $target "package.json")
  if ($hasPkg) {
    Write-Host "motrix/ 已存在且含 package.json，跳过克隆。"
    exit 0
  }
  Remove-Item $target -Recurse -Force
}

Write-Host "使用 GitQuickly 镜像测速下载 Motrix..."
& (Join-Path $PSScriptRoot "gitquickly-fetch.ps1") -Url "https://github.com/agalwood/Motrix" -OutFile $zip

if (Test-Path $unpack) { Remove-Item $unpack -Recurse -Force }
Expand-Archive -Path $zip -DestinationPath $unpack -Force
$inner = Get-ChildItem $unpack -Directory | Select-Object -First 1
Move-Item $inner.FullName $target

Set-Location $target
if (-not (Test-Path ".git")) {
  git init
  git remote add upstream https://github.com/agalwood/Motrix.git
  git add -A
  git commit -m "Import Motrix main for GitQuickly fork"
}
Write-Host "完成: $target"
Write-Host "下一步: cd motrix; corepack enable; pnpm install; pnpm start"