import {
  ArrowRight,
  BellRing,
  Camera,
  CreditCard,
  FileLock2,
  LayoutDashboard,
  Lock,
  ScanText,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SavedToast } from "@/components/saved-toast";
import { Button } from "@/components/ui/button";
import { DemoButton } from "@/features/demo/components/demo-button";
import { getCurrentUser } from "@/lib/auth/session";
import { demoEnabled } from "@/lib/demo";
import { routes } from "@/lib/routes";

export const metadata: Metadata = {
  title: { absolute: "Life Admin Vault · Never miss an expiry date again" },
  robots: { index: true, follow: true },
};

const SAVED_MESSAGES = {
  account_deleted: "Your account and its data have been deleted.",
};

const features = [
  {
    icon: FileLock2,
    title: "Documents tracker",
    text: "Passports, ID cards, licences, insurance, warranties and road tax in one place, with clear status badges.",
  },
  {
    icon: BellRing,
    title: "Email reminders",
    text: "Choose when to hear about it: 90, 30 or 7 days before something expires or renews.",
  },
  {
    icon: ScanText,
    title: "Smart scan",
    text: "Snap a photo and the expiry date is read on your own device. Nothing is sent to an AI service.",
  },
  {
    icon: CreditCard,
    title: "Subscriptions",
    text: "See your real monthly and yearly spend, broken down by category.",
  },
  {
    icon: Users,
    title: "Family sharing",
    text: "Invite your partner, manage your children's documents, and decide who can edit or only view.",
  },
  {
    icon: LayoutDashboard,
    title: "One calm dashboard",
    text: "Everything expiring in the next 90 days on a single timeline.",
  },
];

const securityPoints = [
  {
    icon: Lock,
    text: "Row Level Security in the database: you only ever see your household's data.",
  },
  {
    icon: Camera,
    text: "Photos stay in a private vault and open through links that expire after a minute.",
  },
  {
    icon: ShieldCheck,
    text: "Only the last 4 digits of document numbers are stored, never the full number.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-svh flex-col">
      <SavedToast messages={SAVED_MESSAGES} />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 p-4 md:px-8">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <ThemeToggle />
          {user ? (
            <Button asChild>
              <Link href={routes.dashboard}>Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href={routes.login}>Sign in</Link>
              </Button>
              <Button asChild>
                <Link href={routes.signup}>Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-16 text-center md:py-24">
          <span className="rounded-full border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            Free and private, for individuals and families
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-6xl">
            Never miss an expiry date again
          </h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">
            Life Admin Vault keeps your family&apos;s documents, expiry dates
            and subscriptions in one secure place, and reminds you before
            anything runs out.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href={user ? routes.dashboard : routes.signup}>
                {user ? "Go to your vault" : "Create your free vault"}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            {!user &&
              (demoEnabled() ? (
                <DemoButton size="lg">Try the demo, no sign up</DemoButton>
              ) : (
                <Button asChild size="lg" variant="outline">
                  <Link href={routes.login}>I already have an account</Link>
                </Button>
              ))}
          </div>
        </section>

        <section
          aria-labelledby="features-heading"
          className="mx-auto max-w-6xl px-4 pb-16 md:px-8"
        >
          <h2 id="features-heading" className="sr-only">
            Features
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-xl border bg-card p-6">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                  <Icon className="size-5 text-primary" aria-hidden />
                </span>
                <h3 className="mt-4 font-medium">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="security-heading"
          className="border-y bg-muted/50"
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-2 md:px-8">
            <div>
              <h2
                id="security-heading"
                className="text-2xl font-semibold tracking-tight"
              >
                Built for sensitive data
              </h2>
              <p className="mt-2 text-muted-foreground">
                Your documents are personal. Security is part of the design, not
                an afterthought.
              </p>
            </div>
            <ul className="flex flex-col gap-4">
              {securityPoints.map(({ icon: Icon, text }) => (
                <li key={text} className="flex gap-3">
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="text-sm">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 py-8 text-sm text-muted-foreground md:px-8">
        © {new Date().getFullYear()} Life Admin Vault · A portfolio project
      </footer>
    </div>
  );
}
