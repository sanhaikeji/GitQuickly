# 打包为自包含单目录发布（便于分发）
param(
    [ValidateSet("Debug", "Release")]
    [string]$Configuration = "Release",
    [string]$Runtime = "win-x64",
    [string]$OutputDir = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$project = Join-Path $root "GitQuickly\GitQuickly.csproj"
if ([string]::IsNullOrWhiteSpace($OutputDir)) {
    $OutputDir = Join-Path $root "dist\GitQuickly-$Configuration-$Runtime"
}

Write-Host "Publishing $project -> $OutputDir"

dotnet publish $project `
    -c $Configuration `
    -r $Runtime `
    -p:Platform=x64 `
    -p:SelfContained=true `
    -p:WindowsAppSDKSelfContained=true `
    -p:PublishReadyToRun=true `
    -p:IncludeNativeLibrariesForSelfExtract=true `
    -o $OutputDir

if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Done. Run: $(Join-Path $OutputDir 'GitQuickly.exe')"