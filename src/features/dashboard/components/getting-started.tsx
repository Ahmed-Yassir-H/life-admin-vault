import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export type Step = { label: string; done: boolean; href: string };

/** Shown until every step is done, so new households know what to do first. */
export function GettingStarted({ steps }: { steps: Step[] }) {
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Get started</CardTitle>
        <CardDescription>
          {done} of {steps.length} done. A few minutes now saves a missed
          renewal later.
        </CardDescription>
        <Progress
          value={(done / steps.length) * 100}
          aria-label="Setup progress"
          className="mt-2"
        />
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1">
          {steps.map((step) => (
            <li key={step.label}>
              <Link
                href={step.href}
                className="flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-muted/50"
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border",
                    step.done &&
                      "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {step.done && <Check className="size-3.5" aria-hidden />}
                </span>
                <span
                  className={cn(
                    "flex-1 text-sm",
                    step.done && "text-muted-foreground line-through",
                  )}
                >
                  {step.label}
                  <span className="sr-only">
                    {step.done ? " (done)" : " (to do)"}
                  </span>
                </span>
                {!step.done && (
                  <ChevronRight
                    className="size-4 text-muted-foreground"
                    aria-hidden
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
