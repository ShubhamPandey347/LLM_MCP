#requires -Version 5.1
[CmdletBinding()]
param(
    [ValidateRange(1, 65535)]
    [int]$LocalPort = 8766
)

$ErrorActionPreference = "Stop"
$tailscale = Get-Command tailscale.exe -ErrorAction SilentlyContinue
if (-not $tailscale) {
    $candidate = "C:\Program Files\Tailscale\tailscale.exe"
    if (Test-Path $candidate) { $tailscale = Get-Item $candidate }
}
if (-not $tailscale) { throw "Tailscale CLI was not found." }
$tailscaleExe = if ($tailscale.Source) { $tailscale.Source } else { $tailscale.FullName }

$base = "http://127.0.0.1:$LocalPort"
$headers = @{ Accept = "application/json, text/event-stream" }
$health = Invoke-RestMethod -Uri "$base/health" -TimeoutSec 8
if (-not $health.ok -or $health.server -ne "letterblack-birdeye" -or [int]$health.tool_count -lt 1) {
    throw "The local endpoint did not identify itself as a healthy BirdEye MCP server."
}

$initialize = @{
    jsonrpc = "2.0"; id = 1; method = "initialize"
    params = @{
        protocolVersion = "2025-03-26"; capabilities = @{}
        clientInfo = @{ name = "macha-funnel-verifier"; version = "1.0.0" }
    }
} | ConvertTo-Json -Depth 10 -Compress

$localMcp = Invoke-WebRequest -Uri "$base/mcp" -Method Post -Headers $headers -ContentType "application/json" -Body $initialize -TimeoutSec 15 -UseBasicParsing
if ([int]$localMcp.StatusCode -ne 200 -or $localMcp.Content -notmatch '"protocolVersion"') {
    throw "Local BirdEye MCP did not complete a valid initialize response."
}

$status = & $tailscaleExe status --json 2>&1
if ($LASTEXITCODE -ne 0) { throw "Tailscale is not connected. Complete 'tailscale up' sign-in, then rerun." }
try { $tail = ($status -join [Environment]::NewLine) | ConvertFrom-Json } catch { throw "Could not read Tailscale status JSON." }
if ($tail.BackendState -ne "Running" -or -not $tail.Self.TailscaleIPs) {
    throw "Tailscale is not signed in to a tailnet. Complete 'tailscale up' sign-in, then rerun."
}

$funnelOutput = & $tailscaleExe funnel --bg $LocalPort 2>&1
if ($LASTEXITCODE -ne 0) { throw "Tailscale Funnel could not be enabled. Approve Funnel for this tailnet, then rerun." }
$statusOutput = & $tailscaleExe funnel status 2>&1
$allOutput = ($funnelOutput -join [Environment]::NewLine) + [Environment]::NewLine + ($statusOutput -join [Environment]::NewLine)
$urlMatch = [regex]::Match($allOutput, 'https://[a-zA-Z0-9.-]+\.ts\.net')
if (-not $urlMatch.Success) { throw "Funnel did not return a stable *.ts.net URL." }

$publicBase = $urlMatch.Value.TrimEnd("/")
$publicHealth = Invoke-RestMethod -Uri "$publicBase/health" -TimeoutSec 20
if (-not $publicHealth.ok -or $publicHealth.server -ne "letterblack-birdeye") {
    throw "Public Funnel reached an unexpected service."
}
$publicMcp = Invoke-WebRequest -Uri "$publicBase/mcp" -Method Post -Headers $headers -ContentType "application/json" -Body $initialize -TimeoutSec 20 -UseBasicParsing
if ([int]$publicMcp.StatusCode -ne 200 -or $publicMcp.Content -notmatch '"protocolVersion"') {
    throw "Public BirdEye MCP did not complete a valid initialize response."
}

Write-Output "FUNNEL_VERIFIED=true"
Write-Output "LOCAL_BRIDGE_URL=$publicBase/mcp"
Write-Output "BIRDEYE_TOOL_COUNT=$($publicHealth.tool_count)"
Write-Output "Authentication: none"
