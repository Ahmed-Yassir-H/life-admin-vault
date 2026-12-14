import { BellOff, CircleCheck, Link2Off } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { unsubscribeUser } from "@/features/reminders/unsubscribe";
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Opening the link only SHOWS a confirm button. Email scanners open links
 * automatically, so a GET must never unsubscribe anyone.
 */
export default async function UnsubscribePage({
  searchParams,
}: PageProps<"/unsubscribe">) {
  const params = await searchParams;
  const userId = typeof params.u === "string" ? params.u : "";
  const token = typeof params.t === "string" ? params.t : "";
  const done = params.done === "1";

  if (done) {
    return (
      <Shell
        icon={CircleCheck}
        title="You are unsubscribed"
        text="You will not get reminder emails any more. You can turn them back on any time in Settings."
      >
        <Button asChild variant="outline">
          <Link href={routes.settings}>Open settings</Link>
        </Button>
      </Shell>
    );
  }

  if (!verifyUnsubscribeToken(userId, token)) {
    return (
      <Shell
        icon={Link2Off}
        title="This link is not valid"
        text="It may be incomplete. You can turn reminder emails off in Settings instead."
      >
        <Button asChild variant="outline">
          <Link href={routes.settings}>Open settings</Link>
        </Button>
      </Shell>
    );
  }

  async function confirm() {
    "use server";
    const result = await unsubscribeUser(userId, token);
    if (result === "done") redirect("/unsubscribe?done=1");
    throw new Error("Could not unsubscribe. Please try again.");
  }

  return (
    <Shell
      icon={BellOff}
      title="Stop reminder emails?"
      text="You will no longer get emails before documents expire or subscriptions renew. Everything stays in your vault."
    >
      <form action={confirm}>
        <Button type="submit">Unsubscribe from reminders</Button>
      </form>
    </Shell>
  );
}

function Shell({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: typeof BellOff;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Logo />
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <span className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
            <Icon className="size-5 text-muted-foreground" aria-hidden />
          </span>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{text}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">{children}</CardContent>
      </Card>
    </main>
  );
}
