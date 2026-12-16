export const runtime = "nodejs";

export async function GET() {
  const configured = Boolean(
    process.env.LOCAL_BRIDGE_URL &&
    process.env.LOCAL_BRIDGE_TOKEN &&
    process.env.MCP_CLIENT_TOKEN
  );

  return Response.json({
    service: "macha-remote-mcp",
    status: "healthy",
    protocol: "MCP Streamable HTTP",
    localExecution: configured ? "configured" : "disabled",
    authentication: configured ? "required for local execution" : "diagnostics only"
  }, {
    headers: { "Cache-Control": "no-store" }
  });
}