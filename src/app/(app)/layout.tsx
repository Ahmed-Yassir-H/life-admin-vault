import { cookies } from "next/headers";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { DemoBanner } from "@/features/demo/components/demo-banner";
import { requireUser } from "@/lib/auth/session";
import { listMyHouseholds } from "@/features/households/queries";
import { getActiveHousehold } from "@/lib/household";

/**
 * Shell for every signed-in page. proxy.ts already redirects signed-out
 * visitors, but we check again here: the proxy is a fast first filter,
 * not the security boundary.
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  // Also confirms the account still exists (see getActiveHousehold); cached,
  // so pages that call it again cost nothing extra.
  const [household, households] = await Promise.all([
    getActiveHousehold(),
    listMyHouseholds(),
  ]);
  const sidebarCookie = (await cookies()).get("sidebar_state")?.value;

  return (
    <SidebarProvider defaultOpen={sidebarCookie !== "false"}>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AppSidebar
        user={user}
        households={households}
        activeHouseholdId={household.id}
        baseCurrency={household.baseCurrency}
      />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 h-4" />
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>
        {user.isDemo && <DemoBanner />}
        <div
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 outline-none md:p-8"
        >
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
