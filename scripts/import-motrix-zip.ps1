# 从本机已下载的 Motrix ZIP 解压到 motrix/
param(
  [string] $ZipPath = (Join-Path $env:USERPROFILE "OneDrive\文档\Downloads\Motrix-main.zip")
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root "motrix"

if (-not (Test-Path $ZipPath)) {
  throw "找不到 ZIP: $ZipPath"
}

$bytes = (Get-Item $ZipPath).Length
Write-Host "ZIP: $ZipPath ($([math]::Round($bytes / 1MB, 2)) MB)"

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::OpenRead($ZipPath).Dispose()

$tmp = Join-Path $env:TEMP ("Motrix-unpack-" + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
try {
  Expand-Archive -Path $ZipPath -DestinationPath $tmp -Force
  $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
  if (-not $inner) { throw "ZIP 内无目录" }

  if (Test-Path $target) {
    $keep = Test-Path (Join-Path $target "INTEGRATION.md")
    if ($keep -and -not (Test-Path (Join-Path $target "package.json"))) {
      Copy-Item (Join-Path $target "INTEGRATION.md") (Join-Path $tmp "INTEGRATION.md.bak") -ErrorAction SilentlyContinue
    }
    Remove-Item $target -Recurse -Force
  }

  Move-Item $inner.FullName $target
  if (Test-Path (Join-Path $tmp "INTEGRATION.md.bak")) {
    Move-Item (Join-Path $tmp "INTEGRATION.md.bak") (Join-Path $target "INTEGRATION.md")
  }
}
finally {
  Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
}

if (-not (Test-Path (Join-Path $target "package.json"))) {
  throw "解压后缺少 package.json"
}

Set-Location $target
if (-not (Test-Path ".git")) {
  git init 2>$null | Out-Null
  git remote add upstream https://github.com/agalwood/Motrix.git 2>$null
  git remote set-url upstream https://github.com/agalwood/Motrix.git 2>$null
}

Write-Host "完成: $target"
Write-Host "下一步: cd motrix; corepack enable; pnpm install; pnpm start"