# Remote MCP client setup

The MACHA Remote MCP server uses MCP Streamable HTTP.

- Endpoint: `https://macha-remote-mcp.vercel.app/api/mcp`
- Header: `Authorization: Bearer <MCP_CLIENT_TOKEN>`
- Transport: Streamable HTTP
- The client token is a secret. Retrieve it from the protected local credential store; do not commit it to project settings or share it in a repository.

## Gemini CLI

PowerShell:

```powershell
# Load the client token from the protected credential store into this shell.
$env:MCP_CLIENT_TOKEN = Read-Host "Paste the MACHA client token"
gemini mcp add --transport http --header "Authorization: Bearer $env:MCP_CLIENT_TOKEN" macha https://macha-remote-mcp.vercel.app/api/mcp
gemini mcp list
```

Gemini CLI supports Streamable HTTP and custom headers for remote MCP servers. See the [Gemini CLI MCP guide](https://google-gemini.github.io/gemini-cli/docs/tools/mcp-server.html).

## Claude Code

PowerShell:

```powershell
# Load the client token from the protected credential store into this shell.
$env:MCP_CLIENT_TOKEN = Read-Host "Paste the MACHA client token"
claude mcp add --transport http --scope user macha https://macha-remote-mcp.vercel.app/api/mcp --header "Authorization: Bearer $env:MCP_CLIENT_TOKEN"
claude mcp list
```

Claude Code supports remote HTTP MCP servers with custom bearer headers. See the [Claude Code MCP guide](https://code.claude.com/docs/en/mcp).

## First connection test

After adding the server, confirm it reports Connected, then call:

1. `ping` — remote Vercel MCP reachability.
2. `gateway_status` — whether the local bridge is configured.
3. `local_tool_catalog` — live BirdEye tool schemas.
4. A harmless read-only BirdEye tool, such as `birdeye_status`.

Do not call `workspace_run` until the agent has the correct target, request ID, task ID, and an explicit user-approved intent. The tool can execute commands on Latitude.

## Credential handling

- Never put `MCP_CLIENT_TOKEN` in a committed `settings.json`, `.mcp.json`, or shell script.
- Avoid using `--trust` to bypass client-side confirmation prompts.
- For temporary PowerShell sessions, set `$env:MCP_CLIENT_TOKEN` only in the current shell.
- Rotate the token in Vercel and update each agent if it is exposed.
