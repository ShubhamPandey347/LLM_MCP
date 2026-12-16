import { timingSafeEqual } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;

const localExecutionConfigured = () =>
  Boolean(
    process.env.LOCAL_BRIDGE_URL &&
    process.env.LOCAL_BRIDGE_TOKEN &&
    process.env.MCP_CLIENT_TOKEN
  );

function bearerMatches(request: Request): boolean {
  const expected = process.env.MCP_CLIENT_TOKEN;
  if (!expected) return false;

  const authorization = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!match) return false;

  const supplied = Buffer.from(match[1], "utf8");
  const target = Buffer.from(expected, "utf8");
  return supplied.length === target.length && timingSafeEqual(supplied, target);
}

function isLocalToolCall(body: unknown): boolean {
  if (Array.isArray(body)) return body.some(isLocalToolCall);
  if (!body || typeof body !== "object") return false;
  const value = body as { method?: unknown; params?: { name?: unknown } };
  return value.method === "tools/call" && value.params?.name === "local_mcp_call";
}

async function withLocalBridge<T>(action: (client: Client) => Promise<T>): Promise<T> {
  const bridgeUrl = process.env.LOCAL_BRIDGE_URL;
  const bridgeToken = process.env.LOCAL_BRIDGE_TOKEN;

  if (!bridgeUrl || !bridgeToken || !localExecutionConfigured()) {
    throw new Error("Local execution is not configured. The machine tunnel and client execution credential are required.");
  }

  const url = new URL(bridgeUrl);
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("The production local bridge URL must use HTTPS.");
  }

  const client = new Client({ name: "macha-remote-mcp-proxy", version: "0.1.0" });
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: {
      headers: { Authorization: "Bearer " + bridgeToken }
    }
  });

  try {
    await client.connect(transport);
    return await action(client);
  } finally {
    await client.close().catch(() => undefined);
  }
}

const handler = createMcpHandler((server) => {
  server.registerTool(
    "ping",
    {
      description: "Safe connectivity test. Returns pong and the server timestamp.",
      inputSchema: z.object({})
    },
    async () => ({
      content: [{ type: "text", text: JSON.stringify({ pong: true, service: "macha-remote-mcp", timestamp: new Date().toISOString() }) }]
    })
  );

  server.registerTool(
    "gateway_status",
    {
      description: "Returns non-sensitive gateway configuration status. Does not expose URLs, credentials, or machine details.",
      inputSchema: z.object({})
    },
    async () => ({
      content: [{
        type: "text",
        text: JSON.stringify({
          service: "macha-remote-mcp",
          localExecution: localExecutionConfigured() ? "configured" : "disabled",
          localExecutionRequiresBearer: true
        })
      }]
    })
  );

  if (localExecutionConfigured()) {
    server.registerTool(
      "local_tool_catalog",
      {
        description: "Lists the tools currently exposed by the connected local MCP bridge.",
        inputSchema: z.object({})
      },
      async () => {
        const result = await withLocalBridge((client) => client.listTools());
        return {
          content: [{ type: "text", text: JSON.stringify(result.tools.map((tool) => ({
            name: tool.name,
            description: tool.description ?? "",
            inputSchema: tool.inputSchema
          }))) }]
        };
      }
    );

    server.registerTool(
      "local_mcp_call",
      {
        description: "Calls one tool on the shared local MCP bridge. Use local_tool_catalog first. The local bridge remains the authority for filesystem roots and executable permissions.",
        inputSchema: z.object({
          tool_name: z.string().min(1).max(128),
          arguments: z.record(z.string(), z.unknown()).default({})
        })
      },
      async ({ tool_name, arguments: toolArguments }) => {
        const result = await withLocalBridge((client) =>
          client.callTool({ name: tool_name, arguments: toolArguments })
        );
        return {
          content: [{ type: "text", text: JSON.stringify(result) }],
          isError: Boolean((result as { isError?: boolean }).isError)
        };
      }
    );
  }
});

async function dispatch(request: Request): Promise<Response> {
  if (request.method === "POST") {
    const body = await request.clone().json().catch(() => null);
    if (isLocalToolCall(body)) {
      if (!localExecutionConfigured()) {
        return Response.json({ error: "local_execution_disabled" }, { status: 503 });
      }
      if (!bearerMatches(request)) {
        return Response.json({ error: "unauthorized" }, { status: 401 });
      }
    }
  }
  return handler(request);
}

export const GET = dispatch;
export const POST = dispatch;
export const DELETE = dispatch;