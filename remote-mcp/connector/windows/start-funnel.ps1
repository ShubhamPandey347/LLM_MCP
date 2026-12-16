#requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$LocalPort = 8765
)

$ErrorActionPreference = "Stop"

$tailscale = Get-Command tailscale -ErrorAction SilentlyContinue
if (-not $tailscale) {
    throw "Tailscale CLI was not found. Install/sign in to Tailscale first."
}

$token = [Environment]::GetEnvironmentVariable("LOCAL_MINI_BRIDGE_TOKEN", "Process")
if ([string]::IsNullOrWhiteSpace($token)) {
    $token = [Environment]::GetEnvironmentVariable("LOCAL_MINI_BRIDGE_TOKEN", "User")
}
if ([string]::IsNullOrWhiteSpace($token)) {
    $token = [Environment]::GetEnvironmentVariable("LOCAL_MINI_BRIDGE_TOKEN", "Machine")
}
if ([string]::IsNullOrWhiteSpace($token)) {
    throw "LOCAL_MINI_BRIDGE_TOKEN is missing. Do not put the token in this script or Git."
}

$headers = @{ Authorization = "Bearer $token" }
$localHealthUrl = "http://127.0.0.1:$LocalPort/health"

try {
    $localHealth = Invoke-RestMethod -Uri $localHealthUrl -Headers $headers -TimeoutSec 5
} catch {
    throw "Local MCP bridge health check failed at $localHealthUrl. Start the existing bridge first. Details: $($_.Exception.Message)"
}
if (-not $localHealth.ok) {
    throw "Local MCP bridge did not report healthy."
}

& tailscale status | Out-Host
if ($LASTEXITCODE -ne 0) {
    throw "Tailscale is not connected. Connect this device to the intended tailnet first."
}

$funnelOutput = & tailscale funnel --bg $LocalPort 2>&1
$funnelExit = $LASTEXITCODE
$funnelOutput | Out-Host
if ($funnelExit -ne 0) {
    throw "Tailscale Funnel could not be enabled. If this is the first run, approve Funnel for this tailnet in the Tailscale prompt/admin console, then rerun this script."
}

$statusOutput = & tailscale funnel status 2>&1
$statusOutput | Out-Host
$allOutput = ($funnelOutput -join [Environment]::NewLine) + [Environment]::NewLine + ($statusOutput -join [Environment]::NewLine)
$urlMatch = [regex]::Match($allOutput, 'https://[a-zA-Z0-9.-]+\.ts\.net')
if (-not $urlMatch.Success) {
    throw "Funnel did not return a stable *.ts.net URL. Inspect 'tailscale funnel status' and rerun."
}

$publicBase = $urlMatch.Value.TrimEnd("/")
$publicHealthUrl = "$publicBase/health"
try {
    $publicHealth = Invoke-RestMethod -Uri $publicHealthUrl -Headers $headers -TimeoutSec 20
} catch {
    throw "Public Funnel health check failed at $publicHealthUrl. Details: $($_.Exception.Message)"
}
if (-not $publicHealth.ok) {
    throw "Public Funnel reached the bridge, but the bridge did not report healthy."
}

Write-Output ""
Write-Output "FUNNEL_VERIFIED=true"
Write-Output "LOCAL_BRIDGE_URL=$publicBase/mcp"
Write-Output "Bridge token was not displayed."
