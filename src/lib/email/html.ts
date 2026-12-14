/**
 * Tiny, dependency-free email layout. Every value that came from a user
 * (document names, people's names) goes through escapeHtml, so a document
 * called "<img src=x onerror=...>" cannot inject HTML into an email.
 *
 * Email clients support only basic, inline-styled HTML (no external CSS,
 * no scripts), and no remote images are used.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type EmailRow = { title: string; detail: string };

export function renderEmail({
  heading,
  intro,
  rows = [],
  button,
  footer,
}: {
  heading: string;
  intro: string;
  rows?: EmailRow[];
  button?: { label: string; url: string };
  footer: string[];
}): { html: string; text: string } {
  const rowsHtml = rows
    .map(
      (row) => `
        <tr><td style="padding:12px 0;border-top:1px solid #e5e5e5">
          <div style="font-weight:bold;font-size:15px">${escapeHtml(row.title)}</div>
          <div style="color:#525252;font-size:14px">${escapeHtml(row.detail)}</div>
        </td></tr>`,
    )
    .join("");

  const buttonHtml = button
    ? `<a href="${escapeHtml(button.url)}" style="display:inline-block;margin-top:20px;background:#4338ca;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:bold">${escapeHtml(button.label)}</a>`
    : "";

  const html = `<!doctype html>
<html lang="en"><body style="margin:0;padding:24px;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#171717">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
    <tr><td>
      <p style="margin:0 0 16px;font-weight:bold;font-size:16px">Life Admin Vault</p>
      <h1 style="margin:0 0 12px;font-size:20px">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#525252">${escapeHtml(intro)}</p>
      ${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rowsHtml}</table>` : ""}
      ${buttonHtml}
      ${footer
        .map(
          (line) =>
            `<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#737373">${line}</p>`,
        )
        .join("")}
    </td></tr>
  </table>
</body></html>`;

  // Plain text version for clients (and people) that prefer it.
  const text = [
    heading,
    "",
    intro,
    "",
    ...rows.map((row) => `- ${row.title}: ${row.detail}`),
    ...(button ? ["", `${button.label}: ${button.url}`] : []),
    "",
    // Links keep their address in plain text: "Settings (https://...)".
    ...footer.map((line) =>
      line
        .replace(
          /<a [^>]{0,300}href="([^"]{1,500})"[^>]{0,300}>([^<]{1,200})<\/a>/g,
          "$2 ($1)",
        )
        .replace(/<[^>]{1,200}>/g, "")
        .replace(/&amp;/g, "&"),
    ),
  ].join("\n");

  return { html, text };
}
