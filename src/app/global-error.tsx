"use client";

/**
 * Last resort: shown when the root layout itself fails. It replaces the whole
 * document, so it brings its own <html>, <body> and inline styles (the app's
 * stylesheet and theme are not loaded here).
 */
export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#0b0b0f",
          color: "#f4f4f5",
          textAlign: "center",
          padding: 24,
        }}
      >
        <title>Something went wrong · Life Admin Vault</title>
        <main>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>
            Something went wrong
          </h1>
          <p style={{ color: "#a1a1aa", margin: "0 0 20px" }}>
            Your data is safe. Please try again in a moment.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              font: "inherit",
              padding: "10px 18px",
              borderRadius: 8,
              border: "1px solid #3f3f46",
              background: "#18181b",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
