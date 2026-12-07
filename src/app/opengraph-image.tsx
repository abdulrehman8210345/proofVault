import { ImageResponse } from "next/og";

export const alt = "ProofVault: keep the proof, claim what is yours";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          backgroundColor: "#0b4f5c",
          color: "#f4efe3",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              backgroundColor: "#c6f432",
              color: "#0b4f5c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            P
          </div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>ProofVault</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", gap: 22, fontSize: 86, fontWeight: 700, lineHeight: 1.05 }}>
            <span>Keep the proof.</span>
            <span style={{ color: "#c6f432" }}>Claim</span>
          </div>
          <div style={{ fontSize: 86, fontWeight: 700, lineHeight: 1.05 }}>what is yours.</div>
        </div>

        <div style={{ fontSize: 30, color: "#f4efe3", opacity: 0.75 }}>
          Receipts, warranties and rental photos, organised and ready to claim.
        </div>
      </div>
    ),
    size,
  );
}
