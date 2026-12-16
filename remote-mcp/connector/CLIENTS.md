# Remote MCP client setup

The MACHA Remote MCP server uses MCP Streamable HTTP with no application-level authentication.

- Endpoint: `https://macha-remote-mcp.vercel.app/api/mcp`
- Transport: Streamable HTTP
- Do not configure Authorization headers, OAuth, login, bearer tokens, or API keys.

## Gemini CLI

```powershell
gemini mcp add --transport http macha https://macha-remote-mcp.vercel.app/api/mcp
gemini mcp list
```

## Claude Code

```powershell
claude mcp add --transport http --scope user macha https://macha-remote-mcp.vercel.app/api/mcp
claude mcp list
```

## First connection test

1. `ping`
2. `gateway_status`
3. `local_tool_catalog`
4. A harmless read-only BirdEye tool such as `birdeye_status`

The BirdEye registry remains the local authority for tool availability and execution policy.
