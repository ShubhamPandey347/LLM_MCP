export default function Home() {
  return (
    <main>
      <h1>MACHA Remote MCP</h1>
      <p>Shared Model Context Protocol gateway.</p>
      <p>Endpoint: <code>/api/mcp</code></p>
      <p>Health: <code>/api/health</code></p>
      <p>Unauthenticated development mode exposes diagnostics only. Local execution is enabled only when a trusted tunnel and a client execution credential are configured.</p>
    </main>
  );
}