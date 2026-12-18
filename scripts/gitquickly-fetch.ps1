# 使用与 GitQuickly App 相同的镜像站 HEAD 测速，再下载 GitHub 资源（仓库链接会自动转为 codeload ZIP）
# 用法: .\scripts\gitquickly-fetch.ps1 -Url "https://github.com/agalwood/Motrix" -OutFile "D:\Motrix-main.zip"
param(
  [Parameter(Mandatory = $true)]
  [string] $Url,
  [Parameter(Mandatory = $true)]
  [string] $OutFile,
  [string] $Branch = "main"
)

$ErrorActionPreference = "Stop"

function Resolve-GitHubArchiveUrl {
  param([string] $InputUrl, [string] $DefaultBranch)
  $u = $InputUrl.Trim().TrimEnd('/')
  if ($u -match '\.git$') { $u = $u -replace '\.git$', '' }
  if ($u -match '^https?://github\.com/([^/]+)/([^/]+)(?:/tree/([^/]+))?$') {
    $owner = $Matches[1]; $repo = $Matches[2]
    $br = if ($Matches[3]) { $Matches[3] } else { $DefaultBranch }
    return "https://codeload.github.com/$owner/$repo/zip/refs/heads/$br"
  }
  if ($u -match 'codeload\.github\.com') { return $u }
  return $InputUrl
}

function Build-MirrorUrl {
  param($Station, [string] $Original)
  if ($Station.Format -eq 'path') {
    $path = $Original -replace '^https?://', ''
    return $Station.Prefix + $path
  }
  return $Station.Prefix + $Original
}

$stations = @(
  @{ Name = 'GH-Proxy'; Prefix = 'https://gh-proxy.com/'; Format = 'url' },
  @{ Name = 'GH-Proxy Org'; Prefix = 'https://gh-proxy.org/'; Format = 'url' },
  @{ Name = 'Edgeone GH-Proxy'; Prefix = 'https://edgeone.gh-proxy.org/'; Format = 'url' },
  @{ Name = 'Axisnow GH-Proxy'; Prefix = 'https://axisnow.gh-proxy.org/'; Format = 'url' },
  @{ Name = 'V6 GH-Proxy'; Prefix = 'https://v6.gh-proxy.org/'; Format = 'url' },
  @{ Name = 'CDN GH-Proxy'; Prefix = 'https://cdn.gh-proxy.org/'; Format = 'url' },
  @{ Name = 'V4 GH-Proxy'; Prefix = 'https://v4.gh-proxy.org/'; Format = 'url' },
  @{ Name = 'Edgeone GH-Proxy (com)'; Prefix = 'https://edgeone.gh-proxy.com/'; Format = 'url' },
  @{ Name = 'CDN GH-Proxy (com)'; Prefix = 'https://cdn.gh-proxy.com/'; Format = 'url' },
  @{ Name = 'HK GH-Proxy'; Prefix = 'https://hk.gh-proxy.com/'; Format = 'url' },
  @{ Name = 'V6 GH-Proxy (com)'; Prefix = 'https://v6.gh-proxy.com/'; Format = 'url' },
  @{ Name = 'GHProxy imciel'; Prefix = 'https://ghproxy.imciel.com/'; Format = 'url' },
  @{ Name = 'FastGit'; Prefix = 'https://fastgit.cc/'; Format = 'url' },
  @{ Name = 'GHProxy Link'; Prefix = 'https://ghproxy.link/'; Format = 'url' },
  @{ Name = 'GitHub Ednovas'; Prefix = 'https://github.ednovas.xyz/'; Format = 'url' },
  @{ Name = 'TVV Mirror'; Prefix = 'https://tvv.tw/'; Format = 'url' },
  @{ Name = 'GH Monlor'; Prefix = 'https://gh.monlor.com/'; Format = 'url' },
  @{ Name = 'GHProxy xzhouqd'; Prefix = 'https://ghproxy.xzhouqd.com/'; Format = 'url' },
  @{ Name = 'Proxy Baguoyuyan'; Prefix = 'https://proxy.baguoyuyan.com/'; Format = 'url' },
  @{ Name = 'Sina Dev'; Prefix = 'https://sina.dev/'; Format = 'url' },
  @{ Name = 'kdns GH'; Prefix = 'https://xsadwsd.kdns.fr/'; Format = 'url' },
  @{ Name = 'Git 820828'; Prefix = 'https://git.820828.xyz/'; Format = 'url' },
  @{ Name = 'Hub Ddayh'; Prefix = 'https://hub.ddayh.com/'; Format = 'url' },
  @{ Name = 'GHProxy (net)'; Prefix = 'https://ghproxy.net/'; Format = 'url' },
  @{ Name = 'GitProxy API'; Prefix = 'https://api.gitproxy.dev/'; Format = 'path' },
  @{ Name = 'GitHub Akams'; Prefix = 'https://github.akams.cn/'; Format = 'url' },
  @{ Name = 'HomeBoyC GHProxy'; Prefix = 'https://ghproxy.homeboyc.cn/'; Format = 'url' },
  @{ Name = 'Moeyy GH-Proxy'; Prefix = 'https://ghproxy.moeyy.cn/'; Format = 'url' }
)

$downloadUrl = Resolve-GitHubArchiveUrl -InputUrl $Url -DefaultBranch $Branch
Write-Host "原始: $Url"
Write-Host "下载: $downloadUrl"

$results = foreach ($s in $stations) {
  $resolved = Build-MirrorUrl -Station $s -Original $downloadUrl
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  try {
    $r = Invoke-WebRequest -Uri $resolved -Method Head -TimeoutSec 12 -UseBasicParsing `
      -Headers @{ 'User-Agent' = 'GitQuickly/1.0' }
    $sw.Stop()
    if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 300) {
      [pscustomobject]@{ Station = $s.Name; Resolved = $resolved; Ms = $sw.Elapsed.TotalMilliseconds; Ok = $true }
    } else {
      [pscustomobject]@{ Station = $s.Name; Resolved = $resolved; Ms = 0; Ok = $false; Err = $r.StatusCode }
    }
  } catch {
    $sw.Stop()
    [pscustomobject]@{ Station = $s.Name; Resolved = $resolved; Ms = 0; Ok = $false; Err = $_.Exception.Message }
  }
}

$best = $results | Where-Object Ok | Sort-Object Ms | Select-Object -First 1
if (-not $best) {
  Write-Host "镜像测速均失败，直连 codeload..."
  $best = [pscustomobject]@{ Station = 'direct'; Resolved = $downloadUrl }
} else {
  Write-Host "最佳镜像: $($best.Station) ($([math]::Round($best.Ms, 1)) ms)"
}

$dir = Split-Path -Parent $OutFile
if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
if (Test-Path $OutFile) { Remove-Item $OutFile -Force }

curl.exe -fL --retry 8 --retry-all-errors -C - --connect-timeout 30 --max-time 7200 `
  -A "GitQuickly/1.0" -o $OutFile $best.Resolved
if (-not (Test-Path $OutFile) -or (Get-Item $OutFile).Length -lt 1MB) {
  throw "下载失败或文件过小"
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
try {
  [System.IO.Compression.ZipFile]::OpenRead($OutFile).Dispose()
} catch {
  throw "ZIP 损坏: $_"
}

Write-Host "完成: $OutFile ($([math]::Round((Get-Item $OutFile).Length / 1MB, 2)) MB)"