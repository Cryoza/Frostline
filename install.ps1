# Frostline installer for Windows (Spicetify must already be installed).
# Usage:  iwr -useb https://raw.githubusercontent.com/Cryoza/Frostline/main/install.ps1 | iex
$ErrorActionPreference = 'Stop'
if (-not (Get-Command spicetify -ErrorAction SilentlyContinue)) {
    Write-Host "Spicetify not found. Install it first: https://spicetify.app" -ForegroundColor Red; return
}
$base   = 'https://raw.githubusercontent.com/Cryoza/Frostline/main/Frostline'
$config = (spicetify -c | Select-Object -Last 1).Trim()
$root   = Split-Path $config -Parent
$dest   = Join-Path $root 'Themes\Frostline'

# Remember current theme settings once, for uninstall.ps1
$backup = Join-Path $root 'frostline-previous-settings.txt'
if (-not (Test-Path $backup)) {
    Get-Content $config | Where-Object { $_ -match '^\s*(current_theme|color_scheme|inject_css|replace_colors|overwrite_assets|inject_theme_js)\s*=' } |
        Set-Content $backup -Encoding UTF8
}

New-Item -ItemType Directory -Force -Path $dest | Out-Null
foreach ($f in 'color.ini', 'user.css', 'theme.js') {
    Invoke-WebRequest -UseBasicParsing "$base/$f" -OutFile (Join-Path $dest $f)
}
spicetify config current_theme Frostline color_scheme Frost
spicetify config inject_css 1 replace_colors 1 overwrite_assets 1 inject_theme_js 1
spicetify apply
Write-Host "Frostline installed. Settings: profile picture > Frostline settings" -ForegroundColor Green
