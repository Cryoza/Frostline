# Frostline uninstaller: restores the theme settings you had before installing.
# Usage:  iwr -useb https://raw.githubusercontent.com/Cryoza/Frostline/main/uninstall.ps1 | iex
$ErrorActionPreference = 'Stop'
$config = (spicetify -c | Select-Object -Last 1).Trim()
$root   = Split-Path $config -Parent
$backup = Join-Path $root 'frostline-previous-settings.txt'

$saved = [ordered]@{ current_theme = ''; color_scheme = '' }   # default: no theme
if (Test-Path $backup) {
    foreach ($l in Get-Content $backup) { if ($l -match '^\s*([a-z_]+)\s*=\s*(.*)$') { $saved[$matches[1]] = $matches[2].Trim() } }
}
$cfg = Get-Content $config
foreach ($k in @($saved.Keys)) {
    $cfg = $cfg | ForEach-Object { if ($_ -match "^(\s*$k\s*=)") { "$($matches[1]) $($saved[$k])".TrimEnd() } else { $_ } }
}
[IO.File]::WriteAllLines($config, [string[]]$cfg, (New-Object Text.UTF8Encoding $false))
spicetify apply
Remove-Item (Join-Path $root 'Themes\Frostline') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item $backup -Force -ErrorAction SilentlyContinue
Write-Host "Frostline removed and previous theme restored." -ForegroundColor Green
