"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          backgroundColor: "#f7f4ec",
          color: "#1f2937",
          fontFamily: "Helvetica, Arial, sans-serif",
        }}
      >
        <main style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, margin: "0 0 12px" }}>Something went wrong</h1>
          <p style={{ color: "#6b7280", lineHeight: 1.5, margin: 0 }}>
            An unexpected error stopped this page. Please reload and try again.
            {error.digest ? ` Reference: ${error.digest}` : ""}
          </p>
        </main>
      </body>
    </html>
  );
}
