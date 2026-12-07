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
          padding: 24,
          color: "#0b4f5c",
          fontFamily: "Satoshi, system-ui, -apple-system, 'Segoe UI', sans-serif",
          background:
            "radial-gradient(48rem 26rem at 50% -10%, rgba(198,244,50,0.3), transparent 65%), radial-gradient(40rem 24rem at 100% 100%, rgba(216,234,238,0.9), transparent 65%), #f4efe3",
        }}
      >
        <main
          style={{
            maxWidth: 440,
            padding: 40,
            textAlign: "center",
            background: "rgba(251,248,241,0.92)",
            border: "1px solid rgba(11,79,92,0.15)",
            borderRadius: 24,
            boxShadow: "0 2px 6px rgba(11,79,92,0.08), 0 30px 64px -26px rgba(11,79,92,0.4)",
          }}
        >
          <p
            style={{
              margin: "0 0 12px",
              fontFamily: "ui-monospace, 'Fragment Mono', monospace",
              fontSize: 12,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              opacity: 0.6,
            }}
          >
            Unexpected error
          </p>
          <h1 style={{ margin: "0 0 12px", fontSize: 32, fontWeight: 500, letterSpacing: "-0.03em" }}>
            Something went wrong
          </h1>
          <p style={{ margin: 0, lineHeight: 1.55, opacity: 0.72 }}>
            An unexpected error stopped this page. Please reload and try again.
            {error.digest ? ` Reference: ${error.digest}` : ""}
          </p>
        </main>
      </body>
    </html>
  );
}
