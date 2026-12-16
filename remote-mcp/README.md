# MACHA Remote MCP

Development remote MCP endpoint deployed from this directory on Vercel.

## Endpoint

- MCP Streamable HTTP: /api/mcp
- Health: /api/health
- Vercel project: macha-remote-mcp
- Function region: Mumbai (bom1), selected because dxb1 was unavailable for this deployment
- Maximum request duration: 300 seconds

## Development security model

The Vercel project is public and has no Vercel SSO/password protection. Without LOCAL_BRIDGE_URL, LOCAL_BRIDGE_TOKEN, and MCP_CLIENT_TOKEN, the endpoint exposes only ping and gateway_status. It does not expose local files or command execution.

When all three variables are configured:

- LOCAL_BRIDGE_URL: HTTPS URL of the existing loopback-bound local MCP bridge as exposed by the outbound Tailscale Funnel, including /mcp.
- LOCAL_BRIDGE_TOKEN: token required by the local bridge.
- MCP_CLIENT_TOKEN: separate bearer token required for calls to local_mcp_call.

The Vercel server forwards calls to the existing local MCP bridge using the official MCP Streamable HTTP client. The local bridge remains responsible for filesystem-root restrictions, remote tool allowlists, write policy, and process execution policy. Do not disable those controls.

This uses a bearer credential for execution, not an interactive login page. Do not expose unrestricted local command execution on an unauthenticated public endpoint.

## MCP tools

Always available:
- ping
- gateway_status

Only available when the local tunnel and both credentials are configured:
- local_tool_catalog
- local_mcp_call

local_mcp_call is a generic proxy. Call local_tool_catalog first to discover the exact tool names and schemas provided by the local bridge.

## Persistent database

Runtime data is stored in the private GitHub repository ShubhamPandey347/Insomniac_Hub, branch macha-memory-db, under macha-memory/. This is a versioned Git-backed database; no Vercel Blob or separate paid database is used.

The data branch contains agent/device registries, authorization policy, receipt/document schemas, and integrity rules. The local bridge is intended to be the single writer, using the machine's Git credential helper to commit and push receipts and document metadata. Vercel does not write directly to GitHub.

The initial registries are empty. No synthetic execution receipts or device identities have been created. The local writer and Git push path still need to be configured and verified on Latitude.

## Local tunnel

The Windows connector is in connector/windows/start-funnel.ps1. It checks the authenticated local bridge health endpoint, enables Tailscale Funnel on port 8765, then checks the public HTTPS endpoint. It prints LOCAL_BRIDGE_URL only after both checks pass.

The local bridge token must remain enabled. The Funnel URL is public, but the bridge requires its bearer token.

## Verification

After deployment:

1. GET /api/health.
2. Connect a real MCP client to /api/mcp.
3. Call ping and gateway_status.
4. After the local bridge is connected and credentials are configured, call local_tool_catalog.
5. Execute one bounded, authorized test operation and verify its effect and correlated receipt independently.

A successful Vercel build or health endpoint alone does not prove local execution.
