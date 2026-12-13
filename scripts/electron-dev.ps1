$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$electronDir = Join-Path $root "electron"

if (-not (Test-Path (Join-Path $electronDir "node_modules"))) {
  Write-Host "Installing dependencies..."
  npm install --prefix $electronDir
}

$electronPathTxt = Join-Path $electronDir "node_modules\electron\path.txt"
if (-not (Test-Path $electronPathTxt)) {
  Write-Host "Downloading Electron runtime (npmmirror)..."
  $env:ELECTRON_MIRROR = "https://npmmirror.com/mirrors/electron/"
  node (Join-Path $electronDir "node_modules\electron\install.js")
  if (-not (Test-Path $electronPathTxt)) {
    throw "Electron 未安装成功，请检查网络后重试。"
  }
}

Set-Location $electronDir
npm run dev