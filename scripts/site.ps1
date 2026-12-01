[CmdletBinding()]
param(
    [ValidateSet('build', 'serve')]
    [string]$Action = 'serve',
    [ValidateSet('auto', 'native', 'wsl')]
    [string]$Runtime = 'auto',
    [string]$Distribution = 'Ubuntu-24.04'
)

$ErrorActionPreference = 'Stop'
$siteRoot = Split-Path -Parent $PSScriptRoot

function Test-NativeRuby {
    if (-not (Get-Command ruby -ErrorAction SilentlyContinue) -or
        -not (Get-Command bundle -ErrorAction SilentlyContinue)) {
        return $false
    }
    try {
        & ruby --version *> $null
        if ($LASTEXITCODE -ne 0) { return $false }
        & bundle --version *> $null
        return ($LASTEXITCODE -eq 0)
    } catch {
        return $false
    }
}

if ($Runtime -eq 'auto') {
    if (Test-NativeRuby) { $Runtime = 'native' }
    else { $Runtime = 'wsl' }
}

if ($Runtime -eq 'wsl') {
    if (-not (Get-Command wsl -ErrorAction SilentlyContinue)) {
        throw 'Ruby/Bundler could not start, and WSL is unavailable. See docs/maintenance.md.'
    }
    $windowsRoot = $siteRoot.Replace('\', '/')
    $linuxRoot = & wsl -d $Distribution --exec wslpath -a $windowsRoot
    if ($LASTEXITCODE -ne 0 -or -not $linuxRoot) {
        throw "Cannot resolve the site path in WSL distribution '$Distribution'."
    }
    $linuxRoot = ($linuxRoot -join "`n").Trim()
    Write-Host "Jekyll $Action using WSL $Distribution at $linuxRoot"
    if ($Action -eq 'build') {
        & wsl -d $Distribution --cd $linuxRoot -- sh -lc 'exec env JEKYLL_ENV=production bundle exec jekyll build --trace'
    } else {
        & wsl -d $Distribution --cd $linuxRoot -- sh -lc 'exec env JEKYLL_ENV=development bundle exec jekyll serve --livereload --host 127.0.0.1'
    }
    exit $LASTEXITCODE
}

if (-not (Test-NativeRuby)) {
    throw 'Native Ruby/Bundler could not start. Use -Runtime wsl or repair the existing Ruby installation.'
}

$previousEnvironment = $env:JEKYLL_ENV
$buildExitCode = 1
Push-Location -LiteralPath $siteRoot
try {
    Write-Host "Jekyll $Action using native Ruby at $siteRoot"
    if ($Action -eq 'build') {
        $env:JEKYLL_ENV = 'production'
        & bundle exec jekyll build --trace
    } else {
        $env:JEKYLL_ENV = 'development'
        & bundle exec jekyll serve --livereload --host 127.0.0.1
    }
    $buildExitCode = $LASTEXITCODE
} finally {
    $env:JEKYLL_ENV = $previousEnvironment
    Pop-Location
}
exit $buildExitCode
