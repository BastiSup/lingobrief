# Makes LingoBrief reachable by anyone through a free Cloudflare quick tunnel.
# Usage:  npm run share      (or: powershell -ExecutionPolicy Bypass -File share.ps1)
# Stop sharing:  npm run unshare
#
# The AI runs on THIS computer, so it must stay on with Ollama running.
# The link changes every time the tunnel restarts.

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$port = 3123

function Test-Url($url) {
  try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 3 | Out-Null; return $true } catch { return $false }
}
function Wait-For($what, $test, $seconds) {
  for ($i = 0; $i -lt $seconds * 2; $i++) { if (& $test) { return } ; Start-Sleep -Milliseconds 500 }
  throw "$what didn't start within $seconds seconds."
}

# 1. Ollama (the local AI)
if (-not (Test-Url "http://localhost:11434")) {
  Write-Host "Starting Ollama..."
  Start-Process "$env:LOCALAPPDATA\Programs\Ollama\ollama app.exe"
  Wait-For "Ollama" { Test-Url "http://localhost:11434" } 40
}

# 2. The app, listening on this computer only (the tunnel is the only way in from outside)
if (-not (Test-Url "http://127.0.0.1:$port")) {
  if (-not (Test-Path ".next\BUILD_ID")) { Write-Host "Building the app..."; npm run build | Out-Null }
  Write-Host "Starting LingoBrief..."
  Start-Process "cmd.exe" -ArgumentList "/c npx next start -H 127.0.0.1 -p $port" -WindowStyle Hidden
  Wait-For "LingoBrief" { Test-Url "http://127.0.0.1:$port" } 60
}

# 3. The tunnel
$cloudflared = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cloudflared) { $cloudflared = "C:\Program Files (x86)\cloudflared\cloudflared.exe" }
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force
$log = Join-Path $env:TEMP "lingobrief-tunnel.log"
Remove-Item $log -ErrorAction SilentlyContinue
Write-Host "Opening the public link..."
Start-Process $cloudflared -ArgumentList "tunnel --no-autoupdate --url http://127.0.0.1:$port" `
  -RedirectStandardError $log -WindowStyle Hidden

$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep -Milliseconds 500
  if (Test-Path $log) {
    $m = Select-String -Path $log -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
    if ($m) { $url = $m.Matches[0].Value }
  }
}
if (-not $url) { throw "The tunnel didn't report a link. See $log" }

try { Set-Clipboard $url } catch {}
Write-Host ""
Write-Host "LingoBrief is live at:  $url" -ForegroundColor Green
Write-Host "(copied to your clipboard)"
Write-Host "Keep this PC on. Stop sharing with:  npm run unshare"
