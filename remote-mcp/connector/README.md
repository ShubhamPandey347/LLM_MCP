# Windows local tunnel connector

This connector exposes the existing loopback-only BirdEye local MCP bridge through Tailscale Funnel.

## Preconditions

- The existing local bridge is already running on 127.0.0.1:8765.
- Its LOCAL_MINI_BRIDGE_TOKEN is available as a Process, User, or Machine environment variable.
- Tailscale is signed in to the intended tailnet and connected.
- The tailnet has MagicDNS, HTTPS certificates, and Funnel permission enabled.

## Start and verify

Run PowerShell:

    .\start-funnel.ps1

The script first checks the authenticated local /health endpoint, enables a background Funnel for local port 8765, then checks the public HTTPS /health endpoint using the same bearer token. It prints LOCAL_BRIDGE_URL only after both health checks pass.

Use the printed URL as Vercel's LOCAL_BRIDGE_URL. Do not include the token in the URL.

The public endpoint is:

    https://<device>.<tailnet>.ts.net/mcp

The local bridge itself continues to enforce LOCAL_MINI_BRIDGE_TOKEN, its allowed filesystem roots, remote_tools allowlist, write_enabled and exec_enabled flags. Do not weaken those settings.

## First-time approval

Tailscale Funnel is available on all Tailscale plans, but is disabled until the tailnet has the required DNS/HTTPS configuration and Funnel permission. The first CLI enablement may require approval in the Tailscale admin flow. If the command reports that Funnel is not enabled, approve Funnel for the tailnet and rerun the script.

Funnel makes the bridge publicly reachable. The bridge bearer token must remain enabled. Never expose an unauthenticated command endpoint.

## Disable

To stop public exposure:

    tailscale funnel --https=443 off

Check current state with:

    tailscale funnel status
