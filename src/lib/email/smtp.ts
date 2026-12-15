/**
 * Settings for sending through an SMTP server, such as a dedicated Gmail
 * account (free, up to 500 emails a day). Pure and unit tested; send.ts
 * turns the result into a nodemailer transport.
 */
export type SmtpEnv = {
  SMTP_HOST?: string;
  SMTP_PORT?: number;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
};

export type SmtpOptions = {
  host: string;
  port: number;
  /** true = TLS from the first byte (port 465). */
  secure: boolean;
  /** Refuse to send unless STARTTLS upgrades the connection. */
  requireTLS: boolean;
  auth?: { user: string; pass: string };
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
};

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/** Null when SMTP is not configured (no host). */
export function smtpOptions(env: SmtpEnv): SmtpOptions | null {
  const host = env.SMTP_HOST?.trim();
  if (!host) return null;

  const port = env.SMTP_PORT ?? 587;
  const local = LOCAL_HOSTS.has(host);
  // A remote server needs a login; sending without one would be an open
  // relay mistake, so treat it as "not configured".
  if (!local && (!env.SMTP_USER || !env.SMTP_PASSWORD)) return null;

  return {
    host,
    port,
    secure: port === 465,
    // Passwords must never cross the internet in plain text. Only a local
    // test server (Mailpit) may skip encryption.
    requireTLS: !local && port !== 465,
    ...(env.SMTP_USER &&
      env.SMTP_PASSWORD && {
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
      }),
    // Same 10 second budget as the HTTP providers: a hanging server must not
    // eat the cron job's 60 seconds.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  };
}

/**
 * Gmail only sends as the signed in account, so when EMAIL_FROM is not set
 * the sender becomes "Life Admin Vault <SMTP_USER>".
 */
export function smtpFrom(
  emailFrom: string | undefined,
  user: string | undefined,
) {
  if (emailFrom) return emailFrom;
  return user?.includes("@") ? `Life Admin Vault <${user}>` : undefined;
}
