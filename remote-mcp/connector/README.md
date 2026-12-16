# Windows local tunnel connectors

- `start-funnel.ps1`: legacy mini bridge on port 8765.
- `start-birdeye-funnel.ps1`: canonical BirdEye Streamable HTTP endpoint on port 8766.

## MACHA Remote MCP — BirdEye path

BirdEye runs from the existing `C:\\Local MCP\\BirdEye` installation. Its HTTP server binds only to `127.0.0.1:8766`; Tailscale Funnel provides remote HTTPS transport. No OAuth, login, bearer token, API key, or other application-level authentication is configured.

Start BirdEye:

```powershell
$env:BIRDEYE_HTTP_HOST = "127.0.0.1"
$env:BIRDEYE_HTTP_PORT = "8766"
Set-Location "C:\\Local MCP\\BirdEye"
& ".\\.venv\\Scripts\\python.exe" ".\\http_mcp_server.py"
```

In another PowerShell window run:

```powershell
.\\start-birdeye-funnel.ps1
```

The script checks the local health endpoint, performs MCP initialize without an Authorization header, verifies Tailscale is signed in, enables Funnel, and checks the public HTTPS health and MCP initialize endpoints. It prints the public `LOCAL_BRIDGE_URL` only after these checks pass.

## Vercel

Project: `macha-remote-mcp`

- MCP endpoint: `https://macha-remote-mcp.vercel.app/api/mcp`
- Set only `LOCAL_BRIDGE_URL` to the exact Funnel URL ending in `/mcp`.
- No client credential or local bridge credential is used.
- Redeploy after changing the URL.

## MCP clients

Configure Gemini CLI, Claude Code, and other Streamable HTTP clients with the endpoint URL only. Do not add Authorization headers or credentials. Call `local_tool_catalog` first to discover the BirdEye tools and schemas.

## Disable public exposure

```powershell
tailscale funnel --https=443 off
tailscale funnel status
```

BirdEye remains bound to loopback when Funnel is disabled.
