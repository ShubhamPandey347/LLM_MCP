# Windows local tunnel connectors

There are two separate connectors in this directory:

- `start-funnel.ps1`: legacy/local-mini bridge on port 8765.
- `start-birdeye-funnel.ps1`: canonical BirdEye Streamable HTTP endpoint on port 8766. Use this for the MACHA Remote MCP deployment.

## MACHA Remote MCP — BirdEye path

### Preconditions

- Latitude is online and signed in to the intended Tailscale tailnet.
- Funnel is enabled for the tailnet (MagicDNS and HTTPS certificates configured).
- BirdEye's existing shared installation is healthy.
- BirdEye HTTP is bound only to `127.0.0.1:8766`.
- `BIRDEYE_HTTP_TOKEN` is stored locally as a secret environment variable. Do not put it in Git, a URL, or a command-line argument.

### Start BirdEye HTTP

From PowerShell on Latitude:

```powershell
$env:BIRDEYE_HTTP_HOST = "127.0.0.1"
$env:BIRDEYE_HTTP_PORT = "8766"
# Load BIRDEYE_HTTP_TOKEN from the machine's protected secret store.
Set-Location "C:\\Local MCP\\BirdEye"
& ".\\.venv\\Scripts\\python.exe" ".\\http_mcp_server.py"
```

The server reuses BirdEye's existing MCP registry and `invoke()` execution path. It does not create a second capability or authority layer. It remains loopback-only; remote access is provided separately by Tailscale Funnel.

### Start and verify Funnel

In a second PowerShell window:

```powershell
.\\start-birdeye-funnel.ps1
```

The script verifies:
1. The local `/health` endpoint identifies the expected BirdEye server.
2. Local MCP `initialize` succeeds with the bearer token.
3. Tailscale is signed in and connected.
4. Funnel is enabled.
5. Public HTTPS `/health` and MCP `initialize` succeed.

It prints `LOCAL_BRIDGE_URL=https://<device>.<tailnet>.ts.net/mcp` only after those checks pass. The bearer token is never printed.

### Vercel environment

Set these server-only variables on the `macha-remote-mcp` project:

| Variable | Value |
| --- | --- |
| `LOCAL_BRIDGE_URL` | The exact `LOCAL_BRIDGE_URL` printed by the verified Funnel script |
| `LOCAL_BRIDGE_TOKEN` | Same secret value as local `BIRDEYE_HTTP_TOKEN` |
| `MCP_CLIENT_TOKEN` | A different, high-entropy client bearer token |

Use Secret/Encrypted environment-variable types. Never prefix these variables with `NEXT_PUBLIC_`. Redeploy after changing them.

### MCP clients

- Remote MCP URL: `https://macha-remote-mcp.vercel.app/api/mcp`
- Transport: MCP Streamable HTTP.
- Client authentication: `Authorization: Bearer <MCP_CLIENT_TOKEN>` for `local_mcp_call`.
- Call `local_tool_catalog` first to discover the actual tools and schemas exposed by BirdEye.
- The Vercel endpoint's `ping` and `gateway_status` are safe diagnostics. They do not grant local execution.
- The local BirdEye HTTP endpoint independently requires `BIRDEYE_HTTP_TOKEN` for MCP requests.

The remote endpoint is internet-reachable. Do not disable either bearer check: the underlying BirdEye `workspace_run` capability can execute direct argv commands on Latitude. A public unauthenticated command endpoint is not an acceptable development shortcut.

## Existing mini bridge (legacy path)

The original `start-funnel.ps1` targets port 8765 and `LOCAL_MINI_BRIDGE_TOKEN`. It is a different bridge with its own filesystem roots and write/exec flags. Do not point the MACHA BirdEye deployment at it unless deliberately migrating to that implementation.

## Disable public exposure

```powershell
tailscale funnel --https=443 off
tailscale funnel status
```

The BirdEye HTTP service remains loopback-only after Funnel is disabled.
