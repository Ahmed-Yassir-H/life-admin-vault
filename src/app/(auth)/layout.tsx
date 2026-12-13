import { BellRing, FileLock2, Users } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const highlights = [
  {
    icon: BellRing,
    title: "Never miss an expiry date",
    text: "Email reminders 90, 30 and 7 days before passports, licences and policies run out.",
  },
  {
    icon: FileLock2,
    title: "Private by design",
    text: "Photos live in a private vault, and we only keep the last 4 digits of document numbers.",
  },
  {
    icon: Users,
    title: "Built for families",
    text: "Share a household, manage your children's documents, and choose who can edit.",
  },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col p-6 md:p-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>
      </div>

      <aside className="relative hidden flex-col justify-center gap-8 bg-muted p-12 lg:flex">
        <div className="max-w-md">
          <h2 className="text-2xl font-semibold tracking-tight">
            Your family&apos;s paperwork, sorted.
          </h2>
          <p className="mt-2 text-muted-foreground">
            One calm place for documents, expiry dates and subscriptions.
          </p>
        </div>
        <ul className="flex max-w-md flex-col gap-6">
          {highlights.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-background">
                <Icon className="size-5 text-primary" aria-hidden />
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
