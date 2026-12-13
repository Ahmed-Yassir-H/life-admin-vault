/**
 * Collapsed by default: the exact text the scanner read. It helps people
 * understand a missed field (blurry photo, glare on the code lines, text in a
 * language the scanner does not read). It exists only on this screen.
 */
export function ScannedText({ text }: { text: string }) {
  const trimmed = text.trim();
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
        What did the scanner read?
      </summary>
      <p className="mt-2 text-xs text-muted-foreground">
        Shown only on this screen. It is never saved or sent anywhere.
      </p>
      <pre className="mt-2 max-h-56 overflow-auto rounded-md border bg-background p-2 font-mono text-xs whitespace-pre-wrap">
        {trimmed || "(no text found)"}
      </pre>
    </details>
  );
}
