# MACHA Remote MCP

Development remote MCP endpoint intended to be deployed from this directory on Vercel.

## Endpoint

- MCP Streamable HTTP: /api/mcp
- Health: /api/health

## Development security model

Without LOCAL_BRIDGE_URL, LOCAL_BRIDGE_TOKEN, and MCP_CLIENT_TOKEN, the public endpoint exposes only ping and gateway_status. It does not expose local files or command execution.

When all three variables are configured:

- LOCAL_BRIDGE_URL: HTTPS URL of the existing loopback-bound local MCP bridge as exposed by the approved outbound tunnel, including /mcp.
- LOCAL_BRIDGE_TOKEN: token required by the local bridge.
- MCP_CLIENT_TOKEN: separate bearer token required for calls to local_mcp_call.

The Vercel server forwards calls to the existing local MCP bridge using the official MCP Streamable HTTP client. The local bridge remains responsible for filesystem-root restrictions and process execution policy. Do not disable those controls.

This uses a bearer credential for execution, not an interactive login page. Do not expose unrestricted local command execution on an unauthenticated public endpoint.

## MCP tools

Always available:
- ping
- gateway_status

Only available when the local tunnel and both credentials are configured:
- local_tool_catalog
- local_mcp_call

local_mcp_call is a generic proxy. Call local_tool_catalog first to discover the exact tool names and schemas provided by the local bridge.

## Database

db/schema.sql defines the initial private PostgreSQL schema for agents, devices, execution receipts and document versions. It is not applied automatically. Provision the selected database first, then apply this SQL and configure server-only SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY variables. No database credentials belong in Git.

## Verification

After deployment:

1. GET /api/health.
2. Connect a real MCP client to /api/mcp.
3. Call ping and gateway_status.
4. After the local bridge is connected and credentials are configured, call local_tool_catalog.
5. Execute one bounded, authorized test operation and verify its effect and correlated receipt independently.

A successful Vercel build or health endpoint alone does not prove local execution.