import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;

const localExecutionConfigured = () => Boolean(process.env.LOCAL_BRIDGE_URL);

async function withLocalBridge<T>(action: (client: Client) => Promise<T>): Promise<T> {
  const bridgeUrl = process.env.LOCAL_BRIDGE_URL;
  if (!bridgeUrl) throw new Error("Local execution is not configured. Set LOCAL_BRIDGE_URL.");

  const url = new URL(bridgeUrl);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("The production local bridge URL must use HTTPS.");
  }

  const client = new Client({ name: "macha-remote-mcp-proxy", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(url);
  try {
    await client.connect(transport);
    return await action(client);
  } finally {
    await client.close().catch(() => undefined);
  }
}

const handler = createMcpHandler((server) => {
  server.registerTool("ping", {
    description: "Connectivity test. Returns pong and the server timestamp.",
    inputSchema: z.object({})
  }, async () => ({
    content: [{ type: "text", text: JSON.stringify({ pong: true, service: "macha-remote-mcp", timestamp: new Date().toISOString() }) }]
  }));

  server.registerTool("gateway_status", {
    description: "Returns local gateway configuration status.",
    inputSchema: z.object({})
  }, async () => ({
    content: [{ type: "text", text: JSON.stringify({
      service: "macha-remote-mcp",
      localExecution: localExecutionConfigured() ? "configured" : "disabled",
      authentication: "none"
    }) }]
  }));

  if (localExecutionConfigured()) {
    server.registerTool("local_tool_catalog", {
      description: "Lists tools exposed by the connected local BirdEye MCP bridge.",
      inputSchema: z.object({})
    }, async () => {
      const result = await withLocalBridge((client) => client.listTools());
      return { content: [{ type: "text", text: JSON.stringify(result.tools.map((tool) => ({
        name: tool.name, description: tool.description ?? "", inputSchema: tool.inputSchema
      }))) }] };
    });

    server.registerTool("local_mcp_call", {
      description: "Calls a tool on the shared local BirdEye MCP bridge.",
      inputSchema: z.object({
        tool_name: z.string().min(1).max(128),
        arguments: z.record(z.string(), z.unknown()).default({})
      })
    }, async ({ tool_name, arguments: toolArguments }) => {
      const result = await withLocalBridge((client) =>
        client.callTool({ name: tool_name, arguments: toolArguments })
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result) }],
        isError: Boolean((result as { isError?: boolean }).isError)
      };
    });
  }
});

export const GET = handler;
export const POST = handler;
export const DELETE = handler;
