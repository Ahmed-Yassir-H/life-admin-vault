import { PERSON_COLOR_CLASSES } from "@/features/documents/constants";
import { cn } from "@/lib/utils";

/** Small coloured name tag, so it is easy to scan whose document is whose. */
export function PersonChip({
  name,
  color,
  className,
}: {
  name: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-40 items-center gap-1.5 truncate rounded-full px-2 py-0.5 text-xs font-medium",
        PERSON_COLOR_CLASSES[color] ?? PERSON_COLOR_CLASSES.indigo,
        className,
      )}
    >
      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-full bg-current opacity-70"
      />
      <span className="truncate">{name}</span>
    </span>
  );
}
