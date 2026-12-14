import { ImageResponse } from "next/og";

/**
 * The preview card shown when the site link is shared (LinkedIn, Slack,
 * WhatsApp). Drawn at build time from this JSX: no image file to keep updated.
 */
export const alt =
  "Life Admin Vault: track documents, expiry dates and subscriptions for your family";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const rows = [
  { label: "Passport · Mia", note: "Expires in 19 days", color: "#f59e0b" },
  {
    label: "Driving licence · Sam",
    note: "Expires in 21 days",
    color: "#f59e0b",
  },
  { label: "Netflix", note: "Renews in 6 days", color: "#818cf8" },
];

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#0b0b12",
        color: "#f4f4f5",
        padding: 72,
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#6366f1",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Drawn as SVG: the image font has no check mark glyph. */}
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2.5 4 5.5v6c0 5 3.4 8.9 8 10 4.6-1.1 8-5 8-10v-6l-8-3Z"
                stroke="#fff"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="m8.5 12 2.5 2.5 4.5-5"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div style={{ fontSize: 32, fontWeight: 600 }}>Life Admin Vault</div>
        </div>
        <div
          style={{
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.08,
            marginTop: 64,
            maxWidth: 560,
          }}
        >
          Never miss an expiry date again
        </div>
        <div
          style={{
            fontSize: 26,
            color: "#a1a1aa",
            marginTop: 24,
            maxWidth: 560,
          }}
        >
          Documents, expiry dates and subscriptions for the whole family, with
          reminders before anything runs out.
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 18,
          width: 440,
        }}
      >
        {rows.map((row) => (
          <div
            key={row.label}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              padding: "22px 26px",
              borderRadius: 18,
              background: "#17171f",
              border: "1px solid #2a2a35",
              borderLeft: `6px solid ${row.color}`,
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 600 }}>{row.label}</div>
            <div style={{ fontSize: 22, color: "#a1a1aa" }}>{row.note}</div>
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
