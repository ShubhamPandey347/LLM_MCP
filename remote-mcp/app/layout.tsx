import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "MACHA Remote MCP",
  description: "Shared MCP gateway for authorized local execution."
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: 760, margin: "48px auto", padding: "0 20px", background: "#101318", color: "#edf2f7" }}>
        {children}
      </body>
    </html>
  );
}