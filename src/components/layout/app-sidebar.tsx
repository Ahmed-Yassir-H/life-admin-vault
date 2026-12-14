"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Logo } from "@/components/brand/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import type { CurrentUser } from "@/lib/auth/session";
import { routes } from "@/lib/routes";

import { type HouseholdOption, HouseholdSwitcher } from "./household-switcher";
import { isActivePath, mainNav, type NavItem, secondaryNav } from "./nav-items";
import { UserMenu } from "./user-menu";

export function AppSidebar({
  user,
  households,
  activeHouseholdId,
  baseCurrency,
}: {
  user: CurrentUser;
  households: HouseholdOption[];
  activeHouseholdId: string;
  baseCurrency: string;
}) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b px-4 group-data-[collapsible=icon]:px-2">
        <Logo
          href={routes.dashboard}
          className="group-data-[collapsible=icon]:[&>span:last-child]:hidden"
        />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <HouseholdSwitcher
            households={households}
            activeId={activeHouseholdId}
            baseCurrency={baseCurrency}
          />
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Vault</SidebarGroupLabel>
          <SidebarGroupContent>
            <NavList items={mainNav} />
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <NavList items={secondaryNav} />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t">
        <UserMenu user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function NavList({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {items.map(({ title, href, icon: Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton asChild isActive={active} tooltip={title}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                // Close the slide-out menu on phones after choosing a page.
                onClick={() => setOpenMobile(false)}
              >
                <Icon aria-hidden />
                <span>{title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
